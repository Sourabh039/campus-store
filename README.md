# Campus Store

A mobile marketplace for **one college campus**. Students buy and sell used items (books, cycles, gadgets, hostel gear), chat in real time inside the app, and meet on campus to pay. An admin moderates listings and reports from a web panel.

| Part | Technology |
|---|---|
| Mobile app (`mobile/`) | React Native with **Expo SDK 58**, Expo Router, JavaScript |
| API (`backend/`) | **Node.js + Express 5**, mysql2, Socket.IO, JWT, bcryptjs, multer, nodemailer |
| Database | **MySQL 8** (database `campus_store`, 10 tables) |
| Admin panel (`admin-panel/`) | **React + Vite** web app |

---

## Features

**Students (mobile app)**
- Register with email + 6-digit OTP, log in (JWT, 7 days), forgot password with an emailed code
- Home feed with infinite scroll, keyword search, filters (category, price, condition) and sorting
- Post a listing with 1–5 photos; edit, delete, mark Reserved / Sold; listings expire after 60 days and can be renewed
- Wishlist (♥) with the current status of each saved item
- Real-time chat per buyer and listing: unread badges, "Seen", online status, offline messages delivered on reconnect
- Block a user; report a listing, a user or a chat
- Edit profile with photo; public profiles never show email or phone
- In-app notifications (listing hidden / removed / expired, report outcomes, warnings)
- Light and dark mode in the Campus Store brand colours

**Admin (web panel)**
- Dashboard with totals (users, active and sold listings, open reports)
- Reports grouped per listing or user, with actions: Dismiss, Remove listing, Warn user, Block user
- A listing is hidden automatically after 3 open reports
- Listings: search, hide, restore, delete · Users: search, block / unblock with a reason · Categories: add, rename, disable

The requirement IDs (FR-x.y, NFR-x) used in the code and commit messages are listed in [`docs/SRS.md`](docs/SRS.md).

---

## Project structure

```
campus-store/
├── backend/                 Express API (MVC: routes -> controllers -> MySQL)
│   ├── database/schema.sql  creates the database, 10 tables and starting categories
│   ├── src/
│   │   ├── server.js        starts HTTP + Socket.IO + the listing-expiry job
│   │   ├── app.js           Express app: middleware and routes
│   │   ├── config/          MySQL connection pool
│   │   ├── routes/          URL -> controller function
│   │   ├── controllers/     the logic for each feature (auth, products, chats, admin, ...)
│   │   ├── middleware/      requireAuth (JWT), isAdmin, photo upload
│   │   ├── socket/          real-time chat events
│   │   ├── jobs/            expireListings (FR-3.5)
│   │   └── utils/           sendEmail (OTP emails), notify (in-app notifications)
│   └── uploads/             uploaded photos (created automatically, not in git)
├── mobile/                  Expo app
│   └── src/
│       ├── app/             screens; the folder layout IS the navigation (Expo Router)
│       ├── components/      reusable UI (buttons, cards, sheets, brand loaders)
│       ├── context/         AuthContext, WishlistContext, ChatContext (live connection)
│       ├── services/        API calls (Axios)
│       ├── utils/           formatting helpers
│       ├── config.js        address of the backend
│       └── theme.js         brand colours, fonts, light/dark themes
├── admin-panel/             React + Vite admin website
│   └── src/pages/           Login, Dashboard, Reports, Listings, Users, Categories
├── campus-store-brand/      logo, colours and brand guidelines
└── docs/                    SRS, UI design mockups, diagrams
```

---

## Setup (first time)

### 1. Install the tools
- **Node.js LTS** – https://nodejs.org. Check with `node -v`.
- **MySQL 8 Community Server + MySQL Workbench** – https://dev.mysql.com/downloads/. Remember the root password.
- **Expo Go** on an Android phone or iPhone (Play Store / App Store).
- A code editor, e.g. **VS Code**.

### 2. Create the database
MySQL Workbench → connect to your local server → **File → Open SQL Script** → `backend/database/schema.sql` → click the ⚡ button.
You should now see the `campus_store` database with 10 tables.

### 3. Backend
```bash
cd backend
npm install
```
Copy `backend/.env.example` to a new file `backend/.env` and fill it in:

| Key | What to put |
|---|---|
| `DB_PASSWORD` | your MySQL root password |
| `JWT_SECRET` | any long random text |
| `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | *optional* – a Gmail address and a Gmail **App password** to email the OTP codes (see the comments in `.env.example`). Leave `SMTP_USER` empty to print the codes in the terminal instead. |
| `CLOUDINARY_URL` | *optional on your laptop, needed online* – stores photos on Cloudinary instead of `backend/uploads/`. Copy it from the Cloudinary dashboard (Settings → API Keys). Photos uploaded before it was set can be moved with `npm run photos:migrate` (add `-- --dry-run` to only list them). |

Then:
```bash
npm run db:check     # should list the 10 tables
npm run dev          # API on http://localhost:5000 (restarts on code changes)
```
Open http://localhost:5000/api/health – it should show `"database":"connected"`.

### 4. Mobile app
In a **second** terminal:
```bash
cd mobile
npm install
```
Find your computer's Wi-Fi IP address (Windows: `ipconfig` → "IPv4 Address") and put it in `mobile/src/config.js`:
```js
export const API_URL = 'http://192.168.1.5:5000';
```
Then:
```bash
npx expo start
```
Scan the QR code with **Expo Go** (Android) or the **Camera** app (iPhone). The phone and the computer must be on the **same Wi-Fi**.

### 5. Admin panel
In a **third** terminal:
```bash
cd admin-panel
npm install
npm run dev          # http://localhost:5173
```
There is no admin sign-up page (on purpose). Register a normal account in the app, verify it, then make it an admin in MySQL:
```sql
UPDATE campus_store.users SET role = 'admin' WHERE email = 'admin-account@example.com';
```
Log in at http://localhost:5173 with that account's email and password.

### 6. Phone push notifications (optional)
Push notifications ("Riya: is the cycle still available?" while the app is closed) **do not work in Expo Go** on Android. Everything else does, and in Expo Go the push code simply does nothing. To use push you need a **development build** of the app:
1. Create a free account at https://expo.dev, then in `mobile/`: `npx eas-cli@latest login` and `npx eas-cli@latest init` (adds the project id to `app.json`).
2. Firebase (for Android): create a project at https://console.firebase.google.com, add an Android app with package name `com.campusstore.app`, download `google-services.json` into `mobile/` and add `"googleServicesFile": "./google-services.json"` under `android` in `app.json`.
3. Firebase → Project settings → Service accounts → **Generate new private key**. Upload that file with `npx eas-cli@latest credentials` → Android → Google Service Account → *FCM V1*. Do **not** commit this key.
4. Build and install: `npx expo install expo-dev-client`, then `npx eas-cli@latest build --profile development --platform android`, open the link on the phone to install the app, then run `npx expo start --dev-client` and open the project from the installed app.

The server sends a push only when the receiver is **not** in the app (inside the app, messages appear live).

---

## Running it every day

| Terminal | Command | What it is |
|---|---|---|
| 1 | `cd backend` → `npm run dev` | API + live chat on port 5000 |
| 2 | `cd mobile` → `npx expo start` | the app (scan the QR code) |
| 3 | `cd admin-panel` → `npm run dev` | admin website on port 5173 (only when needed) |

Without email settings, the sign-up and password-reset codes appear in **terminal 1**.

To try chat, use **two phones** (or a phone + a second account): both scan the same QR code and log in with different accounts.

**Code check (ESLint):** `npm run lint` inside `backend/` or `admin-panel/` lists mistakes such as unused variables or wrong React hook use. No output = no problems.

---

## API overview

All routes start with `/api`. Protected routes need the header `Authorization: Bearer <token>`. Errors are JSON: `{ "message": "..." }`.

| Area | Routes |
|---|---|
| Auth | `POST /auth/register`, `/auth/send-otp`, `/auth/verify-otp`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` · `GET /auth/me` |
| Categories | `GET /categories` |
| Listings | `GET /products?search=&category=&min_price=&max_price=&condition=&sort=&page=` · `POST /products` (multipart, `images`) · `GET /products/:id` · `PUT /products/:id` · `DELETE /products/:id` · `PATCH /products/:id/status` |
| Users | `GET /users/me/products` · `PUT /users/me` · `POST /users/me/photo` · `DELETE /users/me/photo` · `GET /users/:id` (public profile) · `POST` / `DELETE /users/:id/block` |
| Wishlist | `GET /wishlist` · `POST /wishlist/:productId` · `DELETE /wishlist/:productId` |
| Chats | `GET /chats?filter=all\|buying\|selling` · `POST /chats` · `GET /chats/:id/messages?before=` · `POST /chats/:id/messages` |
| Reports | `POST /reports` (`product_id`, `user_id` or `conversation_id` + `reason`, `note`) |
| Notifications | `GET /notifications` · `PATCH /notifications/read` |
| Admin (role = admin) | `GET /admin/stats` · `GET /admin/reports?status=` · `POST /admin/reports/resolve` · `GET /admin/products` · `PATCH /admin/products/:id/status` · `DELETE /admin/products/:id` · `GET /admin/users` · `PATCH /admin/users/:id/block` · `GET` / `POST /admin/categories` · `PUT /admin/categories/:id` |

**Socket.IO (same port, token in `auth.token`)**
- App sends: `message:send` (with reply), `chat:read`, `presence:check`
- Server sends: `message:new`, `chat:read`, `presence`, `notification:new`

---

## Security

- Passwords stored only as **bcrypt** hashes; login tokens are **JWT** signed with `JWT_SECRET`, valid 7 days.
- Every SQL query is **parameterised** (`?` placeholders); all input is checked on the server.
- Other users never receive anyone's **email, phone, password hash or OTP** (NFR-7).
- Admin routes check `role = admin` on the server; blocked users can't log in or chat.
- OTP codes expire after 10 minutes; password reset allows 5 wrong codes, and "forgot password" gives the same answer for every email, so it can't reveal who is registered.
- Uploads: JPG / PNG / WebP only, max 5 MB, random file names.
- Secrets live only in `backend/.env`, which is in `.gitignore`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| App says "Can't reach the server" | Backend running? Same Wi-Fi? Correct IP in `mobile/src/config.js`? On Windows, allow **Node.js** through the firewall for private networks. |
| `npm run db:check` fails | Wrong `DB_PASSWORD` in `backend/.env`, or MySQL service not running. |
| No OTP email arrives | Check Spam. Terminal 1 shows the code if sending failed (`EAUTH` = wrong Gmail app password). Restart the backend after editing `.env`. |
| Expo shows old code / strange errors | Stop it and run `npx expo start --clear`. |
| Admin panel: "This account is not an admin" | Run the `UPDATE users SET role = 'admin' ...` query for that email. |

---

## Documents

- [`docs/SRS.md`](docs/SRS.md) – requirements with IDs
- [`docs/ui-design/`](docs/ui-design/) – screen mockups and design notes
- [`docs/diagrams/`](docs/diagrams/) – use case, DFD, class, activity diagrams and flowcharts (draw.io)
- [`backend/database/schema.sql`](backend/database/schema.sql) – database tables
