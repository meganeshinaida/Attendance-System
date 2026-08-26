# YIBS Attendance Management System

Wi-Fi-restricted classroom attendance tracking with dynamic QR verification.
Lecturers start live sessions and display rotating QR codes; students check in
from the campus network and are verified in real time via camera scan or manual entry.

**Case Study:** Yaoundé International Business School (YIBS)
**Version:** 2.1 — August 2026

---

## Features

- **Dynamic QR codes** — auto-rotating every 15s with lecturer-triggered verification
- **Camera QR scan** — students scan QR with phone camera (html5-qrcode)
- **Real-time push** — QR tokens sent instantly to enrolled students via WebSocket
- **Campus Wi-Fi enforcement** — configurable IP range check (disabled for testing)
- **Role-based dashboards** — Admin, Lecturer, Student
- **Manual attendance** — one-tap Present/Late/Absent carousel for lecturers
- **Reports** — PDF and XLSX export with per-course attendance stats
- **Audit trail** — every action logged with IP and timestamp
- **Self-registration** — students and lecturers can create accounts

## Tech Stack

| Layer    | Stack                                                          |
| -------- | -------------------------------------------------------------- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router 7, Socket.IO |
| Backend  | Node.js 20+, Express 4, JWT, bcrypt, Socket.IO, Zod           |
| Database | MongoDB (Atlas or local)                                       |
| Icons    | react-icons (Material Design)                                  |
| Font     | Poppins (Google Fonts)                                         |

## Architecture

```
┌─────────────────┐     Socket.IO      ┌─────────────────┐
│   React SPA     │◄──────────────────►│  Express API    │
│   (Vite)        │     REST API       │  (Node.js)      │
│   Port 5173     │───────────────────►│  Port 5000      │
└─────────────────┘                    └────────┬────────┘
                                                │
                                        ┌───────▼───────┐
                                        │   MongoDB     │
                                        │   Atlas/Local │
                                        └───────────────┘
```

---

## Prerequisites

- **Node.js 20+** (`node -v` to check)
- **MongoDB** — local install, Docker, or [MongoDB Atlas](https://www.mongodb.com/atlas)
- **Git**

---

## Quick Start (Local Development)

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd attendace-sytem
```

### 2. Set up environment variables

```bash
cp .env.example backend/.env
```

Edit `backend/.env` with your MongoDB connection string:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/yibs_attendance
JWT_SECRET=your-secret-key-here
CLIENT_ORIGIN=http://localhost:5173
ALLOWED_IP_RANGE=0.0.0.0/0
```

> **Don't have MongoDB locally?** Use Docker: `docker compose up -d mongodb`

### 3. Start the backend

```bash
cd backend
npm install
npm run dev          # API on http://localhost:5000 (auto-reload)
```

### 4. Start the frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev          # Frontend on http://localhost:5173
```

### 5. Seed test data

In a third terminal:

```bash
# Login as admin
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@yibs.test","password":"password123"}'

# Copy the token from the response, then seed
curl -X POST http://localhost:5000/api/seed \
  -H "Authorization: Bearer <your-token>"
```

Or use the frontend: login as admin → open browser console → run the seed fetch.

### 6. Open and test

- **Frontend:** http://localhost:5173
- **API health check:** http://localhost:5000/api/health

---

## Test Credentials

All seeded accounts use password **`password123`**.

| Role     | Email                  | Login Method     | ID / Matricule |
| -------- | ---------------------- | ---------------- | -------------- |
| Admin    | `admin@yibs.test`      | Staff → Email    | ADM001         |
| Lecturer | `lecturer1@yibs.test`  | Staff → Email    | LEC101         |
| Lecturer | `lecturer2@yibs.test`  | Staff → Email    | LEC102         |
| Student  | `student1@yibs.test`   | Student → Email  | FE21A001       |
| Student  | `student2@yibs.test`   | Student → Email  | FE21A002       |
| Student  | `student3@yibs.test`   | Student → Email  | FE22B001       |
| Student  | `student4@yibs.test`   | Student → Email  | FE22B002       |
| Student  | `student5@yibs.test`   | Student → Email  | FE23C001       |
| Student  | `student6@yibs.test`   | Student → Email  | FE23C002       |
| Student  | `student7@yibs.test`   | Student → Email  | FE24D001       |
| Student  | `student8@yibs.test`   | Student → Email  | FE24D002       |

### Seeded Courses

| Code   | Name                      | Lecturer            | Enrolled Students         |
| ------ | ------------------------- | ------------------- | ------------------------- |
| BUS201 | Principles of Management  | lecturer1@yibs.test | student1, student4, student7 |
| ACC101 | Financial Accounting      | lecturer1@yibs.test | student2, student6        |
| FIN202 | Corporate Finance         | lecturer1@yibs.test | student5, student6        |
| ECO301 | International Economics   | lecturer2@yibs.test | student3, student8        |
| MKT204 | Marketing Strategy        | lecturer2@yibs.test | student4                  |

---

## How to Use

### Admin

1. Login at `/login` → select **Staff** → enter `admin@yibs.test`
2. **Manage Users** — create, edit, delete users; assign courses to lecturers
3. **Manage Courses** — create courses, assign lecturers, enroll students
4. **Reports** — view attendance stats, export PDF/XLSX

### Lecturer

1. Login → select **Staff** → enter `lecturer1@yibs.test`
2. Dashboard shows assigned course cards with **"Start Session"** button
3. Click **Start Session** → set duration + present window → **Start Now**
4. Live session page shows:
   - **QR code** (auto-rotates every 15s)
   - **Trigger Verification** button (force new QR)
   - **Manual Attendance** carousel (Present/Late/Absent per student)
   - **End Session** button (auto-marks remaining students absent)
   - **Recent Check-ins** feed (real-time via WebSocket)

### Student

1. Login → select **Student** → enter `student1@yibs.test`
2. Dashboard shows enrolled courses + active session alerts
3. To mark attendance:
   - **Scan QR Code** — tap button, point camera at lecturer's screen
   - **Enter manually** — paste/type the QR token
4. QR tokens are auto-received via WebSocket (no need to look at the board)

---

## Deployment on Render

### Option A: Two Services (Recommended)

#### Backend (Web Service)

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repo
3. Settings:
   - **Name:** `yibs-attendance-api`
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node src/index.js`
4. Environment Variables:
   ```
   MONGODB_URI=<your-mongodb-atlas-connection-string>
   JWT_SECRET=<random-secret>
   CLIENT_ORIGIN=*
   NODE_ENV=production
   ```
5. Click **Create Web Service**
6. Note the URL (e.g. `https://yibs-attendance-api.onrender.com`)

#### Frontend (Static Site)

1. **New** → **Static Site**
2. Connect same GitHub repo
3. Settings:
   - **Name:** `yibs-attendance-frontend`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Environment Variable:
   ```
   VITE_API_BASE=https://yibs-attendance-api.onrender.com
   ```
5. Click **Create Static Site**

#### Update CORS

Go back to the backend → Environment → set:
```
CLIENT_ORIGIN=https://yibs-attendance-frontend.onrender.com
```

#### Seed Data

```bash
# Login
curl -X POST https://your-api.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@yibs.test","password":"password123"}'

# Seed (use the token from above)
curl -X POST https://your-api.onrender.com/api/seed \
  -H "Authorization: Bearer <token>"
```

### Option B: Docker Compose (Local/Server)

```bash
cp .env.example .env    # edit with your MongoDB URI and secrets
docker compose up -d --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- MongoDB: localhost:27017

---

## Environment Variables

| Variable           | Default                                      | Description                                      |
| ------------------ | -------------------------------------------- | ------------------------------------------------ |
| `PORT`             | `5000`                                       | API listen port                                  |
| `MONGODB_URI`      | `mongodb://127.0.0.1:27017/yibs_attendance`  | MongoDB connection string                        |
| `JWT_SECRET`       | `dev-secret-yibs-attendance`                 | Secret for signing JWT tokens                    |
| `CLIENT_ORIGIN`    | `http://localhost:5173`                       | Frontend origin(s) for CORS, comma-separated, `*` for all |
| `ALLOWED_IP_RANGE` | `0.0.0.0/0`                                  | Campus Wi-Fi CIDR (set to `*` to allow all)      |
| `VITE_API_BASE`    | _(empty — same-origin)_                       | Backend URL for frontend (set on Render)         |
| `NODE_ENV`         | `development`                                | Set to `production` on Render                    |

---

## API Endpoints

### Authentication

| Method | Path                  | Auth   | Description                    |
| ------ | --------------------- | ------ | ------------------------------ |
| POST   | `/api/auth/register`  | Public | Self-register (student/lecturer)|
| POST   | `/api/auth/login`     | Public | Login with email/ID + password |
| GET    | `/api/auth/me`        | Bearer | Current user profile           |
| PUT    | `/api/auth/profile`   | Bearer | Update own profile             |
| PUT    | `/api/auth/password`  | Bearer | Change own password            |

### Sessions

| Method | Path                    | Auth     | Description                    |
| ------ | ----------------------- | -------- | ------------------------------ |
| GET    | `/api/sessions`         | Lecturer | List own sessions              |
| GET    | `/api/sessions/active`  | Any      | Active sessions (role-filtered)|
| POST   | `/api/sessions`         | Lecturer | Create attendance session      |
| GET    | `/api/sessions/:id`     | Lecturer | Full roster for session        |
| POST   | `/api/sessions/:id/qr`  | Lecturer | Rotate QR token                |
| POST   | `/api/sessions/:id/close`| Lecturer| Close session (auto-mark absent)|

### Attendance

| Method | Path                | Auth   | Description                    |
| ------ | ------------------- | ------ | ------------------------------ |
| POST   | `/api/attendance/mark` | Student | Mark attendance (QR + IP check) |
| POST   | `/api/attendance/manual`| Lecturer| Manual status override         |
| GET    | `/api/attendance/me` | Student| Own attendance history          |

### Reports

| Method | Path                        | Auth     | Description              |
| ------ | --------------------------- | -------- | ------------------------ |
| GET    | `/api/reports/overview`     | Any      | Dashboard stats          |
| GET    | `/api/reports/course/:id`   | Any      | Per-course breakdown     |
| GET    | `/api/reports/export/pdf`   | Admin    | PDF report download      |
| GET    | `/api/reports/export/xlsx`  | Admin    | Excel report download    |

### Admin

| Method | Path            | Auth  | Description           |
| ------ | --------------- | ----- | --------------------- |
| GET    | `/api/users`    | Admin | List all users        |
| POST   | `/api/users`    | Admin | Create user           |
| PUT    | `/api/users/:id`| Admin | Update user           |
| DELETE | `/api/users/:id`| Admin | Delete user           |
| POST   | `/api/seed`     | Admin | Seed test data        |

---

## Project Structure

```
attendace-sytem/
├── backend/
│   ├── src/
│   │   ├── config.js          # Environment config
│   │   ├── db.js              # MongoDB connection
│   │   ├── index.js           # Express + Socket.IO server
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT auth + role guards
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Course.js
│   │   │   ├── Session.js
│   │   │   └── AttendanceRecord.js
│   │   ├── routes/
│   │   │   ├── auth.js        # Login, register, profile
│   │   │   ├── sessions.js    # Session CRUD + QR rotation
│   │   │   ├── attendance.js  # Mark attendance
│   │   │   ├── courses.js     # Course management
│   │   │   ├── users.js       # Admin user management
│   │   │   ├── reports.js     # Stats + PDF/XLSX export
│   │   │   └── seed.js        # Test data seeder
│   │   ├── services/
│   │   │   ├── audit.js       # Audit logging
│   │   │   ├── courseSync.js  # Bidirectional course sync
│   │   │   ├── ipcheck.js     # IP range verification
│   │   │   ├── sessionService.js # Auto-close logic
│   │   │   └── settings.js    # System settings
│   │   └── seed/
│   │       └── seedData.js    # 22 users, 5 courses
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/        # Icon, Button, Modal, Badge, etc.
│   │   ├── context/           # AuthContext
│   │   ├── layouts/           # AppLayout, nav configs
│   │   ├── lib/               # api.ts, socket.ts, types.ts, utils.ts
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Profile.tsx
│   │   │   ├── Reports.tsx
│   │   │   ├── admin/         # AdminDashboard, ManageUsers, ManageCourses
│   │   │   ├── lecturer/      # LecturerDashboard, LecturerLiveSession
│   │   │   └── student/       # StudentDashboard, StudentCourseHistory
│   │   └── index.css          # Tailwind theme + animations
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── render.yaml                # Render deployment config
├── docker-compose.yml         # Docker Compose orchestration
└── .env.example               # Environment variable template
```

---

## License

This project was built as an academic case study for Yaoundé International Business School (YIBS).
