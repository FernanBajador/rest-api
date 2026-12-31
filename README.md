# Expense / Budget Tracker RESTful API

A complete, production-ready RESTful API built with **Node.js (Express)**, **Supabase (PostgreSQL)**, **OpenAPI 3.0 / Swagger UI**, and **Vercel Serverless Functions**.

- **Live API:** `https://rest-api-seven-flame.vercel.app`
- **Interactive Swagger UI:** `https://rest-api-seven-flame.vercel.app/docs`
- **OpenAPI 3.0 JSON Spec:** `https://rest-api-seven-flame.vercel.app/openapi.json`

---

## Project Overview

Managing personal expenses across scattered notes, receipts, or spreadsheets makes it difficult to track spending consistently. The **Expense / Budget Tracker API** solves this problem by providing a centralized, validated RESTful backend that allows users and client applications to create, list, filter by category, retrieve, update, and delete personal expenses securely in a cloud PostgreSQL database.

---

## Architecture Diagram

```text
+-------------------+       HTTPS / JSON       +---------------------------------+       SQL / REST       +------------------------+
|      Client       | -----------------------> |           API Server            | ---------------------> |        Database        |
| (Browser, Swagger |                          |  Node.js + Express (Vercel)     |                        |  Supabase (PostgreSQL) |
|  UI, Postman, App)| <----------------------- |  Routes → Controllers → Repos   | <--------------------- |  Table: public.expenses|
+-------------------+   200 / 201 / 400 / 404  +---------------------------------+      JSON / Rows       +------------------------+
```

---

## API Design Choices

- **URI Versioning (`/api/v1`):** Prefixing all resource routes with `/api/v1` allows future breaking changes (e.g., `/api/v2`) to be introduced without breaking existing clients.
- **Plural Resource Naming (`/expenses`):** Using a plural noun instead of verbs (like `/getExpenses` or `/deleteExpense`) follows standard REST conventions and keeps URLs predictable.
- **Proper HTTP Methods:** Actions are expressed via standard HTTP verbs (`POST` to create, `GET` to read, `PUT` to update, `DELETE` to delete).
- **Meaningful HTTP Status Codes:** Returns `201 Created` on creation, `200 OK` on successful reads/updates/deletes, `400 Bad Request` on invalid payloads or malformed UUIDs, `404 Not Found` for missing records/routes, and `500 Internal Server Error` for unexpected failures.
- **Strict Validation & RLS Security:** Requests are validated before hitting the database (`amount > 0`, valid category enum, valid ISO date, valid UUID), and Row Level Security (RLS) is enabled on Supabase so browser clients cannot bypass the API server.

---

## Project Structure

```text
.
├── api/
│   └── index.js                  # Vercel Serverless Function entrypoint
├── src/
│   ├── config/
│   │   └── supabase.js           # Singleton Supabase client configuration
│   ├── controllers/
│   │   └── expenseController.js  # HTTP handlers, status codes & Vercel Custom Metrics
│   ├── docs/
│   │   └── openapi.js            # Complete OpenAPI 3.0.3 specification
│   ├── middleware/
│   │   └── errorHandler.js       # Centralized 400 / 404 / 500 JSON error middleware
│   ├── repositories/
│   │   └── expenseRepository.js  # Supabase PostgreSQL data-access layer
│   ├── routes/
│   │   └── expenseRoutes.js      # Versioned Express router (/api/v1/expenses)
│   ├── validators/
│   │   └── expenseValidator.js   # Strict input & UUID validation helpers
│   ├── app.js                    # Express app assembly & Swagger UI setup
│   └── server.js                 # Local HTTP server entrypoint
├── supabase/
│   └── schema.sql                # PostgreSQL table, constraints, indexes & RLS setup
├── tests/
│   └── expenses.test.js          # Jest + Supertest unit tests covering full CRUD & errors
├── .env.example                  # Template environment variables
├── .gitignore
├── package.json
├── README.md
└── vercel.json                   # Vercel serverless routing configuration
```

---

## 1. Supabase Database Setup

1. Create a new project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **`service_role` / Secret key** (`SUPABASE_KEY`) — recommended for backend servers because RLS is enabled on `public.expenses` while keeping direct browser access blocked. *(If testing with an `anon` key instead, uncomment the optional `anon` policies at the bottom of `supabase/schema.sql`.)*

## 2. Environment Configuration (`.env`)

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Fill in your Supabase credentials:

```env
SUPABASE_URL=[https://your-project-ref.supabase.co](https://your-project-ref.supabase.co)
SUPABASE_KEY=your-supabase-service-role-or-secret-key
PORT=3000
NODE_ENV=development
```

## 3. Local Development & Testing

Install dependencies:

```bash
npm install
```

Run the unit test suite (runs offline with mocked repository calls):

```bash
npm test
```

Start the local server:

```bash
npm run dev
```

- **API Root:** `http://localhost:3000/`
- **Interactive Swagger UI:** `http://localhost:3000/docs`
- **OpenAPI 3.0 JSON Spec:** `http://localhost:3000/openapi.json`

## 4. RESTful API Endpoints

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/expenses` | Create a new expense | `201`, `400` |
| `GET` | `/api/v1/expenses` | List all expenses (optional `?category=food`) | `200`, `400` |
| `GET` | `/api/v1/expenses/{id}` | Retrieve a single expense by UUID | `200`, `400`, `404` |
| `PUT` | `/api/v1/expenses/{id}` | Update an existing expense by UUID | `200`, `400`, `404` |
| `DELETE` | `/api/v1/expenses/{id}` | Delete an expense by UUID | `200`, `400`, `404` |

## 5. Deploying to Vercel

1. Push this repository to GitHub or install the Vercel CLI (`npm i -g vercel`).
2. Add `SUPABASE_URL` and `SUPABASE_KEY` under **Project Settings → Environment Variables** in Vercel (or via `vercel env add`).
3. Run `vercel --prod` to deploy. `vercel.json` routes all requests to `api/index.js` running on Node.js Fluid Compute.

---

## 6. CI/CD Pipeline (GitHub Actions + Vercel)

This project implements a two-stage **Continuous Integration / Continuous Deployment (CI/CD)** pipeline in `.github/workflows/ci-cd.yml`.

### 1. Chosen Tools
- **GitHub Actions (CI/CD Orchestration):** Natively integrated with the GitHub repository to automatically validate syntax, execute the Jest + Supertest unit/integration suite on every push and pull request, package immutable release artifacts, and gate production deployments.
- **Vercel Serverless Platform (Production Deployment Target):** Hosts the Express RESTful API on Node.js Fluid Compute using prebuilt CI deployment artifacts (`vercel build --prod` + `vercel deploy --prebuilt --prod`).

### 2. Required GitHub Secrets
Configure the following secrets in your GitHub repository under **Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Where to Find It | Purpose |
| :--- | :--- | :--- |
| `VERCEL_TOKEN` | [Vercel Account Settings → Tokens](https://vercel.com/account/tokens) | Authenticates the Vercel CLI in GitHub Actions |
| `VERCEL_ORG_ID` | `.vercel/project.json` (`orgId`) after running `npx vercel link` | Identifies your Vercel Personal Account or Team |
| `VERCEL_PROJECT_ID` | `.vercel/project.json` (`projectId`) after running `npx vercel link` | Identifies the target `rest-api` project on Vercel |

### 3. How to Manually Trigger the Pipeline (`workflow_dispatch`)
In addition to automatic triggers on `push` (`main`, `feature/*`) and `pull_request` (`main`), you can run the full pipeline manually at any time:

1. Open the **GitHub Repository** (`https://github.com/FernanBajador/rest-api`).
2. Click the **Actions** tab in the top navigation bar.
3. Select **CI/CD Pipeline** from the left-hand workflows sidebar.
4. Click the **Run workflow** dropdown button on the right.
5. Select the **`main`** branch and click the green **Run workflow** button.

### 4. Step-by-Step Pipeline Walkthrough

```text
Push to main / feature/* (or PR / Manual Dispatch)
  │
  ▼
[Job 1: CI] Checkout & Setup Node.js 20 (with npm cache)
  │
  ▼
Install Clean Dependencies (`npm ci`) & Validate Syntax (`npm run build` / `node --check`)
  │
  ▼
Run Jest + Supertest Unit & Integration Tests (`npm test`) ──► (Fails fast if any test fails)
  │
  ▼
Package & Upload Deployable Tarball Artifact (`expense-api-dist.tar.gz`)
  │
  ▼
Deployment Gate (`needs: ci` + branch MUST be `main` on `push` or `workflow_dispatch`)
  │
  ▼
[Job 2: CD] Download Verified Artifact & Pull Vercel Production Config (`vercel pull`)
  │
  ▼
Build & Deploy Prebuilt Output to Vercel Production (`vercel build --prod` → `vercel deploy --prebuilt --prod`)
  │
  ▼
Post-Deployment Smoke Test (`curl` with retries → `GET https://rest-api-seven-flame.vercel.app/api/v1/health` == `200 OK`)
```

---

## 6. CI/CD Pipeline (GitHub Actions + Vercel)

This project implements a two-stage **Continuous Integration / Continuous Deployment (CI/CD)** pipeline in `.github/workflows/ci-cd.yml`.

### 1. Chosen Tools
- **GitHub Actions (CI/CD Orchestration):** Natively integrated with the GitHub repository to automatically validate syntax, execute the Jest + Supertest unit/integration suite on every push and pull request, package immutable release artifacts, and gate production deployments.
- **Vercel Serverless Platform (Production Deployment Target):** Hosts the Express RESTful API on Node.js Fluid Compute using prebuilt CI deployment artifacts (`vercel build --prod` + `vercel deploy --prebuilt --prod`).

### 2. Required GitHub Secrets
Configure the following secrets in your GitHub repository under **Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Where to Find It | Purpose |
| :--- | :--- | :--- |
| `VERCEL_TOKEN` | [Vercel Account Settings → Tokens](https://vercel.com/account/tokens) | Authenticates the Vercel CLI in GitHub Actions |
| `VERCEL_ORG_ID` | `.vercel/project.json` (`orgId`) after running `npx vercel link` | Identifies your Vercel Personal Account or Team |
| `VERCEL_PROJECT_ID` | `.vercel/project.json` (`projectId`) after running `npx vercel link` | Identifies the target `rest-api` project on Vercel |

### 3. How to Manually Trigger the Pipeline (`workflow_dispatch`)
In addition to automatic triggers on `push` (`main`, `feature/*`) and `pull_request` (`main`), you can run the full pipeline manually at any time:

1. Open the **GitHub Repository** (`https://github.com/FernanBajador/rest-api`).
2. Click the **Actions** tab in the top navigation bar.
3. Select **CI/CD Pipeline** from the left-hand workflows sidebar.
4. Click the **Run workflow** dropdown button on the right.
5. Select the **`main`** branch and click the green **Run workflow** button.

### 4. Step-by-Step Pipeline Walkthrough

```text
Push to main / feature/* (or PR / Manual Dispatch)
  │
  ▼
[Job 1: CI] Checkout & Setup Node.js 20 (with npm cache)
  │
  ▼
Install Clean Dependencies (`npm ci`) & Validate Syntax (`npm run build` / `node --check`)
  │
  ▼
Run Jest + Supertest Unit & Integration Tests (`npm test`) ──► (Fails fast if any test fails)
  │
  ▼
Package & Upload Deployable Tarball Artifact (`expense-api-dist.tar.gz`)
  │
  ▼
Deployment Gate (`needs: ci` + branch MUST be `main` on `push` or `workflow_dispatch`)
  │
  ▼
[Job 2: CD] Download Verified Artifact & Pull Vercel Production Config (`vercel pull`)
  │
  ▼
Build & Deploy Prebuilt Output to Vercel Production (`vercel build --prod` → `vercel deploy --prebuilt --prod`)
  │
  ▼
Post-Deployment Smoke Test (`curl` with retries → `GET https://rest-api-seven-flame.vercel.app/api/v1/health` == `200 OK`)
```
