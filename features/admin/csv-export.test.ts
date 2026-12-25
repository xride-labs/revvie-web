import { describe, expect, it, vi } from 'vitest'

import { collectAllPages, csvCell, exportFilename, toCsv, type PageResult } from './csv-export'

describe('csvCell', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"')
  })

  it('renders null/undefined as empty and keeps real zeros', () => {
    expect(csvCell(null)).toBe('')
    expect(csvCell(undefined)).toBe('')
    expect(csvCell(0)).toBe('0')
    expect(csvCell(false)).toBe('false')
  })

  it('defuses spreadsheet formulas in user text but not in numbers', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(csvCell('+91 99999')).toBe("'+91 99999")
    expect(csvCell('@handle')).toBe("'@handle")
    expect(csvCell(-5)).toBe('-5')
  })
})

describe('toCsv', () => {
  it('writes a header and one CRLF line per row', () => {
    const csv = toCsv(
      [
        { id: 'u1', name: 'Asha' },
        { id: 'u2', name: null },
      ],
      [
        { header: 'ID', value: (r) => r.id },
        { header: 'Name', value: (r) => r.name },
      ],
    )
    expect(csv).toBe('ID,Name\r\nu1,Asha\r\nu2,\r\n')
  })
})

function pages(total: number, size: number) {
  return vi.fn(async (page: number): Promise<PageResult<number>> => {
    const start = (page - 1) * size
    const items = Array.from(
      { length: Math.max(0, Math.min(size, total - start)) },
      (_, i) => start + i,
    )
    return {
      items,
      pagination: { page, total, totalPages: Math.max(1, Math.ceil(total / size)) },
    }
  })
}

describe('collectAllPages', () => {
  it('walks every page and reports progress against the real total', async () => {
    const fetchPage = pages(250, 100)
    const progress: number[] = []
    const res = await collectAllPages(fetchPage, { onProgress: (n) => progress.push(n) })
    expect(fetchPage).toHaveBeenCalledTimes(3)
    expect(res.rows).toHaveLength(250)
    expect(res.total).toBe(250)
    expect(res.truncated).toBe(false)
    expect(progress).toEqual([100, 200, 250])
  })

  it('stops at maxRows and says the export was truncated', async () => {
    const fetchPage = pages(500, 100)
    const res = await collectAllPages(fetchPage, { maxRows: 200 })
    expect(fetchPage).toHaveBeenCalledTimes(2)
    expect(res.rows).toHaveLength(200)
    expect(res.truncated).toBe(true)
  })

  it('handles an empty result with one request', async () => {
    const fetchPage = pages(0, 100)
    const res = await collectAllPages(fetchPage)
    expect(fetchPage).toHaveBeenCalledTimes(1)
    expect(res.rows).toEqual([])
  })

  it('honours an abort signal', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(collectAllPages(pages(10, 5), { signal: controller.signal })).rejects.toThrow(
      'Export cancelled',
    )
  })
})

describe('exportFilename', () => {
  it('dates the file', () => {
    expect(exportFilename('users', new Date('2026-12-25T10:00:00Z'))).toBe(
      'revvie-users-2026-12-25.csv',
    )
  })
})
