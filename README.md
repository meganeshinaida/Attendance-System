# Attendance Management System

Wi-Fi-restricted classroom attendance tracking with dynamic QR verification.
Lecturers start live sessions and display rotating QR codes; students check in
from the campus network and are verified in real time.

**Case Study:** Yaoundé International Business School (YIBS)
**Version:** 2.1 — August 2026

## Modules

- **M1** — Auth & roles (admin, lecturer, student) with JWT
- **M2** — User & course management, enrollment
- **M3** — Session creation, dynamic QR token generation & refresh
- **M4** — Live attendance: real-time roster, auto-mark (present / late / absent)
- **M5** — IP-based campus enforcement (configurable allowed IP range)
- **M6** — Attendance records with timestamps and audit trail
- **M7** — History & per-course percentage reports
- **M8** — Dashboard UI (React + Tailwind v4) and Docker deployment

## Tech Stack

| Layer    | Stack                                              |
| -------- | -------------------------------------------------- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router 7 |
| Backend  | Node.js, Express, JWT, bcrypt                      |
| Database | MongoDB (Atlas or local)                           |

## Prerequisites

- Node.js 20+
- MongoDB (local, Atlas, or Docker: `docker compose up -d mongodb`)

## Quick Start

### 1. Backend

```bash
cd backend
npm install
npm run seed          # seed admin / lecturer / student accounts
npm run dev           # API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev           # http://localhost:5173
```

### 3. Production (Docker)

```bash
cp .env.example .env  # edit secrets
docker compose up -d --build
# Frontend → http://localhost:3000
# API      → http://localhost:5000
```

## Test Credentials

All seeded accounts use password **`password123`**.

| Role     | ID / Email                | Login As        |
| -------- | ------------------------- | --------------- |
| Admin    | admin@yibs.test           | Staff           |
| Lecturer | lecturer1@yibs.test       | Staff           |
| Student  | student1@yibs.test        | Student         |

> **Student login:** select "Student" → enter matriculation number
> (`student1@yibs.test` or the `studentIdOrStaffId` value such as `FE21A001`).
>
> **Staff login:** select "Lecturer / Staff" → enter staff ID or email
> (`admin@yibs.test`, `lecturer1@yibs.test`, etc.).

## Environment Variables

| Variable           | Description                                        |
| ------------------ | -------------------------------------------------- |
| `PORT`             | API port (default 5000)                            |
| `MONGODB_URI`      | MongoDB connection string                          |
| `JWT_SECRET`       | Secret for signing JWT tokens                      |
| `ALLOWED_IP_RANGE` | Campus Wi-Fi CIDR for on-campus enforcement        |
| `CLIENT_ORIGIN`    | Frontend origin(s) for CORS, comma-separated       |

## API Endpoints (key)

| Method | Path                     | Auth      | Description                        |
| ------ | ------------------------ | --------- | ---------------------------------- |
| POST   | `/api/auth/register`     | Public    | Self-register (student / lecturer) |
| POST   | `/api/auth/login`        | Public    | Login with ID + password           |
| GET    | `/api/auth/me`           | Bearer    | Current user profile               |
| PUT    | `/api/auth/profile`      | Bearer    | Update own profile                 |
| PUT    | `/api/auth/password`     | Bearer    | Change own password                |
| POST   | `/api/sessions`          | Lecturer  | Create attendance session          |
| POST   | `/api/sessions/:id/qr`   | Lecturer  | Rotate QR token (15 s window)     |
| GET    | `/api/sessions/:id/roster` | Lecturer | Live roster with statuses          |
| POST   | `/api/attendance/mark`   | Student   | Mark attendance (campus-gated)     |
| GET    | `/api/reports/*`         | Varies    | JSON / PDF / XLSX reports          |
