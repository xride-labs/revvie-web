'use client'

import * as React from 'react'

interface Props {
  /** Plain text shown instead of the block if it throws while rendering. */
  fallback?: string
  /** When this value changes, a failed boundary tries again. */
  resetKey?: unknown
  children: React.ReactNode
}

interface State {
  failed: boolean
  key: unknown
}

/**
 * Error boundary around one chat block or A2UI component. Chat content comes from the network
 * and the model, so one malformed node degrades to its text fallback (or nothing) and the rest
 * of the message stays readable.
 */
export class BlockBoundary extends React.Component<Props, State> {
  state: State = { failed: false, key: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.key) return { failed: false, key: props.resetKey }
    return null
  }

  componentDidCatch() {
    // Deliberately quiet: the fallback text is the recovery, and chat content is not ours to report.
  }

  render() {
    if (!this.state.failed) return this.props.children
    const text = this.props.fallback?.trim()
    return text ? (
      <p className="type-body-dense whitespace-pre-wrap text-text-secondary">{text}</p>
    ) : null
  }
}
