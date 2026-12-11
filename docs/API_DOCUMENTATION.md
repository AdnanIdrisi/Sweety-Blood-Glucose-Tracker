# Sweety – API Documentation

**Base URL**: `/api/v1`  
**Authentication**: HTTP-only cookie (`token`) set on login. All `/readings` and `/reports` endpoints, plus `GET /auth/me`, require a valid authenticated session.

---

## 1. Standard Response Formats

### Success Response
```json
{
  "success": true,
  "message": "Reading created successfully",
  "data": {}
}
```

### Paginated Response
```json
{
  "success": true,
  "data": {
    "readings": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "totalPages": 3
    }
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "value",
      "message": "Value must be between 40 and 600 mg/dl."
    }
  ]
}
```

---

## 2. System Endpoint

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns `{ success: true, message: "Server is healthy" }` and DB status |

---

## 3. Authentication Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register user (`name`, `email`, `password`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate (`email`, `password`), set HTTP-only JWT cookie |
| `POST` | `/api/v1/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/v1/auth/me` | Protected | Return current user (`id`, `name`, `email`, `createdAt`) |

---

## 4. Glucose Reading Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/readings` | Protected | Create a reading (`date`, `slot`, `value`) |
| `GET` | `/api/v1/readings` | Protected | List user's readings (`?page=1&limit=20&date=YYYY-MM-DD`) |
| `GET` | `/api/v1/readings/:id` | Protected | Get a single reading owned by current user |
| `PUT` | `/api/v1/readings/:id` | Protected | Update a reading (`date`, `slot`, `value`) |
| `DELETE` | `/api/v1/readings/:id` | Protected | Delete a reading owned by current user |

### Reading Validation Errors (`400 Bad Request` / `409 Conflict`)
- Missing value: `"Please enter a glucose value."`
- Out of range / non-integer: `"Value must be between 40 and 600 mg/dl."`
- Duplicate slot for date: `"You already have an <Slot label> reading for this date."`
- Daily cap reached (4 readings): `"You can add only 4 readings per day."`
- Future date: `"Date cannot be in the future."`

---

## 5. Reporting Endpoints

| Method | Endpoint | Auth | Query Params | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/reports/daily` | Protected | `date=YYYY-MM-DD` | Highest, lowest, average (1 decimal), count, and slot readings |
| `GET` | `/api/v1/reports/month-to-date` | Protected | `date=YYYY-MM-DD` | Stats from 1st of month to `date` inclusive |
| `GET` | `/api/v1/reports/previous-month` | Protected | `date=YYYY-MM-DD` | Stats for full previous calendar month |
| `GET` | `/api/v1/reports/monthly-trend` | Protected | `month=YYYY-MM` | Chronological readings (`date`, `slot`, `value`) for chart |

### Empty Report Payload Example
```json
{
  "success": true,
  "data": {
    "range": { "startDate": "2026-10-01", "endDate": "2026-10-15" },
    "stats": {
      "highest": null,
      "lowest": null,
      "average": null,
      "count": 0
    }
  }
}
```
