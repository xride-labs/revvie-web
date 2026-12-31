import * as React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Dialog, DialogContent, DialogTitle } from './dialog'

/** Opened from state, with no DialogTrigger: the way every dialog in the app is. */
function Controlled() {
  const [open, setOpen] = React.useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Contact seller
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Contact the seller</DialogTitle>
        </DialogContent>
      </Dialog>
    </>
  )
}

describe('DialogContent', () => {
  it('gives focus back to the control that opened it', async () => {
    render(<Controlled />)
    const opener = screen.getByRole('button', { name: 'Contact seller' })
    opener.focus()
    fireEvent.click(opener)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })
})
