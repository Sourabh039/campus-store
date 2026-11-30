# Campus Store – Requirements (summary of the SRS)

The full SRS document lives in Claude (Docs). This file holds what the code needs: modules, functional requirements with IDs, and non-functional rules. Use the IDs in commit messages and test cases (e.g. "FR-1.3 login").

## About

Campus Store is a mobile marketplace where students of one campus buy and sell used items (books, electronics, cycles, hostel gear, lab equipment). Buyers chat with sellers in the app and meet on campus to pay in person (cash/UPI). An admin moderates listings and reports.

- Actors: **Student** (one account both buys and sells) and **Admin**. There is **no guest access**: every screen except Login/Register/OTP needs a logged-in, email-verified user.
- Out of scope: online payment, delivery, multi-campus, auctions, reviews/ratings.

## Modules

| # | Module | Covers |
| --- | --- | --- |
| M1 | Authentication | Register, email OTP, login, logout, forgot/reset password, JWT |
| M2 | User Profile | View/edit profile, my listings, public profile |
| M3 | Product Listing | Create/edit/delete with 1–5 photos, mark Sold/Reserved |
| M4 | Browse and Search | Home feed, categories, keyword search, filters, sort |
| M5 | Wishlist | Save/remove listings |
| M6 | Chat | One chat per buyer per listing, real time (Socket.IO), block user |
| M7 | Reports and Moderation | Report listing/user, auto-hide at 3 reports, admin actions |
| M8 | Admin Panel | Dashboard, users, listings, reports, categories |
| M9 | Notifications | In-app list + push |

## Functional requirements

### M1 Authentication
- **FR-1.1** Register with name, email, phone, password, department/year. (High)
- **FR-1.2** Send a 6-digit OTP to the email; activate the account only after it is verified. (High)
- **FR-1.3** Log in with email + password; return a JWT valid for 7 days. (High)
- **FR-1.4** Store passwords only as bcrypt hashes. (High)
- **FR-1.5** Reset a forgotten password through an emailed OTP. (Medium)
- **FR-1.6** Deny login to blocked users and show the reason. (High)

### M2 User Profile
- **FR-2.1** View and edit name, photo, phone, hostel, department. (High)
- **FR-2.2** Profile shows the user's active and sold listings. (Medium)
- **FR-2.3** Others see a public profile without email or phone. (High)

### M3 Product Listing
- **FR-3.1** Create a listing: title, description, price, category, condition (New / Like new / Good / Fair), 1–5 images. (High)
- **FR-3.2** Edit or delete own listing. (High)
- **FR-3.3** Mark a listing Sold or Reserved. (High)
- **FR-3.4** Mark price as negotiable. (Low)
- **FR-3.5** Listings not updated for 60 days become Expired and can be renewed. (Low)

### M4 Browse and Search
- **FR-4.1** Home shows latest Active listings with infinite scroll. (High)
- **FR-4.2** Keyword search in title and description. (High)
- **FR-4.3** Filter by category, price range, condition; sort by newest or price. (High)
- **FR-4.4** Detail screen shows images, price, description, seller info and a Chat button. (High)

### M5 Wishlist
- **FR-5.1** Add/remove a listing to/from the wishlist. (Medium)
- **FR-5.2** View wishlisted listings with current status. (Medium)

### M6 Chat
- **FR-6.1** Buyer starts a conversation from a listing; one per buyer per listing. (High)
- **FR-6.2** Messages delivered in real time via Socket.IO and stored in the DB. (High)
- **FR-6.3** Conversation list with last message, time, unread count. (High)
- **FR-6.4** Block another user; no new messages between them. (Medium)
- **FR-6.5** Push notification for new messages when the app is in the background. (Medium)
- **FR-6.6** Report a conversation for abuse. (Medium)

### M7 Reports and Moderation
- **FR-7.1** Report a listing or user with a reason (spam, fake, prohibited item, abuse, other) + optional note. (High)
- **FR-7.2** A listing with 3+ open reports is hidden automatically until an admin reviews it. (Medium)
- **FR-7.3** Notify the reporter when the report is resolved. (Low)

### M8 Admin Panel
- **FR-8.1** Admin logs in to a separate web panel (role = admin). (High)
- **FR-8.2** Dashboard: total users, active listings, sold items, open reports. (Medium)
- **FR-8.3** View, hide, restore or delete any listing. (High)
- **FR-8.4** Resolve reports with an action (dismiss, remove listing, warn user, block user). (High)
- **FR-8.5** Block/unblock users with a reason. (High)
- **FR-8.6** Add, edit or disable categories. (Medium)

### M9 Notifications
- **FR-9.1** Store notifications per user; in-app list with read/unread. (Medium)
- **FR-9.2** Notify a seller when their listing is hidden or removed, with the reason. (Medium)

## Non-functional requirements

- **NFR-1** Listing and search API responses under 2 s on campus Wi-Fi.
- **NFR-2** Chat messages reach an online receiver within 1 s.
- **NFR-3** Support 2,000 registered / 500 concurrent users on one server.
- **NFR-4** HTTPS in production; bcrypt passwords; protected routes need a valid JWT.
- **NFR-5** Validate all input on the server; parameterised SQL only (no string-built queries).
- **NFR-6** Admin routes only for role = admin.
- **NFR-7** Never show a user's email or phone to other users.
- **NFR-8** A new user can post a listing in under 2 minutes.
- **NFR-10** Messages sent while the receiver is offline are delivered on reconnect.
- **NFR-11** MVC folder structure, ESLint, README setup steps.
- **NFR-12** One mobile codebase for Android and iOS.

## Listing status rules

`Active` → `Reserved` (seller reserves) → `Active` (buyer backs out) · `Active`/`Reserved` → `Sold` (sets buyer_id) · `Active` → `Hidden` (3+ reports or admin) → `Active` (admin restores) or deleted · `Active` → `Expired` (60 days) → `Active` (renew). Only `Active` listings appear on the Home feed and in search.
