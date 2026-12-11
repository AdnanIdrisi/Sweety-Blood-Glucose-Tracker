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
