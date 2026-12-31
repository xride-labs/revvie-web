import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import BrandOnboardPage from './page'

const calls = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  reload: vi.fn(),
  businesses: [] as unknown[],
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/contexts/business-context', () => ({
  useBusinessContext: () => ({
    reload: calls.reload,
    selectBusiness: vi.fn(),
    businesses: calls.businesses,
  }),
}))
vi.mock('@/features/business/api', () => ({
  useCreateBusinessMutation: () => [calls.create, { isLoading: false }],
  useUpdateBusinessMutation: () => [calls.update, { isLoading: false }],
}))
vi.mock('@/app/(brand-management)/brand/settings/_components/location-search', () => ({
  LocationSearch: ({ onPick }: { onPick: (p: unknown) => void }) => (
    <button
      type="button"
      onClick={() =>
        onPick({
          addressLine1: '12 MG Road',
          city: 'Pune',
          region: 'Maharashtra',
          country: 'India',
          latitude: 18.52,
          longitude: 73.85,
        })
      }
    >
      Pick a place
    </button>
  ),
}))

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})

const press = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

function toLocationStep() {
  render(<BrandOnboardPage />)
  fireEvent.click(screen.getByRole('checkbox', { name: /independent mechanic/i }))
  press(/continue/i)
  type(/business name/i, 'Torque Garage')
  press(/continue/i)
}

describe('business onboarding', () => {
  beforeEach(() => {
    calls.create.mockReset()
    calls.update.mockReset()
    calls.create.mockReturnValue({ unwrap: () => Promise.resolve({ id: 'b1' }) })
    calls.update.mockReturnValue({ unwrap: () => Promise.resolve({ id: 'b1' }) })
    calls.reload.mockReset()
    calls.businesses = []
  })

  it('finishes a setup left half way instead of creating a second business', async () => {
    calls.businesses = [
      {
        id: 'draft1',
        viewerRole: 'OWNER',
        onboardingCompleted: false,
        verification: 'PENDING',
        categories: ['MECHANIC'],
        displayName: 'Torque Garage',
      },
    ]
    render(<BrandOnboardPage />)
    expect(screen.getByRole('checkbox', { name: /independent mechanic/i })).toBeChecked()
    press(/continue/i)
    expect(screen.getByLabelText(/business name/i)).toHaveValue('Torque Garage')
    press(/continue/i)
    press(/pick a place/i)
    press(/continue/i)
    type(/legal name/i, 'Torque Garage')
    type(/registered address/i, '12 MG Road, Pune')
    type(/^gstin/i, '27ABCDE1234F1Z5')
    type(/grievance contact/i, 'Asha')
    press(/finish setup/i)

    await waitFor(() => expect(calls.update).toHaveBeenCalled())
    expect(calls.update.mock.calls[0][0]).toMatchObject({
      id: 'draft1',
      data: { displayName: 'Torque Garage', onboardingCompleted: true },
    })
    expect(calls.create).not.toHaveBeenCalled()
  })

  it('will not go past the location step without a map pin', () => {
    toLocationStep()
    press(/continue/i)
    expect(screen.getByRole('alert')).toHaveTextContent(/pin/i)
    expect(screen.queryByLabelText(/legal name/i)).toBeNull()
  })

  it('asks for the seller details and saves them with the pin', async () => {
    toLocationStep()
    press(/pick a place/i)
    press(/continue/i)
    press(/finish setup/i)
    expect(calls.create).not.toHaveBeenCalled()
    expect(screen.getByText(/enter your gstin or udyam number/i)).toBeTruthy()

    type(/legal name/i, 'Torque Garage Pvt Ltd')
    type(/registered address/i, '12 MG Road, Pune 411001')
    type(/^gstin/i, '27abcde1234f1z5')
    type(/grievance contact/i, 'Asha, asha@example.com')
    press(/finish setup/i)

    await waitFor(() => expect(calls.update).toHaveBeenCalled())
    expect(calls.update.mock.calls[0][0]).toMatchObject({
      id: 'b1',
      data: {
        latitude: 18.52,
        longitude: 73.85,
        addressLine1: '12 MG Road',
        city: 'Pune',
        region: 'Maharashtra',
        legalName: 'Torque Garage Pvt Ltd',
        registeredAddress: '12 MG Road, Pune 411001',
        gstin: '27ABCDE1234F1Z5',
        udyamNumber: null,
        grievanceContact: 'Asha, asha@example.com',
        onboardingCompleted: true,
      },
    })
  })

  it('drops the "GSTIN or Udyam" message once a Udyam number is typed', () => {
    toLocationStep()
    press(/pick a place/i)
    press(/continue/i)
    press(/finish setup/i)
    type(/udyam/i, 'UDYAM-MH-26-0012345')
    expect(screen.queryByText(/enter your gstin or udyam number/i)).toBeNull()
  })

  it('accepts a Udyam number in place of a GSTIN, and checks its format', () => {
    toLocationStep()
    press(/pick a place/i)
    press(/continue/i)
    type(/legal name/i, 'Torque Garage')
    type(/registered address/i, '12 MG Road, Pune')
    type(/grievance contact/i, 'Asha')
    type(/udyam/i, 'UDYAM-12')
    press(/finish setup/i)
    expect(screen.getByRole('alert')).toHaveTextContent(/UDYAM-XX-00-0000000/)
    expect(calls.create).not.toHaveBeenCalled()
  })

  it('catches a bad website on the step that asks for it', () => {
    toLocationStep()
    press(/pick a place/i)
    type(/website/i, 'my shop')
    press(/continue/i)
    expect(screen.getByRole('alert')).toHaveTextContent(/valid web address/i)
    expect(screen.queryByLabelText(/legal name/i)).toBeNull()
  })

  it('stays busy until setup is fully done', async () => {
    let finish = () => {}
    calls.reload.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
    toLocationStep()
    press(/pick a place/i)
    press(/continue/i)
    type(/legal name/i, 'Torque Garage')
    type(/registered address/i, '12 MG Road, Pune')
    type(/^gstin/i, '27ABCDE1234F1Z5')
    type(/grievance contact/i, 'Asha')
    press(/finish setup/i)
    await waitFor(() => expect(calls.reload).toHaveBeenCalled())
    expect(screen.getByRole('button', { name: /setting up/i })).toBeDisabled()
    finish()
    expect(await screen.findByText(/torque garage is set up/i)).toBeTruthy()
  })
})
