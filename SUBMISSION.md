# API Project Submission — Expense / Budget Tracker RESTful API

## Live Project Links

- **GitHub Repository:** https://github.com/FernanBajador/rest-api
- **Live Production API:** https://rest-api-seven-flame.vercel.app
- **Interactive Swagger UI:** https://rest-api-seven-flame.vercel.app/docs
- **OpenAPI 3.0 JSON Spec:** https://rest-api-seven-flame.vercel.app/openapi.json

---

## Stage 1: Ideation & Scoping

### 1.1 Problem Statement & Objectives
Tracking everyday expenses across scattered paper receipts, messaging apps, or ad-hoc spreadsheets leads to inconsistent records, invalid entries (such as missing dates or negative amounts), and difficulty analyzing spending by category.

The **Expense / Budget Tracker RESTful API** provides a clean, cloud-hosted, strictly validated REST backend for recording and managing expense entries in a relational PostgreSQL database. Client applications (web dashboards, mobile budget trackers, CLI scripts, or API clients) can perform full CRUD operations and category-based filtering over standard HTTPS/JSON endpoints.

### 1.2 Target Users & Core Use Cases
- **Frontend & Mobile Developers:** Integrate a ready-to-use expense management backend into personal finance web or mobile applications.
- **Individual Budget Trackers & Students:** Record daily purchases, categorize spending (`food`, `transport`, `utilities`, `entertainment`, `other`), update amounts/notes, and audit historical expenses.
- **Academic & QA Evaluators:** Inspect and test a standards-compliant REST API directly in the browser via Swagger UI (`/docs`) or automated test suites.

### 1.3 Primary Resource & Database Schema (`public.expenses`)
The API centers on a single well-defined plural resource, **`expenses`**, persisted in **Supabase (PostgreSQL)** (`supabase/schema.sql`) with database-level `CHECK` constraints, performance indexes, and **Row Level Security (RLS)** enabled:

| Column | PostgreSQL Type | Required | Default | Constraints & Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` | Auto | `gen_random_uuid()` | Primary Key (UUID v4) |
| `title` | `text` | Yes | — | Non-empty trimmed string (`<= 255` chars at API layer), e.g., `"Grocery Run"` |
| `amount` | `numeric(12, 2)` | Yes | — | Exact decimal currency value; strictly `amount > 0` |
| `category` | `text` | Yes | — | Enum check: `'food'`, `'transport'`, `'utilities'`, `'entertainment'`, `'other'` |
| `expense_date` | `date` | Yes | `current_date` | Calendar date (`YYYY-MM-DD`) when the expense occurred |
| `notes` | `text` | No | `null` | Optional receipt details or memo (`<= 2000` chars) |
| `created_at` | `timestamptz` | Auto | `now()` | Timezone-aware creation timestamp |

**Indexes & Security:**
- `idx_expenses_category` on `(category)` accelerates `GET /api/v1/expenses?category=...` queries.
- `idx_expenses_date_created` on `(expense_date desc, created_at desc)` accelerates chronological listing.
- `alter table public.expenses enable row level security;` ensures direct public browser access is locked down while the Express backend authenticates securely on the server side.

### 1.4 Technology Stack & Scope Boundaries
- **Backend Runtime & Framework:** Node.js (Express 4)
- **Database:** Supabase (Managed PostgreSQL) via `@supabase/supabase-js`
- **Documentation:** OpenAPI 3.0.3 (`/openapi.json`) & Swagger UI (`/docs`)
- **Hosting & Deployment:** Vercel Serverless Functions (Node.js Fluid Compute) + `@vercel/functions` Custom Metrics
- **Testing:** Jest + Supertest

**Scope Boundaries:**
- *In Scope:* Full CRUD on `/api/v1/expenses`, category query filtering, strict payload & UUID validation, standardized JSON error responses (`400`, `404`, `500`), OpenAPI 3.0 specification, Swagger UI, automated unit tests, and production Vercel deployment.
- *Future Roadmap (Out of Current Scope):* Multi-user JWT authentication, monthly budget threshold alerts, CSV export, and pagination cursors.

---

## Stage 2: Codebase, Deployment & Automated Testing

### 2.1 Architecture & Code Organization
The codebase follows a clean **layered separation of concerns** so routing, HTTP response formatting, validation, and database queries remain decoupled and independently testable:

```text
+-------------------+       HTTPS / JSON       +---------------------------------+       SQL / REST       +------------------------+
|      Client       | -----------------------> |           API Server            | ---------------------> |        Database        |
| (Swagger UI, curl,|                          |  Node.js + Express on Vercel    |                        |  Supabase (PostgreSQL) |
|  Postman, Web App)| <----------------------- |  Routes -> Controllers -> Repos | <--------------------- |  Table: public.expenses|
+-------------------+   200 / 201 / 400 / 404  +---------------------------------+      JSON / Rows       +------------------------+
```

```text
.
├── api/
│   └── index.js                  # Vercel Serverless Function entrypoint
├── src/
│   ├── config/
│   │   └── supabase.js           # Stateless singleton Supabase client loader
│   ├── controllers/
│   │   └── expenseController.js  # HTTP handlers, status codes & Vercel Custom Metrics
│   ├── docs/
│   │   └── openapi.js            # Complete OpenAPI 3.0.3 specification
│   ├── middleware/
│   │   └── errorHandler.js       # Malformed JSON (400), route 404 & global 500 handlers
│   ├── repositories/
│   │   └── expenseRepository.js  # Supabase PostgreSQL CRUD data-access functions
│   ├── routes/
│   │   └── expenseRoutes.js      # Versioned Express router (/api/v1/expenses)
│   ├── validators/
│   │   └── expenseValidator.js   # Strict payload, category, ISO date & UUID validators
│   ├── app.js                    # Express app setup, CORS, JSON parser & Swagger UI
│   └── server.js                 # Local development HTTP server
├── supabase/
│   └── schema.sql                # PostgreSQL DDL, constraints, indexes & RLS
├── tests/
│   └── expenses.test.js          # 5 Jest + Supertest unit tests
├── .env.example                  # Environment variable template
├── package.json
├── README.md
├── SUBMISSION.md
└── vercel.json                   # Vercel serverless rewrite configuration
```

### 2.2 RESTful Design Decisions
1. **Versioned URIs (`/api/v1/...`):** Isolates the v1 contract so future schema evolutions can ship under `/api/v2` without breaking existing consumers.
2. **Noun-Based Plural Resource Paths (`/api/v1/expenses`):** Avoids RPC-style verbs in URLs (`/createExpense`, `/deleteExpense`) in favor of standard HTTP methods (`POST`, `GET`, `PUT`, `DELETE`).
3. **Defense-in-Depth Input Validation:** `src/validators/expenseValidator.js` validates data types, positive amounts (`> 0`), allowed categories, real calendar dates (rejecting impossible dates such as `2026-02-30`), and UUID formats *before* issuing database calls.
4. **Consistent JSON Error Envelopes:** Every `400`, `404`, and `500` response returns `{ "error", "message", "details?" }` in `application/json` — including malformed JSON syntax errors caught by `src/middleware/errorHandler.js`.

### 2.3 Serverless Deployment on Vercel
- `vercel.json` routes all incoming requests (`/(.*)`) to `/api/index.js`, which exports the Express application for Vercel Functions on Node.js Fluid Compute.
- Swagger UI assets (`swagger-ui.min.css`, `swagger-ui-bundle.min.js`, `swagger-ui-standalone-preset.min.js`) are loaded via Cloudflare CDN so `/docs` renders reliably in stateless serverless environments.
- Live endpoints verified in production:
  - Root Discovery: https://rest-api-seven-flame.vercel.app/
  - Health Check: https://rest-api-seven-flame.vercel.app/api/v1/health
  - Swagger UI: https://rest-api-seven-flame.vercel.app/docs
  - OpenAPI JSON: https://rest-api-seven-flame.vercel.app/openapi.json

### 2.4 Automated Unit Testing (5 Passing Unit Tests)
The test suite in `tests/expenses.test.js` uses **Jest** and **Supertest** while mocking `src/repositories/expenseRepository.js` so tests execute deterministically offline in `< 1s`.

Run tests locally with:

```bash
npm test
```

| # | Unit Test Case | Endpoint & Method | Verified Behavior | Status |
| :- | :--- | :--- | :--- | :--- |
| **1** | Create an expense & reject invalid input | `POST /api/v1/expenses` | Returns `201 Created` with created object on valid payload; returns `400 Bad Request` with field error details when `amount <= 0` or required fields are missing | **PASS** |
| **2** | Fetch all expenses & filter by category | `GET /api/v1/expenses` | Returns `200 OK` with `{ count, data }` for full list and applies `?category=food` query filter accurately | **PASS** |
| **3** | Fetch single expense by ID & handle missing ID | `GET /api/v1/expenses/{id}` | Returns `200 OK` when UUID exists and `404 Not Found` JSON error when UUID does not exist | **PASS** |
| **4** | Update an existing expense & handle errors | `PUT /api/v1/expenses/{id}` | Returns `200 OK` with updated record, `400 Bad Request` when `amount` is `0`, and `404 Not Found` for a non-existent UUID | **PASS** |
| **5** | Delete an expense & handle missing ID | `DELETE /api/v1/expenses/{id}` | Returns `200 OK` with deletion confirmation and deleted record, or `404 Not Found` when UUID does not exist | **PASS** |

**Test Runner Output:**
```text
PASS tests/expenses.test.js
  Expense / Budget Tracker RESTful API (/api/v1/expenses)
    ✓ 1. POST /api/v1/expenses — creates a new expense (201) and rejects invalid payloads (400)
    ✓ 2. GET /api/v1/expenses — fetches all expenses and supports ?category= filter (200)
    ✓ 3. GET /api/v1/expenses/:id — retrieves an expense by ID (200) and handles non-existent ID (404)
    ✓ 4. PUT /api/v1/expenses/:id — updates an existing expense (200) and handles 400 / 404
    ✓ 5. DELETE /api/v1/expenses/:id — deletes an expense (200) and handles non-existent ID (404)

Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

---

## Stage 3 (Part 1): OpenAPI / Swagger API Contract Summary

The full machine-readable OpenAPI 3.0.3 contract is served at https://rest-api-seven-flame.vercel.app/openapi.json and rendered interactively at https://rest-api-seven-flame.vercel.app/docs.

### 3.1 Endpoint Summary Table

| Method | Path | Summary | Query / Path Params | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service health check | None | `200 OK` | `500` |
| `POST` | `/api/v1/expenses` | Create a new expense | Body: `ExpenseInput` | `201 Created` | `400`, `500` |
| `GET` | `/api/v1/expenses` | List all expenses | Optional `?category=` | `200 OK` | `400`, `500` |
| `GET` | `/api/v1/expenses/{id}` | Retrieve expense by UUID | Path: `id` (UUID) | `200 OK` | `400`, `404`, `500` |
| `PUT` | `/api/v1/expenses/{id}` | Update expense by UUID | Path: `id` (UUID), Body: `ExpenseInput` | `200 OK` | `400`, `404`, `500` |
| `DELETE` | `/api/v1/expenses/{id}` | Delete expense by UUID | Path: `id` (UUID) | `200 OK` | `400`, `404`, `500` |

### 3.2 Request & Success Response Contracts

#### A. Create Expense — `POST /api/v1/expenses`
**Request Body (`application/json`):**
```json
{
  "title": "Grocery Run",
  "amount": 54.75,
  "category": "food",
  "expense_date": "2026-12-30",
  "notes": "Weekly vegetables, fruit, and milk"
}
```
*(`expense_date` is optional and defaults to the current UTC date `YYYY-MM-DD`; `notes` is optional.)*

**Response — `201 Created`:**
```json
{
  "message": "Expense created successfully.",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Grocery Run",
    "amount": 54.75,
    "category": "food",
    "expense_date": "2026-12-30",
    "notes": "Weekly vegetables, fruit, and milk",
    "created_at": "2026-12-30T14:22:54.000Z"
  }
}
```

#### B. List Expenses — `GET /api/v1/expenses` (and `?category=food`)
**Response — `200 OK`:**
```json
{
  "count": 1,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Grocery Run",
      "amount": 54.75,
      "category": "food",
      "expense_date": "2026-12-30",
      "notes": "Weekly vegetables, fruit, and milk",
      "created_at": "2026-12-30T14:22:54.000Z"
    }
  ]
}
```

#### C. Retrieve Single Expense — `GET /api/v1/expenses/{id}`
**Response — `200 OK`:**
```json
{
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Grocery Run",
    "amount": 54.75,
    "category": "food",
    "expense_date": "2026-12-30",
    "notes": "Weekly vegetables, fruit, and milk",
    "created_at": "2026-12-30T14:22:54.000Z"
  }
}
```

#### D. Update Expense — `PUT /api/v1/expenses/{id}`
**Request Body (`application/json`):**
```json
{
  "title": "Updated Grocery Run",
  "amount": 62.40,
  "category": "food",
  "expense_date": "2026-12-30",
  "notes": "Added extra household supplies"
}
```

**Response — `200 OK`:**
```json
{
  "message": "Expense updated successfully.",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Updated Grocery Run",
    "amount": 62.4,
    "category": "food",
    "expense_date": "2026-12-30",
    "notes": "Added extra household supplies",
    "created_at": "2026-12-30T14:22:54.000Z"
  }
}
```

#### E. Delete Expense — `DELETE /api/v1/expenses/{id}`
**Response — `200 OK`:**
```json
{
  "message": "Expense deleted successfully.",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Updated Grocery Run",
    "amount": 62.4,
    "category": "food",
    "expense_date": "2026-12-30",
    "notes": "Added extra household supplies",
    "created_at": "2026-12-30T14:22:54.000Z"
  }
}
```

### 3.3 Error Response Contracts (`400 Bad Request` & `404 Not Found`)

#### Example 1: `400 Bad Request` — Invalid Payload (Negative/Zero Amount or Missing Fields)
```json
{
  "error": "Bad Request",
  "message": "Expense validation failed.",
  "details": [
    "Field \"amount\" must be a number greater than 0.",
    "Field \"category\" is required."
  ]
}
```

#### Example 2: `400 Bad Request` — Malformed UUID Path Parameter
```json
{
  "error": "Bad Request",
  "message": "Invalid expense ID format. Expected a valid UUID.",
  "details": [
    "Parameter \"id\" (\"abc-123\") is not a valid UUID."
  ]
}
```

#### Example 3: `400 Bad Request` — Invalid Category Filter (`?category=luxury`)
```json
{
  "error": "Bad Request",
  "message": "Invalid category \"luxury\". Allowed values: food, transport, utilities, entertainment, other.",
  "details": [
    "Invalid category \"luxury\". Allowed values: food, transport, utilities, entertainment, other."
  ]
}
```

#### Example 4: `404 Not Found` — Non-Existent Expense UUID
```json
{
  "error": "Not Found",
  "message": "Expense with ID \"550e8400-e29b-41d4-a716-446655440099\" was not found."
}
```

---

## Stage 3 (Part 2): Developer & End-User Guide

### 4.1 Testing Visually in the Browser (No Setup Required)
1. Open **Swagger UI**: https://rest-api-seven-flame.vercel.app/docs
2. Expand **`POST /api/v1/expenses`**, click **Try it out**, review the pre-filled sample JSON payload, and click **Execute**.
3. Copy the returned `data.id` UUID from the `201 Created` response.
4. Expand **`GET /api/v1/expenses`**, **`GET /api/v1/expenses/{id}`**, **`PUT /api/v1/expenses/{id}`**, or **`DELETE /api/v1/expenses/{id}`**, click **Try it out**, paste the UUID (or select a `category` dropdown value), and click **Execute** to test the full lifecycle interactively.

### 4.2 End-to-End `curl` Walkthrough Against the Live API

#### Step 1: Check API Health
```bash
curl -s https://rest-api-seven-flame.vercel.app/api/v1/health
```

#### Step 2: Create a New Expense (`201 Created`)
```bash
curl -i -X POST https://rest-api-seven-flame.vercel.app/api/v1/expenses \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Internet Bill",
    "amount": 69.99,
    "category": "utilities",
    "expense_date": "2026-12-30",
    "notes": "Monthly fiber plan"
  }'
```
*(Copy the `"id"` returned in `"data"` and replace `<EXPENSE_ID>` in Steps 4–6 below.)*

#### Step 3: List All Expenses & Filter by Category (`200 OK`)
```bash
# All expenses
curl -s https://rest-api-seven-flame.vercel.app/api/v1/expenses

# Filtered by category
curl -s "https://rest-api-seven-flame.vercel.app/api/v1/expenses?category=utilities"
```

#### Step 4: Get a Single Expense by UUID (`200 OK`)
```bash
curl -i https://rest-api-seven-flame.vercel.app/api/v1/expenses/<EXPENSE_ID>
```

#### Step 5: Update an Existing Expense (`200 OK`)
```bash
curl -i -X PUT https://rest-api-seven-flame.vercel.app/api/v1/expenses/<EXPENSE_ID> \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Internet Bill (Upgraded Plan)",
    "amount": 79.99,
    "category": "utilities",
    "expense_date": "2026-12-30",
    "notes": "Upgraded to 500 Mbps"
  }'
```

#### Step 6: Delete an Expense (`200 OK`)
```bash
curl -i -X DELETE https://rest-api-seven-flame.vercel.app/api/v1/expenses/<EXPENSE_ID>
```

#### Step 7: Verify Error Handling (`400` and `404`)
```bash
# Triggers 400 Bad Request (negative amount)
curl -i -X POST https://rest-api-seven-flame.vercel.app/api/v1/expenses \
  -H "Content-Type: application/json" \
  -d '{"title": "Bad Entry", "amount": -10, "category": "food"}'

# Triggers 404 Not Found (valid UUID that does not exist)
curl -i https://rest-api-seven-flame.vercel.app/api/v1/expenses/550e8400-e29b-41d4-a716-446655440099
```

### 4.3 Running & Developing Locally

#### Prerequisites
- **Node.js** `>= 22.0.0` and `npm`
- A **Supabase** project (free tier works out of the box)

#### Setup Steps
1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/FernanBajador/rest-api.git
   cd rest-api
   npm install
   ```
2. **Initialize the database table:**
   Open your Supabase project's **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (or `.env`) and supply your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_KEY=your-supabase-service-role-or-secret-key
   PORT=3000
   NODE_ENV=development
   ```
4. **Run the automated unit tests:**
   ```bash
   npm test
   ```
5. **Start the local development server:**
   ```bash
   npm run dev
   ```
   - Local API Base URL: `http://localhost:3000`
   - Local Swagger UI: `http://localhost:3000/docs`
   - Local OpenAPI Spec: `http://localhost:3000/openapi.json`

### 4.4 Troubleshooting Guide

| HTTP Status | Common Cause | Resolution |
| :--- | :--- | :--- |
| `400 Bad Request` | `amount <= 0`, missing `title`/`category`, invalid `category` name, malformed JSON, or non-UUID `{id}` | Check the `details` array in the JSON response; ensure `category` is one of `food`, `transport`, `utilities`, `entertainment`, `other` and `amount > 0`. |
| `404 Not Found` | Expense UUID was already deleted / never existed, or URL is missing `/api/v1` prefix | Confirm the UUID via `GET /api/v1/expenses` and ensure endpoints start with `/api/v1/expenses`. |
| `500 Internal Server Error` | Missing `SUPABASE_URL` / `SUPABASE_KEY`, or `anon` key used without enabling optional `anon` RLS policies | Set the server-side `service_role` / secret key in `.env.local` (or Vercel Environment Variables), or uncomment the demo `anon` policies in `supabase/schema.sql`. |
