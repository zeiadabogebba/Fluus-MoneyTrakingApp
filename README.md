# Fluus · فلوس 💸

A local-first personal spending tracker PWA — set a starting balance, log spendings
under your own categories, and always know what's left, how fast it's going, and
where it went.

**Live app:** https://fluus-money-traking-app.vercel.app/

---

## What it does

Fluus answers the question every spending app buries under menus: *how much can I
still spend today?* You set a starting balance for the period, tap a category to log
a spend, and the home screen keeps a running gauge of what's left, a pace indicator
against how far through the period you are, and a "safe to spend today" number that
divides your remainder by the days left.

It's built around **pay periods**, not calendar months. Most spending trackers reset
on the 1st, which is meaningless if you get paid on the 27th. Fluus lets you pick any
payday (1–31); the active period runs from that day to the day before it next month,
and everything — navigation, charts, cloud sync — keys off that period instead of the
calendar.

## Key features

- **Starting balance + payday** — define what "this period" means for you, not the calendar
- **Budget screen** — each period's budget is the sum of its income sources (salary, freelance, family…), plus payday and carry-over
- **Spending accounts** — Cash, InstaPay, cards… each with a purpose and a live balance; the default account funds the monthly budget, income deposits and spendings update balances, and the Budget screen shows the combined total
- **Custom categories** — name, icon, and color, created inline while logging a spend
- **Three views** — Overview (budget gauge, Quick Vault, latest log), History (allocation + day-grouped ledger), Analytics (pace insight, daily histogram, ranked categories); side by side on desktop
- **Live insights** — daily histogram with average line and spike callout, ranked category breakdown, run-rate pace, projected end-of-period balance
- **Full history** — grouped by day, filterable by category, editable and undoable
- **Two themes** — an OLED-dark "ledger" theme and a warm editorial light mode, both driven by the same token set (designed in Google Stitch)
- **Works offline** — installable PWA, precached shell, everything works with no network
- **Optional cloud sync** — email-code sign-in, one document per user, last-write-wins
- **Local-first, always** — the network is never on the critical path; every action is instant against `localStorage`

## Architecture

The frontend is vanilla HTML/CSS/JS with **no build step** — native ES modules loaded
directly by the browser. For a single-screen, state-driven UI, a bundler buys nothing
a `<script type="module">` graph doesn't already give you: real dependency
boundaries, tree-shaken-by-construction files, and zero tooling to keep pinned. What
ships is exactly the source that was written.

The app is layered so each module has one job and a clear place in the dependency
graph:

```
js/
├── main.js                 composition root — imports every feature module, boots the app
├── state.js                the state singleton: load/save, month lookups, derived totals
├── viewState.js             which period is currently on screen
├── persist.js               save-to-disk + schedule-cloud-push, composed together
├── sync.js                  Supabase auth + push/pull, entirely optional
├── events.js                the one delegated click listener that drives the whole UI
├── icons.js / dom.js        the inline SVG sprite helper and a $() query shorthand
├── utils/
│   ├── format.js            number formatting, rounding, HTML escaping, id generation
│   ├── dates.js             pay-period math: which YYYY-MM bucket, period start, day counts
│   └── period.js            per-period stats (pace, safe-to-spend, per-day and per-category totals)
├── ui/
│   ├── sheets.js            open/close for the bottom-sheet modals + backdrop/escape handling
│   ├── keypad.js            shared numeric-pad buffer logic (used by two different sheets)
│   ├── toast.js             the undo-capable toast notification
│   ├── theme.js             light/dark switching, persisted per device
│   └── tabs.js              Overview / History / Analytics tabs (scroll-to on desktop)
├── render/
│   ├── shell.js             renderAll() — composes every section below, plus month nav & greeting
│   ├── hero.js               budget card, segmented gauge, pace strips + summary tiles
│   ├── chips.js              the Quick Vault category grid + manage/remove mode
│   ├── overview.js           latest log + horizon pace card
│   ├── insights.js           pace insight, metrics, daily histogram, ranked categories
│   └── history.js            ledger header, allocation card, filters, day-grouped list
└── features/
    ├── addSheet.js           add/edit a spending: keypad, category picker, delete-with-undo
    ├── budget.js             Budget screen: income sources, payday, accounts list, carry-over
    ├── accountSheet.js       create/edit a spending account (name, purpose, icon, default)
    ├── categorySheet.js      create a category: name, icon, color
    └── settings.js           currency, export/import backup, wipe month
```

State flows one way: `state.js` owns the data, `render/*` reads it and produces
`innerHTML`, and `features/*` mutates it in response to user action, then calls back
into `render/shell.js` to redraw. Every click in the app — across sheets that get
rebuilt and re-rendered constantly — routes through the **single delegated listener**
in `events.js`, keyed off `data-*` attributes on the markup. That's a deliberate
choice: re-rendered HTML never needs its listeners re-attached, because nothing is
ever attached to it in the first place.

### Why this split and not fewer/more files

The module boundaries mirror the actual seams in the problem: state, view-of-state,
one-time-setup UI primitives (sheets/keypad/toast/theme), five independent render
targets, and four independent user-facing flows. Nothing here is speculative — every
file corresponds to a section a single-file version of this app would have needed
comments to navigate. Splitting it removes the need for those comments and gives each
piece an independently readable, independently testable surface.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Vanilla HTML / CSS / JS, native ES modules, no build step | The app is one screen of state-driven UI; a framework or bundler would add a toolchain to ship what `innerHTML` render functions already do in plain JS. |
| Typography | Outfit (body) + Space Grotesk (numerals/display) | Distinct numeric identity for a money app; `tabular-nums` keeps amounts aligned. |
| Icons | Inline SVG sprite, 38 thin-line glyphs | Zero network requests, colored via `currentColor` so every icon inherits its category color and adapts to both themes. |
| Data | `localStorage` (device) + Supabase Postgres `jsonb` (cloud) | Local-first: the network is never on the critical path. |
| Auth | Supabase email OTP via Gmail SMTP | Magic links open in Safari instead of the installed PWA on iOS — codes typed in-app avoid that. Gmail SMTP used as the sender (free, no domain needed). |
| Hosting | Vercel (static) | No server exists to cold-start, time out, or pay for. |

## How it's managed

### State & rendering
The entire app is one JSON document — `currency`, `payDay`, `categories`, `months`
(each with a starting balance and transactions), and timestamps. Every interaction
mutates that document, persists it, and calls the render function for the affected
section, which rebuilds its DOM from a template string. Transactions store a
**snapshot** of their category (name, icon, color) at the time they were logged —
deleting a category later never breaks past history or charts.

### Pay periods
Users set a **payday** (day 1–31) alongside their starting balance. The active
period runs from that day in a given calendar month to the day before it in the next.
Example: payday = 14 → June period is 14 Jun – 13 Jul. On the 14th of each month the
app transitions to the new period and prompts for a new starting balance.

Month data is keyed by `"YYYY-MM"` (the calendar month that contains the period
start), so navigation, cloud sync, and carry-over all continue to work with simple
calendar-month arithmetic. For payday = 1 the behavior is identical to standard
calendar months.

### Design system
All colors flow through CSS custom properties defined twice: an OLED-dark theme
(terracotta spend, mint "safe", amber highlights, Space Grotesk + Space Mono) and a
warm editorial light theme. Both come from the Google Stitch project "Fluus Expense
Tracker Redesign". The toggle persists per device, defaults to system
preference, and is applied by an inline `<head>` script before first paint (no
flash). Motion is transform/opacity-only with custom cubic-béziers; `backdrop-filter`
is restricted to fixed overlays (mobile GPU cost); `prefers-reduced-motion` collapses
all animation.

### Offline & PWA
`manifest.webmanifest` makes it installable (standalone fullscreen, home-screen
icon); `sw.js` makes it offline:

| Resource | Strategy |
|---|---|
| App shell (HTML/CSS/JS modules/icons) | precached, cache-first → instant startup |
| `js/config.js` | network-first → key changes apply immediately |
| Google Fonts + jsDelivr | stale-while-revalidate |
| Navigations | network, offline-fallback to cached shell |

Updates ship by bumping the `CACHE` version string in `sw.js` — installed clients
swap the entire shell atomically on next launch. `sw.js` lives at the repo root
because a service worker can only control paths at or below its own URL.

### Cloud sync
The whole state syncs as **one `jsonb` document per user** in a single `app_state`
table. Every local change schedules a debounced push (~1.5 s); on sign-in the app
pulls and keeps whichever copy has the newer `updatedAt` (last-write-wins, with an
empty local state always deferring to the cloud). Rationale: the client computes
everything — the server is a backup drive, not a brain — so one upsert replaces an
entire row-level sync protocol. Offline edits push automatically on reconnect.

### Security & privacy
- **Row Level Security** is the entire security model: policies bind every row to
  `auth.uid()`, so the publishable key shipped in `js/config.js` grants a stranger
  access to exactly nothing.
- **Sign-out wipes the device**: pending changes are force-pushed first (sign-out
  aborts if the flush fails — data is never destroyed unless it's safely in the
  cloud), then `localStorage` is cleared and the app resets to first-run.
- Sessions auto-refresh indefinitely; the installed PWA is exempt from Safari's
  7-day storage purge.
- Personal data files (`fluus-*.json`) are gitignored.

## Getting started

No build, no install — it's static files.

```bash
git clone <this-repo>
cd fluus
python3 -m http.server 8000   # or any static file server
```

Open `http://localhost:8000`. Cloud sync is optional: fill in your Supabase project
URL and publishable key in `js/config.js` to enable it, or leave the placeholders to
run entirely local.

## Project layout

```
├── index.html               entry + inline SVG icon sprite
├── sw.js                    service worker (root — scope rule)
├── manifest.webmanifest     PWA identity
├── css/styles.css           theme tokens, styling, motion
├── js/                      ES modules — see Architecture above
└── icons/                   PWA icons
```
