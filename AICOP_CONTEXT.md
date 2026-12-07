# AICOP — Project Context & Reference Summary

> **Status:** Web Application (`database.sql`, `aicop-node`, `aicop-react`) built and verified via TypeScript checks and production builds.
> **Initial Build Scope:** Web Application (`aicop-react` + `aicop-node`) + Database (`database.sql`). Mobile Application (`aicop-flutter`) will be built in a later phase.

---

## 1. Workspace Folder Structure

Root directory: `c:\Users\ruchitha\AICOP`

| Path | Current State | Purpose |
| :--- | :--- | :--- |
| `aicop-react/` | Empty directory | React web application (initial build target) |
| `aicop-node/` | Empty directory | Node.js backend REST API / server (initial build target) |
| `aicop-flutter/` | Empty directory | Flutter mobile application for field Agents (later phase) |
| `database.sql` | Empty file (`0 bytes`) | SQL database schema & seed script |
| `prototype/` | Reference UI prototype | Static HTML/CSS/JS UI reference |

### Prototype Files (`prototype/`)

**Implemented UI Reference Pages & Assets:**
- `index.html` — Core application shell (collapsible sidebar, top navbar, notifications popover, officer profile modal, logout action)
- `dashboard.html` — Command & Operations Dashboard
- `agents.html` — Agents Management page
- `officers.html` — Police Officers Management page
- `incidents.html` — Incident Management page
- `operations.html` — Operations Management page
- `style.css` — Shared design tokens, shell styles, and module styles
- `index.js` — Client-side navigation, mock data, filters, CRUD modals, and workflow interactions

**Empty Placeholder HTML Files (`0 bytes` — UI to be designed using the `style.css` design system & functional doc):**
- `communicationandnotifications.html`
- `users.html`
- `roles.html`
- `audit.html`
- `categories.html`
- `districts.html`
- `subdivisions.html`
- `circles.html`
- `policestations.html`

---

## 2. UI Prototype Summary (`prototype/`)

### Design System (`style.css`)
- **Typography:** `Inter` (UI sans-serif) and `JetBrains Mono` (IDs, counts, timestamps, tabular numbers)
- **Theme & Palette:** Light mode (`#F5F7FB` page background, `#FFFFFF` surface cards, `#E2E8F0` borders, `#F1F5F9` hover tint, `#0F172A` / `#475569` / `#94A3B8` text hierarchy)
- **Accents:** Gradient highlights for active nav/KPIs (Indigo-Violet `#4F7DF3 → #7C3AED`, Rose `#F43F5E → #FB7185`, Cyan-Green `#06B6D4 → #4ADE80`, Amber-Orange `#F59E0B → #EA580C`)
- **Shell Dimensions:** `268px` collapsible left sidebar, `68px` top navbar, responsive mobile drawer with backdrop

### Navigation Structure (`index.html`)
- **Primary Section:**
  - `Dashboard`
  - `Agents`
  - `Officers`
  - `Incidents`
  - `Operations`
  - `Communication and Notification`
- **Management Section:**
  - `Users`
  - `Roles`
  - `Audit`
  - `Master` (collapsible accordion, closed by default): `Categories`, `Districts`, `Sub divisions`, `Circles`, `Police Stations`
- **Top Bar:** Sidebar toggle, `AICOP / <Active Page>` breadcrumb, Alerts bell popover (4 recent notifications with unread count + jump to Notifications page), Officer Profile avatar modal, Logout button.

### Implemented Prototype Modules
1. **Dashboard (`dashboard.html`):**
   - Filter bar: `All` reset button + `Year`, `Division`, `Sub Division`, `Police Station` dropdowns.
   - 8 clickable KPI cards (`Total Incidents`, `Unassigned`, `Assigned`, `In Progress`, `Active Operations`, `Pending Nominations`, `Resolved`, `Escalated`) linking to filtered Incidents views.
   - Visualizations: *Incidents by stage* (donut + 6 stage tiles), *Incidents by priority & force activity* (progress bars), interactive SVG *Incident density map by jurisdiction* (High/Medium/Low color-coded sectors with click drill-down), *Operations & agent nominations* summary, and *Incidents by category* (Top 5 bars).
2. **Agents (`agents.html`):**
   - Total count badge/filter, name search, table (`S.no`, `Agent ID`, `Agent Name`, `Phone`, `Police Station`, `Reg. Date`, `Status`, `Actions`).
   - Add/Edit modal (`Full Name`, `Mobile`, `Email`, `Gender`, `DOB`, `Account Status` [`Active`, `Inactive`, `Pending`], `Address`, cascading `District → Division → Sub-Division → Circle → Police Station`), Details modal, Delete confirmation modal.
3. **Officers (`officers.html`):**
   - Search by name/ID/rank, table (`Officer ID`, `Officer Name`, `Rank`, `Police Station`, `Status`, `Actions`).
   - Add/Edit modal (`Full Name`, `Badge / PIS Number`, `Rank / Designation` [`DGP` through `Police Constable`], `Mobile`, `Email`, `Department`, `Date of Joining`, `Reporting Officer / Supervisor`, cascading jurisdiction, `Username`, `Account Status`, `Profile Photo URL`), detailed Officer Profile & Activity modal, Delete confirmation modal.
4. **Incidents (`incidents.html`):**
   - Search + filters (`Priority`, `Status`: `Pending`, `Under Review`, `Assigned`, `In Progress`, `Resolved`) + sort + pagination.
   - Multi-section Create/Edit modal:
     - *A. Incident Information* (`Title`, `Category`, `Priority`, `Date`, `Time`, `Description`)
     - *B. Location Information* (cascading jurisdiction + `Exact Location`, optional `Latitude` / `Longitude`)
     - *C. Evidence & Attachments* (images, videos, documents, supporting note)
     - *D. Assign To* (`Unassigned`, `Police Officer` checklist, `Agent` checklist, or `Department` select)
   - Incident Details modal (status updates, assignment management, activity history) and Delete confirmation.
5. **Operations (`operations.html`):**
   - 4 KPI cards (`Total Operations`, `Pending Approval`, `Approved & Ongoing`, `Completed Operations`).
   - Status tabs (`All`, `Drafts`, `Pending Approval`, `Approved / Registration`, `Ongoing`, `Completed`, `Rejected`) + filters (`Search`, `District`, `Police Station`, `Type`, `Year`).
   - Multi-section Create/Edit modal:
     - *A. Basic Information* (Auto ID, `Name`, `Type/Category`, `Description`, `Objective`)
     - *B. Schedule Information* (`Date`, `Start Time`, `End Time`, `Expected Duration`)
     - *C. Location Information* (cascading jurisdiction + `Exact Operation Location`, optional `Map Coordinates / Pin`)
     - *D. Agent Requirements* (`Required Number of Agents`, `Registration Deadline`, `Eligibility`, `Instructions`)
     - *E. Additional Information* (`Supporting Documents`, `Emergency Contact`, `Special Instructions`)
     - *F. Submission* (`Save as Draft` or `Submit for Approval`)
   - Operation Command Details modal: approval workflow/history, agent registration list (approve/reject accepted agents), operation communication feed, attendance marking (`Present`/`Absent`), and post-operation completion reports.

---

## 3. Functional Specification Summary (`AICOP – Application User Roles`)

### Applications & User Roles
- **Web Application (`aicop-react` + `aicop-node`):**
  - **Super Admin:** Highest level of access across the entire AICOP web application.
  - **Admin:** Manages and monitors overall functioning within permissions granted by Super Admin.
  - **Police Officer:** Manages and coordinates community safety activities within assigned jurisdiction.
- **Mobile Application (`aicop-flutter`, later phase):**
  - **Agent:** Registered community participant supporting community safety initiatives, reporting issues, and assisting authorized police personnel.

### Police Rank Hierarchy
`DGP` → `Addl. DGP` → `IGP / IG` → `DIG` → `SP / SSP` → `Addl. SP` → `DSP / ASP` → `Inspector / CI` → `SI` → `ASI` → `Head Constable` → `Police Constable`

### Role-Based Functional Modules

#### 1. Super Admin
1. **Role Management:** View all roles, add/edit/delete roles, view role details and assigned permissions.
2. **User Management:** View all users, add/edit/delete users, activate/deactivate accounts, reset/change passwords, view user details, and view organizational hierarchy under each user (Districts, Divisions, Sub-Divisions, Circles, Police Stations).
3. **Audit Logs:** View user activity logs, track login/logout events, track CRUD actions (`add`, `edit`, `delete`), view detailed activity records.
4. **Incident Category Management:** View, add, edit, delete incident/issue categories.
5. **Division Management:** View, add, edit, delete Divisions.
6. **Sub-Division Management:** View, add, edit, delete Sub-Divisions.
7. **Circle Management:** View, add, edit, delete Circles.
8. **Police Station Management:** View, add, edit, delete Police Stations.
9. **Permission Management:** View available permissions with short descriptions, add new permissions.

#### 2. Admin / Police Officer
1. **Dashboard & Analytics:** Overall application analytics, operation stats, incident stats, agent stats, police officer stats & work activities, charts/graphs/summary cards.
2. **Agent Management:** View agents under jurisdiction; filter by District, Division, Sub-Division, Circle, Police Station, and year; add/edit/delete agents; view individual profiles.
3. **Incident Management:** View and filter incidents (District, Division, Sub-Division, Circle, Police Station, year); view details and submitted info; monitor across jurisdiction; assign incidents to **Departments**, **Police Officers**, or **Agents**.
4. **Operations Management:** View operations created by Police Officers, view details & monitor status, review operations submitted for approval, approve/reject accepted agents for an operation, send registration notifications to Agents, view registered/accepted agents, monitor participation & attendance, communicate with participating Agents, view/add post-operation completion reports (including participation & attendance details).
5. **Police Officer Management:** View officers under jurisdiction, add/edit/delete officers, view profiles, monitor officer activities.
6. **Communication & Notifications:** View notifications from Agents and Police Officers, communicate with Agents participating in specific operations, send operation messages/updates, receive and respond to Agent notifications.
7. **Agent Nominations:** Police officers can nominate an agent, view the list of all nominated agents, view agent details, and track approved/rejected status.

### Hierarchy-Based Access & Data Filtering
| Hierarchy Level | Data Visibility Scope |
| :--- | :--- |
| **Super Admin** | Entire application |
| **Admin** | Assigned jurisdiction and all subordinate levels |
| **Police Officer** | Assigned jurisdiction and permitted subordinate levels |

---

## 4. Prototype vs. Functional Spec Alignment Notes

1. **Empty Prototype Screens:** `Users`, `Roles`, `Audit`, `Communication and Notification`, and the `Master` sub-pages (`Categories`, `Districts`, `Sub divisions`, `Circles`, `Police Stations`) are `0-byte` placeholders in `prototype/` and will need UI implementations matching `style.css` and the functional spec.
2. **Jurisdiction Master Screens:** The functional document explicitly lists `Division Management` and `Permission Management`, whereas the prototype sidebar `Master` menu lists `Districts`, `Sub divisions`, `Circles`, and `Police Stations` (and omits `Divisions` as a standalone link). Both `Districts` and `Divisions` exist in the cascading jurisdiction hierarchy across forms and should be included in Master management; `Permission Management` can live under `Roles` or its own management view.
3. **Agent Nominations:** Explicitly required in Section 2.7 of the functional spec (and reflected in the Dashboard's `Pending Nominations` KPI), though it does not yet have a dedicated tab/page in `prototype/agents.html`.
4. **Incident & Agent Year Filters:** Functional doc specifies filtering Incidents and Agents by `District`, `Division`, `Sub-Division`, `Circle`, `Police Station`, and `Year`, which can be added cleanly to the filter bars of those pages.

---

## 5. Approved Tech Stack

- **Frontend (`aicop-react`):** Next.js (App Router) + TypeScript, React functional components, Redux Toolkit (`@reduxjs/toolkit`, `react-redux`), Formik + Yup, Axios (JWT interceptors + refresh), CSS Modules + global design tokens from `prototype/style.css`, Lucide React icons.
- **Backend (`aicop-node`):** Node.js + TypeScript + Express, clean layered architecture (`routes -> middlewares -> controllers -> services -> repositories`), `mysql2/promise` native SQL (no ORM), `jsonwebtoken` (Access + Refresh token lifecycle) + `bcryptjs`, Joi/Zod request validation, `multer` local file uploads, `helmet` / `cors` / `morgan`, custom RBAC + jurisdiction scoping + audit logging middlewares.
- **Database (`database.sql`):** MySQL 8.x (`aicop_db`), native SQL schema + seed data.
