/**
 * Sections of `/clubs/[id]`, selected with `?tab=`. A plain module (no 'use client'): the
 * server page reads the array, and a value imported from a client module arrives there as
 * a reference, not an array.
 */
export const CLUB_DETAIL_TABS = [
  'overview',
  'members',
  'rides',
  'events',
  'groups',
  'market',
  'gallery',
] as const

export type ClubDetailTab = (typeof CLUB_DETAIL_TABS)[number]
