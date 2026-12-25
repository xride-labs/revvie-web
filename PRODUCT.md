# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (the mobile app in `../mobile` is the rider product)

## Users

The web app is a **console**, not the rider app. Its users are:

1. **Club managers**: owners, admins and officers of motorcycle clubs. They run members, join
   requests, roles, rides, events, tickets and club expenses.
2. **Brand owners**: brands, dealers, gear sellers, workshops and service stores on the Brand
   Portal (`/brand/*`): products, services, marketplace listings, campaigns, discounts,
   customer messages, team, billing, verification.
3. **Platform admins**: the Revvie team (`/admin`, also `admin.*`): users, roles, moderation,
   approvals, recovery, monitoring, settings, branding.

Plain riders are **not** given the rider app on web. A signed-in user with no club-manage,
brand or admin access sees a designed screen explaining that Revvie for riders lives in the
mobile app (closed beta) with the Android download (`NoConsoleAccess`). Rider-parity features
(messaging, garage, streaks, saved places, live GPS riding) are out of scope on web unless a
manager, brand owner or admin needs them. Live riding is mobile-only.

The public site (marketing, legal, public events and marketplace browsing, share links,
download) is for anyone.

## Product purpose

Revvie is the social layer for motorcycle culture: club discovery and management, organised
group rides, live ride tracking, events with tickets, expense splitting, a rider marketplace,
safety features and a rider identity. The web console exists so the people who run clubs and
businesses can do that work on a big screen.

## Launch status (2026-12-25, binding)

- **Closed beta, invite only.** Signing in to the app needs an invited account.
- **Android**: a public APK, rebuilt on every push to the mobile app's main branch. The
  download page and every download CTA read the manifest at `NEXT_PUBLIC_APK_MANIFEST_URL`
  (`../docs/web-redesign/06-apk-manifest-contract.md`) and hide the button when it is missing
  or unreachable.
- **No App Store or Play Store listing.** Never show store badges.
- "Request an invite" uses the existing launch-interest form (`/launch/interest`) or
  `mailto:hello@xride-labs.in`. Nothing else.
- The November 12 launch date has passed. Do not show countdowns, "Launching November 12",
  "We're live on iOS and Android" or "No app yet".
- No funding claims (seed / Series A / market size) and no investor form. At most a "Talk to
  us" link to `mailto:hello@xride-labs.in`.

## Honesty rules

- Nothing cosmetic or fake: every control does the real thing through the backend (BFF / RTK
  Query) or is removed. No local-only toggles that pretend to save.
- No fabricated metrics, mockup numbers, testimonials, ratings, press or logos. Stat cards show
  real API totals, or are labelled honestly (e.g. "On this page").
- If a feature needs a backend endpoint that does not exist, the control is removed and the
  gap is recorded (`../docs/web-redesign/03-feature-gaps.md`).

## Brand

- Name **Revvie**, company **XRide Labs** (India). Contact: hello@xride-labs.in.
- Mark: the red "R" app icon (`public/logo-mark.png`, optimised copies in `public/brand/`).
- Tagline: "Ride. Track. Connect." (sentence case in UI copy).
- Design system: see `DESIGN.md` (Graphite Telemetry / Revvie Cockpit, Chakra Petch +
  Atkinson Hyperlegible Next, one racing-red accent).
- Legal and company pages (About, Terms, Privacy, Refund) are factually correct; keep their
  facts when restyling.

## Principles

1. **A console, not a feed.** Dense, calm, fast; real data first.
2. **Honest about state.** Closed beta, Android only, invite only: say so plainly.
3. **Built for riders.** Ride-native language and safety-first framing in public copy, without
   implying the web console has the rider app's features.
4. **India first, global ambition.**

## Accessibility

WCAG 2.2 AA: 4.5:1 text contrast in every scheme, 44px targets, visible focus outlines,
reduced-motion support, semantic headings and labelled controls.
