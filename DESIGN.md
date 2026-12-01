# DESIGN.md - Cash Flow

## Design Read
Reading this as: Personal finance ledger web app for Indonesian everyday and freelance users, in a calm modern editorial cashbook style, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

## Dials
Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

- **ENERGY 1 (Calm)**: Prioritizes clarity, scannable Rupiah figures, and calm visual hierarchy over loud promotional flourishes.
- **RHYTHM 2 (Balanced)**: Alternates a focal overall cashflow summary block, asymmetric two-column analytical reports (monthly bar chart + category breakdown), and a crisp ledger transaction table.
- **MOTION 1 (Hover states only)**: Subtle state transitions on hover, focus, tabs, and modal/drawer open-close; no looping or bounce animations.

## Brand Identity & Motif
- **Product Name**: Cash Flow (text wordmark in Newsreader editorial serif, no invented decorative icon).
- **Identity Motif**: Ledger horizontal rule (`border-b` / `border-t`) separating accounting totals and ledger sections, echoing a physical cashbook.
- **Theme**: Working Light ("Kertas Hangat") and Dark ("Tinta Malam") toggle persisted per user browser, with Light as default for readability of financial figures.

## Color Palette (2 Core + 1 Accent + Neutrals)
- **Neutrals (Light)**: Background `#FAF8F5`, Surface `#FFFFFF`, Muted `#F2EFE9`, Subtle Divider `#DDD7CD`, Interactive Border `#8C857B`, Primary Ink `#1C1B18`, Muted Ink `#57534E`.
- **Neutrals (Dark)**: Background `#121110`, Surface `#1B1A17`, Muted `#252320`, Subtle Divider `#38342E`, Interactive Border `#7A7469`, Primary Ink `#F5F2EC`, Muted Ink `#B8B2A6`.
- **Core 1 (Income / Positive)**: `#166534` (light) / `#4ADE80` (dark) with `#ECFDF3` / `#14291E` surface tints.
- **Core 2 (Expense / Outflow)**: `#B42318` (light) / `#FCA5A5` (dark) with `#FEF2F2` / `#2D1616` surface tints.
- **Deliberate Accent (Primary Action & Focus)**: `#1E40AF` (light) / `#93C5FD` (dark), reserved strictly for primary submit actions, active account scope selection, and keyboard focus rings.

## Typography
- **Display / Headings**: `Newsreader` (serif) to establish the modern editorial cashbook character.
- **UI & Forms**: `Plus Jakarta Sans` for crisp legibility across dense Indonesian labels, bank names, and transaction descriptions.
- **Numbers**: `JetBrains Mono` with `font-variant-numeric: tabular-nums` applied only to monetary values so columns of Rupiah amounts align vertically.

## Written Reasons (R-31)
- **Warm paper & charcoal surfaces**: Reduces clinical glare during financial review while evoking a modern accounting ledger.
- **Asymmetric focal summary + report split**: Places the user's primary decision (overall vs specific bank cashflow health) as the single focal point rather than four equal stat cards.
- **Medium border radius (`8px` cards, `6px` inputs/buttons)**: Distinguishes inputs, interactive controls, and containers cleanly without turning every element into a pill.
- **Minimal elevation**: Flat bordered surfaces with a single subtle shadow only on active modals/drawers to separate overlays from the ledger plane.
- **Functional SVG glyphs only**: Only directional/action glyphs (`+`, inflow/outflow arrows, theme icon, Google mark) are used where they speed up scanning.
