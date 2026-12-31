import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'My tickets' }

export default function MyTicketsLayout({ children }: { children: React.ReactNode }) {
  return children
}
