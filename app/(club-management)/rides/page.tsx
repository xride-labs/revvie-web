import type { Metadata } from 'next'

import { RidesConsole } from './_components/rides-console'

export const metadata: Metadata = { title: 'Rides' }

export default function RidesPage() {
  return <RidesConsole />
}
