# Sweety – Database Schema

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ GLUCOSE_READINGS : "records"
    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password
        timestamp created_at
        timestamp updated_at
    }
    GLUCOSE_READINGS {
        uuid id PK
        uuid user_id FK
        date date
        enum slot
        integer value
        timestamp created_at
        timestamp updated_at
    }
```

---

## 2. Tables & Columns

### `users` (Prisma model `User`)
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | Primary Key, Default `uuid()` | |
| `name` | `VARCHAR` | Not Null | User display name |
| `email` | `VARCHAR` | Unique, Not Null | Normalized lowercase |
| `password` | `VARCHAR` | Not Null | `bcrypt` hash |
| `created_at` | `TIMESTAMP` | Default `now()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

### `glucose_readings` (Prisma model `GlucoseReading`)
| Column | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | Primary Key, Default `uuid()` | |
| `user_id` | `UUID` | Foreign Key -> `users.id` (`ON DELETE CASCADE`) | Owner of the reading |
| `date` | `DATE` | Not Null | PostgreSQL `DATE` (no time) |
| `slot` | `ReadingSlot` | Not Null | Enum (`MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`) |
| `value` | `INTEGER` | Not Null, `CHECK (value >= 40 AND value <= 600)` | Glucose level in mg/dl |
| `created_at` | `TIMESTAMP` | Default `now()` | |
| `updated_at` | `TIMESTAMP` | Auto-updated | |

---

## 3. Constraints & Indexes

1. **Unique Slot Per Day Per User**:
   - `UNIQUE (user_id, date, slot)`
   - Guarantees at most 1 reading per slot per day and (combined with the 4-value `ReadingSlot` enum) at most 4 readings per day per user.
2. **Glucose Range Check Constraint**:
   - `CHECK (value >= 40 AND value <= 600)`
   - Added via custom SQL in the Prisma migration so invalid values are rejected even at the database layer.
3. **Query Optimization Index**:
   - `INDEX (user_id, date)`
   - Accelerates paginated listing, daily lookups, month-to-date ranges, and previous-month aggregations.

---

## 4. Date Handling Assumptions
- Reading dates represent calendar dates (`YYYY-MM-DD`) stored in PostgreSQL `DATE` columns without timezone offsets.
- Backend date parsing normalizes `YYYY-MM-DD` strings to UTC midnight (`YYYY-MM-DDT00:00:00.000Z`) when interfacing with Prisma `@db.Date`.
- Future-date validation compares the submitted `YYYY-MM-DD` string against the current UTC calendar date (`new Date().toISOString().slice(0, 10)`).
