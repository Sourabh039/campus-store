# Campus Store – Design Guide

Every mobile screen follows these rules. The values also live in `mobile/src/theme.js` — import from there instead of typing hex codes.

## Reference screens

The `.dc.html` files in this folder are the approved mockups. Each one is HTML with inline styles, so every colour, size and spacing value can be read straight from it. They are **references to copy from, not code to reuse** — rebuild each screen with React Native components (`View`, `Text`, `Pressable`, `TextInput`, `FlatList`, `Image`).

| Mockup file | App screen | Notes |
| --- | --- | --- |
| `Login.dc.html` | Login | Email + password, "Create account" goes to Register |
| `Home.dc.html` | Home feed | Search bar, filter button, category chips, 2-column product grid, bottom tabs |
| `ProductDetail.dc.html` | Product detail | Photo carousel, price, negotiable pill, condition/category tags, seller card, safety tip, Report + "Chat with seller" bar |
| `PostListing.dc.html` | Post a listing | 1–5 photos, title, price + negotiable, category, condition (4 options), description |
| `Chats.dc.html` | Chats list | All / Buying / Selling filters, unread badges |
| `ChatRoom.dc.html` | Chat room | Item strip at top, my bubbles right (teal), theirs left (white), composer at bottom |
| `Profile.dc.html` | Profile & My Listings | Active / Reserved / Sold tabs; Mark sold / Reserve / Edit actions |
| `AdminReports.dc.html` | Admin panel – Reports (web) | Sidebar nav, Open / Resolved / All tabs, reports table with actions |

Screens not drawn yet (Register, OTP, Wishlist, Notifications, Edit listing, Search results) reuse the same parts below.

## Colours

| Token | Hex | Use |
| --- | --- | --- |
| primary | `#0F766E` | Primary buttons, active tab, links, my chat bubbles |
| primaryDark | `#115E59` | Pressed state |
| primaryTint | `#F0FDFA` | Selected option background |
| background | `#F6F7FB` | Screen background |
| surface | `#FFFFFF` | Cards, inputs, top/bottom bars |
| text | `#0F172A` | Main text, dark "All" chip |
| textMuted | `#475569` | Secondary text, inactive tab labels |
| border | `#E2E8F0` | Card borders, dividers |
| inputBorder | `#CBD5E1` | Input borders |
| danger | `#B91C1C` | Log out, Block user, errors |
| success | `#047857` | "Online", "Email verified" |
| warningBg / warningText | `#FEF3C7` / `#92400E` | "Negotiable" pill, "Open" status |

## Type

- Font: **Plus Jakarta Sans** (weights 400–800). Load it with `@expo-google-fonts/plus-jakarta-sans`; until then the system font is fine.
- Screen title 26 / 800 · Section heading 18 / 700 · Body 14–15 / 400 · Small 13 · Labels 11–12 / 600.
- Prices are bold (800) and written as `₹650` (Indian rupee, comma for thousands: `₹3,200`).

## Shapes and spacing

- Screen padding 20 px; gaps 12–16 px between blocks.
- Corner radius: inputs 12, buttons 14, cards 16, big cards 18, chips fully round.
- Primary button: 52 px tall, teal fill, white 16/700 text. Secondary: white with teal 1.5 px border.
- Inputs: 46–48 px tall, 1 px `#CBD5E1` border, label above in 13/600.
- Touch targets at least 44 × 44 px (icon buttons are 44 px circles).
- Cards: white, 1 px `#E2E8F0` border, no shadows.

## Components to build once and reuse

- **ProductCard** – image (128 px tall, rounded top), heart button top-right, condition tag bottom-left, price, 2-line title, "Category · time ago".
- **BottomTabBar** – Home, Wishlist, **Sell** (raised teal + circle), Chats, Profile. Active tab = teal icon + label.
- **Chip** – 36 px tall pill; selected = dark `#0F172A` fill, white text.
- **PrimaryButton / SecondaryButton**, **TextField** (label + input), **Avatar** (initials on a coloured circle), **StatusBadge** (Active / Reserved / Sold / Hidden).
- **MessageBubble** – mine: teal, radius 18 18 4 18, right; theirs: white with border, radius 18 18 18 4, left; time under each.

## Icons

Use `@expo/vector-icons` (Feather set matches the mockups): home, heart, plus, message-square, user, search, sliders, bell, chevron-left, flag, send, more-vertical, camera, x.
