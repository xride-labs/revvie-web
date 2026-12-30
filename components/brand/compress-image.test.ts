import { afterEach, describe, expect, it, vi } from 'vitest'

import { compressImageDataUrl } from './compress-image'

/** jsdom neither decodes images nor draws, so both are stood in for. */
function fakeBrowser({ webp }: { webp: boolean }) {
  const ops: string[] = []
  const ctx = {
    drawImage: () => ops.push('draw'),
    fillRect: () => ops.push(`fill ${ctx.fillStyle} ${ctx.globalCompositeOperation}`),
    fillStyle: '',
    globalCompositeOperation: 'source-over',
  }
  const size = { width: 0, height: 0 }
  vi.stubGlobal(
    'Image',
    class {
      naturalWidth = 4000
      naturalHeight = 3000
      onload?: () => void
      set src(_: string) {
        queueMicrotask(() => this.onload?.())
      }
    },
  )
  vi.spyOn(document, 'createElement').mockReturnValue({
    set width(v: number) {
      size.width = v
    },
    set height(v: number) {
      size.height = v
    },
    getContext: () => ctx,
    toDataURL: (type: string) =>
      type === 'image/webp' && !webp
        ? 'data:image/png;base64,P'
        : `data:${type};base64,S`,
  } as never)
  return { ops, size }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const big = `data:image/png;base64,${'A'.repeat(500)}`

describe('compressImageDataUrl', () => {
  it('scales the longest side down to 1600 px', async () => {
    const { size } = fakeBrowser({ webp: true })
    expect(await compressImageDataUrl(big)).toBe('data:image/webp;base64,S')
    expect(size).toEqual({ width: 1600, height: 1200 })
  })

  it('puts white behind a see-through logo when it has to fall back to JPEG', async () => {
    const { ops } = fakeBrowser({ webp: false })
    expect(await compressImageDataUrl(big)).toBe('data:image/jpeg;base64,S')
    expect(ops).toEqual(['draw', 'fill #fff destination-over'])
  })
})
