import { describe, expect, it } from 'vitest'

import {
  EMPTY_PRODUCT_FORM,
  parseTags,
  toProductPayload,
  validateProductForm,
} from './product-form'

describe('product form', () => {
  it('dedupes and trims tags', () => {
    expect(parseTags(' touring, ECE 22.06,touring ,, ')).toEqual(['touring', 'ECE 22.06'])
  })

  it('validates price and stock', () => {
    const v = { ...EMPTY_PRODUCT_FORM, title: 'Helmet' }
    expect(validateProductForm({ ...v, price: '0' }).price).toBeTruthy()
    expect(validateProductForm({ ...v, stockQty: '1.5' }).stockQty).toBeTruthy()
    expect(validateProductForm({ ...v, price: '4999', stockQty: '0' })).toEqual({})
  })

  it('keeps other spec keys and drops a cleared stock count', () => {
    const p = toProductPayload(
      { ...EMPTY_PRODUCT_FORM, title: 'Helmet', stockQty: '' },
      { stockQty: 4, weightGrams: 1400 },
    )
    expect(p.specs).toEqual({ weightGrams: 1400 })
    const q = toProductPayload({ ...EMPTY_PRODUCT_FORM, title: 'Helmet', stockQty: '7' }, null)
    expect(q.specs).toEqual({ stockQty: 7 })
    expect(toProductPayload({ ...EMPTY_PRODUCT_FORM, title: 'Helmet' }).specs).toBeNull()
  })
})
