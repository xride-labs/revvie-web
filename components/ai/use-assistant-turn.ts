"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { AI_STREAM_URL, type AiCredits } from "./ai-client";
import { normalizeBlocks } from "./blocks/normalize";
import { ChatHttpError, streamChat, type ChatBlock } from "./chat-types";
import { toMessage, uid, type ChatMessage } from "./chat-store";

export interface TurnError {
  message: string;
  /** Sending the same message again could work (network, provider hiccup, rate limit). */
  retryable: boolean;
  /** The session expired: offer sign-in instead of retry. */
  signIn?: boolean;
}

export interface TurnRequest {
  message: string;
  history: Array<{ role: string; content: string }>;
  agent?: string;
}

/** Maps a failed request to what the user should read and whether a retry makes sense. */
export function describeTurnError(err: unknown): TurnError {
  if (err instanceof ChatHttpError) {
    if (err.status === 401)
      return { message: "Your session has expired. Sign in again to keep chatting.", retryable: false, signIn: true };
    if (err.status === 429) {
      const outOfCredits = err.body.remainingCredits !== undefined;
      return {
        message: outOfCredits
          ? "You've used today's AI messages. Your allowance resets at midnight UTC."
          : err.body.error || err.body.message || "Too many requests. Wait a moment and try again.",
        retryable: !outOfCredits,
      };
    }
    return {
      message: err.body.message || err.body.error || "Revvie AI is unavailable right now.",
      retryable: err.status >= 500 || err.status === 0,
    };
  }
  return { message: "Couldn't reach Revvie AI. Check your connection and try again.", retryable: true };
}

/**
 * One streamed assistant turn: status line, live text, early blocks, stop, and the finished
 * message. Shared by the full-page workspace and the console co-pilot so both behave the same.
 */
export function useAssistantTurn({ onCredits }: { onCredits?: (c: AiCredits) => void } = {}) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [liveText, setLiveText] = useState("");
  const [liveBlocks, setLiveBlocks] = useState<ChatBlock[]>([]);
  const [error, setError] = useState<TurnError | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const creditsRef = useRef(onCredits);
  useEffect(() => {
    creditsRef.current = onCredits;
  }, [onCredits]);

  // Leaving the page stops the stream (the backend refunds a turn that produced nothing).
  useEffect(() => () => abortRef.current?.abort(), []);

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const clearError = useCallback(() => setError(null), []);

  /** Runs a turn. Resolves to the assistant message to append, or null (error, or stopped before any text). */
  const run = useCallback(async (req: TurnRequest): Promise<ChatMessage | null> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPending(true);
    setStatus("Thinking");
    setLiveText("");
    setLiveBlocks([]);
    setError(null);

    let streamed = "";
    let result: ChatMessage | null = null;
    let finished = false;

    try {
      for await (const ev of streamChat(AI_STREAM_URL, req, controller.signal)) {
        if (ev.event === "status") {
          setStatus(typeof ev.data?.text === "string" ? ev.data.text : "");
        } else if (ev.event === "delta") {
          streamed += typeof ev.data?.text === "string" ? ev.data.text : "";
          setLiveText(streamed);
          setStatus("");
        } else if (ev.event === "reset") {
          streamed = "";
          setLiveText("");
        } else if (ev.event === "replace") {
          streamed = typeof ev.data?.text === "string" ? ev.data.text : streamed;
          setLiveText(streamed);
        } else if (ev.event === "blocks") {
          setLiveBlocks(normalizeBlocks(ev.data?.blocks));
        } else if (ev.event === "done") {
          finished = true;
          const d = ev.data ?? ({} as typeof ev.data);
          if (d.credits && typeof d.credits.remaining === "number") creditsRef.current?.(d.credits);
          result = toMessage({
            id: uid(),
            sender: "assistant",
            text: typeof d.reply === "string" && d.reply.trim() ? d.reply : streamed,
            blocks: d.blocks,
            toolPills: d.tools,
            rideCards: d.rides,
            createdAt: Date.now(),
          });
          if (d.partial) {
            setError({ message: "The answer was cut short. Try again for the full reply.", retryable: true });
          }
        } else if (ev.event === "error") {
          finished = true;
          setError({
            message: ev.data?.message || "Revvie AI hit a problem answering that.",
            retryable: true,
          });
        }
      }
      if (!finished) {
        // Stream ended without a terminal event (network drop): keep what arrived.
        if (streamed.trim()) result = toMessage({ id: uid(), sender: "assistant", text: streamed, createdAt: Date.now() });
        setError({ message: "The connection dropped before the answer finished.", retryable: true });
      }
    } catch (err) {
      if (controller.signal.aborted) {
        if (streamed.trim()) result = toMessage({ id: uid(), sender: "assistant", text: streamed, createdAt: Date.now() });
      } else {
        if (err instanceof ChatHttpError && typeof err.body.remainingCredits === "number" && typeof err.body.dailyLimit === "number") {
          creditsRef.current?.({ remaining: err.body.remainingCredits, limit: err.body.dailyLimit });
        }
        setError(describeTurnError(err));
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPending(false);
      setStatus("");
      setLiveText("");
      setLiveBlocks([]);
    }
    return result;
  }, []);

  return { pending, status, liveText, liveBlocks, error, clearError, setError, run, stop };
}
