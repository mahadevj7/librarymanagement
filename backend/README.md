# Athenaeum LMS — Backend API

Express + Firebase Admin SDK REST API complementing the React + Vite frontend.

## Setup
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your Firebase service account credentials (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, or `GOOGLE_APPLICATION_CREDENTIALS`).
3. Start the API server:
   ```bash
   npm run dev
   ```

## Endpoints
- `GET /api/health` — Server and Firebase Admin connection status
- `GET /api/auth/me` — Fetch signed-in user's Firestore profile
- `POST /api/auth/register-profile` — Initialize `users/{uid}` document (`role: "member"`)
- `POST /api/auth/promote-admin` — Promote a user to `admin` via `ADMIN_BOOTSTRAP_SECRET` or existing admin
- `GET /api/books` — Search & filter books (`search`, `category`, `availableOnly`)
- `POST /api/books` · `PUT /api/books/:id` · `DELETE /api/books/:id` — Admin catalog CRUD with active-loan deletion guard
- `GET /api/members` · `PATCH /api/members/:uid/status` · `GET /api/members/:uid/loans` — Member directory & status management
- `GET /api/loans` · `POST /api/loans/issue` · `POST /api/loans/:id/return` · `POST /api/loans/:id/pay-fine` — Transactional circulation & ₹10/day fine engine
- `POST /api/admin/seed` · `POST /api/admin/sync-overdue` · `GET /api/admin/analytics` · `GET /api/admin/report.csv` — Sample seeding, overdue sync, KPIs & CSV export
