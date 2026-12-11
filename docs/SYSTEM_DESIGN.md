# Sweety – System Design

## 1. Architecture Style
Sweety follows a **Modular Monolith** architecture with clear separation between the React SPA (`client/`) and the Express REST API (`server/`), backed by PostgreSQL via Prisma ORM.

```mermaid
flowchart TB
    Browser["React SPA (Vite + Tailwind)\nclient/src/"]
    API["Express.js REST API\nserver/src/"]
    DB[("PostgreSQL 16\n(Docker / Prisma)")]

    Browser -->|"Axios (withCredentials: true)\nJSON over HTTP"| API
    API -->|"Prisma Client"| DB
```

---

## 2. Backend Layering (`server/src/`)
Every feature follows a strict unidirectional flow:

```text
Request -> Routes -> Middleware (auth, validate) -> Controllers -> Services -> Prisma -> PostgreSQL
                                                                                   |
Response <- errorMiddleware (on error) / JSON response (on success) <--------------+
```

| Layer | Responsibility |
| :--- | :--- |
| `routes/` | Map HTTP methods and paths to middleware and controllers. No business logic. |
| `middleware/` | `authMiddleware` (JWT cookie verification), `validateMiddleware` (request validation), `errorMiddleware` (centralized `ApiError` and Prisma error mapping). |
| `validators/` | Input schema/rule validation returning structured field errors. |
| `controllers/` | Parse `req.body`, `req.params`, `req.query`, `req.user`; invoke services; format standard JSON responses. |
| `services/` | Core business logic, ownership checks, transactions, and Prisma queries/aggregations. |
| `utils/` | `ApiError`, `asyncHandler`, `dateUtils`. |

---

## 3. Authentication Flow (HTTP-Only Cookies)
1. User submits `POST /api/v1/auth/register` or `POST /api/v1/auth/login`.
2. Backend hashes/verifies password with `bcrypt` and signs a JWT (`{ userId }`).
3. Backend sets an HTTP-only cookie (`token`) with `httpOnly: true`, `sameSite: 'lax'` (`'none'`/`secure: true` in production HTTPS).
4. React `AuthContext` calls `GET /api/v1/auth/me` on app mount (via Axios with `withCredentials: true`) to restore the authenticated user without storing tokens in `localStorage`.
5. `POST /api/v1/auth/logout` clears the authentication cookie.

---

## 4. Frontend Architecture (`client/src/`)
- **Routing**: `react-router-dom` with `ProtectedRoute` wrapping `/dashboard`, `/readings`, and `/reports`.
- **State**: `AuthContext` for user session state; local component state for forms, filters, and report views.
- **API Layer**: Centralized Axios instance in `services/api.js` (`withCredentials: true`, base URL from `VITE_API_URL`) consumed by `authService.js`, `readingService.js`, and `reportService.js`.
- **UI Design Rules**:
  - Light theme only (white/slate-50 surfaces, soft teal/blue/green accents).
  - Responsive layout with collapsible sidebar on mobile and top header with user profile & logout.
  - Toast notifications for create/update/delete/auth feedback, loading skeletons/spinners, and friendly empty states.
