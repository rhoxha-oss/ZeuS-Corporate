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
alter table payments drop constraint if exists payments_amount_cents_check;
alter table payments add constraint payments_amount_cents_check check (amount_cents >= 0 or sale_id is not null);
create index if not exists payments_by_sale on payments (sale_id);
