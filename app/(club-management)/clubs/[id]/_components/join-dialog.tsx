'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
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
import { Textarea } from '@/components/ui/textarea'
import { normalizeJoinQuestions, validateJoinAnswers } from '@/features/club-console/lib'
import type { ClubJoinAnswer } from '@/features/clubs/schemas'

export interface JoinRequestPayload {
  message?: string
  answers?: ClubJoinAnswer[]
}

/**
 * The application form for clubs that review joins (private or `APPLICATION` policy) or
 * ask a questionnaire. Answers go to `POST /clubs/:id/join` and show up on the manager's
 * request row. The form resets each time it opens (fresh mount via `key`). `instant`
 * clubs let the rider in on submit, so nothing there speaks of a review.
 */
export function JoinDialog({
  instant,
  open,
  onOpenChange,
  clubName,
  requiresLicense,
  joinQuestions,
  submitting,
  onSubmit,
}: {
  instant: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  clubName: string
  requiresLicense: boolean
  joinQuestions: unknown
  submitting: boolean
  onSubmit: (payload: JoinRequestPayload) => Promise<boolean>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="form">
        {open && (
          <JoinForm
            instant={instant}
            clubName={clubName}
            requiresLicense={requiresLicense}
            joinQuestions={joinQuestions}
            submitting={submitting}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function JoinForm({
  instant,
  clubName,
  requiresLicense,
  joinQuestions,
  submitting,
  onCancel,
  onSubmit,
}: {
  instant: boolean
  clubName: string
  requiresLicense: boolean
  joinQuestions: unknown
  submitting: boolean
  onCancel: () => void
  onSubmit: (payload: JoinRequestPayload) => Promise<boolean>
}) {
  const questions = normalizeJoinQuestions(joinQuestions)
  const [message, setMessage] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  const setAnswer = (id: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [id]: value }))
    setErrors((prev) => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const nextErrors = validateJoinAnswers(questions, answers)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    await onSubmit({
      message: message.trim() || undefined,
      answers: questions.length
        ? questions.map((q) => ({
            questionId: q.id,
            question: q.question,
            answer: (answers[q.id] ?? '').trim(),
          }))
        : undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>
          {instant ? 'Join' : 'Ask to join'} {clubName}
        </DialogTitle>
        <DialogDescription>
          {instant ? 'Answer and you are in.' : 'The club’s managers review each request.'}
          {requiresLicense ? ' This club asks members to hold a riding licence.' : ''}
        </DialogDescription>
      </DialogHeader>

      {questions.map((q) => (
        <FormField
          key={q.id}
          label={q.question}
          optional={!q.required}
          error={errors[q.id]}
        >
          {q.type === 'choice' || q.type === 'boolean' ? (
            <Select value={answers[q.id] ?? ''} onValueChange={(v) => setAnswer(q.id, v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose an answer" />
              </SelectTrigger>
              <SelectContent>
                {(q.type === 'boolean' ? ['Yes', 'No'] : q.options).map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              value={answers[q.id] ?? ''}
              onChange={(e) => setAnswer(q.id, e.target.value)}
              maxLength={500}
            />
          )}
        </FormField>
      ))}

      <FormField label="Message to the managers" optional>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={3}
        />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting} loadingText="Sending">
          {instant ? 'Join club' : 'Send request'}
        </Button>
      </DialogFooter>
    </form>
  )
}
