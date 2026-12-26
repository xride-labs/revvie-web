import { describe, expect, it } from 'vitest'

import { reportTarget, reportTargetName } from './report-target'

const report = (type: string, id: string, name = '', itemType = type) => ({
  type,
  reportedItem: { id, name, type: itemType },
})

describe('reportTarget', () => {
  it('links rides, clubs, listings and events to their pages', () => {
    expect(reportTarget(report('ride', 'r1')).href).toBe('/rides/r1')
    expect(reportTarget(report('club', 'c1')).href).toBe('/clubs/c1')
    expect(reportTarget(report('listing', 'l1')).href).toBe('/marketplace/l1')
    expect(reportTarget(report('event', 'e1')).href).toBe('/events/e1')
  })

  it('opens reported riders in the admin user panel', () => {
    const t = reportTarget(report('user', 'u 1'))
    expect(t).toEqual({
      kind: 'Rider',
      href: '/admin/users?user=u%201',
      linkLabel: 'Open rider',
    })
  })

  it('gives no link where the web has no page or the id is missing', () => {
    expect(reportTarget(report('post', 'p1')).href).toBeNull()
    expect(reportTarget(report('message', 'm1')).href).toBeNull()
    expect(reportTarget(report('ride', '')).href).toBeNull()
  })

  it('prefers the reported item type over the report type', () => {
    expect(reportTarget(report('post', 'x', '', 'LISTING')).href).toBe('/marketplace/x')
  })

  it('hides the backend placeholder name but keeps real ones', () => {
    expect(reportTargetName(report('ride', 'r1', 'Reported ride'))).toBeNull()
    expect(reportTargetName(report('post', 'p1', 'Selling stolen parts'))).toBe(
      'Selling stolen parts',
    )
    expect(reportTargetName(report('post', 'p1', '  '))).toBeNull()
  })
})
