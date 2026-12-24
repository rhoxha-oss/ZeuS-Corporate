# ZeuS-Corporate

One phone-friendly app and one PostgreSQL database for all businesses. Working now: staff, roles, login, and parking at the airport location.

## Run it

Needs Node 20+ and PostgreSQL.

```bash
npm install
createdb business_app
export DATABASE_URL=postgres://localhost/business_app
OWNER_NAME="..." OWNER_PHONE="+355..." OWNER_PASSWORD="..." npm run setup
npm start
```

`npm run setup` is safe to run again after changing `db/structure.js` (businesses, roles, permissions).
In production, serve over HTTPS and set `NODE_ENV=production`; logins use secure cookies there. Back up the database daily.

## Test

`TEST_DATABASE_URL` must name a database containing "test". It is wiped on every run.

```bash
TEST_DATABASE_URL=postgres://localhost/business_app_test npm test
```

`npm run preview` builds `preview/`, the same screens with sample data and no server.

## Where things are

- `db/schema.sql`: tables. `db/structure.js`: businesses, staff roles, starting prices
- `app.js`: server and permission checks
- `public/`: phone screens. `public/rules.js`: price rules used by both sides

## Known limits

- One car park. A second location with parking needs a location picker.
- Payments are recorded, not processed. No official (fiscal) invoices yet.
- Starting capacity (120) and prices are placeholders; change them under More.
