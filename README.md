# Sweety – Blood Glucose Tracker

## 1. Project Overview

**Sweety** is a full-stack blood glucose tracking web application built with React, Node.js, Express, PostgreSQL, and Prisma. It enables diabetes patients to record up to four daily blood glucose readings across predefined time slots, manage their history, and view daily, month-to-date, previous-month, and visual monthly trend reports.

---

## 2. Features

### Mandatory Features

- **Authentication & Authorization**:
  - User registration with name, email, and password.
  - Passwords hashed with `bcrypt` (10 salt rounds); plaintext passwords are never stored or returned.
  - JWT authentication via HTTP-only cookies (`POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`).
  - Strict user ownership isolation across all readings and reports.
- **Glucose Reading Management (CRUD)**:
  - Create, view, edit, and delete readings (`date`, `slot`, `value` in mg/dl).
  - Four predefined slots: `MORNING` (Morning (fasting)), `AFTER_BREAKFAST` (After breakfast), `AFTER_LUNCH` (After lunch), `AFTER_DINNER` (After dinner).
  - All 5 validation rules enforced on both frontend and backend (with PostgreSQL `UNIQUE` and `CHECK` constraints):
    1. Value is required (`"Please enter a glucose value."`)
    2. Whole number between 40 and 600 (`"Value must be between 40 and 600 mg/dl."`)
    3. Only one reading per slot per day (`"You already have an <Slot> reading for this date."`)
    4. Maximum 4 readings per day (`"You can add only 4 readings per day."`)
    5. Future dates prohibited (`"Date cannot be in the future."`)
- **Reports**:
  - **Daily Report**: Highest, lowest, average (1 decimal place), count, and slot-ordered readings.
  - **Month-to-Date Report**: Highest, lowest, average, and count from the 1st of the selected month through the selected date.
  - **Previous Monthly Report**: Highest, lowest, average, and count for the complete previous calendar month (including January -> December year transitions).
  - Friendly empty states when no readings exist.

### Bonus Features Implemented

- **Pagination** on `GET /api/v1/readings?page=1&limit=20` with frontend pagination controls.
- **Monthly Glucose Trend Chart** using Recharts (`GET /api/v1/reports/monthly-trend?month=YYYY-MM`).
- **Frontend Component Tests** with Vitest & React Testing Library (`client/tests/ReadingForm.test.jsx`).
- **Docker Compose** (`postgres`, `redis`, `server`, `client`).
- **Redis Report Caching**: Caches Daily, Month-to-Date, Previous Monthly, and Monthly Trend reports in Redis with automatic per-user invalidation when readings change.
- **Doctor Role & Patient Assignments**: Doctor accounts can assign patients by email and view read-only reports for assigned patients.
- **BullMQ Daily Reminder Job**: Background queue and worker (`daily-reminders`) scheduled daily at `0 20 * * *` UTC to log reminders for patients with fewer than 4 readings.

---

## 3. Technology Stack

- **Frontend**: React 19, Vite 6, JavaScript, Tailwind CSS v4, React Router, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express.js (ES Modules), Prisma ORM, JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `cors`
- **Database**: PostgreSQL 16
- **Testing**: Jest + Supertest (backend), Vitest + React Testing Library (frontend)
- **Containerization**: Docker + Docker Compose

---

## 4. Application Screenshots

### Dashboard

![Sweety Dashboard](./screenshots/dashboard.png)

### Glucose Readings Management

![Sweety Readings](./screenshots/readings.png)

### Reports & Monthly Trend Chart

![Sweety Reports](./screenshots/reports.png)

### Doctor Portal (Assigned Patients & Reports)

![Sweety Doctor Portal](./screenshots/doctor.png)

---

## 5. Architecture

Sweety is structured as a **Modular Monolith**:

- `client/src/` separates `services/` (Axios API calls), `context/` (`AuthContext`, `ToastContext`), `components/` (`common`, `layout`, `readings`, `reports`), and `pages/`.
- `server/src/` follows `routes -> middleware (auth, validate) -> controllers -> services -> Prisma -> PostgreSQL` with centralized `errorMiddleware`.

---

## 6. Folder Structure

```text
sweety/
├── client/                 # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/     # common/, layout/, readings/, reports/
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── pages/          # auth/, Dashboard, Readings, Reports
│   │   ├── routes/         # ProtectedRoute
│   │   ├── services/       # api, authService, readingService, reportService
│   │   └── utils/          # dateUtils, formatters
│   ├── tests/              # Vitest + RTL component tests
│   └── Dockerfile
├── server/                 # Express + Prisma REST API
│   ├── prisma/             # schema.prisma, migrations/, seed.js
│   ├── src/
│   │   ├── config/         # env.js, database.js
│   │   ├── controllers/    # authController, readingController, reportController
│   │   ├── middleware/     # authMiddleware, errorMiddleware, validateMiddleware
│   │   ├── routes/         # authRoutes, readingRoutes, reportRoutes
│   │   ├── services/       # authService, readingService, reportService
│   │   ├── utils/          # ApiError, asyncHandler, dateUtils
│   │   └── validators/     # authValidator, readingValidator
│   ├── tests/              # Jest + Supertest API tests
│   └── Dockerfile
├── docs/                   # Requirements, design, schema, API, plan, testing docs
├── screenshots/            # Submission screenshots
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## 7. Prerequisites

- **Node.js** v20+ (tested on v24.18.0) and **npm**
- **PostgreSQL 16** (local installation or Docker Desktop)
- **Docker & Docker Compose** (optional, for containerized run)

---

## 8. Installation

```bash
git clone <your-public-repo-url>
cd sweety

npm install
npm --prefix server install
npm --prefix client install
```

---

## 9. Environment Configuration

Copy the example environment files and update values as needed (never commit `.env` files):

```bash
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env` variables:

- `PORT=5000`
- `NODE_ENV=development`
- `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/sweety?schema=public"`
- `CLIENT_URL="http://localhost:5173"`
- `JWT_SECRET="replace-with-a-strong-random-secret"`
- `JWT_EXPIRES_IN="7d"`

`client/.env` variables:

- `VITE_API_URL=http://localhost:5000/api/v1`

---

## 10. Database Setup

Start PostgreSQL (for example via Docker):

```bash
docker run -d --name sweety-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=sweety \
  -p 5432:5432 \
  -v sweety_pgdata:/var/lib/postgresql/data \
  postgres:16-alpine
```

For running backend tests against an isolated database (`sweety_test`):

```bash
docker exec sweety-postgres psql -U postgres -c "CREATE DATABASE sweety_test;"
```

---

## 11. Database Migrations

```bash
cd server
npx prisma migrate deploy
npx prisma generate
```

(For `sweety_test`, run `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/sweety_test?schema=public" npx prisma migrate deploy`.)

---

## 12. Seed Data

Run the idempotent seed script to create the demo user and 28 days of sample readings:

```bash
npm --prefix server run seed
```

Running this command multiple times is safe and will not create duplicate records.

---

## 13. Running the Application

Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) from the `sweety/` root:

```bash
npm run dev
```

Or run them individually:

```bash
npm run dev:server
npm run dev:client
```

---

## 14. API Documentation

All endpoints are prefixed with `/api/v1`. Full request/response contracts are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## 15. Running Tests

Run backend API tests (Jest + Supertest against `sweety_test`):

```bash
npm run test:server
```

Run frontend component tests (Vitest + React Testing Library):

```bash
npm run test:client
```

---

## 16. Docker Setup

To run PostgreSQL, the Express API, and the Nginx-served React frontend together:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/v1/health`
- PostgreSQL: `localhost:5432`

To stop:

```bash
docker compose down
```

---

## 17. Demo Credentials

After running `npm --prefix server run seed`:

- **Demo Patient**: `demo@sweety.app` / `Demo@1234`
- **Demo Doctor**: `doctor@sweety.app` / `Doctor@1234` (pre-assigned to `demo@sweety.app`)

---

## 18. Assumptions and Notes

- **Calendar Dates & Timezones**: Reading dates are stored in PostgreSQL as `DATE` (`YYYY-MM-DD`) without time-of-day. Future-date validation and "Today" defaults compare against the current UTC calendar date (`YYYY-MM-DD`).
- **HTTP-Only Cookies**: JWTs are stored in HTTP-only cookies rather than `localStorage` to mitigate XSS token theft. `SameSite=Lax` is used for `http://` local/Docker origins, and `SameSite=None; Secure` is enabled automatically when `CLIENT_URL` uses `https://`.
- **Daily Cap & Slot Uniqueness**: PostgreSQL enforces `UNIQUE (user_id, date, slot)` and `CHECK (value >= 40 AND value <= 600)`, while the service layer checks the 4-readings-per-day cap inside a transaction to return clear user-facing messages.

---

## 19. Future Improvements

- **User Timezone Preference**: Allow each user to configure their local timezone for "today" and future-date checks.
- **CSV / PDF Export**: Export monthly reports for sharing with a healthcare provider.
- **Target Range Customization**: Let users customize personal fasting and post-meal glucose target thresholds.
- **Rate Limiting & Refresh Tokens**: Add `express-rate-limit` on auth endpoints and short-lived access tokens with refresh rotation.
