"use client";

import React, { useState } from "react";
import { ExternalLink, ShieldAlert } from "lucide-react";
import type { ChatBlock, ChatImage } from "./chat-types";
import { A2uiSurface } from "./A2uiSurface";

interface Props {
  blocks: ChatBlock[];
  /** Only the newest assistant message has live buttons. */
  interactive: boolean;
  onChoose: (value: string) => void;
}

const AI_API =
  (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "").replace(/\/api$/, "") + "/api/ai";

type ActionBlock = Extract<ChatBlock, { type: "action" }>;

/** Confirm / cancel card for a change the agent proposed. */
function ActionCard({ block }: { block: ActionBlock }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "cancelled" | "failed">("idle");
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const needsTyping = block.destructive && !!block.targetLabel;
  const [expired] = useState(() => new Date(block.expiresAt).getTime() <= Date.now());

  const call = async (path: "confirm" | "cancel") => {
    setState("busy");
    setMessage(null);
    try {
      const res = await fetch(`${AI_API}/actions/${encodeURIComponent(block.actionId)}/${path}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(path === "confirm" ? { confirmText: typed } : {}),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
      if (path === "cancel") setState("cancelled");
      else if (body.status === "FAILED") {
        setState("failed");
        setMessage(body.result?.error ?? "The action failed.");
      } else setState("done");
    } catch (e) {
      setState("idle");
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  const finished = state === "done" || state === "cancelled" || state === "failed";
  return (
    <div className={`rounded-xl border p-3 ${block.destructive ? "border-red-500/50 bg-red-500/5" : "border-[#3a3a3c] bg-[#1c1c1e]"}`}>
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#8e8e93]">
        <ShieldAlert className="h-3 w-3" /> Confirm to apply
      </div>
      <p className="mt-1 text-sm text-white">{block.summary}</p>
      {finished ? (
        <p className="mt-2 text-xs font-semibold text-[#8e8e93]">
          {state === "done" ? "Done." : state === "cancelled" ? "Cancelled." : message}
        </p>
      ) : expired ? (
        <p className="mt-2 text-xs text-[#8e8e93]">Expired. Ask again to get a fresh proposal.</p>
      ) : (
        <>
          {needsTyping && (
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={`Type "${block.targetLabel}" to confirm`}
              className="mt-2 w-full rounded-lg border border-[#3a3a3c] bg-black/30 px-2.5 py-1.5 text-xs text-white outline-none focus:border-red-500"
            />
          )}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={state === "busy" || (needsTyping && !typed.trim())}
              onClick={() => void call("confirm")}
              className="rounded-full bg-[#ff1d2d] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              {state === "busy" ? "Working…" : "Confirm"}
            </button>
            <button
              type="button"
              disabled={state === "busy"}
              onClick={() => void call("cancel")}
              className="rounded-full border border-[#3a3a3c] px-3.5 py-1.5 text-xs font-semibold text-[#8e8e93] hover:text-white disabled:opacity-40"
            >
              Cancel
            </button>
          </div>
          {message && <p className="mt-2 text-xs text-red-400">{message}</p>}
        </>
      )}
    </div>
  );
}

function Attribution({ image }: { image: ChatImage }) {
  const line = [image.author, image.license].filter(Boolean).join(" · ") || image.title;
  return (
    <a
      href={image.page}
      target="_blank"
      rel="noopener noreferrer"
      className="block truncate px-2 py-1 text-[9px] text-[#8e8e93] hover:text-white"
      title={line}
    >
      Photo: {line}
    </a>
  );
}

export const ChatBlocks: React.FC<Props> = ({ blocks, interactive, onChoose }) => (
  <div className="mt-2 w-full space-y-2.5">
    {blocks.map((b, i) => {
      if (b.type === "bike_card") {
        const c = b.card;
        return (
          <div key={i} className="max-w-[420px] overflow-hidden rounded-2xl border border-[#3a3a3c] bg-[#1c1c1e]">
            {c.image && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image.thumb} alt={c.title} className="h-44 w-full object-cover" loading="lazy" />
                <Attribution image={c.image} />
              </>
            )}
            <div className="p-3">
              <div className="text-sm font-bold text-white">
                {c.title}
                {c.year ? <span className="font-normal text-[#8e8e93]"> · {c.year}</span> : null}
              </div>
              {c.highlights.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.highlights.map((h) => (
                    <div key={h.label} className="rounded-lg bg-[#0d0d0f] px-2 py-1">
                      <div className="text-[9px] uppercase tracking-wide text-[#8e8e93]">{h.label}</div>
                      <div className="text-[11px] font-semibold text-white">{h.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      if (b.type === "a2ui") {
        return (
          <A2uiSurface
            key={b.surfaceId}
            surfaceId={b.surfaceId}
            messages={b.messages}
            interactive={interactive}
            onAction={(a) => onChoose(`Form submitted (${a.name}): ${JSON.stringify(a.context)}`)}
          />
        );
      }
      if (b.type === "action") return <ActionCard key={b.actionId} block={b} />;
      if (b.type === "images") {
        return (
          <div key={i} className="flex gap-2 overflow-x-auto pb-1">
            {b.images.map((img) => (
              <div key={img.url} className="w-56 shrink-0 overflow-hidden rounded-xl border border-[#3a3a3c] bg-[#1c1c1e]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.thumb} alt={img.title} className="h-36 w-full object-cover" loading="lazy" />
                <Attribution image={img} />
              </div>
            ))}
          </div>
        );
      }

      if (b.type === "sources") {
        return (
          <div key={i} className="flex flex-wrap gap-1.5">
            {b.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex max-w-[220px] items-center gap-1 rounded-full border border-[#3a3a3c] px-2.5 py-1 text-[10px] text-[#aaaaaa] transition-colors hover:border-[#ff1d2d] hover:text-white"
              >
                <ExternalLink className="h-3 w-3 shrink-0" />
                <span className="truncate">{s.title}</span>
              </a>
            ))}
          </div>
        );
      }

      // choices
      return (
        <div key={i} className="flex flex-wrap gap-2">
          {b.options.map((o) => (
            <button
              key={o.label}
              type="button"
              disabled={!interactive}
              onClick={() => onChoose(o.value)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                interactive
                  ? "cursor-pointer border-[#ff1d2d] bg-[#ff1d2d]/10 text-white hover:bg-[#ff1d2d]/30"
                  : "cursor-default border-[#3a3a3c] bg-[#1c1c1e] text-[#8e8e93] opacity-60"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      );
    })}
  </div>
);
