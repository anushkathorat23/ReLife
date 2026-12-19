# ReLife | Repair Smart. Replace Wisely.

### A smarter way to manage products, repairs, and replacement decisions.

<p align="center">

**Repair • Track • Compare • Decide**

</p>

<p align="center">

A MERN-stack product lifecycle management platform that helps users track their products, understand repair expenses, and make informed repair-versus-replacement decisions.

</p>

<p align="center">

![MERN Stack](https://img.shields.io/badge/Stack-MERN-6C63FF)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248)
![Status](https://img.shields.io/badge/Status-Functional-success)

</p>

---

## 1. What is ReLife?

Have you ever wondered whether repairing your old laptop is worth the money, or whether buying a new one would be a better choice?

ReLife helps answer that question.

**ReLife is a full-stack product lifecycle and repair decision platform** that allows users to register electronics and household appliances, track repair expenses, record condition changes, monitor warranty dates, and compare repair costs against replacement costs.

It brings product information and maintenance history into one place and provides a transparent, rule-based comparison to help users make informed decisions.

### The problem

When a product breaks down, its purchase details, repair bills, warranty dates, and condition history are often scattered or forgotten.

This can lead to:

- Spending repeatedly on repairs without understanding the total cost.
- Replacing products that could still be useful.
- Losing track of warranty periods.
- Making decisions based on guesswork rather than recorded information.

### The ReLife solution

ReLife keeps these details organized and uses user-provided repair and replacement estimates to show a clear financial comparison.

The platform helps users understand their product's lifecycle while keeping the final decision in their hands.

## 2. What makes ReLife different?

- **Transparent recommendations:** Every decision displays the calculation, matched rule, and reason.
- **Complete product history:** Purchase details, repairs, condition changes, and saved decisions stay connected to the product.
- **Separate cost tracking:** Completed repair expenses are kept separate from upcoming or pending repair costs.
- **Dynamic warranty status:** Warranty information is calculated from dates entered by the user.
- **Privacy-focused accounts:** Users can only access their own inventory and related records.
- **Practical decision support:** No artificial intelligence predictions or unsupported product lifespan claims.

> ReLife provides decision support, not professional repair advice or a guaranteed financial outcome. All estimates and warranty details depend on information entered by the user.

## 3. Features

### User Authentication

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected pages and APIs.
- User-specific data access.
- Profile management and password change.

### Product Management

- Add, view, edit, and delete products.
- Store product name, brand, category, purchase date, price, condition, and warranty details.
- Search and filter products.
- Sort inventory using supported fields.
- View products in organized layouts.

### Repair and Maintenance Tracking

- Record repair issue, date, cost, and status.
- Edit or delete repair records.
- Track completed, pending, and in-progress repairs.
- Calculate completed repair spending separately from upcoming costs.

### Condition History

- Record condition changes such as Excellent, Good, Fair, Poor, and Damaged.
- Add dates and notes to condition updates.
- Maintain a history of previous conditions.
- Update the current product condition when a new entry is recorded.

### Repair vs Replace Decision Tool

- Enter estimated repair and replacement costs.
- Compare both options using six predefined decision rules.
- View recommendations, calculations, and explanations.
- Save decision history for future reference.
- Display a disclaimer with every recommendation.

### Warranty Monitoring

- Active warranties.
- Warranties expiring within 30 days.
- Expired warranties.
- Products with no warranty information recorded.

### Dashboard and Product Lifecycle

- Inventory overview and summary statistics.
- Repair expense information.
- Warranty statistics.
- Product lifecycle timeline.
- Recent activity and product history.

### Profile Management

- Update display name.
- Change password.
- View account information.
- Sign out securely.

## 4. Application Preview

### Landing Page

![ReLife Landing Page](docs/screenshots/landing-page.png)

### Dashboard

![ReLife Dashboard](docs/screenshots/dashboard.png)

### Product Management

![My Products](docs/screenshots/my-products.png)

### Repair Tracking

![Repair Tracking](docs/screenshots/repair-tracking.png)

### Repair vs Replace Decision Tool

![Decision Tool](docs/screenshots/decision-tool.png)

### Product Lifecycle

![Product Lifecycle](docs/screenshots/lifecycle.png)

### Warranty Management

![Warranty Management](docs/screenshots/warranty.png)

### User Profile

![User Profile](docs/screenshots/profile.png)

## 5. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18 | Component-based user interface |
| Frontend Tooling | Vite 6 | Development server and build |
| Routing | React Router 6 | Page navigation |
| Styling | Plain CSS | Responsive layouts and styling |
| Backend | Node.js | Server runtime |
| API | Express.js 4 | REST API and middleware |
| Database | MongoDB Atlas | Persistent data storage |
| ODM | Mongoose 8 | Database models and validation |
| Authentication | JWT | Protected user sessions |
| Password Security | bcryptjs | Password hashing |
| Configuration | dotenv | Environment variables |
| Middleware | cors | Cross-origin access control |

The application uses plain CSS and does not depend on Tailwind, Bootstrap, Material UI, Redux, or external AI prediction services.

## 6. System Architecture

```text
                  USER
                   |
                   v
        React Frontend + Vite
          (localhost:5173)
                   |
           API Requests (/api)
                   |
                   v
          Express REST API
          (localhost:5000)
                   |
        +----------+----------+
        |          |          |
        v          v          v
   Authentication Product   Repair &
   Middleware    Controller Condition
        |          |          |
        +----------+----------+
                   |
          Decision & Dashboard
              Controllers
                   |
                   v
            Mongoose Models
                   |
                   v
              MongoDB Atlas
```

### Data Ownership and Calculations

- User identity comes from the verified authentication token.
- The backend derives `ownerId` from the authenticated user.
- Product and related record queries are scoped to the owner.
- Repair totals and warranty status are calculated dynamically.
- Product deletion handles related repair, condition history, and decision records.
- The frontend communicates with the backend through API requests.

## 7. Project Structure

```text
ReLife/
├── README.md
├── docs/
│   └── screenshots/
│       ├── landing-page.png
│       ├── dashboard.png
│       ├── my-products.png
│       ├── repair-tracking.png
│       ├── decision-tool.png
│       ├── lifecycle.png
│       ├── warranty.png
│       └── profile.png
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/
│       ├── context/
│       ├── data/
│       ├── pages/
│       ├── services/
│       ├── styles/
│       └── utils/
└── server/
    ├── .env.example
    ├── package.json
    ├── server.js
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    └── utils/
```

### Backend Responsibilities

| Folder | Responsibility |
|---|---|
| `models/` | MongoDB schemas for users, products, repairs, condition history, and decision records |
| `controllers/` | Business logic and API operations |
| `routes/` | REST API endpoint definitions |
| `middleware/` | Authentication, sanitization, and error handling |
| `utils/` | Validation, calculations, constants, and decision rules |
| `config/` | Database connection setup |

### Frontend Responsibilities

| Folder | Responsibility |
|---|---|
| `pages/` | Application screens |
| `components/` | Reusable UI elements |
| `context/` | Authentication state |
| `services/` | API communication and token handling |
| `styles/` | CSS styling and responsive layouts |
| `utils/` | Formatting and frontend helper functions |

## 8. Installation and Setup

### Prerequisites

- Node.js v18 or higher.
- npm.
- MongoDB Atlas account or compatible MongoDB instance.
- Git.
- A modern web browser.

### Clone the Repository

```bash
git clone https://github.com/anushkathorat23/ReLife.git
cd ReLife
```

### Install Backend Dependencies

```bash
cd server
npm install
```

### Install Frontend Dependencies

Open a terminal from the project root:

```bash
cd client
npm install
```

## 9. MongoDB Configuration

1. Create a MongoDB Atlas account.
2. Create a cluster.
3. Add a database user with suitable permissions.
4. Configure Network Access for your development IP.
5. Open Connect and select Drivers.
6. Copy your MongoDB connection string.
7. Add the connection string to your backend environment file.

For local testing, Atlas may allow a temporary network access rule such as `0.0.0.0/0`. Avoid leaving broad access enabled in a production environment.

## 10. Environment Variables

Create a file named `server/.env`.

```env
PORT=5000
MONGO_URI=mongodb+srv://<db_username>:<db_password>@<cluster-host>.mongodb.net/relife?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_ORIGIN=http://localhost:5173
```

Replace the placeholder values with your own private configuration.

**Security Note:** Never commit `server/.env`, database credentials, or JWT secrets to GitHub. The repository includes a safe `.env.example` template.

## 11. Run the Application

Open two terminals from the project root.

### Terminal 1: Backend

```bash
cd server
npm run dev
```

Backend:

```text
http://localhost:5000
```

### Terminal 2: Frontend

```bash
cd client
npm run dev
```

Frontend:

```text
http://localhost:5173
```

Open the frontend URL in your browser.

Vite forwards `/api` requests to the backend.

### Build Frontend

```bash
cd client
npm run build
```

## 12. API Overview

Base URL:

```text
/api
```

Protected routes require a valid JWT:

```http
Authorization: Bearer <token>
```

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register user |
| POST | `/auth/login` | Log in |
| GET | `/auth/profile` | Get profile |
| PUT | `/auth/profile` | Update profile |
| PUT | `/auth/change-password` | Change password |
| GET | `/products` | Get owned products |
| POST | `/products` | Create product |
| GET | `/products/:id` | Get product details |
| PUT | `/products/:id` | Update product |
| DELETE | `/products/:id` | Delete product and related records |
| GET | `/products/:id/repairs` | Get product repairs |
| POST | `/products/:id/repairs` | Add repair |
| PUT | `/repairs/:id` | Update repair |
| DELETE | `/repairs/:id` | Delete repair |
| GET | `/products/:id/conditions` | Get condition history |
| POST | `/products/:id/conditions` | Add condition update |
| GET | `/products/:id/decisions` | Get decision history |
| POST | `/products/:id/decisions` | Evaluate and save decision |
| GET | `/dashboard/stats` | Dashboard summary |
| GET | `/products/:id/lifecycle` | Product lifecycle timeline |

API responses use a consistent success/error structure. Validation failures return client error responses, while authentication and ownership checks protect private resources.

## 13. Repair vs Replace Decision Engine

ReLife uses six predefined rules, R1 to R6, to evaluate repair and replacement options.

The engine compares the estimated repair cost with the replacement cost and uses available product information, including condition, repair history, and lifespan estimates where applicable.

### Decision Rules

ReLife evaluates six rules in strict order. The first matching rule determines the recommendation.

| Rule | Condition | Recommendation |
|---|---|---|
| R1 | Repair cost is 75% or more of replacement cost | Replace |
| R2 | Product condition is Poor or Damaged, at least 3 repairs are recorded, and repair cost is 40% or more of replacement cost | Replace |
| R3 | Repair cost is 30% or less of replacement cost, and condition is Excellent or Good | Repair |
| R4 | Both lifespan estimates are available, repair cost per year is less than or equal to replacement cost per year, and repair ratio is below 75% | Repair |
| R5 | Both lifespan estimates are available, and repair cost per year is greater than replacement cost per year | Replace |
| R6 | None of the previous rules match | Evaluate Both Options |

### Rule Thresholds

- High repair ratio: 75%
- Moderate repair ratio: 40%
- Low repair ratio: 30%
- High repair count: 3 or more repairs

### Important Decision Logic

- Rules are evaluated in order from R1 to R6.
- The first matching rule wins.
- Historical repair spending is displayed separately.
- Past repair expenses are not used to justify a replacement recommendation.
- Lifespan-based comparisons are used only when both lifespan estimates are valid and greater than zero.
- The final recommendation is based on the entered estimates and predefined rules, not AI prediction.

### Example Calculation

Suppose a user enters:

- Repair estimate: ₹8,000
- Replacement estimate: ₹35,000
- Completed repair spending: ₹15,000

Repair-to-replacement ratio:

```text
Repair Ratio = Repair Estimate / Replacement Estimate × 100

             = 8,000 / 35,000 × 100

             = 22.9%
```

Cost difference:

```text
Replacement Cost - Repair Cost

35,000 - 8,000 = ₹27,000
```

The engine evaluates the inputs against its rules and displays the matching recommendation with the calculation and explanation.

**Important:** Historical repair spending is shown separately. It is not automatically added to the current repair estimate to produce a guaranteed recommendation.

## 14. Testing and Verification

Testing was performed through frontend builds, backend syntax checks, API requests against the running Express server and MongoDB Atlas, and manual browser workflows.

### Technical Checks

| Test | Result |
|---|---|
| Frontend production build | Passed, 73 modules transformed |
| Backend JavaScript syntax checks | Passed across checked server modules |
| `git diff --check` | Passed |
| Live MongoDB connection | Verified |
| API health endpoint | Verified |

### Backend and Security Testing

| Area | Verified Behavior |
|---|---|
| Authentication | Registration, login, protected routes, password change |
| Session Security | Old JWT rejected after password change |
| Products | Create, update, delete, required-field validation |
| Ownership | Cross-user product access rejected |
| Repairs | Completed cost and pending cost tracked separately |
| Conditions | Condition update and history entry recorded |
| Decision Tool | Decision calculation and saved history verified |
| Warranty | Status calculated from entered dates |
| Profile | Profile update and password change tested |
| Input Handling | Missing body, malformed JSON, oversized request, and future repair date rejected |
| Product Deletion | Related record endpoints become inaccessible after deletion |

### Manual Frontend Testing

| Workflow | Result |
|---|---|
| Login and logout | Verified |
| Protected dashboard redirection | Verified |
| Product creation and details | Verified |
| Repair creation, edit, and delete | Verified |
| Condition history update | Verified |
| Decision evaluation and saved history | Verified |
| Warranty update and status display | Verified |
| Lifecycle timeline | Verified |
| Profile update | Verified |
| Search and filters | Verified |
| Empty inventory dashboard | Verified |
| Mobile layout at 360px | Verified |
| Tablet layout at 768px | Verified |
| Desktop layout at 1280px | Verified |

The browser checks confirmed that the tested screens fit their viewports without horizontal scrolling.

> Product deletion was tested through the API and related endpoints. Physical removal of every related MongoDB document was not separately inspected directly in the database during this verification.

## 15. Code0 AI-Assisted Development

Code0 was used during the backend security review and improvement stage. Its suggestions were reviewed before implementation, and the resulting changes were checked through syntax validation, frontend build, and live API testing.

### Activity 1: Architecture Review

**Goal:** Understand the existing backend structure and identify areas needing improvement.

**Code0 Assistance:**
- Reviewed backend routes, controllers, models, middleware, and utilities.
- Identified possible security and data consistency concerns.
- Produced an architecture review without modifying project files.

**Independent Verification:**
- Compared findings with the existing code.
- Checked the reported behavior against the current API design.

**Outcome:** A list of backend improvements was prepared before making changes.

### Activity 2: Backend Security Audit

**Goal:** Identify problems that could affect authentication, validation, and data integrity.

**Code0 Assistance:**
- Reviewed password-change behavior and JWT validity.
- Examined request-body validation and error handling.
- Identified future-date validation gaps.
- Reviewed condition-history consistency and product deletion.
- Examined resource ownership responses and profile update behavior.

**Independent Verification:**
- Reviewed the reported issues against backend controllers and middleware.
- Confirmed which improvements were appropriate for the project.

**Outcome:** A security and consistency improvement plan was created.

### Activity 3: Security and Consistency Fixes

**Goal:** Implement approved backend improvements.

**Code0 Assistance:**
- Added token-version checking so password changes invalidate older JWTs.
- Improved request-body validation and error responses.
- Rejected future repair and condition dates.
- Improved condition-history consistency.
- Added transaction handling for condition updates and product deletion.
- Improved handling of malformed and oversized requests.
- Added validation for empty or unrelated profile updates.
- Improved resource ownership behavior.

**Independent Verification:**
- Ran backend syntax checks.
- Built the frontend.
- Tested password change and old-token rejection.
- Tested invalid requests and ownership isolation.
- Tested product deletion and related endpoints.

**Outcome:** The approved implementation tasks were completed, and the changed backend behavior was checked using live API requests.

### AI Development Approach

AI tools were used to support coding, review, and debugging. The implementation was checked against the project requirements and tested before being treated as complete.

The project also used Antigravity during earlier development stages for frontend structure, UI implementation, backend integration, and documentation review.

## 16. Security Improvements

- Passwords are hashed using bcrypt.
- JWT authentication protects private APIs.
- Password changes invalidate previous tokens.
- Ownership is derived from the authenticated user.
- Product and related record access is owner-scoped.
- Request validation rejects invalid inputs.
- Sanitization middleware helps protect against unsafe query input.
- Centralized error handling provides consistent API responses.
- Environment secrets are kept outside source control.
- Product deletion and condition-history operations use transaction handling where supported.

## 17. Known Limitations

- Repair and replacement costs are entered manually by the user.
- ReLife does not predict remaining product lifespan using AI or machine learning.
- Warranty details are not verified with manufacturers.
- Recommendations are based on predefined rules and user-entered information.
- No external repair-shop pricing or resale-price API is connected.
- MongoDB transaction support depends on a compatible replica-set deployment. If transactions are unavailable, transaction-dependent operations return an error rather than silently proceeding without the intended protection.
- The project is currently designed and tested as a local development application.
- An automated unit and integration test suite is not yet included.

## 18. Future Scope

Possible future improvements include:

- Repair shop integration and verified repair estimates.
- Receipt and invoice uploads.
- Warranty reminders and manufacturer verification.
- Product resale value estimates.
- Sustainability insights and e-waste tracking.
- Repair history export and printable reports.
- More detailed total cost of ownership analysis.
- Automated regression and integration testing.
- Cloud deployment with production monitoring.

## 19. Project Information

**Project:** ReLife - Repair vs Replace Decision Platform  
**Developer:** Anushka Thorat  
**GitHub:** [anushkathorat23/ReLife](https://github.com/anushkathorat23/ReLife)  
**Assessment:** Frigga Cloud Software Developer Intern MERN Practical Assessment

---

<p align="center">

### ReLife

**Repair Smart. Replace Wisely.**

A practical way to keep track of what you own, what you spend, and what to do next.

</p>
