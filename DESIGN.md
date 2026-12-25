---
name: Revvie
description: The web console for Revvie, the social platform for motorcycle riders. Ride, track, connect.
system: Graphite Telemetry / Revvie Cockpit (ported from mobile/src/theme)
colors:
  canvas: "#0D0D0F"
  surface: "#161619"
  elevated: "#1E1E22"
  surface-light: "#26262C"
  border: "#2C2C32"
  border-light: "#3A3A42"
  text-primary: "#F4F4F6"
  text-secondary: "#A1A1AA"
  text-muted: "#8C8C94"
  brand-primary: "#FF1D2D"
  brand-primary-fill: "#E01222"
  brand-primary-pressed: "#C81422"
  brand-primary-text: "#FF4D5A"
typography:
  display:
    fontFamily: "Chakra Petch"
    weights: [600, 700]
    use: "headings, buttons, labels, nav, metrics"
  reading:
    fontFamily: "Atkinson Hyperlegible Next"
    weights: [400, 500]
    use: "body, inputs, table cells, captions"
rounded:
  input: "12px"
  button: "14px"
  card: "16px"
  sheet: "26px"
  full: "9999px"
---

# Design system: Revvie web

The web app uses the same design system as the mobile app: **Graphite Telemetry / Revvie
Cockpit**. Values live in `app/globals.css`; the full spec is
`../docs/web-redesign/01-design-system-spec.md`, corrected by `05-critique.md`. How to use the
tokens and the shared components is in `../docs/web-redesign/07-foundation-api.md`.

This file replaces the old "Night Rider / One Red Light" system (Josefin Sans, uppercase
everything, pill buttons, sticker shadows). None of that applies any more.

## Feel

A cockpit, not a SaaS template: graphite surfaces, one racing-red accent, dense but calm data,
honest numbers. Desktop is not a stretched phone: two columns where mobile stacks, same
information order.

## Colour

- **One accent: racing red.** `brand-primary` (#FF1D2D) for icons, rings, borders and chart
  series 1. `brand-primary-fill` (#E01222) for every filled red surface, always with
  `text-text-on-accent`. `brand-primary-text` (#FF4D5A dark / #B80D1B light) for red text.
- Signal colours (`live`, `warning`, `error`, `info`) mean state only. Text in those colours
  uses the `*-text` tokens.
- Surfaces step `canvas → surface → elevated → surface-light`. Hierarchy comes from surface
  steps and 1px borders first, shadow second.
- Schemes: `default` (dark Cockpit) everywhere. Inside the club console and brand portal a user
  may pick `arctic_white` (Daylight White, light), `midnight_blue`, `forest_green`,
  `sunset_orange` or `electric_purple` (Appearance, in the account menu). Stored in this browser
  only. Marketing, auth and admin are always `default`.
- Never hard-code hex or Tailwind palette colours (`red-600`, `emerald-500`) in TSX. Never
  `text-white` on a filled accent (Forest Trail and Canyon Amber use dark ink).

## Type

- **Chakra Petch** 600/700: headings, buttons, labels, tabs, nav, metrics.
- **Atkinson Hyperlegible Next** 400/500: reading text, inputs, lists, table cells, captions.
- No other family, ever (Josefin, Inter, Outfit, Syne, Barlow, etc. are rejected).
- Use the role utilities: `type-display-lg` (h1), `type-display-sm`, `type-headline`,
  `type-section` (h2), `type-title`, `type-title-sm`, `type-body`, `type-body-dense`,
  `type-caption`, `type-label` (uppercase kicker), `type-eyebrow`, `type-metric-hero`,
  `type-metric`, `type-metric-sm`, `type-stat`; marketing: `type-hero`, `type-hero-section`,
  `type-lead`.
- Sentence case for headlines and buttons. Uppercase only for labels, eyebrows and badges.
- 12px floor (11px only for badges, count pills, eyebrow). Every number is `tabular-nums`.

## Shape, space, motion

- Radii: inputs 12 (`rounded-sm`), buttons 14 (`rounded-md`), cards/dialogs/menus 16
  (`rounded-lg`), sheets 26, pills only for badges, chips, toasts, avatars. No square
  brutalist corners, no registration marks or crosshairs.
- 4pt grid. Console content `max-w-6xl`, `px-4 md:px-6 lg:px-8`.
- Hit targets 44px minimum (36px icon buttons only in dense admin tables at pointer: fine).
- Motion: 160/240/340ms with `ease-out`; transform and opacity only; everything honours
  reduced motion (`MotionConfig reducedMotion="user"` + the global CSS block).
- Focus: 2px `brand-primary` outline, offset 2. Never remove it without a replacement.

## Components

Primitives: `components/ui/*`. Shared building blocks: `components/patterns/*` (PageHeader,
SectionHeader, EmptyState, ErrorState, StatCard/StatStrip, data-table helpers, Toolbar,
ConfirmDialog, KeyValueList, Timeline, chart theme, ColorSchemePicker, CopyButton, ShareButton,
Logo, ApkDownload, NoConsoleAccess, SceneArt, PhotoBackdrop, SidebarNav). See 07 for props.

- Buttons: `default` (filled accent), `secondary`, `outline`, `ghost`, `link`, `destructive`
  (solid error fill), `destructive-soft`. One filled primary per region.
- Cards: surface + 1px border + radius 16, no shadow. Never a card in a card.
- Badges are status, not decoration: one or two per item at most.
- Tables: one card, dense rows (48px), hairline dividers, `type-label` headers, pagination with
  the API's real total.

## Art and photos

- 3D objects (`public/3d`, `SceneArt`) only for hero, empty, error, not-found, celebration and
  SOS scenes, at most one per screen, never in the admin, never in an icon circle.
- Photos (`public/photos`, `PhotoBackdrop`) only on the marketing hero, auth hero,
  download/launch hero and the rider "next ride" empty card, always with a scrim.
- Every asset has a licence recorded in `public/3d/LICENSES.md` / `public/photos/LICENSES.md`.

## Do not

1. Icon in a coloured circle or tinted tile; red logo squares; emoji in UI chrome.
2. Pill/chip soup: chips only for real filters and multi-select values.
3. Boxes inside boxes; one card per stat (use StatStrip).
4. Gradient text, gradient buttons, glassmorphism on cards, glows, coloured shadows.
5. Fabricated content: invented counts, ratings, testimonials, logos, sample chart data, fake
   countdowns. Show "—" for unknown values.
6. Cosmetic controls: buttons that do nothing, toggles that only change local state, "coming
   soon" dressed up as a feature. Wire it to the backend or remove it.
7. Unstyled shadcn defaults (`h-9 rounded-md text-sm`, `bg-muted` tab pills).

The reviewer checklist is 01 §6 ("Definition of NEW design").
