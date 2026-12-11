# Sweety – Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking web application built with React, Node.js, Express, PostgreSQL, and Prisma. It enables diabetes patients to record up to four daily blood glucose readings across predefined time slots and view daily and monthly summary reports.

> **Status:** Phase 0 – Project planning and documentation complete. Implementation will proceed phase-by-phase.

---

## Key Features (Planned)

### Mandatory Features
- **Authentication**: User registration (name, email, password), login, logout, and persistent session restoration via HTTP-only JWT cookies with bcrypt password hashing and strict user data isolation.
- **Glucose Reading Management (CRUD)**: Create, view, edit, and delete readings with date, time slot (`Morning`, `After breakfast`, `After lunch`, `After dinner`), and value (`40–600 mg/dl`), enforced across frontend, backend, and PostgreSQL constraints.
- **Reports**:
  - **Daily Report**: Highest, lowest, average (1 decimal place), count, and individual readings with time slots.
  - **Month-to-Date Report**: Highest, lowest, average, and count from the 1st of the selected month through the selected date.
  - **Previous Monthly Report**: Highest, lowest, average, and count for the full previous calendar month.
  - Friendly empty states when no readings exist.

### Planned Bonus Features (Phase 7)
- Pagination on `GET /api/v1/readings` (`?page=1&limit=20`)
- Monthly glucose trend line chart using Recharts
- Frontend component tests with Vitest & React Testing Library
- Docker Compose setup (`postgres`, `server`, `client`)
- Deterministic database seed script

---

## Technology Stack

- **Frontend**: React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Recharts
- **Backend**: Node.js, Express.js (ES Modules), Prisma ORM, JWT, bcrypt
- **Database**: PostgreSQL 16
- **Testing**: Jest + Supertest (backend), Vitest + React Testing Library (frontend)
- **Containerization**: Docker + Docker Compose

---

## Documentation

Detailed project specifications and architecture are available in `docs/`:

- [Requirements](docs/REQUIREMENTS.md)
- [System Design](docs/SYSTEM_DESIGN.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Development Plan](docs/DEVELOPMENT_PLAN.md)
- [Testing Strategy](docs/TESTING.md)

---

## Setup & Execution

Full installation, database migration, seed, test, and Docker instructions will be finalized in this README as the application is built across Phases 1–7.
