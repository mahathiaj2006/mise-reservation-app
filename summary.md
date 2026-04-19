# Restaurant Reservation System — Summary

## What It Is

A full-stack web application that replaces paper diaries and spreadsheets for small/mid-sized restaurant reservations. Guests book online; staff manage bookings on a live dashboard. The system prevents double bookings through atomic transactions and real-time WebSocket updates keep all connected clients in sync.

---

## Architecture

```
Guest / Staff Browser
        │
        ▼
  React (Vite) SPA          ← frontend/
        │  REST + WebSocket
        ▼
  Express API Server         ← backend/src/
        │
   ┌────┴────┐
MongoDB    socket.io
(Atlas)    rooms/events
```

**Frontend**: React 19 + Vite, Tailwind CSS v4, React Router v7, socket.io-client  
**Backend**: Node.js + Express, socket.io, Mongoose, node-cron  
**Database**: MongoDB Atlas (replica set — required for multi-document transactions)  
**Package manager**: pnpm

---

## Project Structure

```
mise/
├── plan.md
├── summary.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── index.js                  # HTTP server + socket init + expiry worker start
│       ├── app.js                    # Express app, CORS, routes
│       ├── socket.js                 # socket.io server, room management
│       ├── config/db.js              # Mongoose connection
│       ├── models/
│       │   ├── Reservation.js
│       │   ├── Table.js
│       │   ├── TimeSlot.js
│       │   └── User.js
│       ├── lib/
│       │   ├── lock.js               # In-memory slot lock (Redis-replaceable)
│       │   └── bookingEngine.js      # Atomic booking: lock + MongoDB transaction
│       ├── middleware/auth.js         # JWT verify, requireRole
│       ├── routes/
│       │   ├── auth.js               # POST /api/auth/login
│       │   ├── reservations.js       # CRUD + CSV export
│       │   ├── availability.js       # GET /api/availability
│       │   ├── tables.js
│       │   └── slots.js
│       └── workers/expiryWorker.js   # node-cron: expire pending holds
└── frontend/
    ├── .env.example
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx                   # Routes
        ├── index.css                 # Tailwind import
        ├── lib/
        │   ├── api.js                # Fetch wrapper (auto-attaches JWT)
        │   └── socket.js             # socket.io singleton
        ├── context/AuthContext.jsx   # Login/logout, JWT in localStorage
        ├── pages/
        │   ├── BookingPage.jsx       # Guest: availability picker + booking form
        │   ├── ConfirmationPage.jsx  # Guest: booking reference + live status
        │   ├── GuestManagePage.jsx   # Guest: cancel via /manage?id=
        │   ├── LoginPage.jsx
        │   └── dashboard/
        │       ├── DashboardLayout.jsx   # Nav + outlet
        │       ├── TodayView.jsx         # Real-time table grid
        │       ├── AllReservations.jsx   # Filtered list + inline actions + CSV export
        │       ├── TablesConfig.jsx      # Add/edit/toggle tables
        │       └── SlotsConfig.jsx       # Add/toggle/delete time slots per day
        └── components/
            ├── ReservationDrawer.jsx     # Slide-in detail + status actions
            └── NewReservationModal.jsx   # Staff walk-in / phone booking
```

---

## Data Models

### Reservation
| Field | Type | Notes |
|---|---|---|
| tableId | ObjectId → Table | |
| guestName, guestEmail, guestPhone | String | |
| partySize | Number | |
| notes | String | optional |
| startTime, endTime | Date (UTC) | exact timestamps |
| status | enum | `pending` `confirmed` `seated` `done` `cancelled` `expired` |
| expiresAt | Date | null when confirmed |

Indexes: `{tableId,startTime,endTime}`, `{status,expiresAt}`, `{startTime,status}`, `{guestEmail}`

### Table
`name`, `capacity`, `location` (indoor/outdoor/bar), `minDuration`, `maxDuration` (minutes), `isActive`

### TimeSlot
`dayOfWeek` (0–6), `time` (HH:MM), `isActive`

### User
`email`, `passwordHash`, `role` (admin/staff)

---

## API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | — | Returns JWT |
| GET | `/api/availability` | — | Available (table, slot) pairs for date + partySize |
| POST | `/api/reservations` | optional JWT | Atomic create; staff JWT → confirmed, guest → pending |
| GET | `/api/reservations` | staff/admin | Filtered + paginated list |
| GET | `/api/reservations/export` | staff/admin | CSV download for a date |
| GET | `/api/reservations/:id` | — | Single reservation |
| PATCH | `/api/reservations/:id` | JWT | Update status / fields |
| DELETE | `/api/reservations/:id` | JWT | Cancel |
| GET/POST/PATCH/DELETE | `/api/tables` | admin | Table management |
| GET/POST/PATCH/DELETE | `/api/slots` | admin | Time slot management |

---

## How the Atomic Booking Works

1. **Lock** — `acquireLock(tableId, startTime)` sets an in-memory key with a 5-second TTL. If the key already exists, returns HTTP 409 immediately ("Slot temporarily locked, please retry").
2. **Transaction** — Opens a Mongoose session, starts a MongoDB transaction.
3. **Overlap query** — Inside the transaction, finds any `pending` or `confirmed` reservation on the same table where `existing.startTime < new.endTime AND existing.endTime > new.startTime`.
4. **Conflict** — Aborts transaction, releases lock, returns HTTP 409 ("Slot no longer available").
5. **No conflict** — Inserts reservation inside the session, commits, releases lock.

This guarantees exactly one booking wins under simultaneous requests.

> For multi-process deployments, replace the in-memory Map in `lock.js` with Redis `SET NX PX`.

---

## Real-time Updates (WebSocket)

socket.io rooms:
- `date:YYYY-MM-DD` — staff clients join when viewing a day's grid
- `reservation:{id}` — guest confirmation page joins to watch its own status

Events emitted after every state change:
- `reservation:created` — new booking
- `reservation:updated` — status/field change
- `reservation:expired` — expiry worker fired

The staff grid patches local React state on each event without a full reload.

---

## Pending Hold & Expiry

- New guest bookings enter `pending` status with `expiresAt = now + 10 minutes` (configurable via `PENDING_TTL_MINUTES`).
- A `node-cron` job runs every 60 seconds, bulk-updates expired pending records to `expired`, and emits `reservation:expired` to the relevant date room.
- Only `pending` and `confirmed` reservations block availability.

---

## Auth

- **Staff/admin**: email + password → JWT (default 8h). Sent as `Authorization: Bearer <token>` on every request.
- **Guest**: no account needed. Confirmation and manage pages use the reservation `_id` in the URL. Production hardening: sign the manage link with `GUEST_TOKEN_SECRET` and verify on the backend before allowing cancellation.

---

## Running Locally

### Prerequisites
- Node.js ≥ 18
- pnpm
- MongoDB with replica set (MongoDB Atlas free tier, or `mongod --replSet rs0` locally)

### Backend
```bash
cd backend
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, GUEST_TOKEN_SECRET
pnpm install
pnpm dev               # nodemon, port 5000
```

### Frontend
```bash
cd frontend
cp .env.example .env
pnpm install           # already done
pnpm dev               # Vite, port 5173
```

Vite proxies `/api` and `/socket.io` to `localhost:5000`, so no CORS issues in development.

---

## Environment Variables

### Backend (`.env`)
| Variable | Default | Description |
|---|---|---|
| PORT | 5000 | |
| MONGODB_URI | — | Must include `?replicaSet=rs0` or Atlas URI |
| JWT_SECRET | — | Sign staff/admin tokens |
| JWT_EXPIRES_IN | 8h | |
| GUEST_TOKEN_SECRET | — | Sign guest manage links |
| PENDING_TTL_MINUTES | 10 | Hold duration before auto-expiry |
| MODIFICATION_CUTOFF_HOURS | 2 | Hours before booking guests can still cancel |
| CLIENT_URL | http://localhost:5173 | CORS origin |

### Frontend (`.env`)
| Variable | Default | Description |
|---|---|---|
| VITE_API_URL | http://localhost:5000 | Used if not proxying |
