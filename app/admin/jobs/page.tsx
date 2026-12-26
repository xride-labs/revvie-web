'use client'

import { useState } from 'react'
import { PlayIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
import { ConfirmDialog, PageHeader, describeError } from '@/components/patterns'
import {
  PLATFORM_JOBS,
  summarizeJobResult,
  useRunPlatformJobMutation,
  type PlatformJob,
  type PlatformJobName,
} from '@/features/admin/api/platform'

interface RunOutcome {
  at: Date
  ok: boolean
  summary: string
  errors: string[]
}

const timeFmt = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

/**
 * Manual job runner (`POST /admin/jobs/:jobName/run`, super admin). The backend runs each job
 * on its own schedule anyway; this runs one now and shows what it returned. The backend
 * keeps no run history, so "Last run" is only what was started from this page, in this tab.
 */
export default function AdminJobsPage() {
  const [run, runState] = useRunPlatformJobMutation()
  const [confirming, setConfirming] = useState<PlatformJob | null>(null)
  const [running, setRunning] = useState<PlatformJobName | null>(null)
  const [outcomes, setOutcomes] = useState<Partial<Record<PlatformJobName, RunOutcome>>>({})

  const start = async (job: PlatformJob) => {
    setRunning(job.name)
    try {
      const res = await run(job.name).unwrap()
      const { summary, errors } = summarizeJobResult(res?.result)
      setOutcomes((o) => ({ ...o, [job.name]: { at: new Date(), ok: true, summary, errors } }))
      toast.success(`${job.label}: ${summary}`)
      setConfirming(null)
    } catch (err) {
      const message = describeError(err).message ?? 'The job did not finish.'
      setOutcomes((o) => ({
        ...o,
        [job.name]: { at: new Date(), ok: false, summary: message, errors: [] },
      }))
      toast.error(`Couldn’t run ${job.label.toLowerCase()}`, { description: message })
      setConfirming(null)
    } finally {
      setRunning(null)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Background jobs"
        description="Jobs the API runs on a schedule. Run one now when you can't wait for its next run, for example after fixing data by hand. A run happens on the API server and can take a while for large tables."
      />

      <Card padding="none" className="gap-0 overflow-hidden">
        <ul className="divide-y divide-hairline" aria-label="Background jobs">
          {PLATFORM_JOBS.map((job) => {
            const outcome = outcomes[job.name]
            const isRunning = running === job.name
            return (
              <li
                key={job.name}
                className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-start md:justify-between md:gap-6"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="type-title text-text-primary">{job.label}</h2>
                    {job.destructive && (
                      <Badge tone="warning" size="sm">
                        Deletes data
                      </Badge>
                    )}
                  </div>
                  <p className="max-w-prose type-body-dense text-text-secondary">
                    {job.description}
                  </p>
                  <p className="type-caption text-text-muted">
                    {job.schedule} · <span className="font-mono">{job.name}</span>
                  </p>
                  {outcome && (
                    <div
                      className="mt-1 flex flex-col gap-0.5"
                      role="status"
                      aria-live="polite"
                    >
                      <p
                        className={
                          outcome.ok
                            ? 'type-body-dense text-text-primary'
                            : 'type-body-dense text-error-text'
                        }
                      >
                        {outcome.ok ? 'Last run from here: ' : 'Last run failed: '}
                        {outcome.summary}{' '}
                        <span className="text-text-muted">at {timeFmt.format(outcome.at)}</span>
                      </p>
                      {outcome.errors.length > 0 && (
                        <ul className="type-caption text-error-text">
                          {outcome.errors.slice(0, 5).map((e, i) => (
                            <li key={i} className="break-words">
                              {e}
                            </li>
                          ))}
                          {outcome.errors.length > 5 && (
                            <li>and {outcome.errors.length - 5} more</li>
                          )}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0 self-start"
                  onClick={() => setConfirming(job)}
                  loading={isRunning}
                  loadingText="Running"
                  disabled={running !== null && !isRunning}
                >
                  <PlayIcon size={18} aria-hidden />
                  Run now
                </Button>
              </li>
            )
          })}
        </ul>
      </Card>

      <ConfirmDialog
        open={!!confirming}
        onOpenChange={(open) => {
          if (!open && !runState.isLoading) setConfirming(null)
        }}
        title={confirming ? `Run “${confirming.label}” now?` : 'Run job now?'}
        description={
          confirming
            ? confirming.destructive
              ? `${confirming.description} Deleted data can’t be restored from here.`
              : confirming.description
            : undefined
        }
        confirmLabel="Run now"
        destructive={confirming?.destructive}
        loading={runState.isLoading}
        onConfirm={() => confirming && start(confirming)}
      />
    </div>
  )
}
