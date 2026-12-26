'use client'

import { useParams } from 'next/navigation'

import { RideDetail } from './_components/ride-detail'

export default function RideDetailPage() {
  const params = useParams<{ id: string }>()
  return <RideDetail rideId={params.id} />
}
