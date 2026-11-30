# Campus Store – Design Guide

Every mobile screen follows these rules. The values also live in `colors.js` in this folder — copy it to `mobile/src/theme.js` and import from there instead of typing hex codes.

## Reference screens

The `.dc.html` files in this folder are the approved mockups. Each one is HTML with inline styles, so every colour, size and spacing value can be read straight from it. They are **references to copy from, not code to reuse**. Rebuild each screen with React Native components (`View`, `Text`, `Pressable`, `TextInput`, `FlatList`, `Image`). The numbered `.png` files are pictures of the same screens.

| Mockup file | App screen | Notes |
| --- | --- | --- |
| `Login.dc.html` | Login | Logo at top, email + password, "Create account" goes to Register |
| `Home.dc.html` | Home feed | Logo header, search bar, filter button, category chips, 2-column product grid, bottom tabs |
| `ProductDetail.dc.html` | Product detail | Photo carousel, price, lime "Negotiable" pill, condition/category tags, seller card, safety tip, Report + "Chat with seller" bar |
| `PostListing.dc.html` | Post a listing | 1–5 photos, title, price + negotiable, category, condition (4 options), description |
| `Chats.dc.html` | Chats list | All / Buying / Selling filters, lime unread badges |
| `ChatRoom.dc.html` | Chat room | Item strip at top, my bubbles right (green), theirs left (white), composer at bottom |
| `Profile.dc.html` | Profile & My Listings | Active / Reserved / Sold tabs; Mark sold / Reserve / Edit actions |
| `AdminReports.dc.html` | Admin panel – Reports (web) | Green sidebar with logo, Open / Resolved / All tabs, reports table with actions |

Screens not drawn yet (Register, OTP, Wishlist, Notifications, Edit listing, Search results) reuse the same parts below.

## Logo

Files are in `logo/`: `campus-store-logo.svg` (mark + wordmark), `campus-store-logo-on-dark.svg`, `campus-store-mark.svg` (symbol only), `campus-store-mark-on-dark.svg`.

- **Mark:** two linked Cs. On light backgrounds the left C is green `#0B3D2E` and the right is lime `#9BD41F`. On green/dark, the left C is white.
- **Wordmark:** lowercase `campusstore`, Space Grotesk, "campus" Bold + "store" Medium, letter-spacing −0.04em. On dark backgrounds "store" is lime.
- Where it appears: Login (56 px mark + 28 px wordmark), Home header (34 px mark + 24 px wordmark), Admin sidebar (white/lime version), app icon and splash.
- Leave clear space around it at least as wide as one C stroke. Don't stretch, rotate, recolour or add effects.

## Colours

| Token | Hex | Use |
| --- | --- | --- |
| primary | `#0B3D2E` | Primary buttons, active tab, links, selected chip, my chat bubbles, avatars |
| primaryDark | `#06261C` | Pressed state |
| primary700 | `#145C45` | Admin active nav item, safety-tip text |
| accent (lime) | `#9BD41F` | **Sell** button, unread badges, "Negotiable" and "Active" pills, notification dot. Always with dark green `#0B3D2E` text/icon on it |
| accentTint | `#EEF6D9` | Selected option background, safety tip background, photo placeholders |
| accentText | `#3F6B00` | Lime-family colour for text on light backgrounds |
| background | `#F7F5EE` | Screen background (warm off-white) |
| surface | `#FFFFFF` | Cards, inputs, top/bottom bars |
| text | `#10241C` | Main text |
| textMuted | `#4F5F57` | Secondary text, inactive tab labels |
| placeholder | `#5E6D65` | Input placeholder text |
| border | `#E4E0D5` | Card borders, dividers, segmented-control track |
| inputBorder | `#CFCABD` | Input borders |
| danger | `#C0392B` | Log out, Block user, errors |
| success | `#1E7A4C` | "Online", "Email verified" |
| warningBg / warningText | `#FEF3C7` / `#92400E` | "Open" report status |

Rules:
- **Never use lime as text on white or cream** — it's unreadable. Use `accentText` for that.
- Text on lime is always dark green, never white.
- All text colours above pass WCAG AA (4.5:1) on the background they're used on.

## Type

- Font: **Space Grotesk** (the logo's font), weights 400, 500, 600, 700. Use the `.ttf` files from the brand kit, or `@expo-google-fonts/space-grotesk`.
- Screen title 26 / 700 · Section heading 18 / 700 · Body 14–15 / 400 · Small 13 · Labels 11–12 / 600.
- Prices are bold (700) and written as `₹650` (Indian rupee, comma for thousands: `₹3,200`).
- Space Grotesk has no 800 weight, so anything that was 800 is now 700.

## Shapes and spacing

- Screen padding 20 px; gaps 12–16 px between blocks.
- Corner radius: inputs 12, buttons 14, cards 16, big cards 18, chips fully round.
- Primary button: 52 px tall, green fill, white 16/700 text. Secondary: white with green 1.5 px border.
- Inputs: 46–48 px tall, 1 px `#CFCABD` border, label above in 13/600.
- Touch targets at least 44 × 44 px (icon buttons are 44 px circles).
- Cards: white, 1 px `#E4E0D5` border, no shadows.

## Components to build once and reuse

- **ProductCard** – image (128 px tall, rounded top), heart button top-right, condition tag bottom-left, price, 2-line title, "Category · time ago".
- **BottomTabBar** – Home, Wishlist, **Sell** (raised 52 px lime circle, green plus icon, 4 px white ring), Chats, Profile. Active tab = green icon + label.
- **Chip** – 36 px tall pill; selected = green `#0B3D2E` fill, white text.
- **PrimaryButton / SecondaryButton**, **TextField** (label + input), **Avatar** (initials on a coloured circle), **StatusBadge** (Active = lime / Reserved / Sold / Hidden).
- **MessageBubble** – mine: green, radius 18 18 4 18, right; theirs: white with border, radius 18 18 18 4, left; time under each.
- **Logo** – mark + wordmark from `logo/` (use `react-native-svg` to render the SVG).

## Icons

Use `@expo/vector-icons` (Feather set matches the mockups): home, heart, plus, message-square, user, search, sliders, bell, chevron-left, flag, send, more-vertical, camera, x.
