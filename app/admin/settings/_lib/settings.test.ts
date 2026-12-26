import { describe, expect, it } from 'vitest'

import { ENFORCED_SETTINGS } from './settings'

describe('enforced settings', () => {
  it('lists only the switches the backend middleware reads', () => {
    expect(ENFORCED_SETTINGS.map((s) => s.key)).toEqual([
      'maintenanceMode',
      'marketplaceEnabled',
      'clubCreationEnabled',
    ])
  })

  it('asks before the change that locks riders out, not before undoing it', () => {
    const maintenance = ENFORCED_SETTINGS.find((s) => s.key === 'maintenanceMode')!
    expect(maintenance.confirmWhen).toBe(true)
    for (const s of ENFORCED_SETTINGS.filter((x) => x.key !== 'maintenanceMode')) {
      expect(s.confirmWhen).toBe(false)
    }
  })
})
