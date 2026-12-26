# AAHARYA

**Nourishing Lives. Reducing Food Waste.**

AAHARYA is a full-stack food rescue and redistribution platform built with **React + Vite + Tailwind CSS**, **Spring Boot 3 (Java 17)**, **Spring Security + JWT + BCrypt**, **JPA/Hibernate**, **Flyway**, and **MySQL 8+**.

## Implemented Features

- **Public Website:** Sticky horizontal navigation, Hero, Live Impact metrics (database-backed), How It Works, Explore Donations with filters, Donation Details with food safety notice & status timeline, About Us, and Contact.
- **Authentication & RBAC:** Role-specific registration (`DONOR`, `RECIPIENT`, `VOLUNTEER`), login, JWT authentication, BCrypt password hashing, backend endpoint & method authorization, and frontend protected routes.
- **End-to-End Food Rescue Workflow:**
  1. Donor publishes surplus food (`POSTED`) with food safety metadata and declaration.
  2. Recipient discovers and requests a specific quantity (`REQUESTED`) with pessimistic locking to prevent overbooking and duplicates.
  3. Donor approves or rejects; approval atomically reserves quantity and generates a 6-digit, expiring pickup code.
  4. Volunteer claims the assignment (`VOLUNTEER_ASSIGNED`), confirms pickup via pickup OTP (`PICKED_UP`), and receives a time-limited delivery code for recipient verification (`DELIVERED`).
  5. Recipient inspects and confirms receipt (`COMPLETED`).
  6. Every transition is stored in `donation_status_history` and triggers in-app notifications.
- **Role-Specific Dashboards:** Dedicated workspaces for **Donor**, **Recipient**, **Volunteer**, and **Admin** (verification queue, account management, donation monitoring, reports resolution, platform settings, audit logs).
- **Delivery Alternatives:** Recipient self-pickup with a one-time code, donor-arranged delivery offers requiring recipient confirmation, and scheduled fallback when volunteer delivery is not claimed.
- **Maps & Matching:** Donation location selection and map/list discovery, radius/deadline filters, volunteer pickup-to-recipient route estimates, rule-based recipient matching (`GET /api/donations/{id}/matches`), and urgency alerts.

## Run Locally

### 1. Start MySQL
```powershell
docker compose up -d mysql
```
Or point `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` to your existing MySQL 8+ instance (database name: `aaharya`).

### 2. Configure Environment Variables (Recommended)
Copy `backend/.env.example` values into your shell environment:
- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`
- `JWT_SECRET` (32+ characters)
- `CORS_ALLOWED_ORIGINS` (default: `http://localhost:5173`)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (optional — bootstraps the initial admin user on startup if it doesn't already exist)

### 3. Start the Backend
```powershell
cd backend
C:\Tools\apache-maven-3.9.11\bin\mvn.cmd spring-boot:run
```
Flyway automatically runs migrations `V1` through `V10`.

### 4. Start the Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api` to `http://localhost:8080`).

### Google Maps Setup

Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_GOOGLE_MAPS_API_KEY`.
Enable Maps JavaScript API and Places API in Google Cloud, configure billing, and restrict
the browser key to your development/production HTTP referrers and those APIs. Set
`GOOGLE_MAPS_ROUTES_API_KEY` in the backend environment for route estimates; restrict that
server key to the Routes API and the backend's egress IP. Never place the server key in a
`VITE_` variable. Without a valid browser key, address and coordinate entry remains available,
while map and Places features show a configuration message. Route estimates report a clear
configuration error when the server key is absent.

## Build & Test

- **Backend tests:** `C:\Tools\apache-maven-3.9.11\bin\mvn.cmd -f backend/pom.xml test`
- **Frontend production build:** `npm --prefix frontend run build`
