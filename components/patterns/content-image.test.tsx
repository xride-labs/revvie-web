import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ContentImage } from './content-image'

describe('ContentImage', () => {
  it('swaps a photo that does not load for the fallback, and tries a new address', () => {
    const fallback = <span>No photo</span>
    const { rerender } = render(
      <ContentImage src="https://example.com/gone.jpg" alt="Helmet" fallback={fallback} />,
    )

    fireEvent.error(screen.getByRole('img', { name: 'Helmet' }))
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText('No photo')).toBeTruthy()

    rerender(<ContentImage src="https://example.com/new.jpg" alt="Helmet" fallback={fallback} />)
    expect(screen.getByRole('img', { name: 'Helmet' }).getAttribute('src')).toBe(
      'https://example.com/new.jpg',
    )
  })
})
