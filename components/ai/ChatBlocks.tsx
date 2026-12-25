"use client";

import React, { useId, useState } from "react";
import { ArrowSquareOutIcon, CheckIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { A2uiSurface } from "./A2uiSurface";
import { cancelAiAction, confirmAiAction } from "./ai-client";
import type { SurfaceAction } from "./blocks/actions";
import { BlockBoundary } from "./blocks/block-boundary";
import { blockFallbackText } from "./blocks/normalize";
import { SafeImage } from "./blocks/safe-image";
import { isHttps, linkHost } from "./blocks/values";
import type { ChatBlock, ChatImage } from "./chat-types";

interface Props {
  blocks: ChatBlock[];
  /** Only the newest assistant message has live buttons. */
  interactive: boolean;
  onChoose: (value: string) => void;
}

type ActionBlock = Extract<ChatBlock, { type: "action" }>;
type ChoicesBlock = Extract<ChatBlock, { type: "choices" }>;

/**
 * Confirm / cancel card for a change the agent proposed. Nothing happens on the backend until
 * the user confirms here (POST /ai/actions/:id/confirm); destructive changes with a named target
 * ask for that name to be typed first.
 */
function ActionCard({ block }: { block: ActionBlock }) {
  const [state, setState] = useState<"idle" | "confirming" | "cancelling" | "done" | "cancelled" | "failed">("idle");
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [expired] = useState(() => new Date(block.expiresAt).getTime() <= Date.now());
  const inputId = useId();
  const needsTyping = block.destructive && !!block.targetLabel;
  const busy = state === "confirming" || state === "cancelling";
  const finished = state === "done" || state === "cancelled" || state === "failed";

  const confirm = async () => {
    setState("confirming");
    setMessage(null);
    try {
      const out = await confirmAiAction(block.actionId, typed);
      if (out.status === "FAILED") {
        setState("failed");
        setMessage(out.result?.error ?? "The change could not be applied.");
      } else setState("done");
    } catch (e) {
      setState("idle");
      setMessage(e instanceof Error ? e.message : "Couldn't apply that. Try again.");
    }
  };

  const cancel = async () => {
    setState("cancelling");
    setMessage(null);
    try {
      await cancelAiAction(block.actionId);
      setState("cancelled");
    } catch (e) {
      setState("idle");
      setMessage(e instanceof Error ? e.message : "Couldn't cancel that. Try again.");
    }
  };

  return (
    <div
      role="group"
      aria-label="Proposed change"
      className={cn(
        "flex flex-col gap-3 rounded-lg border bg-surface p-3 sm:p-4",
        block.destructive ? "border-error/40" : "border-border",
      )}
    >
      <div className="flex flex-col gap-1">
        <p className={cn("type-label", block.destructive ? "text-error-text" : "text-text-muted")}>
          {block.destructive ? "Confirm to apply · can't be undone" : "Confirm to apply"}
        </p>
        <p className="type-body text-text-primary">{block.summary}</p>
      </div>
      {finished ? (
        <p
          role="status"
          className={cn(
            "flex items-center gap-1.5 type-body-dense",
            state === "failed" ? "text-error-text" : "text-text-secondary",
          )}
        >
          {state === "done" && <CheckIcon size={16} weight="bold" aria-hidden className="text-success-text" />}
          {state === "done" ? "Applied." : state === "cancelled" ? "Cancelled. Nothing was changed." : message}
        </p>
      ) : expired ? (
        <p className="type-body-dense text-text-muted">This proposal expired. Ask again for a fresh one.</p>
      ) : (
        <>
          {needsTyping && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={inputId}>Type “{block.targetLabel}” to confirm</Label>
              <Input
                id={inputId}
                value={typed}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setTyped(e.target.value)}
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={block.destructive ? "destructive" : "default"}
              disabled={busy || (needsTyping && !typed.trim())}
              loading={state === "confirming"}
              loadingText="Applying"
              onClick={() => void confirm()}
            >
              Confirm
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              loading={state === "cancelling"}
              onClick={() => void cancel()}
            >
              Cancel
            </Button>
          </div>
          {message && (
            <p role="alert" className="type-caption text-error-text">
              {message}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Attribution({ image }: { image: ChatImage }) {
  const line = [image.author, image.license].filter(Boolean).join(" · ") || image.title;
  if (!line) return null;
  return isHttps(image.page) ? (
    <a
      href={image.page}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="block truncate px-3 py-2 type-caption text-text-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-brand-primary"
      title={line}
    >
      Photo: {line}
    </a>
  ) : (
    <p className="truncate px-3 py-2 type-caption text-text-muted" title={line}>
      Photo: {line}
    </p>
  );
}

function BikeCard({ block }: { block: Extract<ChatBlock, { type: "bike_card" }> }) {
  const c = block.card;
  return (
    <div role="group" aria-label={c.title} className="flex max-w-md flex-col overflow-hidden rounded-lg border border-border bg-surface">
      {c.image && (
        <div className="border-b border-hairline">
          <SafeImage src={c.image.thumb} alt={c.title} className="h-44 w-full" />
          <Attribution image={c.image} />
        </div>
      )}
      <div className="flex flex-col gap-3 p-3 sm:p-4">
        <h4 className="type-title text-text-primary">
          {c.title}
          {c.year ? <span className="font-sans font-normal text-text-secondary"> · {c.year}</span> : null}
        </h4>
        {c.highlights.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {c.highlights.map((h, k) => (
              <div key={`${h.label}-${k}`} className="flex min-w-0 flex-col">
                <dt className="type-caption text-text-muted">{h.label}</dt>
                <dd className="type-metric-sm text-text-primary">{h.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}

function Images({ images }: { images: ChatImage[] }) {
  return (
    <div role="list" aria-label="Photos" className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
      {images.map((img, k) => (
        <figure
          role="listitem"
          key={`${img.url}-${k}`}
          className="w-56 shrink-0 snap-start overflow-hidden rounded-lg border border-border bg-surface"
        >
          <SafeImage src={img.thumb} alt={img.title} className="h-36 w-full" />
          <figcaption>
            <Attribution image={img} />
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Sources({ sources }: { sources: Array<{ title: string; url: string }> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="type-label text-text-muted">Sources</p>
      <ol className="flex flex-col gap-1">
        {sources.map((s, k) => (
          <li key={`${s.url}-${k}`} className="flex min-w-0 items-baseline gap-2 type-body-dense">
            <span className="w-4 shrink-0 text-right tabular-nums text-text-muted">{k + 1}.</span>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-w-0 items-baseline gap-1.5 text-brand-primary-text underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              <span className="truncate">{s.title}</span>
              <span className="shrink-0 type-caption text-text-muted">{linkHost(s.url)}</span>
              <ArrowSquareOutIcon size={14} aria-hidden className="shrink-0 self-center text-text-muted" />
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Quick replies. Single-choice sends on click; multi-choice toggles, then "Send" replies once. */
function Choices({ block, interactive, onChoose }: { block: ChoicesBlock; interactive: boolean; onChoose: (v: string) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const groupLabel = block.question || "Suggested replies";
  if (!block.multi) {
    return (
      <div role="group" aria-label={groupLabel} className="flex flex-wrap gap-2">
        {block.options.map((o, k) => (
          <Button
            key={`${o.value}-${k}`}
            type="button"
            size="sm"
            variant="secondary"
            className="max-w-full whitespace-normal text-left"
            disabled={!interactive}
            onClick={() => onChoose(o.value)}
          >
            {o.label}
          </Button>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={groupLabel} className="flex flex-wrap gap-2">
        {block.options.map((o, k) => {
          const on = picked.includes(o.value);
          return (
            <button
              key={`${o.value}-${k}`}
              type="button"
              aria-pressed={on}
              disabled={!interactive}
              onClick={() => setPicked((p) => (on ? p.filter((v) => v !== o.value) : [...p, o.value]))}
              className={cn(
                "min-h-11 max-w-full rounded-full border px-3.5 py-2 text-left text-[13px] transition-colors disabled:cursor-default disabled:opacity-50",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                on
                  ? "border-brand-primary bg-brand-primary-soft font-display font-bold text-brand-primary-text"
                  : "border-border bg-surface font-medium text-text-secondary hover:text-text-primary",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {interactive && (
        <Button
          type="button"
          size="sm"
          className="self-start"
          disabled={!picked.length}
          onClick={() => onChoose(block.options.filter((o) => picked.includes(o.value)).map((o) => o.value).join(", "))}
        >
          Send {picked.length ? `(${picked.length})` : ""}
        </Button>
      )}
    </div>
  );
}

function BlockView({ block, interactive, onChoose }: { block: ChatBlock } & Omit<Props, "blocks">) {
  const onSurfaceAction = (a: SurfaceAction) => {
    if (a.kind !== "event") return;
    if (a.name === "send_message") {
      if (a.userMessage?.trim()) onChoose(a.userMessage);
    } else if (a.name !== "navigate") {
      onChoose(`Form submitted (${a.name}): ${JSON.stringify(a.context)}`);
    }
  };

  switch (block.type) {
    case "a2ui":
      return (
        <A2uiSurface
          surfaceId={block.surfaceId}
          messages={block.messages}
          fallback={block.fallback}
          interactive={interactive}
          onAction={onSurfaceAction}
        />
      );
    case "action":
      return <ActionCard block={block} />;
    case "note":
      return <p className="whitespace-pre-wrap type-body-dense text-text-secondary">{block.text}</p>;
    case "bike_card":
      return <BikeCard block={block} />;
    case "images":
      return <Images images={block.images} />;
    case "sources":
      return <Sources sources={block.sources} />;
    case "choices":
      return <Choices block={block} interactive={interactive} onChoose={onChoose} />;
    default:
      return null;
  }
}

export const ChatBlocks: React.FC<Props> = ({ blocks, interactive, onChoose }) => (
  <div className="mt-3 flex w-full min-w-0 flex-col gap-3">
    {blocks.map((b, i) =>
      b && typeof b === "object" ? (
        // Every block sits in its own boundary: a malformed one shows its text and the rest stays.
        <BlockBoundary key={`${String(b.type)}-${i}`} fallback={blockFallbackText(b)}>
          <BlockView block={b} interactive={interactive} onChoose={onChoose} />
        </BlockBoundary>
      ) : null,
    )}
  </div>
);
