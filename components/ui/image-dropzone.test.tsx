import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ImageDropzone } from './image-dropzone'

const compress = vi.hoisted(() => vi.fn())
vi.mock('@/components/brand/compress-image', () => ({ compressImageDataUrl: compress }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

function photo(type: string, sizeMB: number, name = 'bike') {
  const file = new File(['x'], name, { type })
  Object.defineProperty(file, 'size', { value: sizeMB * 1024 * 1024 })
  return file
}

const pick = (container: HTMLElement, file: File) =>
  fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, {
    target: { files: [file] },
  })

describe('ImageDropzone', () => {
  beforeEach(() => {
    compress.mockReset()
    compress.mockResolvedValue('data:image/webp;base64,SMALL')
  })

  it('shrinks an 8 MB photo to 1600 px and uploads the small copy', async () => {
    const onUpload = vi.fn()
    // A caller's old 5 MB limit must not reject a photo that is about to be shrunk.
    const { container } = render(<ImageDropzone onUpload={onUpload} maxSizeMB={5} />)
    pick(container, photo('image/jpeg', 8))
    await waitFor(() => expect(onUpload).toHaveBeenCalled())
    expect(compress).toHaveBeenCalledWith(expect.stringMatching(/^data:image\/jpeg/), {
      maxEdge: 1600,
    })
    expect(onUpload.mock.calls[0][0]).toBe('data:image/webp;base64,SMALL')
  })

  it('refuses an SVG', async () => {
    const onUpload = vi.fn()
    const { container } = render(<ImageDropzone onUpload={onUpload} />)
    pick(container, photo('image/svg+xml', 0.1))
    expect(await screen.findByRole('alert')).toHaveTextContent(/jpg, png or webp/i)
    expect(onUpload).not.toHaveBeenCalled()
    expect(container.querySelector('input')?.accept).not.toMatch(/svg/)
  })

  it('refuses a picture that is still too big for the server after shrinking', async () => {
    compress.mockResolvedValue(`data:image/webp;base64,${'A'.repeat(4.2 * 1024 * 1024)}`)
    const onUpload = vi.fn()
    const { container } = render(<ImageDropzone onUpload={onUpload} />)
    pick(container, photo('image/png', 9))
    expect(await screen.findByRole('alert')).toHaveTextContent(/still too large/i)
    expect(onUpload).not.toHaveBeenCalled()
  })

  it('shows that a replacement is uploading', async () => {
    let finish = () => {}
    const onUpload = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
    const { container } = render(
      <ImageDropzone onUpload={onUpload} value="https://res.cloudinary.com/a.jpg" />,
    )
    pick(container, photo('image/jpeg', 1))
    expect(await screen.findByRole('status')).toHaveTextContent(/uploading/i)
    await waitFor(() => expect(onUpload).toHaveBeenCalled())
    finish()
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })
})
