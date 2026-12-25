import type { Metadata } from 'next'

import { ClubProvider } from '@/contexts/club-context'
import { ChatAccessGate } from './_components/chat-access-gate'

export const metadata: Metadata = {
  title: 'Revvie AI',
  description:
    'Revvie AI for club managers, brand owners and the Revvie team: rides, clubs, bikes and platform questions, answered with your live data.',
  robots: { index: false, follow: false },
}

export default function ChatPage() {
  return (
    <ClubProvider>
      <ChatAccessGate />
    </ClubProvider>
  )
}
