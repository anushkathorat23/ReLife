# ReLife — Repair vs Replace Decision Platform

**Tagline:** *Repair Smart. Replace Wisely.*

ReLife is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) asset lifecycle and maintenance decision platform built as a Software Developer Intern assessment project for Frigga Cloud. Users register electronics and household appliances, track repair expenses and condition updates, monitor warranties dynamically, and evaluate whether repairing an item makes financial sense compared to replacing it using transparent, rule-based calculations.

> **Honesty Principles:** ReLife uses **zero AI/ML predictions** and **no external pricing APIs**. All recommendations are labelled *"may be"*, never guaranteed, show the exact arithmetic and rule that triggered them, and keep past repair spending separated from the next repair-versus-replace decision.

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Main Features](#main-features)
3. [Tech Stack](#tech-stack)
4. [System Architecture & Data Flow](#system-architecture--data-flow)
5. [Project Folder Structure](#project-folder-structure)
6. [Setup & Installation](#setup--installation)
7. [MongoDB Atlas Setup](#mongodb-atlas-setup)
8. [Environment Variables](#environment-variables)
9. [Running Frontend & Backend](#running-frontend--backend)
10. [API Overview](#api-overview)
11. [Decision Support Rules (R1–R6)](#decision-support-rules-r1r6)
12. [Testing Performed & Verified Results](#testing-performed--verified-results)
13. [Known Limitations](#known-limitations)
14. [Screenshots](#screenshots)
15. [AI-Assisted Development Documentation](#ai-assisted-development-documentation)

---

## Problem Statement

When a laptop, smartphone, or home appliance breaks down, owners often guess whether to repair or replace it because purchase records, repair bills, condition notes, and warranty dates are scattered. Guessing leads to either repeated uneconomical repairs or premature replacement that wastes money and increases e-waste. ReLife consolidates ownership records and turns user-entered costs and condition into a transparent, step-by-step decision comparison.

---

## Main Features

- **User Authentication & Account Isolation**: Registration, login, and protected routes backed by `bcryptjs` password hashing and `jsonwebtoken` (7-day JWTs). Every database query filters strictly by `ownerId` extracted from the verified token.
- **Product Registry & Management (`/products`)**: Add, view, edit, and cascade-delete products with search, multi-filter (`category`, `condition`, `warranty`), sorting (`newest`, `repairCost`, `purchaseDate`, `age`, `name`), and Table/Card views. Registering a product automatically creates its initial condition history entry.
- **Repair & Maintenance Tracking (`/repairs`, Product Details -> Repairs)**: Full repair CRUD. **Total Repair Expense** counts `Completed` repairs only, while `Pending` and `In Progress` quotes are displayed separately as *Upcoming / Pending Cost*.
- **Condition Tracking (Product Details -> Condition)**: Log manual condition updates (`Excellent`, `Good`, `Fair`, `Poor`, `Damaged`) with dates and notes; updates `Product.condition` while preserving full history.
- **Dynamic Warranty Monitoring (`/warranties`)**: Computes `Active`, `Expiring Soon` (within 30 days), `Expired`, and `Not Recorded` dynamically relative to today's date (never stale in the database).
- **Repair vs Replace Decision Tool (`/decision-tool`, Product Details -> Decision Tool)**: Evaluates rules **R1–R6** in strict order, displays ratio, cost difference, optional annual cost comparison, and saves a `DecisionRecord` only when the user clicks **Save to History**.
- **Lifecycle Summary & Timeline (`/lifecycle`, Product Details -> Lifecycle)**: Merges purchase registration, warranty start/end dates, repairs, condition updates, and saved decisions sorted by date.
- **Dashboard Analytics (`/dashboard`) & Alerts**: Summarises registered count, completed repair spending, warranty status counts, category expense breakdown bar chart, high-repair items (`>= 50%` of purchase price), maintenance alerts, replacement considerations, and Topbar/Sidebar alerts.
- **Profile Management (`/profile`)**: Displays live registered product count, updates display name, and changes password after verifying the current password.

---

## Tech Stack

Only minimal, PRD-approved dependencies are used—no external UI kits (Tailwind, Bootstrap, Material UI), no third-party chart libraries, and no AI SDKs:

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router DOM 6, Plain CSS (CSS custom properties, Grid, Flexbox) |
| **Backend** | Node.js, Express.js 4, Mongoose 8 |
| **Database** | MongoDB Atlas |
| **Security & Config** | `bcryptjs` (salt rounds: 10), `jsonwebtoken`, `cors`, `dotenv`, custom NoSQL `$`-operator sanitizer |

---

## System Architecture & Data Flow

```text
Browser (React SPA · Vite :5173)
   │  fetch() JSON requests + Authorization: Bearer <jwt>
   │  (Vite dev proxy forwards /api -> http://localhost:5000)
   ▼
Express.js REST API (:5000)
   ├── Security & Parsing: cors -> express.json -> sanitizeMiddleware
   ├── Auth Middleware: verifies JWT, loads User, sets req.userId
   ├── Routes -> Controllers -> Pure Utilities (warranty.js, decisionRules.js)
   └── Central Error Handler ({ success: false, message, errors })
   ▼
MongoDB Atlas (Mongoose Models)
   ├── users
   ├── products           (indexed on ownerId; no stored repair totals or warranty status)
   ├── repairs            (indexed on ownerId, productId)
   ├── conditionhistories (indexed on ownerId, productId)
   └── decisionrecords    (indexed on ownerId, productId)
```

### Data Ownership & Dynamic Calculation Design
- `ownerId` and `productId` are never accepted from `req.body`; controllers derive `ownerId` exclusively from `req.userId` and verify ownership on `:id` routes (`403 Forbidden` / `404 Not Found`).
- Deleting a product cascades cleanly across linked `Repair`, `ConditionHistory`, and `DecisionRecord` documents in the same controller action.
- Computed totals (`totalRepairCost`, `pendingRepairCost`, `repairCount`) and `warrantyStatus` are aggregated/computed dynamically on read rather than persisted on `Product`.

---

## Project Folder Structure

```text
ReLife/
├── .gitignore
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js               # Vite config with /api proxy to localhost:5000
│   └── src/
│       ├── App.jsx                  # Public & ProtectedRoute route definitions
│       ├── main.jsx
│       ├── components/              # AppShell, Sidebar, Topbar, DecisionPanel, RepairForm,
│       │                            # ProductTable, Timeline, ConditionMeter, StatusBadge,
│       │                            # ConfirmDialog, LoadingSkeleton, Toast, ProtectedRoute
│       ├── context/AuthContext.jsx  # JWT session state, login/register/profile API integration
│       ├── data/sampleData.js       # Static showcase data used only in LandingPage preview
│       ├── pages/                   # LandingPage, LoginPage, RegisterPage, DashboardPage,
│       │                            # ProductsPage, ProductFormPage, ProductDetailsPage,
│       │                            # RepairsPage, WarrantiesPage, DecisionToolPage,
│       │                            # LifecyclePage, ProfilePage, NotFoundPage
│       ├── services/
│       │   ├── api.js               # fetch() wrapper attaching Bearer token from relife_token
│       │   └── relifeStore.js       # Legacy Stage 2-5 local store (unused by app routes)
│       ├── styles/                  # variables.css, base.css, layout.css, components.css,
│       │                            # dashboard.css, pages.css, landing.css, login.css
│       └── utils/                   # constants.js, decisionRules.js, formatters.js, warranty.js
└── server/
    ├── .env.example                 # Safe environment variable template (no real secrets)
    ├── package.json
    ├── server.js                    # Express entry point & MongoDB startup
    ├── config/db.js                 # Mongoose connection helper
    ├── controllers/                 # authController, productController, repairController,
    │                                # conditionController, decisionController, dashboardController
    ├── middleware/                  # authMiddleware, sanitizeMiddleware, errorHandler
    ├── models/                      # User, Product, Repair, ConditionHistory, DecisionRecord
    ├── routes/                      # authRoutes, productRoutes, repairRoutes, dashboardRoutes
    └── utils/                       # constants.js, validators.js, warranty.js, decisionRules.js
```

---

## Setup & Installation

### Prerequisites
- **Node.js** v18 or higher (tested with Node.js v24)
- **npm** (included with Node.js)
- A **MongoDB Atlas** cluster (or compatible MongoDB instance)

### Install Dependencies

Install backend and frontend dependencies separately:

```bash
cd server
npm install

cd ../client
npm install
```

---

## MongoDB Atlas Setup

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Go to **Database Access** and create a database user with read/write permissions to your database (note the username and password; avoid committing them anywhere).
3. Go to **Network Access** and add your current IP address (or `0.0.0.0/0` temporarily during local assessment testing).
4. Click **Connect -> Drivers -> Node.js**, copy your SRV connection string, insert your database name (`/relife`), and place it in `server/.env` as `MONGO_URI`.
5. Collections (`users`, `products`, `repairs`, `conditionhistories`, `decisionrecords`) and indexes are created automatically by Mongoose when the server runs.

> **DNS Note:** `server/server.js` configures `dns.setServers(['8.8.8.8', '8.8.4.4'])` before connecting to help resolve `mongodb+srv://` records reliably on networks where the default local DNS resolver drops SRV lookups.

---

## Environment Variables

Copy `server/.env.example` to `server/.env` and fill in your own private values:

```bash
cp server/.env.example server/.env
```

Variables in `server/.env.example`:

| Variable | Description | Example Placeholder |
| --- | --- | --- |
| `PORT` | Port the Express server listens on | `5000` |
| `MONGO_URI` | MongoDB Atlas connection string | `mongodb+srv://<db_username>:<db_password>@<cluster-host>.mongodb.net/relife?retryWrites=true&w=majority` |
| `JWT_SECRET` | Random secret used to sign JWT tokens | `replace_with_a_long_random_jwt_secret` |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |

> Never commit `server/.env` or place real credentials inside `.env.example`.

---

## Running Frontend & Backend

Open **two terminals** from the project root:

**Terminal 1 — Start the Backend (`http://localhost:5000`):**
```bash
cd server
npm run dev
```
*(Or `npm start` for a standard non-watch run. Starting from `server/` ensures `dotenv` reads `server/.env`.)*

**Terminal 2 — Start the Frontend (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

Visit `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

To build the frontend production bundle:
```bash
cd client
npm run build
```

---

## API Overview

Base URL: `/api` (protected endpoints require `Authorization: Bearer <token>`).

### Health & Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service & MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Validate input, hash password, create user, return JWT (`201`) |
| `POST` | `/api/auth/login` | Public | Verify credentials, return JWT (`200`) or generic `401` |
| `GET` | `/api/auth/profile` | Private | Get user profile with real `productCount` |
| `PUT` | `/api/auth/profile` | Private | Update display name or change password (requires `currentPassword`) |

### Products, Repairs, Condition, Decision & Dashboard
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Private | List owned products with `search`, `category`, `condition`, `warranty`, `sort`, `order` |
| `POST` | `/api/products` | Private | Create product + initial `ConditionHistory` entry (`201`) |
| `GET` | `/api/products/:id` | Private | Get product details, dynamic totals, `lifecycleSummary`, and merged `timeline` |
| `PUT` | `/api/products/:id` | Private | Update owned product fields |
| `DELETE` | `/api/products/:id` | Private | Delete product and cascade delete its repairs, conditions, and decisions |
| `GET` | `/api/products/:id/repairs` | Private | List repairs + `totalCompletedCost`, `pendingCost`, `count` |
| `POST` | `/api/products/:id/repairs` | Private | Log a repair linked to the verified product (`201`) |
| `PUT` | `/api/repairs/:id` | Private | Edit an owned repair record |
| `DELETE` | `/api/repairs/:id` | Private | Delete an owned repair record |
| `GET` | `/api/products/:id/condition-history` | Private | List condition updates newest first |
| `POST` | `/api/products/:id/condition-history` | Private | Insert `ConditionHistory` record and update `Product.condition` (`201`) |
| `POST` | `/api/products/:id/decision` | Private | Run R1–R6 evaluation; saves `DecisionRecord` only when `save: true` |
| `GET` | `/api/products/:id/decision-history` | Private | List saved decisions newest first |
| `GET` | `/api/dashboard/stats` | Private | Aggregated dashboard metrics, alerts, category expenses, and activity feed |

---

## Decision Support Rules (R1–R6)

Evaluated in strict order (`first match wins`) using `ratio = nextRepairCost / replacementCost`:

| Rule | Condition | Recommendation Label |
| --- | --- | --- |
| **R1** | `ratio >= 0.75` | `Replacement May Be Worth Considering` |
| **R2** | Condition is `Poor` or `Damaged` AND `repairCount >= 3` AND `ratio >= 0.40` | `Replacement May Be Worth Considering` |
| **R3** | `ratio <= 0.30` AND condition is `Excellent` or `Good` | `Repair May Be More Economical` |
| **R4** | Both lifespans entered AND `repairCostPerYear <= replaceCostPerYear` AND `ratio < 0.75` | `Repair May Be More Economical` |
| **R5** | Both lifespans entered AND `repairCostPerYear > replaceCostPerYear` | `Replacement May Be Worth Considering` |
| **R6** | Anything else | `Both Options Should Be Evaluated` |

---

## Testing Performed & Verified Results

1. **Frontend Production Build**: `npm --prefix client run build` succeeded cleanly (`✓ 73 modules transformed`, CSS + JS bundle built with exit code `0`).
2. **Backend Syntax Validation**: `node --check` passed on `server/server.js`, controllers, routes, middleware, and utility modules.
3. **Module & Live Vite-Proxy Integration Tests (Node HTTP scripts against Express + MongoDB Atlas)**:
   - **Authentication**: Registration (`201`), short-password rejection (`400`), duplicate email (`409`), login (`200` / invalid `401`), unauthenticated `/api/auth/profile` rejection (`401`), profile updates, password change verification, and zero password-hash exposure.
   - **Product CRUD & Isolation**: Required/range/date validation (`400`), spoofed `ownerId` ignored, search/warranty filter/age sort, automatic initial `ConditionHistory` creation, cross-user `403` isolation, and cascade deletion across repairs/conditions/decisions.
   - **Repair Tracking**: `Completed`-only expense totals separated from `Pending`/`In Progress` upcoming costs, `PUT` recalculation, `DELETE`, validation (`400`), ownership isolation (`403`), and verification that raw `Product` documents store no repair totals.
   - **Condition Tracking**: Validation (`400`), default date handling, history preservation newest-first, and `Product.condition` sync.
   - **Decision Rules (R1–R6)**: Verified all six rules including the PRD Section 15 worked example (`₹15,000` historical, `₹8,000` repair, `₹35,000` replacement -> `22.9%`, `₹27,000` difference, rule `R3`, mandatory disclaimer), single-lifespan fallback (`R6`), and `save: false` vs `save: true` persistence.
   - **Dashboard, Lifecycle & Profile**: Verified `GET /api/dashboard/stats` metrics, high-repair/maintenance/replacement flags, category expenses, merged date-sorted product `timeline`, profile `productCount`, and zero cross-user leakage through the live `http://localhost:5173/api` proxy. Temporary test accounts and records were cleaned up after testing.

---

## Known Limitations

- **Real Chrome Browser UI Testing Pending**: During the final full-stack QA pass, the Chrome DevTools browser audit could not attach because Chrome remote debugging (`chrome://inspect/#remote-debugging` / `DevToolsActivePort`) was not active. All backend endpoints and Vite-proxy API flows were verified programmatically, while live interactive DOM/console/responsive walkthroughs in Chrome after backend integration are still pending manual or DevTools-enabled browser testing.
- **Repair Overview Fetching**: Following the PRD endpoint list strictly (no global `GET /api/repairs` route), `RepairsPage` loads owned products via `GET /api/products` and fetches per-product repairs in parallel via `GET /api/products/:id/repairs`, which is designed for personal inventory scale.
- **Static Showcase & Legacy Store File**: `client/src/pages/LandingPage.jsx` uses `sampleData.js` strictly for its non-interactive public dashboard preview, and `client/src/services/relifeStore.js` remains on disk unused by any application route.

---

## Screenshots

*(Add screenshots captured from the running app at `http://localhost:5173` before final submission.)*

| Screen | Placeholder |
| --- | --- |
| **Landing Page** | `<!-- Add screenshot: docs/screenshots/landing-page.png -->` |
| **Login Page (Split View)** | `<!-- Add screenshot: docs/screenshots/login-page.png -->` |
| **Dashboard Overview** | `<!-- Add screenshot: docs/screenshots/dashboard.png -->` |
| **My Products (Table / Cards)** | `<!-- Add screenshot: docs/screenshots/my-products.png -->` |
| **Product Details & Decision Tool** | `<!-- Add screenshot: docs/screenshots/decision-tool.png -->` |
| **Warranty Overview & Lifecycle** | `<!-- Add screenshot: docs/screenshots/warranties-lifecycle.png -->` |

---

## AI-Assisted Development Documentation

AI assistance (Antigravity) was used as a coding and architectural assistant across staged milestones. Below is an accurate summary of what was generated with AI assistance, what was independently verified, and the observed outcome:

### 1. Frontend Architecture, UI Design System & Responsive Pages
- **AI-assisted**: Structuring reusable React components (`AppShell`, `DecisionPanel`, `ProductTable`, `RepairForm`, `Timeline`, `StatusBadge`, `ConfirmDialog`), plain-CSS design tokens (`variables.css`), and multi-page layouts.
- **Independently checked & tested**: Reviewed CSS rules against PRD dependency constraints (plain CSS only, no Tailwind/Bootstrap/chart libraries), verified mobile/tablet/desktop styles earlier during frontend Stage 5 QA, and confirmed `npm --prefix client run build` passes cleanly.
- **Final result**: Polished multi-page React interface matching the ReLife plum-coral-lavender design system with zero third-party UI frameworks.

### 2. Backend Schema Design, Security Middleware & Authentication Integration
- **AI-assisted**: Implementing Mongoose models (`User`, `Product`, `Repair`, `ConditionHistory`, `DecisionRecord`), JWT `authMiddleware`, NoSQL `$`-operator sanitization, `authController`, and connecting React `AuthContext` + `api.js` (`relife_token`).
- **Independently checked & tested**: Inspected `User` projection and password hashing (`bcryptjs` rounds: 10), ran API integration tests for registration, duplicate rejection (`409`), invalid logins (`401`), protected routes (`401`), token-based reload restoration, and password changes.
- **Final result**: Working end-to-end JWT authentication with demo auth logic removed and no password hashes leaked in responses.

### 3. Domain Modules (Products, Repairs, Condition, Decision R1–R6, Dashboard & Lifecycle)
- **AI-assisted**: Building backend controllers (`productController`, `repairController`, `conditionController`, `decisionController`, `dashboardController`), PRD decision evaluator (`decisionRules.js`), dynamic warranty calculation (`warranty.js`), and wiring all React workspace pages via `api.js`.
- **Independently checked & tested**: Verified all six decision rules R1–R6 against the PRD worked example, confirmed `Completed` vs `Pending` repair separation, checked dynamic `warrantyStatus` and non-persistence of repair totals on `Product`, fixed three UI state-transition flashes spotted during code review (`LifecyclePage`, `ProductDetailsPage`, `DecisionToolPage`), and verified cross-user `ownerId` isolation (`403` / empty lists).
- **Final result**: Complete full-stack MERN data flow replacing `relifeStore` across every authenticated workspace page.

### 4. Pre-Submission Security & Documentation Audit
- **AI-assisted**: Creating `README.md`, hardening `.gitignore`, and scanning the workspace for accidental secrets or leftover demo credentials.
- **Independently checked & tested**: Inspected `server/.env.example`, `.gitignore`, and workspace file search results; discovered and replaced real MongoDB Atlas cluster/credential values inside `server/.env.example` with safe placeholders; ran final `npm --prefix client run build` and `node --check` validations.
- **Final result**: Repository documented honestly with `.gitignore` protection and sanitized `.env.example` ready for Git initialization and submission.
