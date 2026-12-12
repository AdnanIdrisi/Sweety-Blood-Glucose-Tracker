# Sweety – Testing Strategy

## 1. Backend Testing (Jest + Supertest)
- **Location**: `server/tests/` (`setup.js`, `auth.test.js`, `readings.test.js`, `reports.test.js`)
- **Database Isolation**: Tests run against a dedicated PostgreSQL test database (`sweety_test` or `DATABASE_URL_TEST`) with tables truncated between test suites/cases.
- **Execution**: `npm test` inside `server/` (`node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand`).

### Planned Backend Coverage
- **Authentication**: Registration, duplicate email rejection, invalid inputs, login, wrong password, missing/invalid/expired JWT cookie, `/auth/me`, `/auth/logout`.
- **Readings**: Valid CRUD, all 5 validation rules (required, range 40–600 & integer, duplicate slot/date, max 4/day, future date), ownership isolation (User A cannot read/edit/delete User B's reading), pagination metadata, invalid UUID handling.
- **Reports**: Daily, Month-to-Date, Previous Month (including Jan -> Dec year boundary), Monthly Trend ordering, 1-decimal average rounding, empty report `null` stats, user data isolation.

---

## 2. Frontend Testing (Vitest + React Testing Library)
- **Location**: `client/tests/` (`setup.js`, `ReadingForm.test.jsx`)
- **Execution**: `npm test` inside `client/`.

### Planned Frontend Coverage
- `ReadingForm` rendering (date input, 4 slot options, glucose value input, submit button).
- Client-side validation for required value, out-of-range/non-integer values, and future date.
- Slot selection and successful form submission.
- Displaying backend validation errors and loading/disabled button state during submission.

---

## 3. Test Execution Log
- **Phase 2 (`tests/auth.test.js`)**: `9 passed, 9 total` (1 suite passed in `2.864 s` against `sweety_test`). Covers registration, bcrypt hashing, duplicate email 409, invalid input 400, login + HTTP-only cookie, invalid password 401, missing/invalid/expired JWT 401, `/auth/me`, and `/auth/logout`.
- **Phase 3 (`tests/readings.test.js` + `tests/auth.test.js`)**: `20 passed, 20 total` (2 suites passed in `5.662 s` against `sweety_test`). Covers reading CRUD, all 5 validation rules, boundary values (40 and 600), duplicate slot 409, 4-reading daily cap 409, future date rejection, pagination, date filtering, invalid UUID handling, and multi-user ownership isolation.
- **Phase 4 (`tests/reports.test.js` + all suites)**: `27 passed, 27 total` (3 suites passed in `13.061 s` against `sweety_test`). Covers daily report stats & slot ordering, 1-decimal average rounding, empty report `null` stats, inclusive month-to-date boundaries, previous month boundaries (including January -> December year transition), monthly trend chronological ordering, invalid date/month rejection, and user data isolation.
- **Phase 6 (Full Backend + Frontend Suites)**:
  - **Backend (`npm --prefix server test`)**: `3 passed, 3 total` suites; **`27 passed, 27 total`** tests in `9.486 s` against `sweety_test`.
  - **Frontend (`npm --prefix client test`)**: `1 passed, 1 total` file (`tests/ReadingForm.test.jsx`); **`7 passed, 7 total`** tests in `3.66 s` (Vitest 3.2.7 + React Testing Library). Covers form rendering, required value validation, 40–600 integer validation, future date validation, slot selection & submission, backend `serverError` display, and loading state.
- **Phase 8 (`tests/cache.test.js` + all backend suites)**: `4 passed, 4 total` suites; **`28 passed, 28 total`** tests in `10.347 s` against `sweety_test` + Redis 7. Covers Redis report cache population, cache hit serving, `SCAN` + `DEL` invalidation on reading create/update/delete, and per-user cache isolation.
- **Phase 9 (`tests/doctor.test.js` + all suites)**: `5 passed, 5 total` backend suites; **`31 passed, 31 total`** tests in `17.091 s`. Covers `DOCTOR` role registration, `403` role guard for patients, assigning/unassigning patients by email, viewing assigned patient reports, and blocking unassigned patients. Frontend Vitest: **`7 passed, 7 total`**.
- **Phase 10 (`tests/reminderJob.test.js` + all suites)**: `6 passed, 6 total` backend suites; **`33 passed, 33 total`** tests. Covers BullMQ `daily-reminders` queue + worker execution and filtering patients with `< 4` daily readings.
