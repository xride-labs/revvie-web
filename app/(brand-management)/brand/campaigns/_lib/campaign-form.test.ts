import { describe, expect, it } from 'vitest'

import {
  EMPTY_CAMPAIGN_FORM,
  campaignToFormValues,
  toCampaignPayload,
  validateCampaignForm,
  withHostedImage,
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
      ['budgetRupees', 'ctaLabel', 'endsAt', 'slots', 'startsAt', 'title'].sort(),
    )
  })

  it('needs a creative only when the campaign already has one', () => {
    const bare = { ...valid, imageUrl: '' }
    expect(validateCampaignForm(bare)).toEqual({})
    expect(validateCampaignForm(bare, { requireImage: true }).imageUrl).toBeTruthy()
    expect('imageUrl' in toCampaignPayload(bare)).toBe(false)
  })

  it('keeps the daily limit inside the budget', () => {
    expect(
      validateCampaignForm({ ...valid, dailyRupees: '6000' }).dailyRupees,
    ).toBeTruthy()
    expect(validateCampaignForm({ ...valid, dailyRupees: '0' }).dailyRupees).toBeTruthy()
    expect(validateCampaignForm({ ...valid, dailyRupees: '200' })).toEqual({})
  })

  it('sends the audience and daily limit, and clears them when empty', () => {
    const p = toCampaignPayload({
      ...valid,
      dailyRupees: '200',
      radiusKm: 10,
      bikeTypes: ['CRUISER'],
      styles: ['touring'],
    })
    expect(p).toMatchObject({
      dailyBudgetPaise: 20000,
      radiusKm: 10,
      targetBikeTypes: ['CRUISER'],
      targetTags: ['touring'],
    })
    expect(toCampaignPayload(valid)).toMatchObject({
      dailyBudgetPaise: null,
      radiusKm: null,
      targetBikeTypes: [],
    })
  })

  it('uploads a picked file and leaves a hosted address alone', async () => {
    const upload = async () => ({ imageUrl: 'https://cdn.example.com/a.webp' })
    expect((await withHostedImage(valid, upload)).imageUrl).toBe(
      'https://cdn.example.com/a.webp',
    )
    const hosted = { ...valid, imageUrl: 'https://cdn.example.com/b.webp' }
    expect(await withHostedImage(hosted, upload)).toBe(hosted)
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
      spentPaise: 0,
      clickCount: 0,
      createdAt: '',
      updatedAt: '',
      impressionCap: 1000,
      ...p,
      imageUrl: valid.imageUrl,
      budgetPaise: p.budgetPaise,
    })
    expect(back.budgetRupees).toBe('5000')
    expect(back.impressionCap).toBe('1000')
    expect(back.startsAt).toBe('2027-01-01')
    expect(back.endsAt).toBe('2027-01-31')
  })

  it('needs a budget of at least ₹100, as the server does', () => {
    for (const budgetRupees of ['', '0', '99', '99.99', 'abc']) {
      expect(validateCampaignForm({ ...valid, budgetRupees }).budgetRupees).toMatch(
        /₹100/,
      )
    }
    expect(validateCampaignForm({ ...valid, budgetRupees: '100' })).toEqual({})
  })
})
