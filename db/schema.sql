-- One database for every location and business. Money is stored in cents.
create table if not exists locations (
  id serial primary key,
  name text not null unique,
  timezone text not null default 'Europe/Tirane',
  currency char(3) not null default 'EUR'
);

-- A unit is one business at one location: parking, car wash, showroom...
create table if not exists units (
  id serial primary key,
  location_id int not null references locations,
  kind text not null,
  name text not null,
  live boolean not null default false,       -- has its screens been built yet?
  capacity int check (capacity > 0),         -- parking spaces, when it is a car park
  unique (location_id, name)
);

create table if not exists roles (
  key text primary key,
  name text not null,
  rank int not null,                         -- lower = more senior
  unit_kind text,                            -- null = works across units
  reports_to text references roles,
  perms text[] not null default '{}'
);

create table if not exists staff (
  id serial primary key,
  name text not null,
  phone text not null unique,
  password_hash text not null,
  must_change boolean not null default true,
  role_key text not null references roles,
  location_id int references locations,      -- null = all locations
  unit_id int references units,              -- null = all units
  active boolean not null default true,
  failed_logins int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  staff_id int not null references staff on delete cascade,
  expires_at timestamptz not null
);

create table if not exists parking_rates (
  unit_id int not null references units,
  min_days int not null check (min_days >= 1),
  day_cents int not null check (day_cents >= 0),
  primary key (unit_id, min_days)
);

create table if not exists parking_stays (
  id serial primary key,
  unit_id int not null references units,
  plate text not null,
  customer_name text not null default '',
  customer_phone text not null default '',
  planned_from timestamptz not null,
  planned_to timestamptz not null,
  status text not null default 'booked' check (status in ('booked','parked','left','cancelled')),
  space int,
  arrived_at timestamptz,
  left_at timestamptz,
  created_by int references staff,
  created_at timestamptz not null default now(),
  check (planned_to > planned_from)
);
create unique index if not exists one_car_per_space on parking_stays (unit_id, space) where status = 'parked';
create unique index if not exists plate_parked_once on parking_stays (unit_id, plate) where status = 'parked';
create index if not exists stays_by_status on parking_stays (unit_id, status);

-- Every business writes its money here, so finance reports read one table.
create table if not exists payments (
  id serial primary key,
  unit_id int not null references units,
  stay_id int unique references parking_stays,
  amount_cents int not null check (amount_cents >= 0),
  method text not null check (method in ('cash','card')),
  taken_by int not null references staff,
  taken_at timestamptz not null default now()
);
create index if not exists payments_by_time on payments (unit_id, taken_at);

create table if not exists audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  staff_id int references staff,
  action text not null,
  detail jsonb not null default '{}'
);

-- ---------- customers and car showroom ----------
-- One record per person at a location, matched by phone number.
create table if not exists customers (
  id serial primary key,
  location_id int not null references locations,
  name text not null,
  phone text not null,
  unique (location_id, phone)
);

create table if not exists cars (
  id serial primary key,
  unit_id int not null references units,
  make text not null,
  model text not null,
  year int not null,
  km int not null default 0 check (km >= 0),
  fuel text not null,
  body text not null,
  color text not null,
  plate text not null default '',
  vin text not null default '',
  price_cents int not null check (price_cents > 0),
  min_price_cents int not null check (min_price_cents > 0),   -- salespeople cannot sell below this
  bought_on date not null,
  status text not null default 'for_sale' check (status in ('coming','for_sale','reserved','sold')),
  sold_at timestamptz,
  check (min_price_cents <= price_cents)
);
create unique index if not exists vin_in_stock_once on cars (unit_id, vin) where vin <> '' and status <> 'sold';

create table if not exists car_costs (
  id serial primary key,
  car_id int not null references cars,
  kind text not null check (kind in ('purchase','transport','customs','repair','other')),
  amount_cents int not null check (amount_cents > 0),
  note text not null default '',
  added_by int not null references staff,
  added_at timestamptz not null default now()
);
create index if not exists costs_by_car on car_costs (car_id);

create table if not exists test_drives (
  id serial primary key,
  car_id int not null references cars,
  customer_id int not null references customers,
  at timestamptz not null,
  status text not null default 'planned' check (status in ('planned','done','missed')),
  created_by int not null references staff
);

create table if not exists car_sales (
  id serial primary key,
  car_id int not null references cars,
  customer_id int not null references customers,
  price_cents int not null check (price_cents > 0),
  papers text[] not null default '{}',
  status text not null default 'open' check (status in ('open','done','cancelled')),
  sold_by int not null references staff,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index if not exists one_sale_per_car on car_sales (car_id) where status <> 'cancelled';

-- Showroom money goes in the same payments table. A negative amount is a refund.
alter table payments add column if not exists sale_id int references car_sales;
alter table payments drop constraint if exists payments_method_check;
alter table payments add constraint payments_method_check check (method in ('cash','card','bank'));
create index if not exists payments_by_sale on payments (sale_id);

-- ---------- rental offices, invoices and car wash ----------
alter table units add column if not exists vat_percent int not null default 0 check (vat_percent between 0 and 50);
alter table locations add column if not exists invoice_from text not null default '';   -- legal name, address and tax number

create table if not exists tenants (
  id serial primary key,
  unit_id int not null references units,
  name text not null,
  contact text not null default '',
  phone text not null default ''
);
create unique index if not exists tenant_name_once on tenants (unit_id, lower(name));

create table if not exists leases (
  id serial primary key,
  tenant_id int not null references tenants,
  office int not null check (office > 0),
  rent_cents int not null check (rent_cents > 0),
  first_month date not null,                 -- first month that is charged, always the 1st
  ends_on date                               -- null = no end agreed
);

create table if not exists invoice_counters (
  location_id int not null references locations,
  year int not null,
  n int not null,
  primary key (location_id, year)
);
create table if not exists invoices (
  id serial primary key,
  number text not null,
  unit_id int not null references units,     -- the business that earns the money
  tenant_id int not null references tenants,
  kind text not null check (kind in ('rent','wash')),
  lease_id int references leases,
  period date not null,
  issued_on date not null,
  due_on date not null,
  bill_from text not null,
  bill_to text not null,
  net_cents int not null,
  vat_percent int not null,
  total_cents int not null,
  cancelled boolean not null default false
);
-- Counts cancelled invoices too, so a cancelled rent invoice is never made again by itself.
create unique index if not exists rent_once_a_month on invoices (lease_id, period);
create index if not exists invoices_by_tenant on invoices (tenant_id);
create table if not exists invoice_lines (
  id serial primary key,
  invoice_id int not null references invoices,
  text text not null,
  amount_cents int not null
);

create table if not exists wash_types (
  id serial primary key,
  unit_id int not null references units,
  name text not null,
  price_cents int not null check (price_cents > 0),
  fleet_cents int not null check (fleet_cents > 0),      -- price for the rental companies
  active boolean not null default true
);
create table if not exists washes (
  id serial primary key,
  unit_id int not null references units,
  plate text not null,
  type_name text not null,
  price_cents int not null,
  tenant_id int references tenants,          -- set = goes on that company's invoice
  status text not null default 'waiting' check (status in ('waiting','washing','done','cancelled')),
  washer_id int references staff,
  invoice_id int references invoices,
  hold boolean not null default false,       -- its invoice was cancelled: a person decides when to invoice again
  created_at timestamptz not null default now(),
  created_by int not null references staff,
  done_at timestamptz
);
create index if not exists washes_by_status on washes (unit_id, status);
create index if not exists washes_to_invoice on washes (tenant_id) where invoice_id is null;

alter table payments add column if not exists invoice_id int references invoices;
alter table payments add column if not exists wash_id int references washes;
create index if not exists payments_by_invoice on payments (invoice_id);
create index if not exists payments_by_wash on payments (wash_id);

-- ---------- solar and EV charging ----------
-- Energy prices are in thousandths of a euro per kWh, so 0.355 can be stored exactly.
create table if not exists energy_prices (
  unit_id int primary key references units,
  ac_mills int not null check (ac_mills > 0),
  dc_mills int not null check (dc_mills > 0)
);
create table if not exists chargers (
  id serial primary key,
  unit_id int not null references units,
  number int not null,
  kind text not null check (kind in ('AC','DC')),
  kw int not null check (kw > 0),
  active boolean not null default true,
  unique (unit_id, number)
);
create table if not exists charges (
  id serial primary key,
  charger_id int not null references chargers,
  plate text not null,
  price_mills int not null,
  status text not null default 'charging' check (status in ('charging','done','cancelled')),
  started_at timestamptz not null default now(),
  started_by int not null references staff,
  ended_at timestamptz,
  wh int check (wh >= 0),
  amount_cents int check (amount_cents >= 0)
);
create unique index if not exists one_car_per_charger on charges (charger_id) where status = 'charging';
create index if not exists charges_by_charger on charges (charger_id, ended_at);
create table if not exists charger_faults (
  id serial primary key,
  charger_id int not null references chargers,
  note text not null,
  reported_by int not null references staff,
  reported_at timestamptz not null default now(),
  fixed_by int references staff,
  fixed_at timestamptz,
  fix_note text not null default ''
);
create unique index if not exists one_open_fault on charger_faults (charger_id) where fixed_at is null;
create table if not exists energy_days (
  unit_id int not null references units,
  day date not null,
  solar_kwh int not null check (solar_kwh >= 0),
  grid_kwh int not null check (grid_kwh >= 0),
  primary key (unit_id, day)
);
alter table payments add column if not exists charge_id int references charges;
create index if not exists payments_by_charge on payments (charge_id);

-- ---------- tobacco shop ----------
create table if not exists products (
  id serial primary key,
  unit_id int not null references units,
  name text not null,
  category text not null,
  barcode text not null default '',
  price_cents int not null check (price_cents > 0),
  cost_cents int not null default 0 check (cost_cents >= 0),   -- average buying price
  stock int not null default 0 check (stock >= 0),
  low_at int not null default 10,
  adult boolean not null default true,
  active boolean not null default true
);
create unique index if not exists product_name_once on products (unit_id, lower(name)) where active;
create unique index if not exists barcode_once on products (unit_id, barcode) where active and barcode <> '';
-- Every change of stock. Adding up qty always gives products.stock.
create table if not exists stock_moves (
  id bigserial primary key,
  product_id int not null references products,
  qty int not null,
  kind text not null check (kind in ('sale','return','delivery','count')),
  note text not null default '',
  staff_id int not null references staff,
  at timestamptz not null default now()
);
create index if not exists moves_by_product on stock_moves (product_id, id);
create table if not exists deliveries (
  id serial primary key,
  unit_id int not null references units,
  supplier text not null,
  total_cents int not null,
  staff_id int not null references staff,
  at timestamptz not null default now()
);
create table if not exists shop_sales (
  id serial primary key,
  unit_id int not null references units,
  key text not null,
  total_cents int not null,
  method text not null check (method in ('cash','card')),
  cancelled boolean not null default false,
  sold_by int not null references staff,
  sold_at timestamptz not null default now(),
  unique (unit_id, sold_by, key)
);
create index if not exists shop_sales_by_time on shop_sales (unit_id, sold_at);
create table if not exists shop_sale_items (
  id serial primary key,
  sale_id int not null references shop_sales,
  product_id int not null references products,
  name text not null,
  qty int not null check (qty > 0),
  price_cents int not null,
  cost_cents int not null
);
create index if not exists items_by_sale on shop_sale_items (sale_id);
create table if not exists cash_counts (
  id serial primary key,
  unit_id int not null references units,
  staff_id int not null references staff,
  expected_cents int not null,
  counted_cents int not null,
  note text not null default '',
  last_payment int not null,
  at timestamptz not null default now()
);
alter table payments add column if not exists shop_sale_id int references shop_sales;

-- ---------- maintenance ----------
-- Anyone on staff reports a problem; the maintenance team at that location fixes it.
create table if not exists jobs (
  id serial primary key,
  unit_id int not null references units,     -- the maintenance team
  where_unit int references units,           -- the business with the problem
  place text not null default '',
  title text not null,
  kind text not null check (kind in ('mechanic','electric','cleaning','other')),
  urgent boolean not null default false,
  status text not null default 'open' check (status in ('open','doing','done','cancelled')),
  reported_by int not null references staff,
  assigned_to int references staff,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  done_at timestamptz,
  done_note text not null default '',
  cost_cents int not null default 0 check (cost_cents >= 0)   -- parts and outside work
);
create index if not exists jobs_by_status on jobs (unit_id, status);
create unique index if not exists job_reported_once on jobs (reported_by, lower(title)) where status in ('open','doing');

-- ---------- staff transport ----------
-- Where each person is picked up. Personal: only they, the coordinator and their own driver see it.
alter table staff add column if not exists needs_ride boolean not null default false;
alter table staff add column if not exists pickup text not null default '';
alter table staff add column if not exists pickup_lat double precision;
alter table staff add column if not exists pickup_lng double precision;
create table if not exists rides (
  id serial primary key,
  unit_id int not null references units,     -- the transport team
  direction text not null check (direction in ('to_work','to_home')),
  starts_at timestamptz not null,            -- when the driver sets off
  vehicle text not null,
  seats int not null check (seats between 1 and 80),
  driver_id int references staff,
  status text not null default 'planned' check (status in ('planned','driving','done','cancelled')),
  created_by int not null references staff,
  created_at timestamptz not null default now()
);
create index if not exists rides_by_time on rides (unit_id, starts_at);
create table if not exists ride_seats (
  ride_id int not null references rides,
  staff_id int not null references staff,
  position int not null,                     -- pickup order
  pickup_time text not null default '',
  status text not null default 'booked' check (status in ('booked','in','absent')),
  primary key (ride_id, staff_id)
);
create index if not exists seats_by_staff on ride_seats (staff_id);

-- ---------- parking refunds ----------
-- A stay is charged once, but can have refunds: negative payments, with the reason in note.
alter table payments add column if not exists note text not null default '';
alter table payments drop constraint if exists payments_stay_id_key;
create unique index if not exists stay_charged_once on payments (stay_id) where amount_cents >= 0;
create index if not exists payments_by_stay on payments (stay_id);

-- Only these can be negative, for refunds. Keep this last: it covers every column above.
alter table payments drop constraint if exists payments_amount_cents_check;
alter table payments add constraint payments_amount_cents_check
  check (amount_cents >= 0 or sale_id is not null or wash_id is not null or charge_id is not null or shop_sale_id is not null or stay_id is not null);
