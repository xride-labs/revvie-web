/**
 * Sections of `/clubs/[id]/manage`, selected with `?tab=`. A plain module (no 'use client'):
 * the server page reads the array, and a value imported from a client module arrives there
 * as a reference, not an array.
 */
export const MANAGE_TABS = [
  'requests',
  'members',
  'roles',
  'groups',
  'join',
  'settings',
  'moderation',
  'danger',
] as const

export type ManageTab = (typeof MANAGE_TABS)[number]
