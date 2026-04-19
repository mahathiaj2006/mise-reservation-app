# Mise

Restaurant reservation system. Guests book tables online; staff manage them on a live dashboard. Prevents double bookings via atomic transactions and keeps all clients in sync with WebSockets.

---

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Vite, Tailwind CSS v4, React Router v7, socket.io-client |
| Backend | Node.js, Express, socket.io, Mongoose, node-cron |
| Database | MongoDB Atlas (replica set required for transactions) |
| Auth | JWT (staff/admin), booking reference (guests) |
| Package manager | pnpm |

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- pnpm
- MongoDB with replica set — [MongoDB Atlas free tier](https://www.mongodb.com/atlas) or run locally:
  ```bash
  mongod --replSet rs0
  # then in mongosh:
  rs.initiate()
  ```

### 1. Backend

```bash
cd backend
cp .env.example .env   # fill in values (see below)
pnpm install
pnpm dev               # starts on port 5000
```

### 2. Seed the database

Run once after the backend is connected to MongoDB:

```bash
node backend/src/seed.js
```

This creates:
- 9 tables (indoor, outdoor, bar)
- 84 time slots (lunch + dinner, all 7 days)
- Default credentials:
  - **Admin** — `admin@restaurant.com` / `admin1234`
  - **Staff** — `staff@restaurant.com` / `staff1234`

> Change these passwords after first login via the Staff tab in the dashboard.

### 3. Frontend

```bash
cd frontend
pnpm install
pnpm dev               # starts on port 5173
```

Vite proxies `/api` and `/socket.io` to `localhost:5000` automatically — no CORS config needed in development.

---

## Environment Variables

### `backend/.env`

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/restaurant?replicaSet=rs0
JWT_SECRET=change_me_in_production
JWT_EXPIRES_IN=8h
GUEST_TOKEN_SECRET=change_me_guest_secret
PENDING_TTL_MINUTES=10
MODIFICATION_CUTOFF_HOURS=2
CLIENT_URL=http://localhost:5173
```

### `frontend/.env`

```env
VITE_API_URL=http://localhost:5000
```

---

## Features

**Guest booking**
- Pick date, party size, and available time slot
- Fill in name, email, phone, and optional notes
- Instant confirmation page with booking reference and live status updates
- Cancel or view booking via `/manage?id=<ref>`

**Staff dashboard** (`/dashboard`)
- Real-time table grid — color-coded by status, updates live via WebSocket
- Click any cell to see full guest details and take action (confirm, seat, done, cancel)
- Add walk-in or phone bookings directly from the grid
- All Reservations view with filters (date, status, party size) and CSV export

**Admin dashboard** (additional tabs)
- Tables — add, edit, toggle active/inactive
- Slots — configure available time windows per day of week
- Staff — create and remove staff/admin accounts

**Booking engine**
- In-memory slot lock (5s TTL) prevents race conditions
- MongoDB transaction wraps overlap check + insert atomically
- Pending holds auto-expire after 10 minutes via a background cron job

---

## API Reference

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | — | Returns JWT |
| GET | `/api/auth/me` | JWT | Current user |
| POST | `/api/auth/register` | admin | Create staff account |
| GET | `/api/auth/users` | admin | List all users |
| DELETE | `/api/auth/users/:id` | admin | Remove user |
| GET | `/api/availability` | — | Available slots for date + partySize |
| POST | `/api/reservations` | optional JWT | Create reservation |
| GET | `/api/reservations` | staff/admin | Filtered + paginated list |
| GET | `/api/reservations/export` | staff/admin | CSV download |
| GET | `/api/reservations/:id` | — | Single reservation |
| PATCH | `/api/reservations/:id` | JWT | Update status or fields |
| DELETE | `/api/reservations/:id` | JWT | Cancel |
| GET/POST/PATCH/DELETE | `/api/tables` | admin | Table management |
| GET/POST/PATCH/DELETE | `/api/slots` | admin | Slot management |

---

## Project Structure

```
mise/
├── backend/
│   ├── .env.example
│   └── src/
│       ├── index.js              # Entry point
│       ├── app.js                # Express setup
│       ├── socket.js             # socket.io server
│       ├── seed.js               # Database seeder
│       ├── config/db.js
│       ├── models/               # Reservation, Table, TimeSlot, User
│       ├── lib/
│       │   ├── lock.js           # Slot lock (in-memory / Redis-ready)
│       │   └── bookingEngine.js  # Atomic booking logic
│       ├── middleware/auth.js
│       ├── routes/               # auth, reservations, availability, tables, slots
│       └── workers/expiryWorker.js
└── frontend/
    ├── .env.example
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── lib/                  # api.js, socket.js
        ├── context/AuthContext.jsx
        ├── pages/
        │   ├── BookingPage.jsx
        │   ├── ConfirmationPage.jsx
        │   ├── GuestManagePage.jsx
        │   ├── LoginPage.jsx
        │   └── dashboard/        # DashboardLayout, TodayView, AllReservations,
        │                         # TablesConfig, SlotsConfig, StaffConfig
        └── components/
            ├── ReservationDrawer.jsx
            └── NewReservationModal.jsx
```

---

## Production Deployment

**Option 1 — Single server (simplest)**

Build the frontend and serve it from Express:

```bash
cd frontend && pnpm build
```

Add to `backend/src/app.js`:

```js
const path = require('path');
app.use(express.static(path.join(__dirname, '../../frontend/dist')));
app.get('*', (req, res) =>
  res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'))
);
```

Then deploy the `backend/` folder to any Node.js host (Render, Railway, Fly.io, etc.).

**Option 2 — Separate deployments**

Deploy frontend to Vercel/Netlify, backend to Render/Railway. Set:
- `VITE_API_URL` in the frontend to the backend's public URL
- `CLIENT_URL` in the backend to the frontend's public URL

Update `frontend/src/lib/api.js` to use `import.meta.env.VITE_API_URL` as the base URL instead of `/api`.

---

## Scaling Notes

- Replace the in-memory lock in `backend/src/lib/lock.js` with Redis (`SET NX PX`) for multi-process deployments
- MongoDB Atlas M10+ is recommended for production (dedicated replica set, no cold starts)
- socket.io can be scaled with `@socket.io/redis-adapter` if running multiple backend instances
