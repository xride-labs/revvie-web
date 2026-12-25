/**
 * What Revvie does today, in one place so the home page and About never drift apart.
 *
 * Every line was checked against the shipped code on 2026-12-25 (mobile app + backend):
 * nothing here is planned-only. The rider features live in the Android app (closed beta);
 * the web is a console for club managers, brand owners and the Revvie team. Do not add a
 * feature here until it ships, and never add numbers (members, rides, cities): Revvie has
 * no public aggregates endpoint, so any count would be invented.
 */

export interface ProductFact {
  title: string
  body: string
}

export interface ProductFactGroup {
  id: string
  label: string
  items: ProductFact[]
}

export const APP_FEATURE_GROUPS: ProductFactGroup[] = [
  {
    id: 'ride',
    label: 'On the ride',
    items: [
      {
        title: 'Group rides',
        body: 'Plan the route, the meeting point and the start time, then invite your club or your crew.',
      },
      {
        title: 'Live tracking',
        body: 'Everyone on the ride sees the whole pack on one map while it is happening, so nobody gets left at a junction.',
      },
      {
        title: 'Ride chat',
        body: 'Every ride gets its own chat for the people on it, so the plan does not get lost in a club group.',
      },
      {
        title: 'Safety',
        body: 'SOS alerts, emergency contacts, and crash and snatch detection, so the people who matter know when something goes wrong.',
      },
    ],
  },
  {
    id: 'club',
    label: 'In the club',
    items: [
      {
        title: 'Clubs',
        body: 'Find clubs near you, join one, and keep its rides, members and posts in one place.',
      },
      {
        title: 'Events',
        body: 'Meetups, track days and rallies with ticket tiers and QR check-in at the gate.',
      },
      {
        title: 'Expense splitting',
        body: 'Log fuel, food and tolls once and split them across everyone who rode.',
      },
    ],
  },
  {
    id: 'rider',
    label: 'For you',
    items: [
      {
        title: 'Garage',
        body: 'Your bikes in one place, with their servicing tracked.',
      },
      {
        title: 'Rider profile',
        body: 'Your bikes, clubs and rides in one profile, with XP for the kilometres you ride.',
      },
      {
        title: 'Friends and squads',
        body: 'Your close riding crew, kept separate from public clubs.',
      },
      {
        title: 'Marketplace',
        body: 'Buy and sell bikes, parts and gear from riders whose clubs and history you can see.',
      },
    ],
  },
]

/** Revvie Pro, stated plainly (mobile `app/settings/subscription.tsx`, `pro-upgrade.tsx`). */
export const PRO_SUMMARY =
  'Revvie Pro is an optional paid plan. It lifts the free-plan limits and adds extras such as live location sharing, GPX export and listing boosts.'

/** What the web console does, per audience (config/nav/app-nav.ts, config/nav/brand-nav.ts). */
export const CONSOLE_AUDIENCES = [
  {
    id: 'clubs',
    label: 'Club managers',
    title: 'Run your club from a big screen',
    body: 'Owners, admins and officers of a club get the work that is painful on a phone.',
    items: [
      'Members, join requests and roles',
      'Rides and events, with tickets and check-in',
      'Club expenses',
      'Club analytics',
    ],
  },
  {
    id: 'brands',
    label: 'Brands and businesses',
    title: 'The Brand Portal',
    body: 'Dealers, gear sellers, workshops and service stores reach riders where they plan their rides.',
    items: [
      'Products, services and marketplace listings',
      'Ad campaigns and discount codes',
      'Customer messages',
      'Team, billing and verification',
    ],
  },
] as const
