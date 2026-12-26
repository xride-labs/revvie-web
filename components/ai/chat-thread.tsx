"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowClockwiseIcon, ArrowUpIcon, CheckIcon, StopIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { fieldBase } from "@/components/ui/field-styles";
import { CopyButton } from "@/components/patterns/copy-button";
import { ErrorState } from "@/components/patterns/error-state";
import { cn } from "@/lib/utils";
import { humanizeToolName } from "./blocks/values";
import { ChatBlocks } from "./ChatBlocks";
import { ChatMarkdown } from "./chat-markdown";
import type { ChatMessage } from "./chat-store";
import type { ChatBlock } from "./chat-types";
import { RidePreviewCard } from "./RidePreviewCard";
import type { TurnError } from "./use-assistant-turn";

/** "Used Search rides · Create ride: Sunday breakfast run" from the tools the backend reported. */
export function toolSummary(pills: NonNullable<ChatMessage["toolPills"]>): string {
  return pills.map((p) => (p.title ? `${humanizeToolName(p.tool)}: ${p.title}` : humanizeToolName(p.tool))).join(" · ");
}

export function MessageItem({
  message,
  interactive,
  showActions,
  canRegenerate,
  dense = false,
  onChoose,
  onRegenerate,
}: {
  message: ChatMessage;
  /** Live buttons in blocks (newest message, not while a turn runs). */
  interactive: boolean;
  /** Copy / regenerate row (hidden while a turn runs). */
  showActions: boolean;
  canRegenerate: boolean;
  dense?: boolean;
  onChoose: (text: string) => void;
  onRegenerate?: () => void;
}) {
  if (message.sender === "user") {
    return (
      <div className="flex justify-end">
        <p
          className={cn(
            "max-w-[85%] whitespace-pre-wrap break-words rounded-lg rounded-br-xs bg-brand-primary-fill px-4 py-2.5 text-text-on-accent",
            dense ? "type-body-dense" : "type-body",
          )}
        >
          <span className="sr-only">You: </span>
          {message.text}
        </p>
      </div>
    );
  }

  return (
    <article className="flex min-w-0 flex-col" aria-label="Revvie AI reply">
      <ChatMarkdown dense={dense}>{message.text}</ChatMarkdown>

      {message.blocks && message.blocks.length > 0 && (
        <ChatBlocks blocks={message.blocks} interactive={interactive} onChoose={onChoose} />
      )}

      {message.rideCards?.map((r) => (
        <div key={r.rideId} className="mt-3 max-w-md">
          <RidePreviewCard {...r} />
        </div>
      ))}

      {message.toolPills && message.toolPills.length > 0 && (
        <p className="mt-2 flex items-start gap-1.5 type-caption text-text-muted">
          <CheckIcon size={14} weight="bold" aria-hidden className="mt-0.5 shrink-0" />
          <span>Used {toolSummary(message.toolPills)}</span>
        </p>
      )}

      {showActions && (
        <div className="-ml-2 mt-1 flex items-center gap-1">
          <CopyButton value={message.text} label="Copy" what="reply" size="xs" />
          {canRegenerate && onRegenerate && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-text-secondary hover:text-text-primary"
              onClick={onRegenerate}
            >
              <ArrowClockwiseIcon size={16} aria-hidden />
              Regenerate
            </Button>
          )}
        </div>
      )}
    </article>
  );
}

/** The in-flight answer. Streaming text is hidden from screen readers (they hear the final reply). */
export function LiveTurn({
  text,
  blocks,
  status,
  dense = false,
}: {
  text: string;
  blocks: ChatBlock[];
  status: string;
  dense?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      {text && (
        <div aria-hidden>
          <ChatMarkdown dense={dense}>{text}</ChatMarkdown>
        </div>
      )}
      {blocks.length > 0 && (
        <div aria-hidden>
          <ChatBlocks blocks={blocks} interactive={false} onChoose={() => {}} />
        </div>
      )}
      {(status || !text) && (
        <p className="mt-2 flex items-center gap-2 type-caption text-text-secondary">
          <span
            aria-hidden
            className="size-2 rounded-full bg-brand-primary animate-rv-skeleton motion-reduce:animate-none"
          />
          {status || "Writing"}…
        </p>
      )}
    </div>
  );
}

export function TurnErrorNotice({ error, onRetry }: { error: TurnError; onRetry?: () => void }) {
  if (error.signIn) {
    return (
      <ErrorState
        variant="inline"
        title="Your session has expired"
        description="Sign in again to keep chatting. This conversation stays in this browser."
        actions={
          <Button asChild size="sm">
            <Link href="/login?next=/chat">Sign in</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ErrorState
      variant="banner"
      title="Couldn't get an answer"
      description={error.message}
      onRetry={error.retryable ? onRetry : undefined}
    />
  );
}

/**
 * Message box: Enter sends, Shift+Enter adds a line, grows to 200px. While a turn runs the
 * send button becomes Stop.
 */
export function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  pending,
  disabled = false,
  placeholder,
  label = "Message Revvie AI",
  inputRef,
  dense = false,
  footer,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  pending: boolean;
  disabled?: boolean;
  placeholder: string;
  label?: string;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  dense?: boolean;
  footer?: React.ReactNode;
}) {
  const localRef = React.useRef<HTMLTextAreaElement | null>(null);
  const ref = inputRef ?? localRef;

  React.useEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [value, ref]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-2"
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={ref}
          rows={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder={placeholder}
          aria-label={label}
          maxLength={2000}
          className={cn(fieldBase, "min-h-12 resize-none py-3", dense && "text-sm leading-5")}
        />
        {pending ? (
          <Button type="button" variant="secondary" size="icon" onClick={onStop} aria-label="Stop generating">
            <StopIcon weight="fill" aria-hidden />
          </Button>
        ) : (
          <Button type="submit" size="icon" disabled={disabled || !value.trim()} aria-label="Send message">
            <ArrowUpIcon weight="bold" aria-hidden />
          </Button>
        )}
      </div>
      {footer}
    </form>
  );
}
