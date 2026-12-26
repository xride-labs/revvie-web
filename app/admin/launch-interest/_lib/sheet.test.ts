import { describe, expect, it } from 'vitest'

import { embeddableSheetUrl, responsesSheetUrl } from './sheet'

describe('responsesSheetUrl', () => {
  it('accepts an https URL and trims it', () => {
    expect(responsesSheetUrl('  https://docs.google.com/spreadsheets/d/abc/edit  ')).toBe(
      'https://docs.google.com/spreadsheets/d/abc/edit',
    )
  })

  it('rejects empty, malformed and non-https values', () => {
    expect(responsesSheetUrl(undefined)).toBeNull()
    expect(responsesSheetUrl('')).toBeNull()
    expect(responsesSheetUrl('not a url')).toBeNull()
    expect(responsesSheetUrl('http://docs.google.com/spreadsheets/d/abc')).toBeNull()
    expect(responsesSheetUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('embeddableSheetUrl', () => {
  it('turns an edit link into the preview form', () => {
    expect(
      embeddableSheetUrl('https://docs.google.com/spreadsheets/d/abc/edit#gid=12'),
    ).toBe('https://docs.google.com/spreadsheets/d/abc/preview')
    expect(embeddableSheetUrl('https://docs.google.com/spreadsheets/d/abc/edit?usp=sharing')).toBe(
      'https://docs.google.com/spreadsheets/d/abc/preview?usp=sharing',
    )
    expect(embeddableSheetUrl('https://docs.google.com/spreadsheets/d/abc')).toBe(
      'https://docs.google.com/spreadsheets/d/abc/preview',
    )
  })

  it('refuses to embed anything that is not a Google Sheet', () => {
    expect(embeddableSheetUrl('https://example.com/sheet')).toBeNull()
    expect(embeddableSheetUrl('https://docs.google.com/forms/d/xyz/viewform')).toBeNull()
  })
})
