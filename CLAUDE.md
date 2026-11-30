# Campus Store – instructions for Claude Code

## The project

Campus Store is a college major project: a mobile marketplace where students of one campus buy and sell used items, chat in the app, and meet on campus to pay. An admin moderates listings and reports.

- Requirements with IDs: `docs/SRS.md` (always check the FR-x.y you are building)
- Database: `backend/database/schema.sql` (10 tables, matches the ER diagram)
- UI: `docs/ui-design/DESIGN.md` + the `.dc.html` mockups in `docs/ui-design/`
- Diagrams (draw.io + PNG): `docs/diagrams/` — the sequence diagrams show the exact API flows for login, posting a listing, sending a chat message and resolving a report.

## The person you are working with

The student is **new to coding and new to React Native**. So:

- Work on **one feature at a time**, in small steps. Before writing code, say in 2–3 plain sentences what you will build and which files you will touch.
- After each change, explain what each new file does in simple words, and tell them exactly how to test it (which command to run, what to tap, what they should see).
- When something fails, explain the error in plain language before fixing it.
- Ask before adding a new library, and say why it is needed.
- When a feature works, suggest a git commit message (e.g. `feat(auth): FR-1.3 login with JWT`).

## Tech stack (do not change without asking)

- **Language: JavaScript only. No TypeScript** (`.js` files, no type annotations).
- **mobile/**: React Native with **Expo** (SDK 58). Use `npx expo install <pkg>` to add packages so versions match the SDK. Read `mobile/AGENTS.md` — Expo changes often, so check the versioned docs instead of relying on memory.
  - Navigation: Expo Router (screens in `mobile/src/app/`, layouts in `_layout.js`).
  - HTTP: Axios in `mobile/src/services/api.js`, base URL from `mobile/src/config.js`.
  - Auth token stored with `expo-secure-store`; logged-in user kept in an AuthContext.
  - Styling: `StyleSheet` + values from `mobile/src/theme.js`. Match the mockups.
  - Test on a real phone with the **Expo Go** app.
- **backend/**: Node.js + **Express 5** + **mysql2** (promise pool in `src/config/db.js`), CommonJS (`require`).
  - Structure: `routes/` → `controllers/` → SQL via the pool. Middleware in `middleware/` (auth JWT check, isAdmin, upload, errors). Socket.IO code in `socket/`.
  - Always use parameterised queries (`pool.query('... WHERE id = ?', [id])`). Never build SQL from strings.
  - Passwords: `bcryptjs`. Tokens: `jsonwebtoken`, 7-day expiry, secret from `.env`.
  - Return JSON errors as `{ message }` with a correct status code (400, 401, 403, 404, 409, 500).
  - Secrets only in `backend/.env` (never commit it; `.env.example` shows the keys).
- **Database**: MySQL 8, database `campus_store`. If a table needs changing, edit `schema.sql` and give the student the exact `ALTER TABLE` to run.
- **admin-panel/** (later, Week 10): a small React web app (Vite) that calls `/api/admin/*`.

## Commands

```bash
# backend
cd backend && npm run dev        # starts API on http://localhost:5000 (auto-restarts)
cd backend && npm run db:check   # checks MySQL connection and lists tables

# mobile
cd mobile && npx expo start      # shows a QR code; scan it with Expo Go
```

## Build order (follow the timeline)

1. Auth API: register, send OTP email, verify OTP, login, `GET /api/auth/me` (FR-1.1 – 1.4, 1.6)
2. Mobile: Expo Router setup, AuthContext, Login / Register / OTP screens
3. Categories + products API (create with image upload, list, detail, search/filter, update status) (M3, M4)
4. Mobile: Home feed, Product detail, Post a listing, Profile / My Listings
5. Wishlist (M5)
6. Chat with Socket.IO + Chats / Chat room screens (M6)
7. Reports + notifications (M7, M9)
8. Admin panel (M8)

## API conventions

- Base path `/api`. Examples: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/products?search=&category=&sort=`, `POST /api/products`, `PATCH /api/products/:id/status`, `GET /api/chats`, `POST /api/reports`, `GET /api/admin/reports`.
- Protected routes read `Authorization: Bearer <token>`.
- Never send `password_hash`, `otp_code`, email or phone of *other* users in responses (NFR-7).
