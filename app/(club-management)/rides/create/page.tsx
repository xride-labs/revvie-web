import type { Metadata } from 'next'

import { CreateRideForm } from './_components/create-ride-form'

export const metadata: Metadata = { title: 'Create a ride' }

export default function CreateRidePage() {
  return <CreateRideForm />
}
