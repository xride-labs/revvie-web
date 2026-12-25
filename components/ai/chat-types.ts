export interface ChatImage {
  url: string;
  thumb: string;
  title: string;
  license: string | null;
  author: string | null;
  page: string;
}

/** Structured UI the assistant attaches to a reply (mirrors the backend). */
export type ChatBlock =
  | { type: "choices"; question: string; multi: boolean; options: Array<{ label: string; value: string }> }
  | {
      type: "bike_card";
      card: {
        title: string;
        year: number | null;
        model_id: number;
        highlights: Array<{ label: string; value: string }>;
        image: ChatImage | null;
      };
    }
  | { type: "images"; images: ChatImage[] }
  | { type: "sources"; sources: Array<{ title: string; url: string }> }
  /** Agent-driven UI (A2UI v1.0 messages): forms, tables, charts, lists... */
  | {
      type: "a2ui";
      surfaceId: string;
      messages: unknown[];
      /** Plain-text rendering, shown if the surface cannot be drawn. */
      fallback?: string;
    }
  /** Readable text from a block type this client does not know. */
  | { type: "note"; text: string }
  /** A change the agent proposed; nothing happens until the user confirms. */
  | { type: "action"; actionId: string; summary: string; targetLabel: string | null; destructive: boolean; expiresAt: string };

export interface ChatAgent {
  id: string;
  name: string;
  tagline: string;
  description: string;
  accent: string;
}

export type StreamEvent =
  | { event: "status"; data: { text: string } }
  | { event: "delta"; data: { text: string } }
  | { event: "reset"; data: Record<string, never> }
  /** Swap the whole streamed answer for a corrected one. */
  | { event: "replace"; data: { text: string } }
  | { event: "blocks"; data: { blocks: ChatBlock[] } }
  | {
      event: "done";
      data: {
        reply: string;
        blocks: ChatBlock[];
        credits: { remaining: number; limit: number } | null;
        /** Tools the agent ran this turn, as the backend reports them. */
        tools?: Array<{ tool: string; title?: string }>;
        /** Rides the agent created this turn, for the preview card. */
        rides?: Array<{
          rideId: string;
          title: string;
          startLocation: string;
          endLocation?: string;
          scheduledAt: string;
        }>;
        /** True when the stream failed after text was shown; `reply` is what the user read. */
        partial?: boolean;
      };
    }
  | { event: "error"; data: { error: string; message?: string } };

export class ChatHttpError extends Error {
  constructor(
    public status: number,
    public body: { error?: string; message?: string; remainingCredits?: number; dailyLimit?: number },
  ) {
    super(body.message || body.error || `HTTP ${status}`);
  }
}

/**
 * Capability header: tells the backend this client draws the extended A2UI catalog (tables,
 * charts, stats, lists...), so it may answer with `show_ui` surfaces. Without it the backend
 * sends plain blocks only. Same token as the mobile app.
 */
export const CLIENT_FEATURES_HEADER = "X-Revvie-Client-Features";
export const CLIENT_FEATURES = "a2ui-ext-v1";

export interface StreamChatBody {
  message: string;
  history: Array<{ role: string; content: string }>;
  agent?: string;
}

function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/**
 * POSTs to the streaming chat endpoint and yields parsed server-sent events.
 * Throws ChatHttpError for failures that happen before streaming starts
 * (401, 429 credits, 400...). A response that is not an event stream (for example a
 * redirect to the login page after the session expired) is treated as 401.
 */
export async function* streamChat(
  url: string,
  body: StreamChatBody,
  signal?: AbortSignal,
): AsyncGenerator<StreamEvent> {
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      accept: "text/event-stream",
      [CLIENT_FEATURES_HEADER]: CLIENT_FEATURES,
    },
    body: JSON.stringify({ ...body, timezone: browserTimeZone() }),
    signal,
  });
  if (!res.ok || !res.body) {
    let parsed: ChatHttpError["body"] = {};
    try {
      parsed = await res.json();
    } catch {
      // non-JSON error body
    }
    throw new ChatHttpError(res.status, parsed);
  }
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("text/event-stream")) {
    throw new ChatHttpError(res.redirected ? 401 : 502, {});
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) >= 0) {
      const raw = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const parsed = parseFrame(raw);
      if (parsed) yield parsed;
    }
  }
}

/** One SSE frame → event, or null for comments, keep-alives and malformed JSON. */
export function parseFrame(raw: string): StreamEvent | null {
  let event = "message";
  const dataLines: string[] = [];
  for (const line of raw.replace(/\r/g, "").split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
  }
  if (!dataLines.length) return null;
  try {
    return { event, data: JSON.parse(dataLines.join("\n")) } as StreamEvent;
  } catch {
    // ignore a malformed frame rather than killing the stream
    return null;
  }
}
