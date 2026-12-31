'use client'

import { useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, PlusIcon } from '@phosphor-icons/react'

import { ErrorState, RowActions, SectionHeader } from '@/components/patterns'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  normalizeJoinQuestions,
  type JoinQuestion,
  type JoinQuestionType,
} from '@/features/club-console/lib'
import { useGetClubJoinFlowQuery, useUpdateClubJoinFlowMutation } from '@/features/clubs/api'
import type { ClubJoinFlow, ClubJoinQuestion } from '@/features/clubs/schemas'

import { RadioList, SettingRow, runWithToast } from '../../../_components/club-ui'

type JoinPolicy = 'OPEN' | 'APPLICATION' | 'INVITE_ONLY'

const TYPE_LABEL: Record<JoinQuestionType, string> = {
  text: 'Short answer',
  choice: 'Pick one',
  boolean: 'Yes or no',
}

/**
 * How riders join (`GET/PATCH /clubs/:id/join-flow`): admission policy, licence rule and
 * the application questionnaire. Nothing saves until "Save changes"; question order is
 * the order riders see.
 */
export function JoinFlowTab({ clubId, isPublic }: { clubId: string; isPublic: boolean }) {
  const { data, isLoading, isError, error, refetch, isFetching } = useGetClubJoinFlowQuery(clubId)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-56 w-full rounded-lg" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    )
  }
  if (isError || !data) {
    return <ErrorState what="load the join settings" error={error} onRetry={refetch} retrying={isFetching} />
  }
  // Re-mount the editor when the saved flow changes so the form shows what is stored.
  return (
    <JoinFlowEditor
      key={JSON.stringify(data.joinFlow)}
      clubId={clubId}
      isPublic={isPublic}
      flow={data.joinFlow}
    />
  )
}

function JoinFlowEditor({
  clubId,
  isPublic,
  flow,
}: {
  clubId: string
  isPublic: boolean
  flow: ClubJoinFlow
}) {
  const initialQuestions = normalizeJoinQuestions(flow.joinQuestions)
  const [policy, setPolicy] = useState<JoinPolicy>(flow.joinPolicy ?? 'OPEN')
  const [requiresLicense, setRequiresLicense] = useState(!!flow.requiresLicense)
  const [questions, setQuestions] = useState<JoinQuestion[]>(initialQuestions)
  const [editing, setEditing] = useState<JoinQuestion | 'new' | null>(null)
  const [save, { isLoading: saving }] = useUpdateClubJoinFlowMutation()

  const dirty =
    policy !== (flow.joinPolicy ?? 'OPEN') ||
    requiresLicense !== !!flow.requiresLicense ||
    JSON.stringify(questions) !== JSON.stringify(initialQuestions)

  const move = (index: number, delta: -1 | 1) =>
    setQuestions((prev) => {
      const next = [...prev]
      const target = index + delta
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })

  const upsert = (q: JoinQuestion) =>
    setQuestions((prev) =>
      prev.some((p) => p.id === q.id) ? prev.map((p) => (p.id === q.id ? q : p)) : [...prev, q],
    )

  const saveAll = () =>
    runWithToast(
      () =>
        save({
          clubId,
          data: {
            joinPolicy: policy,
            requiresLicense,
            // The stored JSON also carries `boolean` questions (mobile writes them); the
            // frozen input type only lists text/choice, so widen it here.
            joinQuestions: questions.map((q) => ({
              id: q.id,
              question: q.question,
              type: q.type,
              required: q.required,
              ...(q.type === 'choice' ? { options: q.options } : {}),
            })) as unknown as ClubJoinQuestion[],
          },
        }).unwrap(),
      { success: 'Join settings saved', error: "Couldn't save the join settings" },
    )

  return (
    <div className="flex flex-col gap-5">
      <Card padding="lg" className="gap-4">
        <SectionHeader title="Admission" as="h2" />
        <RadioList
          name="join-policy"
          legend="How riders join"
          value={policy}
          onChange={setPolicy}
          options={[
            {
              value: 'OPEN',
              label: 'Open',
              description: isPublic
                ? 'Riders join straight away.'
                : 'Anyone can ask. A private club still reviews each request.',
            },
            {
              value: 'APPLICATION',
              label: 'Application',
              description: 'Riders answer the questions below and you review each request.',
            },
            { value: 'INVITE_ONLY', label: 'Invite only', description: 'Nobody can ask to join.' },
          ]}
        />
        <SettingRow
          title="Require a riding licence"
          description="Riders see this before they ask to join."
          htmlFor="join-requires-license"
        >
          <Switch
            id="join-requires-license"
            checked={requiresLicense}
            onCheckedChange={setRequiresLicense}
          />
        </SettingRow>
      </Card>

      <Card padding="lg" className="gap-3">
        <SectionHeader
          title="Questions"
          as="h2"
          description={
            policy === 'OPEN' && isPublic
              ? 'With open joining, riders answering questions still join straight away.'
              : 'Asked when a rider applies. Answers appear on the request.'
          }
          action={
            <Button size="sm" variant="secondary" onClick={() => setEditing('new')}>
              <PlusIcon aria-hidden className="size-[18px]" />
              Add question
            </Button>
          }
        />
        {questions.length === 0 ? (
          <p className="type-body-dense text-text-secondary">No questions yet.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-hairline">
            {questions.map((q, i) => (
              <li key={q.id} className="flex items-start gap-3 py-3">
                <span className="w-6 shrink-0 pt-0.5 type-metric-sm text-text-muted">{i + 1}</span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="type-body text-text-primary">{q.question}</p>
                  <p className="flex flex-wrap items-center gap-2 type-caption text-text-secondary">
                    {TYPE_LABEL[q.type]}
                    {q.type === 'choice' ? ` · ${q.options.join(', ')}` : ''}
                    {q.required && (
                      <Badge tone="neutral" size="sm">
                        Required
                      </Badge>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-text-secondary"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label={`Move "${q.question}" up`}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-text-secondary"
                    onClick={() => move(i, 1)}
                    disabled={i === questions.length - 1}
                    aria-label={`Move "${q.question}" down`}
                  >
                    <ArrowDownIcon />
                  </Button>
                  <RowActions
                    label={`Actions for "${q.question}"`}
                    actions={[
                      { label: 'Edit question', onSelect: () => setEditing(q) },
                      {
                        label: 'Remove question',
                        destructive: true,
                        separated: true,
                        onSelect: () => setQuestions((prev) => prev.filter((p) => p.id !== q.id)),
                      },
                    ]}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
        {dirty && <p className="type-caption text-text-secondary sm:mr-auto">You have unsaved changes.</p>}
        <Button onClick={saveAll} loading={saving} disabled={!dirty}>
          Save changes
        </Button>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent size="form">
          {editing && (
            <QuestionForm
              key={editing === 'new' ? 'new' : editing.id}
              question={editing === 'new' ? null : editing}
              onSave={(q) => {
                upsert(q)
                setEditing(null)
              }}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function QuestionForm({
  question,
  onSave,
  onCancel,
}: {
  question: JoinQuestion | null
  onSave: (q: JoinQuestion) => void
  onCancel: () => void
}) {
  const [prompt, setPrompt] = useState(question?.question ?? '')
  const [type, setType] = useState<JoinQuestionType>(question?.type ?? 'text')
  const [required, setRequired] = useState(question?.required ?? true)
  const [optionsText, setOptionsText] = useState((question?.options ?? []).join('\n'))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const options = [...new Set(optionsText.split('\n').map((o) => o.trim()).filter(Boolean))]
    const next: Record<string, string> = {}
    if (!prompt.trim()) next.prompt = 'Write the question.'
    if (type === 'choice' && options.length < 2) next.options = 'Add at least two options.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSave({
      id: question?.id ?? `q_${crypto.randomUUID()}`,
      question: prompt.trim(),
      type,
      required,
      options: type === 'choice' ? options : [],
    })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{question ? 'Edit question' : 'Add question'}</DialogTitle>
        <DialogDescription>Saved with the rest of the join settings.</DialogDescription>
      </DialogHeader>
      <FormField label="Question" error={errors.prompt}>
        <Input value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={200} />
      </FormField>
      <FormField label="Answer type">
        <Select value={type} onValueChange={(v) => setType(v as JoinQuestionType)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(TYPE_LABEL) as JoinQuestionType[]).map((t) => (
              <SelectItem key={t} value={t}>
                {TYPE_LABEL[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      {type === 'choice' && (
        <FormField label="Options" hint="One per line." error={errors.options}>
          <Textarea value={optionsText} onChange={(e) => setOptionsText(e.target.value)} rows={4} />
        </FormField>
      )}
      <SettingRow title="Required" htmlFor="question-required">
        <Switch id="question-required" checked={required} onCheckedChange={setRequired} />
      </SettingRow>
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{question ? 'Update question' : 'Add question'}</Button>
      </DialogFooter>
    </form>
  )
}
