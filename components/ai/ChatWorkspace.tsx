"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ListIcon,
  NotePencilIcon,
  SignOutIcon,
  TrashIcon,
} from "@phosphor-icons/react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/patterns/confirm-dialog";
import { Logo } from "@/components/patterns/logo";
import { SearchInput } from "@/components/patterns/toolbar";
import { signOutAndReset } from "@/lib/sign-out";
import { useAuth } from "@/lib/use-auth";
import { cn } from "@/lib/utils";
import { initials } from "@/shared/lib/initials";
import { Composer, LiveTurn, MessageItem, TurnErrorNotice } from "./chat-thread";
import {
  groupThreads,
  loadThreads,
  newThread,
  relativeTime,
  saveThreads,
  uid,
  type ChatMessage,
  type ChatThread,
} from "./chat-store";
import { useAssistantTurn } from "./use-assistant-turn";
import { creditsLabel, startersFor, useAiCredits, useChatAgents } from "./use-chat-agents";

const historyOf = (list: ChatMessage[]) =>
  list.map((m) => ({ role: m.sender === "user" ? "user" : "assistant", content: m.text }));

export interface ChatWorkspaceProps {
  /** Where "back" goes: the console this user came from. */
  home?: { href: string; label: string };
}

/**
 * Full-page Revvie AI (/chat): thread history (kept in this browser, per user), agent picker,
 * streamed answers with rich blocks (tables, charts, forms, confirm cards). Access is gated by
 * app/chat/layout.tsx (console users only, owner decision 4).
 */
export function ChatWorkspace({ home = { href: "/home", label: "Club console" } }: ChatWorkspaceProps) {
  const { user, hasSession, isPending } = useAuth();
  const userId = user?.id ?? null;

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [input, setInput] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ChatThread | null>(null);
  const [showJump, setShowJump] = useState(false);

  const { agents, agentId, agent, chooseAgent } = useChatAgents(hasSession);
  const [credits, setCredits] = useAiCredits(hasSession);
  const turn = useAssistantTurn({ onCredits: setCredits });
  const runAssistant = turn.run;

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const hydratedFor = useRef<string | null>(null);

  // ── history persistence ────────────────────────────────────────────────────
  useEffect(() => {
    if (!userId || hydratedFor.current === userId) return;
    hydratedFor.current = userId;
    setThreads(loadThreads(userId));
  }, [userId]);

  useEffect(() => {
    if (!userId || hydratedFor.current !== userId) return;
    saveThreads(userId, threads);
  }, [threads, userId]);

  const active = useMemo(() => threads.find((t) => t.id === activeId) ?? null, [threads, activeId]);
  const messages = useMemo(() => active?.messages ?? [], [active]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) => t.title.toLowerCase().includes(q) || t.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }, [threads, search]);

  // ── scroll behaviour ───────────────────────────────────────────────────────
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, turn.liveText, turn.liveBlocks, turn.status, turn.pending, turn.error]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    stickRef.current = near;
    setShowJump(!near);
  };

  const appendMessage = useCallback((threadId: string, message: ChatMessage) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, messages: [...t.messages, message], updatedAt: Date.now() } : t)),
    );
  }, []);

  const runTurn = useCallback(
    async (threadId: string, message: string, history: ReturnType<typeof historyOf>) => {
      stickRef.current = true;
      const reply = await runAssistant({ message, history, agent: agentId || undefined });
      if (reply) appendMessage(threadId, reply);
    },
    [agentId, appendMessage, runAssistant],
  );

  // ── actions ────────────────────────────────────────────────────────────────
  const send = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || turn.pending || !hasSession) return;
      setInput("");
      setNavOpen(false);

      const history = historyOf(messages);
      const userMessage: ChatMessage = { id: uid(), sender: "user", text, createdAt: Date.now() };

      let threadId = activeId;
      if (!threadId) {
        const thread = newThread(text);
        threadId = thread.id;
        thread.messages = [userMessage];
        setThreads((prev) => [thread, ...prev]);
        setActiveId(threadId);
      } else {
        appendMessage(threadId, userMessage);
      }
      await runTurn(threadId, text, history);
    },
    [activeId, appendMessage, hasSession, input, messages, runTurn, turn.pending],
  );

  /** Re-asks the last user message (drops any answer after it). */
  const regenerate = useCallback(async () => {
    if (!active || turn.pending) return;
    const list = active.messages;
    const fromEnd = [...list].reverse().findIndex((m) => m.sender === "user");
    if (fromEnd === -1) return;
    const idx = list.length - 1 - fromEnd;
    const lastUser = list[idx]!;
    setThreads((prev) =>
      prev.map((t) => (t.id === active.id ? { ...t, messages: t.messages.slice(0, idx + 1), updatedAt: Date.now() } : t)),
    );
    await runTurn(active.id, lastUser.text, historyOf(list.slice(0, idx)));
  }, [active, runTurn, turn.pending]);

  const startNewChat = () => {
    turn.stop();
    turn.clearError();
    setActiveId(null);
    setInput("");
    setNavOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const openThread = (id: string) => {
    turn.stop();
    turn.clearError();
    setActiveId(id);
    setNavOpen(false);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (activeId === id) {
      turn.stop();
      turn.clearError();
      setActiveId(null);
    }
    setPendingDelete(null);
  };

  const handleSignOut = () => {
    void signOutAndReset("/");
  };

  // ── gates ──────────────────────────────────────────────────────────────────
  if (isPending) return <ChatWorkspaceSkeleton />;

  if (!hasSession) {
    return (
      <div className="flex min-h-dvh flex-col bg-canvas">
        <header className="flex h-16 items-center border-b border-border px-4 sm:px-6">
          <Logo href="/" />
        </header>
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <h1 className="type-display-sm text-text-primary">Sign in to use Revvie AI</h1>
          <p className="max-w-sm type-body text-text-secondary">
            The assistant works with your account, so it needs you signed in.
          </p>
          <Button asChild className="mt-3">
            <Link href="/login?next=/chat">Sign in</Link>
          </Button>
        </main>
      </div>
    );
  }

  const firstName = (user?.name || user?.email || "").split(/[\s@]/)[0] || "there";
  const grouped = groupThreads(visible);
  const lastIndex = messages.length - 1;
  const starters = startersFor(agentId);
  const creditsText = creditsLabel(credits);
  const displayName = user?.name || user?.email || "Your account";

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <Logo href={home.href} caption="Revvie AI" />
      </div>

      <div className="flex flex-col gap-3 p-3">
        <Button fullWidth onClick={startNewChat}>
          <NotePencilIcon aria-hidden />
          New chat
        </Button>
        <SearchInput value={search} onValueChange={setSearch} placeholder="Search chats" aria-label="Search chats" />
      </div>

      <nav aria-label="Chat history" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {grouped.length === 0 ? (
          <p className="px-3 py-6 text-center type-caption text-text-muted">
            {search ? "No chats match that search." : "Your chats will appear here."}
          </p>
        ) : (
          grouped.map(([label, items]) => (
            <div key={label} className="mb-3">
              <h2 className="px-3 pb-1 pt-2 type-label text-text-muted">{label}</h2>
              <ul className="flex flex-col gap-0.5">
                {items.map((t) => {
                  const isActive = t.id === activeId;
                  return (
                    <li key={t.id} className="group flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openThread(t.id)}
                        aria-current={isActive ? "true" : undefined}
                        className={cn(
                          "flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-md border px-3 py-1.5 text-left transition-colors",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                          isActive
                            ? "border-brand-primary/15 bg-brand-primary-soft"
                            : "border-transparent hover:bg-elevated",
                        )}
                      >
                        <span className="w-full truncate type-body-dense font-medium text-text-primary">{t.title}</span>
                        <span className="type-caption text-text-muted">
                          {t.messages.length} {t.messages.length === 1 ? "message" : "messages"} · {relativeTime(t.updatedAt)}
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete “${t.title}”`}
                        onClick={() => setPendingDelete(t)}
                        className="text-text-muted hover:text-error-text focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100"
                      >
                        <TrashIcon aria-hidden />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
        <p className="px-3 pt-1 type-caption text-text-muted">Chats are saved in this browser only.</p>
      </nav>

      <div className="flex shrink-0 flex-col gap-1 border-t border-border p-3">
        <Link
          href={home.href}
          className="flex min-h-11 items-center gap-3 rounded-md px-3 font-display text-sm font-semibold text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <ArrowLeftIcon size={20} aria-hidden />
          Back to {home.label.toLowerCase()}
        </Link>
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <Avatar className="size-9">
            {user?.image && <AvatarImage src={user.image} alt="" />}
            <AvatarFallback>{initials(user?.name || user?.email)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate type-body-dense font-medium text-text-primary">{displayName}</p>
            {user?.email && user.name && <p className="truncate type-caption text-text-muted">{user.email}</p>}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Sign out"
            className="text-text-secondary hover:text-text-primary"
            onClick={handleSignOut}
          >
            <SignOutIcon aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas text-text-primary">
      <aside className="hidden w-72 shrink-0 border-r border-border bg-sidebar lg:flex lg:flex-col">{sidebar}</aside>

      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent side="left" className="gap-0 p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Chat history</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>

      <main id="main" className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-2 sm:px-4">
          <Button
            variant="ghost"
            size="icon"
            className="text-text-primary lg:hidden"
            aria-label="Open chat history"
            onClick={() => setNavOpen(true)}
          >
            <ListIcon size={22} aria-hidden />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate type-title text-text-primary">{active?.title ?? "New chat"}</h1>
            {agent && <p className="truncate type-caption text-text-muted">{agent.tagline || agent.name}</p>}
          </div>
          {agents.length > 1 && (
            <Select value={agentId} onValueChange={chooseAgent} disabled={turn.pending}>
              <SelectTrigger size="sm" aria-label="Assistant" className="max-w-[11rem] sm:max-w-[14rem]">
                <SelectValue placeholder="Assistant" />
              </SelectTrigger>
              <SelectContent position="popper" align="end">
                {agents.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {/* Small screens only: from lg the sidebar's "New chat" button is always in view. */}
          <Button
            variant="ghost"
            size="icon"
            className="text-text-primary lg:hidden"
            onClick={startNewChat}
            aria-label="New chat"
          >
            <NotePencilIcon size={20} aria-hidden />
          </Button>
        </header>

        <div ref={scrollRef} onScroll={onScroll} className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
            {messages.length === 0 && !turn.pending && (
              <section className="flex min-h-[calc(100dvh-16rem)] flex-col justify-center gap-6 py-6">
                <div className="flex flex-col gap-2">
                  <p className="type-eyebrow">{agent?.name ?? "Revvie AI"}</p>
                  <h2 className="type-display-sm text-text-primary">Hi {firstName}. What are we working on?</h2>
                  <p className="max-w-[60ch] type-body text-text-secondary">
                    {agent?.description ||
                      "Ask about rides, bikes and your club. Changes the assistant proposes only happen after you confirm them."}
                  </p>
                </div>
                <ul className="flex flex-col divide-y divide-hairline overflow-hidden rounded-lg border border-border bg-surface">
                  {starters.map((s) => (
                    <li key={s.title}>
                      <button
                        type="button"
                        onClick={() => void send(s.text)}
                        className="flex min-h-14 w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary"
                      >
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="type-title-sm text-text-primary">{s.title}</span>
                          <span className="type-caption text-text-secondary">{s.text}</span>
                        </span>
                        <ArrowRightIcon size={18} aria-hidden className="shrink-0 text-text-muted" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div role="log" aria-label="Conversation" className="flex flex-col gap-6">
              {messages.map((m, i) => (
                <MessageItem
                  key={m.id}
                  message={m}
                  interactive={i === lastIndex && !turn.pending}
                  showActions={m.sender === "assistant" && !turn.pending}
                  canRegenerate={i === lastIndex}
                  onChoose={(v) => void send(v)}
                  onRegenerate={() => void regenerate()}
                />
              ))}
            </div>

            {turn.pending && (
              <div className="mt-6">
                <LiveTurn text={turn.liveText} blocks={turn.liveBlocks} status={turn.status} />
              </div>
            )}
            <p role="status" className="sr-only">
              {turn.pending ? `Revvie AI is ${turn.status ? turn.status.toLowerCase() : "writing"}` : ""}
            </p>

            {turn.error && (
              <div className="mt-6">
                <TurnErrorNotice error={turn.error} onRetry={() => void regenerate()} />
              </div>
            )}
          </div>
        </div>

        {showJump && (
          <Button
            variant="secondary"
            size="icon"
            aria-label="Scroll to the latest message"
            className="absolute bottom-36 right-4 z-10 rounded-full shadow-floating sm:right-6"
            onClick={() => {
              stickRef.current = true;
              scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
            }}
          >
            <ArrowDownIcon aria-hidden />
          </Button>
        )}

        <div className="shrink-0 border-t border-border bg-canvas px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-4">
          <div className="mx-auto w-full max-w-3xl">
            <Composer
              value={input}
              onChange={setInput}
              onSubmit={() => void send()}
              onStop={turn.stop}
              pending={turn.pending}
              inputRef={inputRef}
              placeholder="Ask about a bike, a fault, your club or a ride plan"
              footer={
                <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-1 type-caption text-text-muted">
                  <span>
                    {creditsText ? `${creditsText}. ` : ""}Revvie AI can make mistakes: check specs and torque
                    values against the manual.
                  </span>
                  <span className="hidden pointer-fine:inline">Enter to send · Shift+Enter for a new line</span>
                </p>
              }
            />
          </div>
        </div>
      </main>

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(o) => !o && setPendingDelete(null)}
        title="Delete this chat?"
        description={
          pendingDelete ? `“${pendingDelete.title}” will be removed from this browser. This can't be undone.` : undefined
        }
        confirmLabel="Delete chat"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export function ChatWorkspaceSkeleton() {
  return (
    <div className="flex h-dvh bg-canvas" aria-busy="true" aria-label="Loading Revvie AI">
      <div className="hidden w-72 flex-col gap-3 border-r border-border p-3 lg:flex">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-10 w-2/3" />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b border-border" />
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-3 px-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
