import { cn } from '@/lib/utils'

/** How joining the closed beta works. Facts only (owner decision 5, contract 06). */
export const BETA_STEPS = [
  {
    title: 'Request an invite',
    body: 'Tell us your email and whether you ride, run a club or run a brand.',
  },
  {
    title: 'Watch your inbox',
    body: 'We invite riders in small batches and email you when there is a place.',
  },
  {
    title: 'Install and sign in',
    body: 'Install the Android app and sign in with your email, using a one-time code, or with Google.',
  },
] as const

export function BetaSteps({ className }: { className?: string }) {
  return (
    <ol
      className={cn(
        'flex flex-col divide-y divide-hairline border-y border-hairline',
        className,
      )}
    >
      {BETA_STEPS.map((step, i) => (
        <li key={step.title} className="grid grid-cols-[2rem_1fr] gap-3 py-4">
          <span aria-hidden className="type-metric text-brand-primary-text">
            {i + 1}
          </span>
          <div>
            <p className="type-title text-text-primary">{step.title}</p>
            <p className="mt-1 type-body-dense text-text-secondary">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
