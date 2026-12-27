# BookMySeat — Visual Direction & Design System

## 1. Visual Direction
- **Style:** Clean, modern, low-clutter light-mode SaaS UI.
- **Core Principle:** Flat white cards (`#FFFFFF`) on a cool alabaster background (`#F8F9FC`) with crisp 1px hairline borders (`#E6E8F0`), deep indigo-slate navigation anchors (`#25254B`), and vibrant brand purple primary actions (`#655CD0`).
- **Avoid:** Heavy drop shadows, glassmorphism blurs, and decorative gradients.

## 2. Color Palette

### Brand & Navigation
- `primary-dark`: `#25254B` — Sidebars, dark headers, hero banners, dark secondary buttons
- `on-primary-dark`: `#FFFFFF` — Primary text and icons on dark surfaces
- `brand-purple`: `#655CD0` — Primary CTAs, active tabs, selected borders, progress indicators
- `brand-purple-hover`: `#554BC2` — Hover state for primary purple buttons
- `soft-purple`: `#EFEDFE` — Icon containers, selected option tints, subtle info badges
- `accent-lavender`: `#A99CF5` — Muted labels/icons on `#25254B` dark surfaces

### Surfaces & Text
- `app-bg`: `#F8F9FC` — Main page/canvas background
- `surface`: `#FFFFFF` — Cards, modals, tables, inputs, topbars
- `surface-border`: `#E6E8F0` — 1px card, input, divider, and table borders
- `text-main` / `on-surface`: `#202033` — Primary headings, body copy, table values
- `text-secondary`: `#6E6E82` — Subtitles, metadata, placeholders, table headers

### Semantic Status
- **Success:** Text `#117F53` on Background `#E8F8F0` (Active, Approved, Confirmed)
- **Warning:** Text `#956726` on Background `#FDF5E7` (Pending, Expiring)
- **Error:** Text `#B94646` on Background `#FCECEC` (Blocked, Rejected, Failed, Delete)

### Special / Hardware
- `razorpay`: `#072654` — Payment checkout accents
- `phone-bezel`: `#1E1E38` — Mobile drawer/hover states on dark nav

## 3. Typography
- **Font Family:** `Inter` (400, 600, 700, 800) across all headings, body, and labels.
- **Numeric Rule:** Use `tabular-nums` (`font-variant-numeric: tabular-nums`) on all prices, dates, counts, KPIs, and OTP timers.

### Type Scale
- `display-lg` (Desktop hero): `36px` / `44px` line-height / weight `800` / tracking `-0.75px`
- `display-lg-mobile` (Mobile hero): `28px` / `34px` line-height / weight `800` / tracking `-0.5px`
- `headline-lg` (Page titles, KPI values): `24px` / `32px` line-height / weight `700` / tracking `-0.4px`
- `headline-md` (Section/card headers): `18px` / `24px` line-height / weight `700` / tracking `-0.2px`
- `title-sm` (Sub-headers, card titles): `16px` / `22px` line-height / weight `700` / tracking `-0.1px`
- `body-md` (Base body copy): `14px` / `20px` line-height / weight `400` / tracking `0px`
- `body-sm` (Secondary copy, table cells): `13px` / `18px` line-height / weight `400` / tracking `0px`
- `label-lg` (Primary buttons, bold labels): `14px` / `20px` line-height / weight `600` / tracking `0px`
- `label-md` (Form labels, table headers, nav items): `12px` / `16px` line-height / weight `600` / tracking `0.1px`
- `label-sm` (Badges, micro-captions — 12px floor): `12px` / `14px` line-height / weight `600` / tracking `0.2px`

## 4. Spacing, Borders & Shapes
- **Spacing Grid (4px / 8px base):**
  - `gutter-xs`: `4px` | `gutter-sm`: `8px` | `gutter-md`: `12px` | `gutter-lg`: `16px` | `gutter-xl`: `24px` | `section`: `32px` | `page-margin`: `24px`
- **Border Radius:**
  - `sm`: `4px` (tight tags)
  - `DEFAULT`: `8px` (buttons, inputs, small badges)
  - `md`: `12px` (cards, list items, stat containers, tables)
  - `lg`: `16px` (hero banners, modal dialogs)
  - `full`: `9999px` (pill status badges, avatars, filter chips)
- **Elevation:** Flat `#FFFFFF` + `1px solid #E6E8F0`. Use subtle shadow (`0 1px 3px rgba(32, 32, 51, 0.04)`) only on sticky headers, floating mobile CTAs, and modals.
- **Motion:** `120ms ease-out` for hover/tab/button state changes; `200ms cubic-bezier(0.2, 0, 0, 1)` for modal/drawer enter.

## 5. Layout Shells
- **Customer Desktop (1440px):** Sticky `66px` white navbar (`BookMySeat` logo, `Home`, `Explore Studios`, `My Bookings`, `Profile`, location pill + user/auth actions) + `1200px` max-width main container (`680px` centered container for auth, profile, and checkout steps).
- **Customer Mobile (390×884):** Dark `#25254B` top bar + scrollable `#F8F9FC` body + `64px` white bottom tab bar (`Home`, `Explore`, `Bookings`, `Profile`).
- **Admin & Owner Desktop (1440px):** Fixed `256px` `#25254B` left sidebar (grouped nav + active `#655CD0` pill) + `64px` white topbar + `32px` padded `#F8F9FC` workspace.
- **Admin & Owner Mobile (390×884):** Dark `#25254B` header with slide-over Menu drawer + scrollable card list + `64px` 4-tab bottom nav.

## 6. Icons & Components
- **Icons:** Lucide-style thin-stroke (`stroke-width: 2`, `16px–20px`) inline SVGs.
- **Buttons:**
  - Primary: `bg-[#655CD0]` white text, `8px` radius (`hover:bg-[#554BC2]`)
  - Secondary: `bg-[#FFFFFF]` + `1px solid #E6E8F0`
  - Destructive: `bg-[#FCECEC]` text `#B94646` (or solid `#B94646` in confirm modals)
- **Inputs:** `1px solid #E6E8F0`, `8px` radius, `py-2 px-3`, leading icon inside relative wrapper (`pl-9`), optional trailing show/hide password or clear button.
- **Tables & Cards:** White surface, `1px #E6E8F0` border, `#F8F9FC` table header row (`12px` semibold `#6E6E82`), hairline row dividers, pill status badges on the right.
