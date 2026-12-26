import { describe, expect, it } from 'vitest'

import {
  EMPTY_CAMPAIGN_FORM,
  campaignToFormValues,
  toCampaignPayload,
  validateCampaignForm,
  type CampaignFormValues,
} from './campaign-form'

const valid: CampaignFormValues = {
  ...EMPTY_CAMPAIGN_FORM,
  title: 'Monsoon gear sale',
  ctaLabel: 'Shop now',
  ctaUrl: 'https://example.com/sale',
  imageUrl: 'data:image/webp;base64,AAAA',
  startsAt: '2027-01-01',
  endsAt: '2027-01-31',
  budgetRupees: '5000',
  slots: ['HOME_FEED'],
}

describe('campaign form', () => {
  it('accepts a complete campaign', () => {
    expect(validateCampaignForm(valid)).toEqual({})
  })

  it('reports every missing required field', () => {
    const e = validateCampaignForm(EMPTY_CAMPAIGN_FORM)
    expect(Object.keys(e).sort()).toEqual(
      ['ctaLabel', 'endsAt', 'imageUrl', 'slots', 'startsAt', 'title'].sort(),
    )
  })

  it('rejects an end before the start and a non-web link', () => {
    const e = validateCampaignForm({
      ...valid,
      startsAt: '2027-02-01',
      endsAt: '2027-01-01',
      ctaUrl: 'javascript:alert(1)',
    })
    expect(e.endsAt).toBeTruthy()
    expect(e.ctaUrl).toBeTruthy()
  })

  it('sends paise, whole-day bounds and no cap when empty', () => {
    const p = toCampaignPayload(valid)
    expect(p.budgetPaise).toBe(500000)
    expect(new Date(p.endsAt).getTime()).toBeGreaterThan(new Date(p.startsAt).getTime())
    expect('impressionCap' in p).toBe(false)
    expect(p.ctaUrl).toBe('https://example.com/sale')
  })

  it('round-trips an existing campaign', () => {
    const p = toCampaignPayload(valid)
    const back = campaignToFormValues({
      id: 'c1',
      businessId: 'b1',
      status: 'PENDING_APPROVAL',
      impressionCount: 0,
      clickCount: 0,
      createdAt: '',
      updatedAt: '',
      impressionCap: 1000,
      ...p,
      budgetPaise: p.budgetPaise,
    })
    expect(back.budgetRupees).toBe('5000')
    expect(back.impressionCap).toBe('1000')
    expect(back.startsAt).toBe('2027-01-01')
    expect(back.endsAt).toBe('2027-01-31')
  })
})
