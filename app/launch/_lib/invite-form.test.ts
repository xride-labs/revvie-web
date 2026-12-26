import { describe, expect, it } from 'vitest'

import {
  INVITE_FORM_ENTRIES,
  INVITE_FORM_RESPONSE_URL,
  buildInviteFormBody,
  inviteRequestSchema,
} from './invite-form'

describe('inviteRequestSchema', () => {
  it('accepts a minimal request and drops empty optional choices', () => {
    const parsed = inviteRequestSchema.parse({
      email: '  rider@example.com ',
      role: 'rider',
      reason: '',
      bike: '',
      notes: '   ',
    })
    expect(parsed).toEqual({ email: 'rider@example.com', role: 'rider' })
  })

  it('rejects choices that are not on the Google Form', () => {
    const r = inviteRequestSchema.safeParse({
      email: 'rider@example.com',
      role: 'rider',
      bike: 'Hoverbike',
    })
    expect(r.success).toBe(false)
  })

  it('requires an email and a role', () => {
    const r = inviteRequestSchema.safeParse({ email: 'nope' })
    expect(r.success).toBe(false)
    const paths = r.success ? [] : r.error.issues.map((i) => i.path[0])
    expect(paths).toEqual(expect.arrayContaining(['email', 'role']))
  })
})

describe('buildInviteFormBody', () => {
  it('maps fields to the form entries and records the role in the notes answer', () => {
    const body = buildInviteFormBody(
      inviteRequestSchema.parse({
        email: 'captain@example.com',
        role: 'club',
        reason: 'Planning and organizing group rides and events',
        bike: 'Touring Bike',
        notes: 'Pune Riders, 40 members',
      }),
    )
    expect(body.get(INVITE_FORM_ENTRIES.email)).toBe('captain@example.com')
    expect(body.get(INVITE_FORM_ENTRIES.reason)).toBe(
      'Planning and organizing group rides and events',
    )
    expect(body.get(INVITE_FORM_ENTRIES.bike)).toBe('Touring Bike')
    expect(body.get(INVITE_FORM_ENTRIES.notes)).toBe(
      'Requesting as: I run a club or riding group (via revvie web)\n\nPune Riders, 40 members',
    )
  })

  it('omits unanswered optional questions', () => {
    const body = buildInviteFormBody(
      inviteRequestSchema.parse({ email: 'a@example.com', role: 'brand' }),
    )
    expect(body.has(INVITE_FORM_ENTRIES.reason)).toBe(false)
    expect(body.has(INVITE_FORM_ENTRIES.bike)).toBe(false)
  })

  it('posts to the formResponse endpoint of the launch-interest form', () => {
    expect(INVITE_FORM_RESPONSE_URL).toMatch(
      /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/formResponse$/,
    )
  })
})
