# Attendance Management System

Real-time lecture attendance tracking with device-based check-in. Uses RFID/NFC
device code authentication to verify students are present on campus.

## Modules (M1-M8)

- **M1** – Auth & roles (admin, lecturer, student) with JWT + refresh tokens
- **M2** – Device & room management (RFID device ↔ room binding, `DEVICE_TOKEN`)
- **M3** – Courses, enrollment, session creation & activation
- **M4** – Real-time attendance: live session polling, campus detection (device token),
  presence window with automatic absence marking
- **M5** – Attendance records: check-in timestamp + status (present / late / absent)
- **M6** – Full history & per-course percentages
- **M7** – Reports for admin (per-lecturer, per-course, per-date, exports)
- **M8** – Dashboard UI (React + Tailwind v4) and Docker deployment

## Tech Stack

| Layer    | Stack                                             |
| -------- | ------------------------------------------------- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router 7 |
| Backend  | Node.js, Express, JWT                             |
| Database | MongoDB (native driver)                           |

## Prerequisites

- Node.js 20+
- MongoDB (local, or use Docker: `docker compose up -d mongodb`)

## Quick Start (development)

### 1. Backend

```bash
cd backend
npm install
npm run seed            # optional sample admin/lecturer/students
npm run dev             # API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # dev server, usually http://localhost:5173
```

### 3. Production (Docker)

```bash
cp .env.example .env        # edit secrets
docker compose up -d --build
# Frontend:  http://localhost:3000
# API:       http://localhost:5000
```

## Default seed accounts

All seeded users use password `password123`.

| Role     | Email                 |
| -------- | --------------------- |
| Admin    | admin@yibs.edu.cm     |
| Lecturer | lecturer1@yibs.edu.cm |
| Student  | student1@yibs.edu.cm  |

## Environment Variables

| Variable            | Description                                             |
| ------------------- | ------------------------------------------------------- |
| `PORT`              | API port (default 5000)                                 |
| `MONGODB_URI`       | MongoDB connection string                               |
| `JWT_SECRET`        | Secret for signing tokens                               |
| `ALLOWED_IP_RANGE`  | Campus Wi-Fi IP range, comma-separated CIDRs             |
| `CLIENT_ORIGIN`     | Frontend origin(s) allowed by CORS, comma-separated      |

## Deployed Features

- JWT auth with refresh rotation; `Authorization: Bearer <access>`
- RBAC guards on every route
- Device check-in flow: `POST /api/devices/checkin` returns a short-lived `DEVICE_TOKEN`; the room endpoint is `POST /api/rooms/checkin` (see `backend/src/routes/sessions.js` for room/device logic)
- `POST /api/sessions/:id/activate` opens a session's presence window; students on campus mark present via `POST /api/attendance/mark`
- Auto-absence: when a session ends, unmarked students are marked absent
- Reports: `GET /api/reports/*` return JSON, CSV, or Excel (xlsx via query `?format=`)
