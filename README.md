# ReLife — Repair vs Replace Decision Platform

**Tagline:** *Repair Smart. Replace Wisely.*

ReLife is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) asset lifecycle and maintenance decision platform built as a Software Developer Intern assessment project for Frigga Cloud. Users register electronics and household appliances, track repair expenses and condition updates, monitor warranties dynamically, and evaluate whether repairing an item makes financial sense compared to replacing it using transparent, rule-based calculations.

**Live Demo:** https://relife-frontend.onrender.com  
**Backend API:** https://relife-backend-34gm.onrender.com  
**GitHub Repository:** https://github.com/anushkathorat23/ReLife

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
14. [Screenshots & Demo](#screenshots--demo)
15. [AI-Assisted Development Documentation](#ai-assisted-development-documentation)
16. [Code0 VS Code Extension – Development Activities](#code0-vs-code-extension--development-activities)
17. [Project Information](#project-information)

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
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/
│       ├── context/AuthContext.jsx
│       ├── data/sampleData.js
│       ├── pages/
│       ├── services/
│       │   ├── api.js
│       │   └── relifeStore.js
│       ├── styles/
│       └── utils/
└── server/
    ├── .env.example
    ├── package.json
    ├── server.js
    ├── config/db.js
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    └── utils/
```

### Important Architecture Files

**Frontend**
- `client/src/App.jsx` — Public and protected route definitions.
- `client/src/context/AuthContext.jsx` — Authentication state and login/register/profile API integration.
- `client/src/services/api.js` — API requests and JWT attachment.
- `client/src/components/` — Shared UI components.
- `client/src/pages/` — Application pages.
- `client/src/utils/` — Formatting, decision rules, warranty helpers, and constants.

**Backend**
- `server/server.js` — Express entry point and MongoDB startup.
- `server/config/db.js` — MongoDB connection helper.
- `server/routes/` — API route definitions.
- `server/controllers/` — Business logic and database operations.
- `server/models/` — Mongoose schemas.
- `server/middleware/` — Authentication, sanitization, and error handling.
- `server/utils/` — Validation, warranty calculation, decision rules, and constants.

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
2. Go to **Database Access** and create a database user with read/write permissions to your database.
3. Go to **Network Access** and add your current IP address.
4. Click **Connect -> Drivers -> Node.js**, copy your SRV connection string, insert your database name (`/relife`), and place it in `server/.env` as `MONGO_URI`.
5. Collections (`users`, `products`, `repairs`, `conditionhistories`, `decisionrecords`) and indexes are created automatically by Mongoose when the server runs.

> **DNS Note:** `server/server.js` configures DNS servers before connecting to help resolve `mongodb+srv://` records on networks where the default resolver has trouble with SRV lookups.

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

Evaluated in strict order (`first match wins`) using:

`ratio = nextRepairCost / replacementCost`

| Rule | Condition | Recommendation Label |
| --- | --- | --- |
| **R1** | `ratio >= 0.75` | `Replacement May Be Worth Considering` |
| **R2** | Condition is `Poor` or `Damaged` AND `repairCount >= 3` AND `ratio >= 0.40` | `Replacement May Be Worth Considering` |
| **R3** | `ratio <= 0.30` AND condition is `Excellent` or `Good` | `Repair May Be More Economical` |
| **R4** | Both lifespans entered AND `repairCostPerYear <= replaceCostPerYear` AND `ratio < 0.75` | `Repair May Be More Economical` |
| **R5** | Both lifespans entered AND `repairCostPerYear > replaceCostPerYear` | `Replacement May Be Worth Considering` |
| **R6** | Anything else | `Both Options Should Be Evaluated` |

All recommendations are rule-based and use user-provided values. They are not guarantees or predictions of product lifespan.

---

## Testing Performed & Verified Results

Testing included frontend build validation, backend syntax checks, and API integration testing using Node HTTP scripts against Express and MongoDB Atlas.

### Verified Areas

- **Frontend Production Build**: `npm --prefix client run build` succeeded cleanly (`73 modules transformed`).
- **Backend Syntax Validation**: `node --check` passed on backend server, controllers, routes, middleware, and utility modules.
- **Authentication**: Registration, password validation, duplicate email rejection, login, invalid credentials, protected route rejection, profile updates, password change verification, and password hash non-exposure.
- **Product CRUD & Isolation**: Required/range/date validation, ownerId spoofing rejection, search and filtering, automatic initial condition history, cross-user access restriction, and cascade deletion.
- **Repair Tracking**: Completed repair expense totals, pending/in-progress cost separation, edit/delete operations, validation, ownership checks, and calculated totals.
- **Condition Tracking**: Validation, default dates, history preservation, latest condition synchronization, and dated history updates.
- **Decision Rules (R1–R6)**: All six rules verified against the PRD example. The example includes ₹15,000 historical repair expense, ₹8,000 estimated next repair, ₹35,000 replacement, 22.9% repair ratio, and ₹27,000 cost difference. Save and no-save decision behavior was checked.
- **Dashboard, Lifecycle & Profile**: Dashboard metrics, category expenses, lifecycle timeline ordering, profile product count, and cross-user data isolation.

### Testing Scope

Backend and API flows were tested programmatically. The frontend production build and backend syntax were also validated. Full interactive browser testing across every page, device size, and browser has not been claimed as complete.

---

## Known Limitations

- **Interactive browser QA**: Automated API and build checks were completed, but a full browser-based walkthrough of every workflow, console, and responsive state should be performed separately before final release.
- **Repair Overview Fetching**: The Repairs page loads owned products and fetches repair records per product. This is suitable for personal inventory scale but may require optimization for large inventories.
- **Static Showcase & Legacy Store File**: `client/src/pages/LandingPage.jsx` uses `sampleData.js` strictly for its non-interactive public dashboard preview. `client/src/services/relifeStore.js` remains on disk but is unused by application routes.
- **Decision Thresholds**: The decision rules use fixed educational thresholds. They are transparent defaults, not scientifically validated financial advice.
- **Warranty Information**: Warranty status is based only on dates entered by the user and is not verified with manufacturers.
- **Product Condition**: Condition is self-reported and is not automatically measured by the application.
- **Session Logout**: Logout clears the client-side token. A copied JWT remains valid until it expires unless the server-side authentication strategy is extended to support token revocation.

---

## Screenshots & Demo

### Live Application

- **Frontend:** https://relife-frontend.onrender.com
- **Backend Health Check:** https://relife-backend-34gm.onrender.com/api/health
- **GitHub Repository:** https://github.com/anushkathorat23/ReLife

### Screenshots

Capture screenshots from the running application and add the image files to `docs/screenshots/` in the repository.

| Screen | Screenshot |
| --- | --- |
| Landing Page | `docs/screenshots/landing-page.png` |
| Login Page | `docs/screenshots/login-page.png` |
| Dashboard Overview | `docs/screenshots/dashboard.png` |
| My Products | `docs/screenshots/my-products.png` |
| Product Details & Decision Tool | `docs/screenshots/decision-tool.png` |
| Warranty Overview & Lifecycle | `docs/screenshots/warranties-lifecycle.png` |

Once the files are committed, they can be displayed directly in this README using Markdown image links, for example:

```md
![ReLife Dashboard](docs/screenshots/dashboard.png)
```

---

## AI-Assisted Development Documentation

AI assistance was used as a coding and architectural assistant across development milestones. The following documents the assistance, independent verification, and outcomes.

### 1. Frontend Architecture, UI Design System & Responsive Pages

- **AI-assisted**: Structuring reusable React components (`AppShell`, `DecisionPanel`, `ProductTable`, `RepairForm`, `Timeline`, `StatusBadge`, `ConfirmDialog`), plain-CSS design tokens (`variables.css`), and multi-page layouts.
- **Independently checked & tested**: Reviewed CSS rules against PRD dependency constraints (plain CSS only, no Tailwind/Bootstrap/chart libraries), and confirmed `npm --prefix client run build` passes cleanly.
- **Final result**: Polished multi-page React interface with no third-party UI frameworks.

### 2. Backend Schema Design, Security Middleware & Authentication Integration

- **AI-assisted**: Implementing Mongoose models (`User`, `Product`, `Repair`, `ConditionHistory`, `DecisionRecord`), JWT `authMiddleware`, NoSQL `$`-operator sanitization, `authController`, and connecting React `AuthContext` + `api.js` (`relife_token`).
- **Independently checked & tested**: Inspected user projection and password hashing, ran API integration tests for registration, duplicate rejection, invalid logins, protected routes, token-based reload restoration, and password changes.
- **Final result**: Working end-to-end JWT authentication with password hashes excluded from responses.

### 3. Domain Modules (Products, Repairs, Condition, Decision R1–R6, Dashboard & Lifecycle)

- **AI-assisted**: Building backend controllers (`productController`, `repairController`, `conditionController`, `decisionController`, `dashboardController`), PRD decision evaluator (`decisionRules.js`), dynamic warranty calculation (`warranty.js`), and wiring React workspace pages via `api.js`.
- **Independently checked & tested**: Verified all six decision rules against the PRD worked example, confirmed Completed vs Pending repair separation, checked dynamic warranty status and non-persistence of repair totals on Product, and verified cross-user ownerId isolation.
- **Final result**: Full-stack MERN data flow replacing the earlier local store across authenticated workspace pages.

### 4. Pre-Submission Security & Documentation Audit

- **AI-assisted**: Creating README documentation, reviewing `.gitignore`, and scanning the workspace for accidental secrets or leftover demo credentials.
- **Independently checked & tested**: Inspected `server/.env.example` and `.gitignore`; replaced real MongoDB Atlas cluster/credential values in `.env.example` with safe placeholders; ran frontend build and backend syntax validations.
- **Final result**: Repository documentation and environment configuration prepared for public submission.

---

## Code0 VS Code Extension – Development Activities

**Required assessment tool:** [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

Code0 was used during the development and review process as an AI-assisted tool to help understand the codebase, inspect implementation issues, and support debugging and validation. AI suggestions were reviewed rather than accepted blindly.

The following activities describe the Code0-assisted review and development work. Include only the activities you personally performed with Code0 and can explain during the assessment.

### 1. Codebase Understanding & Architecture Review

- **Task**: Review the existing ReLife project structure and understand the React frontend, Express backend, API routes, controllers, Mongoose models, and shared utilities.
- **How Code0 helped**: Assisted in navigating and understanding the relationships between modules and identifying the flow of data from the UI to the database.
- **Independent verification**: Reviewed the actual project files, route definitions, controller logic, and model relationships.
- **Outcome**: Improved understanding of the application architecture and how frontend requests connect to backend operations.

### 2. Backend Error Handling Review

- **Task**: Review and improve the central Express error handler.
- **How Code0 helped**: Assisted in identifying an issue where unexpected server errors could expose raw error messages in API responses.
- **Independent verification**: Inspected the error-handling middleware and checked its syntax and expected response behavior.
- **Outcome**: Updated the handler to return a generic client-facing error while retaining detailed server-side logging.

### 3. Condition History Logic Debugging

- **Task**: Review condition-history updates when a user adds a record with an earlier date.
- **How Code0 helped**: Assisted in identifying a potential issue where a backdated history entry could incorrectly replace the current product condition.
- **Independent verification**: Manually tested dated condition-history updates and checked that the latest condition remained current while older records were preserved in history.
- **Outcome**: Corrected the condition update logic to respect date order.

### 4. CORS Configuration Review

- **Task**: Review backend cross-origin request handling for local development and deployed frontend use.
- **How Code0 helped**: Assisted in reviewing the origin allowlist configuration and identifying the need to permit only expected frontend origins.
- **Independent verification**: Inspected the CORS configuration and checked the intended development and production origin settings.
- **Outcome**: Updated the CORS allowlist configuration to support the expected frontend origins.

### 5. API Validation & Testing Review

- **Task**: Review API workflows and common invalid or unauthorized request scenarios.
- **How Code0 helped**: Assisted in identifying validation, authentication, ownership, and error-handling cases worth testing.
- **Independent verification**: Ran available API integration checks and inspected response status codes and database behavior for the tested scenarios.
- **Outcome**: Improved confidence in API behavior and helped identify issues before submission.

> **AI Tool Usage Note:** Code0 was used as an assistant for code understanding, review, debugging, and testing support. Final code changes and test outcomes were inspected and verified independently. The application does not rely on AI at runtime.

---

## Project Information

**Project Name:** ReLife – Repair vs Replace Decision Platform  
**Tagline:** Repair Smart. Replace Wisely.  
**Project Type:** Full-Stack MERN Application  
**Purpose:** Software Developer Intern Technical Assessment  
**Repository:** https://github.com/anushkathorat23/ReLife  
**Live Demo:** https://relife-frontend.onrender.com  
**Backend API:** https://relife-backend-34gm.onrender.com  
**Database:** MongoDB Atlas  
**Frontend:** React.js + Vite  
**Backend:** Node.js + Express.js  
**Styling:** Plain CSS

