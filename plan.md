# Restaurant Reservation System – Build Plan

## 1. Problem Statement

In most small to mid-sized restaurants:

- Reservations are taken informally over phone calls, WhatsApp messages, or walk-ins and noted in a paper diary or a shared spreadsheet.
- Front-of-house staff react to **immediate demand** rather than planning table capacity across the day or week.
- There is **no simple, shared system** that:
  - Collects all reservations in one place,
  - Shows real-time table availability,
  - Prevents double bookings under concurrent requests.

Operational incentives push staff to:
- Handle the **next ringing phone** rather than check if a slot is truly free,
- Rely on **memory or paper notes** that are not visible to the whole team,

rather than **continuous, accurate tracking** of seated capacity.

As a result:
- The same table gets booked twice (double bookings cause guest friction and staff stress).
- No one has a live view of what is free right now versus what is tentatively held.
- Cancellations and no-shows block slots unnecessarily, reducing revenue on busy nights.

---

## 2. Solution Overview

**Restaurant Reservation System** is a web-based booking and management tool that:

- Lets guests book tables online with **date, time, party size, and contact details**.
- Shows all reservations on a **real-time availability view** that front-of-house staff can use during service.
- Uses an **atomic booking process** and **overlap-aware conflict detection** to:
  - Prevent double bookings even under simultaneous requests.
  - Enforce table capacity and configurable time windows per slot.
- Automatically expires unconfirmed holds so slots are not blocked indefinitely.
- Gives admins a full **management panel** to confirm, modify, cancel, and export reservations.

The system is designed to be:
- Simple enough for **guests** to complete a booking in under a minute.
- Reliable enough for **staff** to trust during a busy service without manual cross-checks.

---

## 3. Target Users

### 3.1 Primary Users

1. **Guests (walk-in and online bookers)**
   - Needs:
     - Fast booking form (name, phone/email, date, time, party size).
     - Immediate confirmation with a booking reference.
     - Ability to modify or cancel without calling the restaurant.

2. **Front-of-house staff**
   - Needs:
     - Live table availability view across all time slots today.
     - Instant notification when a new reservation arrives or a status changes.
     - Ability to confirm a pending booking or mark a table as seated/cleared.

3. **Restaurant admins / managers**
   - Needs:
     - Full reservation list with filters (date, status, party size).
     - Ability to add, modify, or cancel any reservation manually.
     - Table and slot configuration (opening hours, durations, capacity).
     - Exportable daily or weekly reservation sheet for kitchen planning.

### 3.2 Secondary Users

- **Kitchen staff**
  - Use exported covers count to plan prep quantities.
- **Owners**
  - Use occupancy trends and no-show rates to adjust policies (e.g., deposit requirement, slot duration).

---

## 4. Key Features

You MUST implement and expose these clearly in the UI and data model.

1. **Online Booking Form**
   - Guests submit reservations with:
     - Full name,
     - Email and/or phone,
     - Preferred date and time,
     - Party size,
     - Optional special requests (dietary notes, occasion).
   - System shows only **available slots** for the chosen date and party size.
   - On submission: guest receives a confirmation with booking reference and a cancel/modify link.

2. **Real-time Availability View**
   - Web-based **table grid** showing all tables and time slots for a given day:
     - Color-coded by status: free, pending (held), confirmed, seated, done.
     - Auto-updates via WebSocket when any reservation changes.
   - Staff can click any slot to see reservation details or take action.

3. **Atomic Booking Engine**
   - Backend enforces "no overlapping reservations per table" using:
     - A short-lived **slot lock** (Redis or in-memory) as a first gate.
     - A **MongoDB transaction** wrapping the overlap query and insert as one indivisible step.
   - Overlap is checked against exact `startTime` and `endTime` timestamps, not slot strings.
   - If two guests submit simultaneously for the same slot, exactly one succeeds; the other receives a clear "no longer available" message.

4. **Pending Hold and Expiry**
   - New reservations enter `pending` status with a configurable TTL (default: 10 minutes).
   - A background worker sweeps expired pending reservations and flips them to `expired`, freeing the slot.
   - Admin can confirm a pending reservation at any time, which clears the TTL and sets status to `confirmed`.
   - Only `pending` and `confirmed` reservations block availability; `expired` and `cancelled` do not.

5. **Reservation Modification and Cancellation**
   - Guests can modify date/time or cancel using the link in their confirmation email, up to a configurable cutoff (e.g., 2 hours before the booking).
   - Admins can modify or cancel any reservation from the dashboard at any time.
   - Any status change is broadcast immediately to all connected staff clients via WebSocket.

6. **Admin Dashboard**
   - Tabbed view:
     - **Today**: live table grid with real-time updates.
     - **All reservations**: filterable list by date range, status, party size.
     - **Tables**: configure table names, capacities, locations, min/max durations.
     - **Slots**: configure available time windows per day of week.
   - Export: daily reservation sheet as PDF or CSV for kitchen and management use.

---

## 5. User Flow

### 5.1 Booking a Table (Guest, Online)

1. Guest opens the restaurant's booking page.
2. Selects date and party size.
3. System queries available tables and slots for that date and party size, returning only slots with no confirmed or pending overlap.
4. Guest picks a time slot and fills in name, email, phone, and optional notes.
5. Guest submits the form:
   - Frontend POSTs to `/api/reservations`.
   - Backend acquires a slot lock for `(tableId, startTime)`.
   - Backend opens a MongoDB transaction.
   - Overlap query runs inside the transaction; if clean, the reservation is inserted with `status: pending` and an `expiresAt` 10 minutes out.
   - Transaction commits; lock releases.
6. Guest receives:
   - On-screen confirmation with booking reference.
   - Email with reference, date/time, party size, and cancel/modify link.
7. Reservation appears immediately on the staff availability grid.

### 5.2 Confirming a Reservation (Staff)

1. Staff member opens the dashboard on front-of-house device.
2. Sees the pending reservation in the Today grid (amber color).
3. Clicks the slot → reservation detail panel opens.
4. Clicks "Confirm":
   - Status changes to `confirmed`, `expiresAt` is cleared.
   - WebSocket broadcasts the change; all other connected clients update instantly.
5. Guest receives a confirmation email/SMS.

### 5.3 Walk-in or Phone Booking (Staff Adding Manually)

1. Staff member opens dashboard → clicks "New Reservation".
2. Enters guest details, date, time, and party size.
3. System runs the same atomic booking logic as the guest flow.
4. Reservation is created as `confirmed` directly (no pending hold required for staff-created bookings).
5. Appears on the grid immediately.

### 5.4 Guest Modifying or Cancelling

1. Guest clicks the modify/cancel link in their confirmation email.
2. System verifies the booking reference and checks if within the modification cutoff window.
3. For modification:
   - Guest selects a new date/time or updates party size.
   - System runs the same atomic check for the new slot.
   - On success: old slot is freed, new reservation is created as `confirmed`.
4. For cancellation:
   - Status is set to `cancelled`; slot is freed immediately.
   - Guest receives a cancellation confirmation.

### 5.5 Backend Expiry Worker (Automated)

1. On a schedule (every 60 seconds):
   - Worker queries all reservations with `status: pending` and `expiresAt < now`.
2. Updates matched reservations to `status: expired`.
3. Emits a WebSocket event for each expired reservation so the grid updates in real time.
4. Freed slots become available for new bookings immediately.

---

## 6. Technical Approach

### 6.1 Overall Architecture

- **Frontend**:
  - Responsive web app (mobile-first for guests, desktop-optimised for staff dashboard).
  - React.js (Vite) for both guest-facing pages and admin dashboard.
- **Backend API and Logic**:
  - REST API for reservations, tables, and slot configuration.
  - WebSocket server (socket.io) for real-time status broadcasts.
  - Atomic booking engine with transaction and lock logic.
  - Scheduled expiry worker (node-cron or platform job).
- **Database**:
  - MongoDB with replica set (required for multi-document transactions).
  - Mongoose ODM with session support.
- **Lock layer**:
  - Redis for multi-process deployments; in-memory Map for single-process MVP.
- **Auth**:
  - JWT for admin/staff login; guests authenticate via booking reference token in email link.

Deployable on a single cloud instance for MVP (e.g., Render, Railway, or small VM) with a managed MongoDB Atlas cluster.

---

### 6.2 Suggested Tech Stack

**Frontend**
- Framework: React.js (Vite)
- Routing: React Router v6
- UI: Tailwind CSS, focusing on:
  - Clear slot status colors,
  - Large tap targets for staff on tablets,
  - Fast form completion for guests on mobile.
- Real-time: socket.io-client

**Backend**
- Runtime: Node.js with Express
- APIs:
  - `POST /api/reservations` — atomic create
  - `GET /api/reservations` — filtered list (date, status, tableId)
  - `PATCH /api/reservations/:id` — modify or change status
  - `DELETE /api/reservations/:id` — cancel
  - `GET /api/availability` — available slots for a given date and party size
  - `GET/POST/PATCH /api/tables` — table management
  - `GET/POST/PATCH /api/slots` — slot config management
  - `POST /api/auth/login` — admin/staff login
- Scheduled tasks: node-cron for expiry worker

**Database**
- MongoDB Atlas (replica set, required for transactions)
- Collections:

  ```
  reservations
    _id, tableId (ref), guestName, guestEmail, guestPhone,
    partySize, notes,
    startTime (Date UTC), endTime (Date UTC),
    status (enum: pending, confirmed, cancelled, expired),
    expiresAt (Date, null when confirmed),
    createdAt, updatedAt

  tables
    _id, name, capacity, location (enum: indoor, outdoor, bar),
    minDuration (minutes), maxDuration (minutes), isActive

  time_slots
    _id, dayOfWeek (0–6), time (HH:MM), isActive

  users
    _id, email, passwordHash, role (admin, staff), createdAt
  ```

---

### 6.3 Atomic Booking Implementation

- **Lock layer**:
  - Key: `lock:{tableId}:{startTime ISO}`, TTL 5 seconds.
  - Redis: `SET NX PX` for multi-process safety.
  - In-memory Map with setTimeout for single-process MVP.
  - If lock cannot be acquired: return HTTP 409 with "Slot temporarily locked, please retry."

- **Transaction**:
  - Open a MongoDB session via `mongoose.startSession()`.
  - Run `startTransaction()`.
  - Execute overlap query inside session:
    - Find any reservation where `tableId` matches, `status` is `pending` or `confirmed`, `startTime < endTime_new`, and `endTime > startTime_new`.
    - Classic interval overlap: `existing.start < new.end AND existing.end > new.start`.
  - If conflict found: abort transaction, release lock, return HTTP 409.
  - If no conflict: insert reservation inside session, commit, release lock.
  - On any error: abort transaction, release lock, re-throw.

- **Indexes**:
  - `{ tableId: 1, startTime: 1, endTime: 1 }` — supports the overlap range query.
  - `{ status: 1, expiresAt: 1 }` — supports the expiry worker sweep.
  - `{ startTime: 1, status: 1 }` — supports the admin list view by date.
  - `{ guestEmail: 1 }` — supports guest lookup by email.

---

### 6.4 Real-time Availability Implementation

- **Availability query** (`GET /api/availability?date=&partySize=`):
  - Fetch all tables where `capacity >= partySize` and `isActive: true`.
  - Fetch all configured time slots for the day of week.
  - For each (table, slot) combination: check if any `pending` or `confirmed` reservation overlaps with `(slotStart, slotStart + defaultDuration)`.
  - Return only conflict-free (table, slot) pairs.

- **Staff grid**:
  - On page load: fetch full day's reservations via REST.
  - Connect to socket.io; subscribe to `date:{YYYY-MM-DD}` room.
  - On events `reservation:created`, `reservation:updated`, `reservation:expired`: patch local state without full reload.

- **WebSocket rooms**:
  - `date:{YYYY-MM-DD}` — all staff viewing a given day subscribe here.
  - `reservation:{id}` — guest's confirmation page subscribes here for live status updates.
  - Events broadcast after transaction commit only; never before.

---

### 6.5 Expiry Worker

MVP approach:

1. node-cron job runs every 60 seconds.
2. Query: reservations with `status: pending` and `expiresAt` less than `Date.now()`.
3. Bulk update matched records to `status: expired`, clear `expiresAt`.
4. For each expired reservation: emit `reservation:expired` to the `date:{date}` room so the staff grid updates immediately.
5. No transaction required for expiry — it is a one-way status change with no contention.

---

### 6.6 Admin Dashboard Implementation

- **Auth**:
  - Staff/admin login via email + password; server returns a short-lived JWT.
  - Guest modification/cancellation via signed token embedded in confirmation email link (no account needed).

- **Today view**:
  - Table-vs-timeslot grid. Each cell shows reservation status color and guest name on confirmed slots.
  - Click any cell to open a detail drawer: guest info, party size, notes, and action buttons (confirm, cancel, seat, clear).

- **All reservations view**:
  - Paginated list with filters: date range, status, table, party size.
  - Inline status change without leaving the list.

- **Export**:
  - `GET /api/reservations/export?date=` returns a PDF or CSV of all confirmed reservations for a given day, including covers count per hour, for kitchen planning.

- **Table and slot config**:
  - Admins can add/deactivate tables and toggle time slots per day of week without a code deploy.

---

## 7. Success Metrics

To evaluate if the **Restaurant Reservation System** is working, track:

### 7.1 Usage Metrics

- **Number of reservations created** per week:
  - Total and split by channel (online guest vs staff-added).
- **Active booking days**:
  - Days with at least one confirmed reservation.
- **Occupancy rate**:
  - Confirmed covers as a percentage of total available covers per service.

### 7.2 Reliability and Data Quality

- % of reservations that complete the full lifecycle (pending → confirmed → seated → done) without manual intervention.
- Double-booking incidents per month (target: zero after atomic engine is live).
- % of pending holds that expire without being confirmed (proxy for drop-off in guest booking flow).

### 7.3 Concurrency and Performance

- Number of HTTP 409 conflict responses served per day (measures real contention at peak times).
- Lock acquisition failure rate (measures Redis/in-memory lock saturation under load).
- Average time from reservation POST to WebSocket broadcast reaching connected clients.

### 7.4 Operational Impact

- Reduction in phone bookings after online form goes live (measures adoption).
- Number of no-shows per month; target reduction after confirmation email flow is active.
- Staff-reported double-booking incidents: track week-over-week from launch.
- Number of exported covers sheets generated per week (proxy for kitchen planning adoption).

### 7.5 Guest Satisfaction (Qualitative, Simple)

- Follow-up email survey with two questions:
  - "How easy was it to make your reservation? (1–5)"
  - "Did you receive a confirmation promptly? (yes/no)"

A prototype is considered successful if, within a pilot period (e.g., first 4–8 weeks of live use):

- At least **50 reservations** are created through the online form,
- **Zero double-booking incidents** are recorded after the atomic engine is deployed,
- Staff confirm that the live grid **replaces the paper diary** for at least one full service week,
- Guest confirmation emails achieve a **delivery and open rate above 80%**,
- At least **one exported covers sheet** is used in a pre-service kitchen briefing.

---