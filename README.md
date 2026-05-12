# FoodBear

Admin web app for a fictional food-courier company.
Built as a school project to the specification of an Angular + Express full-stack assignment.

The customer-facing ordering UI is intentionally not part of this project — only the admin side.

## Tech stack

- **Backend**: Node.js + TypeScript, Express.js, TypeORM, SQLite (`better-sqlite3`), JWT auth (`bcryptjs` + `jsonwebtoken`), input validation with `zod`.
- **Frontend**: Angular 21 (standalone components, signals), Angular Material, reactive forms.

## Features

- Manage **partner restaurants** (name, address, tax number, phone).
- Manage **foods**: every food belongs to one partner and has a name, photo URL, and price.
- Manage **couriers**: name, capacity (how many orders they can carry at once), busy flag.
- Manage **orders**: customer name & address, time, list of items. Each line item snapshots the food's price so revenue stays correct even if prices change later.
- **Create orders** through a dedicated admin form (for testing/validation).
- **Assign pending orders to free couriers** with one button click. Distribution is round-robin (1st order → 1st free courier, 2nd → 2nd, etc.) and respects each courier's capacity. Any orders that cannot be assigned are reported back with a warning.
- **Per-courier view** showing currently assigned orders, with a "Mark delivered" button.
- **Daily statistics** for any chosen date: number of delivered orders and total revenue.
- **User accounts** (grade 5 requirement):
  - Anonymous visitors can browse (all `GET` endpoints).
  - Anyone can register; registration / login return a JWT.
  - Once logged in, all write actions (create / update / delete / assign / complete) become available.

## Repository layout

```
food-bear/
├── backend/        Express + TypeORM API
├── frontend/       Angular 21 + Material SPA
└── README.md
```

## Prerequisites

- Node.js ≥ 20
- npm ≥ 10

## Backend setup

```bash
cd backend
npm install
cp .env.example .env       # adjust JWT_SECRET if you want
npm run seed               # creates foodbear.sqlite with demo data
npm run dev                # starts http://localhost:3000
```

`npm run seed` creates a few demo partners, foods, and couriers (Alice/Bob/Charlie/Dora). It is a no-op on a database that already has data.

The API is served under `/api`:

| Method | Path                              | Auth     | Description                                      |
| ------ | --------------------------------- | -------- | ------------------------------------------------ |
| GET    | `/api/health`                     | public   | Health check                                     |
| POST   | `/api/auth/register`              | public   | Create user; returns `{ token, user }`           |
| POST   | `/api/auth/login`                 | public   | Returns `{ token, user }`                        |
| GET    | `/api/partners` (`+ /:id`)        | public   | List / read partners                             |
| POST/PUT/DELETE | `/api/partners(...)`     | required | Manage partners                                  |
| GET    | `/api/foods?partnerId=`           | public   | List / read foods (filter optional)              |
| POST/PUT/DELETE | `/api/foods(...)`        | required | Manage foods                                     |
| GET    | `/api/couriers` (`+ /:id` `/:id/orders`) | public | List couriers and their orders            |
| POST/PUT/PATCH/DELETE | `/api/couriers(...)` | required | Manage couriers, toggle busy             |
| GET    | `/api/orders?status=&courierId=`  | public   | List / filter orders                             |
| GET    | `/api/orders/:id`                 | public   | Read one order                                   |
| POST   | `/api/orders`                     | required | Create order with line items                     |
| POST   | `/api/orders/assign`              | required | Round-robin assignment to free couriers          |
| PATCH  | `/api/orders/:id/complete`        | required | Mark order delivered, free up courier if last    |
| DELETE | `/api/orders/:id`                 | required | Delete order                                     |
| GET    | `/api/orders/stats/daily?date=YYYY-MM-DD` | public | Delivered count and revenue for the day  |

## Frontend setup

```bash
cd frontend
npm install
npm start          # ng serve on http://localhost:4200, proxies /api to :3000
```

The frontend is configured with `proxy.conf.json` so the Angular dev server forwards `/api/*` requests to the backend at `http://localhost:3000`.

### Pages

- `/partners` — partner list, create / edit / delete.
- `/foods` — card grid of foods with photos, create / edit / delete.
- `/couriers` — courier list (name, capacity, status), create / edit / delete.
- `/couriers/:id/orders` — currently assigned orders for the courier, with a "Mark delivered" button per order.
- `/orders` — list of all orders, filterable by status, with quick actions.
- `/orders/new` — create-order form (pick partner → foods → add to basket → submit).
- `/orders/assign` — "Assign pending orders" button; shows assignment results and a clearly visible warning if some orders could not be placed.
- `/stats` — daily delivered count and revenue for a chosen date.
- `/login`, `/register` — user auth.

When you are not logged in, all read pages still work, but the write/assign/complete buttons are disabled and tooltipped with "Login required".

## Running both at once

Use two terminals:

```bash
# terminal 1
cd backend && npm run dev

# terminal 2
cd frontend && npm start
```

Then open <http://localhost:4200>.

## Resetting the database

Delete `backend/foodbear.sqlite` and run `npm run seed` again.

## Notes

- Food photos are stored as URLs in the `Food.photoUrl` column. A future iteration can add a real file upload endpoint without changing the schema (just point the field at a local route like `/uploads/...`).
- The JWT secret defaults to a development value; set `JWT_SECRET` in `.env` for anything beyond local development.
- TypeORM is in `synchronize: true` mode for ease of demo; switch to migrations for production.
