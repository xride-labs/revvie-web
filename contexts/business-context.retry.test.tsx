import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { describe, expect, it, vi } from 'vitest'

import { businessApi } from '@/core/store/api/services'

import { BusinessProvider, useBusinessContext } from './business-context'

const server = vi.hoisted(() => ({
  answer: (): Promise<unknown> => Promise.resolve({ data: [] }),
}))
vi.mock('@/core/store/api/axios-base-query', () => ({
  axiosBaseQuery: () => async () => server.answer(),
}))
vi.mock('./tenant-context', () => ({ useTenantContext: () => ({ type: 'CONSUMER' }) }))

function Probe() {
  const { loading, loadError, businesses, reload } = useBusinessContext()
  return (
    <button type="button" onClick={() => void reload()}>
      {loading ? 'loading' : loadError ? 'failed' : `${businesses.length} businesses`}
    </button>
  )
}

describe('business context after a failed load', () => {
  it('shows loading while retrying, never "no business"', async () => {
    server.answer = () => Promise.resolve({ error: { status: 500 } })
    const store = configureStore({
      reducer: { [businessApi.reducerPath]: businessApi.reducer },
      middleware: (get) => get().concat(businessApi.middleware),
    })
    render(
      <Provider store={store}>
        <BusinessProvider>
          <Probe />
        </BusinessProvider>
      </Provider>,
    )
    await screen.findByText('failed')

    // The retry is still in flight.
    server.answer = () => new Promise(() => {})
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.queryByText('failed')).toBeNull())
    expect(screen.getByText('loading')).toBeTruthy()
  })
})
