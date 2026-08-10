# YIBS Attendance

Wi-Fi-restricted classroom attendance system for Yaoundé International Business School (YIBS).

**Stack:** React 19 + Tailwind CSS v4 + TypeScript + Vite (frontend) · Node.js + Express + Mongoose (backend) · MongoDB Atlas (database).

**Roles:** Admin, Lecturer, Student — JWT auth with role-based route protection on frontend and backend.

**Core rule:** Students can only mark attendance when their request's IP address falls within a configurable allowed range (campus Wi-Fi). Enforced server-side on the attendance endpoint.

See the root `README.md` (added in a later milestone) for setup and run instructions.
