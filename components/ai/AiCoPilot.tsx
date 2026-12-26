"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, ArrowsOutSimpleIcon, NotePencilIcon, SparkleIcon, XIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/use-auth";
import { Composer, LiveTurn, MessageItem, TurnErrorNotice } from "./chat-thread";
import { loadCopilotMessages, saveCopilotMessages, uid, type ChatMessage } from "./chat-store";
import { useAssistantTurn } from "./use-assistant-turn";
import { creditsLabel, startersFor, useAiCredits, useChatAgents } from "./use-chat-agents";

/**
 * Revvie AI side panel for the club console. Mounted once by the console shell
 * (components/app/app-layout.tsx), after its access gate, so it only exists for signed-in
 * console users. The running conversation is kept in this browser, per user; /chat is the
 * full-page workspace with thread history.
 */
export const AiCoPilot: React.FC = () => {
  const { user, hasSession } = useAuth();
  const userId = user?.id ?? null;
  const titleId = useId();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const hydratedFor = useRef<string | null>(null);

  // Loaded only once the panel is opened: nothing is fetched for users who never use it.
  const { agentId, agent } = useChatAgents(open && hasSession);
  const [credits, setCredits] = useAiCredits(open && hasSession);
  const turn = useAssistantTurn({ onCredits: setCredits });
  const runAssistant = turn.run;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userId || hydratedFor.current === userId) return;
    hydratedFor.current = userId;
    setMessages(loadCopilotMessages(userId));
  }, [userId]);

  useEffect(() => {
    if (!userId || hydratedFor.current !== userId) return;
    saveCopilotMessages(userId, messages);
  }, [messages, userId]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView?.({ block: "end" });
  }, [open, messages, turn.liveText, turn.liveBlocks, turn.status, turn.error]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  const runFrom = useCallback(
    async (list: ChatMessage[], text: string) => {
      const history = list.map((m) => ({ role: m.sender === "user" ? "user" : "assistant", content: m.text }));
      const reply = await runAssistant({ message: text, history, agent: agentId || undefined });
      if (reply) setMessages((prev) => [...prev, reply]);
    },
    [agentId, runAssistant],
  );

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || turn.pending) return;
    if (raw === undefined) setInput("");
    const before = messages;
    setMessages((prev) => [...prev, { id: uid(), sender: "user", text, createdAt: Date.now() }]);
    await runFrom(before, text);
  };

  const regenerate = async () => {
    if (turn.pending) return;
    const fromEnd = [...messages].reverse().findIndex((m) => m.sender === "user");
    if (fromEnd === -1) return;
    const idx = messages.length - 1 - fromEnd;
    const lastUser = messages[idx]!;
    setMessages(messages.slice(0, idx + 1));
    await runFrom(messages.slice(0, idx), lastUser.text);
  };

  const newChat = () => {
    turn.stop();
    turn.clearError();
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  if (!hasSession) return null;

  const lastIndex = messages.length - 1;
  const creditsText = creditsLabel(credits);

  if (!open) {
    return (
      <Button
        ref={triggerRef}
        type="button"
        variant="secondary"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 rounded-full shadow-floating lg:right-6 lg:bottom-6"
      >
        <SparkleIcon weight="fill" aria-hidden className="text-brand-primary" />
        Revvie AI
      </Button>
    );
  }

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.stopPropagation();
          close();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col bg-surface animate-rv-enter motion-reduce:animate-none sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(42rem,calc(100dvh-2rem))] sm:w-[26rem] sm:rounded-lg sm:border sm:border-border sm:shadow-lg lg:right-6 lg:bottom-6"
    >
      <header className="flex min-h-14 shrink-0 items-center gap-1 border-b border-border py-1 pr-1 pl-4">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="type-title text-text-primary">
            Revvie AI
          </h2>
          {(agent || creditsText) && (
            <p className="truncate type-caption text-text-muted">
              {[agent?.name, creditsText].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <Button asChild variant="ghost" size="icon" className="text-text-secondary hover:text-text-primary">
          <Link href="/chat" aria-label="Open full chat">
            <ArrowsOutSimpleIcon size={20} aria-hidden />
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-text-secondary hover:text-text-primary"
          onClick={newChat}
          aria-label="New chat"
        >
          <NotePencilIcon size={20} aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-text-secondary hover:text-text-primary"
          onClick={close}
          aria-label="Close Revvie AI"
        >
          <XIcon size={20} aria-hidden />
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !turn.pending ? (
          <div className="flex flex-col gap-4">
            <p className="type-body-dense text-text-secondary">
              {agent?.description ||
                "Ask about rides, bikes and your club. Changes only happen after you confirm them."}
            </p>
            <ul className="flex flex-col divide-y divide-hairline overflow-hidden rounded-lg border border-border">
              {startersFor(agentId).map((s) => (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => void send(s.text)}
                    className="flex min-h-12 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
                  >
                    <span className="min-w-0 flex-1 type-body-dense text-text-primary">{s.text}</span>
                    <ArrowRightIcon size={16} aria-hidden className="shrink-0 text-text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div role="log" aria-label="Conversation" className="flex flex-col gap-5">
            {messages.map((m, i) => (
              <MessageItem
                key={m.id}
                dense
                message={m}
                interactive={i === lastIndex && !turn.pending}
                showActions={m.sender === "assistant" && !turn.pending}
                canRegenerate={i === lastIndex}
                onChoose={(v) => void send(v)}
                onRegenerate={() => void regenerate()}
              />
            ))}
          </div>
        )}
        {turn.pending && (
          <div className="mt-5">
            <LiveTurn dense text={turn.liveText} blocks={turn.liveBlocks} status={turn.status} />
          </div>
        )}
        <p role="status" className="sr-only">
          {turn.pending ? `Revvie AI is ${turn.status ? turn.status.toLowerCase() : "writing"}` : ""}
        </p>
        {turn.error && (
          <div className="mt-5">
            <TurnErrorNotice error={turn.error} onRetry={() => void regenerate()} />
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="shrink-0 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Composer
          dense
          value={input}
          onChange={setInput}
          onSubmit={() => void send()}
          onStop={turn.stop}
          pending={turn.pending}
          inputRef={inputRef}
          placeholder="Ask Revvie AI"
        />
      </div>
    </section>
  );
};
