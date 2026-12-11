# Sweety – Requirements Specification

## 1. Overview
**Sweety** is a web application for diabetes patients to record up to four daily blood glucose readings and review daily and monthly reports.

---

## 2. Mandatory Functional Requirements

### 2.1 Authentication
- **Registration**: Users can register with `name`, `email`, and `password`.
  - Duplicate email addresses must be rejected.
  - Passwords must be hashed with `bcrypt` before persistence; plaintext passwords are never stored or logged.
- **Login**: Users authenticate with `email` and `password`.
  - Password verification uses `bcrypt.compare`.
  - Authenticated sessions use a signed JWT stored in an HTTP-only cookie.
- **Logout & Session**: Users can log out (clearing the cookie) and restore their session via `GET /api/v1/auth/me`.
- **User Isolation**: Authenticated users can only view, create, update, or delete their own glucose readings and reports.

### 2.2 Glucose Reading Management (CRUD)
Users can create, view, edit, and delete their own glucose readings.

Each reading consists of:
| Field | Description |
| :--- | :--- |
| `date` | Calendar date of the reading (`YYYY-MM-DD`) |
| `slot` | One of 4 predefined time slots |
| `value` | Blood glucose level in `mg/dl` |

#### Supported Time Slots
| Enum Value | Display Label |
| :--- | :--- |
| `MORNING` | Morning (fasting) |
| `AFTER_BREAKFAST` | After breakfast |
| `AFTER_LUNCH` | After lunch |
| `AFTER_DINNER` | After dinner |

#### Validation Rules & Exact Error Messages
All five rules must be enforced on both the React frontend and the Express backend (with PostgreSQL constraints backing critical data rules):

| # | Rule | Error Message |
| :--- | :--- | :--- |
| 1 | Value is required | `"Please enter a glucose value."` |
| 2 | Value must be a whole number between 40 and 600 | `"Value must be between 40 and 600 mg/dl."` |
| 3 | Only one reading per time slot per day | `"You already have an <Slot label> reading for this date."` (e.g., `"You already have an After lunch reading for this date."`) |
| 4 | Maximum 4 readings per day | `"You can add only 4 readings per day."` |
| 5 | Date cannot be in the future | `"Date cannot be in the future."` |

### 2.3 Reports
All reports must be scoped strictly to the authenticated user. When no readings exist in the requested range, the API returns `0` count and `null` statistics, and the UI displays a friendly empty state.

1. **Daily Report** (`selectedDate`)
   - Highest reading, lowest reading, average reading (rounded to 1 decimal place), total number of readings, and the list of individual readings with their time slots.
2. **Month-to-Date Report** (`1st of selectedDate's month` through `selectedDate` inclusive)
   - Highest, lowest, average (rounded to 1 decimal place), and count.
3. **Previous Monthly Report** (complete previous calendar month relative to `selectedDate`)
   - Highest, lowest, average (rounded to 1 decimal place), and count.
   - Must handle January -> December year transitions accurately.

---

## 3. Non-Functional Requirements
- **Language & Modules**: JavaScript throughout (no TypeScript); ES Modules in the backend.
- **Security**: HTTP-only cookies (`SameSite=Lax` in dev, `Secure` in production), CORS restricted to configured frontend origin, generic invalid-login errors, no secrets committed to Git.
- **UI/UX**: Light theme only (white/neutral backgrounds with soft blue, teal, and green accents), responsive sidebar layout, clear loading/error/empty states, and toast feedback.
- **Code Quality**: Clean separation of concerns (routes, middleware, validators, controllers, services, Prisma).

---

## 4. Optional Bonus Features (Implemented in Phase 7 Only After Core Passes)
| Feature | Priority | Status |
| :--- | :--- | :--- |
| Pagination on `GET /api/v1/readings` (`?page=1&limit=20`) | Medium | Planned (Phase 3/7) |
| Monthly line chart using Recharts | High | Planned (Phase 4/5/7) |
| Frontend tests with Vitest & React Testing Library | High | Planned (Phase 6/7) |
| Docker Compose (`postgres`, `server`, `client`) | Medium | Planned (Phase 7) |
| Redis caching | Low | Out of scope |
| BullMQ background jobs | Low | Out of scope |
| Doctor/patient roles | Low | Out of scope |
