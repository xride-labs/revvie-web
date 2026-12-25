'use client'

import { useParams } from 'next/navigation'

import { ProfileView } from '../_components/profile-view'

/** `/profile/me` (own profile) or `/profile/<userId>`. The param is always a user id. */
export default function ProfilePage() {
  const params = useParams<{ id: string }>()
  return <ProfileView routeId={decodeURIComponent(params.id)} />
}
