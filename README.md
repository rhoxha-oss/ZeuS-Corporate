# ZeuS-Corporate

One phone-friendly app and one PostgreSQL database for all businesses. Working now at the airport location: staff, roles, login, parking, the car showroom, rental offices with invoices, the car wash, solar and EV charging, the tobacco shop, maintenance jobs that any staff member can report, and staff transport between home and work. The CEO can add more locations in the app, each with its own businesses, and switch between them.

## Run it

Needs Node 22 and PostgreSQL.

```bash
npm install
createdb business_app
export DATABASE_URL=postgres://localhost/business_app
OWNER_NAME="..." OWNER_PHONE="+355..." OWNER_PASSWORD="..." npm run setup
npm start
```

`npm run setup` is safe to run again after changing `db/structure.js` (businesses, roles, permissions).
In production, serve over HTTPS and set `NODE_ENV=production`; logins use secure cookies there. Back up the database daily.

## Put it online

`render.yaml` describes the hosting on Render: the app, a private PostgreSQL database in Frankfurt, and HTTPS. In Render choose New > Blueprint and pick this repository. It asks for the CEO's name, phone and first password. After the first login, change the password in the app and delete `OWNER_PASSWORD` in Render.

Pushes to `main` go live by themselves once the tests pass on GitHub.

## Test

`TEST_DATABASE_URL` must name a database containing "test". It is wiped on every run.

```bash
TEST_DATABASE_URL=postgres://localhost/business_app_test npm test
```

`npm run preview` builds `preview/`, the same screens with sample data and no server.

## Where things are

- `db/schema.sql`: tables. `db/structure.js`: businesses, staff roles, starting prices
- `app.js`: server, permission checks, parking, money and staff. `showroom.js`, `offices.js`, `wash.js`, `energy.js`, `shop.js`, `maintenance.js`, `transport.js`: one file per business
- `invoicing.js`: makes rent invoices on the 1st (due on the 5th) and each company's wash invoice when the month is over. `server.js` runs it every hour
- `public/i18n.js`: Albanian and Italian. Each person picks a language on the login page or under More. Every new text needs a line here; the tests check it.
- `public/`: phone screens. `public/rules.js`: price rules used by both sides

## Known limits

- One car park and one showroom. A second one needs a location picker.
- No car photos, trade-ins or instalment plans yet.
- Payments are recorded, not processed. No official (fiscal) invoices yet.
- Starting parking capacity (120), parking prices and wash prices are placeholders; change them in the app.
- Chargers are not connected: staff start, stop and enter kWh by hand. Charger types, powers and prices are placeholders.
- The shop starts with no products. Sales are recorded, not sent to a fiscal cash register.
- VAT starts at 0%. Invoices are ordinary invoices, not registered with a tax authority.
