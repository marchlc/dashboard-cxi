# Service Control Tower

A control tower for the service department of a car dealership. It follows every
repair order from check-in to delivery — service type, assigned technician,
promised vs. actual time — and shares that status with the customer through a
portal where they can pay online and request a ride.

This is a **commercial pilot**: the repair orders are sample data and the
connectors (DMS, payments, mobility, parts) are simulated behind a connector
layer, so each one can be pointed at the real system a dealership already runs
(Tekion, CDK, Reynolds & Reynolds, a payment processor, Uber for Business).

## Install it yourself

No technician, no config files, no support ticket. The first time the app is
opened it walks a service manager through setup:

```bash
npm install
npm run build
npm run start
```

Open `http://localhost:3000` and the app sends you to the setup wizard:

1. **Your dealership** — name and city, shown to customers tracking a service.
2. **Your account** — the manager login for the control tower.
3. **Connect systems** — pick your DMS, payment processor and ride partner, or
   skip and connect them later from Integrations.

Setup writes `.data/install.json` (owner-only permissions) and closes itself.
From then on, everything is managed inside the app from **Integrations** —
connect, disconnect, swap providers, rename the store.

To start over on a test install, delete the `.data` folder and reload.

## Where things are

- **`/`** — overview page for the product (public).
- **`/setup`** — the first-run installer; unreachable once setup is done.
- **`/login`** — staff sign in.
- **`/tower`** — the control tower (staff): shop KPIs, a stage filter, the
  repair-order table, and a detail panel to move stages, assign a technician and
  collect payment.
- **`/integrations`** — self-service connectors and dealership details (staff).
- **`/portal`** and **`/portal/[order]`** — the customer portal: look up an order
  with the RO number plus the last 4 digits of the phone on file, follow the
  service timeline, pay online and request a ride.

## Security

Repair-order data — the dealership's and the customer's — only reaches whoever
is authorized to see it, on the server as well as in the browser:

- **Nothing sensitive lives in the client.** Repair orders stay on the server
  (`src/server/db.ts`); the browser only receives what the current screen shows.
- **The control tower requires a login.** An HMAC-signed session in an
  `httpOnly` cookie, checked both in `proxy.ts` (an early redirect, for UX) and
  inside every Server Action and DAL function that touches data — protection
  never depends on a single checkpoint.
- **The portal requires order number + phone.** Without both, `/portal/[order]`
  reveals nothing — including for a second order while another one is already
  verified (a portal session is signed and bound to one order number, expiring
  after 45 minutes). What the customer's screen receives is a trimmed DTO
  (`CustomerOrderView`): no full VIN, no internal DMS ids, no other customers.
- **Every mutation is a Server Action** (`src/server/actions.ts`), never an open
  API route — which brings method checking (`POST` only) and Next.js's
  `Origin`/`Host` comparison (CSRF protection) for free.
- **Input validation with `zod`** at every server boundary
  (`src/server/validation.ts`).
- **Rate limiting** (`src/server/rate-limit.ts`) on sign in and portal lookups.
- **Security headers**: a strict CSP with a per-request nonce (generated in
  `src/proxy.ts`), plus `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy` and HSTS (`next.config.ts`).
- **Passwords hashed with `scrypt`** and salt, compared in constant time
  (`src/server/crypto.ts`).
- **No usable credentials on disk.** Because connectors are simulated in this
  pilot, only the last 4 characters of any API key you enter are stored.

This is not a substitute for a full security audit before a pilot with real
customer data, but it closes the obvious leaks: a visitor reading the whole
database from DevTools, or opening someone else's repair order by editing the
URL.

### Optional environment variables

The app needs none of these — the setup wizard covers everything. They exist for
hosted demos and multi-instance deployments:

| Variable | Purpose |
| --- | --- |
| `AUTH_SECRET` | Session signing key. Set it when running several instances so sessions survive across them. Otherwise the key generated at setup is used. |
| `AUTH_EMAIL` / `AUTH_PASSWORD` | Skip the wizard and boot with a fixed staff account (handy for a shared demo). When set, in-app settings become read-only. |
| `DEALERSHIP_NAME` / `DEALERSHIP_LOCATION` | Store details for that env-configured mode. |
| `WORKSHOP_DATA_DIR` | Where `install.json` is written. Defaults to `.data` in the project folder. |

> On a serverless host with an ephemeral filesystem, point `WORKSHOP_DATA_DIR`
> at persistent storage or use the environment-variable mode above — otherwise
> the install is lost when the instance recycles.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS. No client-side global state:
pages load data through Server Components and every mutation goes through a
Server Action with its own authorization check.

## Development

```bash
npm run dev     # http://localhost:3000
npm run lint
npm run build
```
