## nOperate Restaurant Portal – Implementation Plan

### 1. Foundation & Auth hardening ✅
- **Backend**
  - Finalize auth routes (`/auth/login`, `/auth/bootstrap-restaurant`, `/auth/create-user`) and error responses.
  - Add simple `/auth/me` endpoint to return current user + restaurant from JWT.
- **Frontend**
  - Add top-level loading / error handling for auth (global toast or banner).
  - Implement basic role-based redirects after login (e.g. Manager → Management home, Waiter → Team Member home).

### 2. Restaurant & Staff Management (Management side) ✅
- **Backend**
  - Endpoints for: list staff in a restaurant, get single staff member, update role/status, soft delete.
  - Endpoint for creating additional branches on a restaurant.
- **Frontend**
  - Management dashboard shell page (`/management`) with tabs: **Overview**, **Staff**, **Settings**.
  - **Create Staff Member** page and form wired to `/auth/create-user`.
  - Staff list table with filters by role and branch.

### 3. Mutual Base Portal (All restaurant staff roles) ✅
- **Backend**
  - Models & endpoints for: Performance snapshots, Daily Tasks, Attendance & Punctuality, Training, Incident Reports.
  - All endpoints scoped by `restaurantId` and user role.
- **Frontend**
  - Shared **My Performance** page (Daily/Weekly/Monthly scores).
  - **Daily Tasks** page with task list, completion toggle, timestamps.
  - **Attendance** page: check-in/check-out, shift history, late flag.
  - **Training** page: modules list, completion progress.
  - **Incident Report** modal/form used across roles.

### 4. Team Member Operations (Restaurant) ✅ (MVP)
- **Waiter / Waitress**
  - **Backend**: Order model and endpoints (create/modify order, push to kitchen, mark served).
  - **Frontend**: Order entry screen and **Active Orders** list with kitchen status.
- **Barista**
  - **Backend**: Drink order queue endpoints and QR event logging for machines.
  - **Frontend**: Drink queue view with timers and completion button.
- **Chef / Kitchen Staff**
  - **Backend**: Kitchen queue endpoints (received / in-progress / ready), waste report endpoints.
  - **Frontend**: Kitchen tracker board with statuses, timers, and waste report form.
- **Cleaner / Janitor**
  - **Backend**: Cleaning schedule model + QR verification events.
  - **Frontend**: Cleaning checklist per area with start/end QR confirmation.

### 5. Management Dashboards (Restaurant) ✅ (MVP)
- **Backend**
  - Aggregation endpoints for: Staff performance, Order efficiency (avg times, delays), Inventory snapshot, Waste & Incident metrics.
  - Basic inventory models (product, stock levels, expiry date, low stock threshold).
- **Frontend**
  - Management dashboard views:
    - **Staff Performance**: best/low performers, attendance issues.
    - **Order Efficiency**: average prep times, kitchen delay alerts.
    - **Inventory**: stock levels, low stock and expiring items.
    - **Waste & Incidents**: trend charts and latest alerts.

### 6. Executive Command Center (Restaurant network)
- **Backend**
  - Multi-restaurant aggregation endpoints (per restaurant code / branch): revenue, waste, compliance, incident counts.
  - Profit leakage analytics and basic scoring.
- **Frontend**
  - Executive dashboard pages:
    - **Owner Overview**: network health, total revenue, waste loss, compliance.
    - **Branch Comparison**: profitability & performance per branch.
    - **Alerts**: high-priority incidents and inventory issues.

### 7. Polishing & Production-readiness
- **Cross-cutting**
  - Role-based navigation and menu for Team Member / Management / Executive.
  - Loading, empty, and error states for all main pages.
  - Basic audit logging (who did what, when) on critical actions (orders, incidents, waste, staff changes).
  - Environment configuration for staging/production (API base URLs, Mongo connection, JWT secrets).


