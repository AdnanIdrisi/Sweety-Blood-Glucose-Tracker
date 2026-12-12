# Sweety – Development Plan

## Phased Delivery Schedule

| Phase | Name | Key Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Project Planning & Documentation | Repo init, `.gitignore`, `README.md`, `docs/*` | Done |
| **Phase 1** | Project Initialization | Vite + React + Tailwind, Express ES Modules, Docker PostgreSQL, Prisma setup, `/api/v1/health` | Done |
| **Phase 2** | Authentication | `User` schema & migration, register/login/logout/me, bcrypt, HTTP-only JWT cookie, auth tests | Done |
| **Phase 3** | Glucose Reading CRUD | `GlucoseReading` schema + constraints, CRUD API, all 5 validation rules, ownership isolation, pagination, CRUD tests | Done |
| **Phase 4** | Reporting System | Daily, Month-to-Date, Previous Month, Monthly Trend APIs, empty states, report tests | Done |
| **Phase 5** | React Frontend | Auth pages, Dashboard, Readings CRUD UI, Reports + Recharts monthly chart | Done |
| **Phase 6** | Testing & QA | Isolated test DB full run, Vitest + React Testing Library `ReadingForm` tests, end-to-end verification | Done |
| **Phase 7** | Bonus & Submission | Deterministic `seed.js`, `docker-compose.yml` + Dockerfiles, final `README.md`, screenshots & submission check | Done |
| **Phase 8** | Redis Report Caching | Redis `ioredis` caching for report endpoints with automatic invalidation on reading mutations | Done |
| **Phase 9** | Doctor Role | `UserRole`, `DoctorPatient` assignments, doctor APIs, seeded demo doctor, Doctor UI | Done |
| **Phase 10** | BullMQ Reminders | BullMQ daily reminder queue & worker logging patients with < 4 readings, tests | Done |

---

## Git Commit Strategy
Commits will be created progressively after meaningful milestones (not as a single monolithic commit):
1. `chore: initialize Sweety project structure`
2. `docs: add project requirements and system design`
3. `chore: configure React and Express applications`
4. `feat: configure PostgreSQL and user schema`
5. `feat: implement JWT cookie authentication`
6. `feat: implement glucose reading CRUD and validation`
7. `feat: implement daily and monthly glucose reports`
8. `feat: add authentication and dashboard UI`
9. `feat: build glucose reading management interface`
10. `feat: implement reporting dashboard and charts`
11. `test: add backend auth, reading, and report tests`
12. `test: add ReadingForm component tests`
13. `feat: add database seed script`
14. `chore: add Docker Compose configuration`
15. `docs: finalize README and submission checklist`
