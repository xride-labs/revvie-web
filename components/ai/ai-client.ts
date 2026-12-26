import type { ChatAgent } from "./chat-types";

/**
 * Browser-side calls for Revvie AI. Everything goes through our own origin:
 *  - short JSON calls through the BFF (`/api/gw/ai/*`, same-origin session cookie, no CORS);
 *  - the answer stream through `/chat/stream` (app/chat/stream/route.ts), which relays the
 *    server-sent events without the BFF's 15s timeout and forwards the capability header the
 *    backend needs before it will send tables and charts.
 */
export const AI_GATEWAY = "/api/gw/ai";
export const AI_STREAM_URL = "/chat/stream";

export interface AiCredits {
  remaining: number;
  limit: number;
}

export class AiRequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${AI_GATEWAY}${path}`, {
    credentials: "include",
    ...init,
    headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
  });
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    // empty or non-JSON body
  }
  if (!res.ok) {
    const nested = body.error && typeof body.error === "object" ? (body.error as Record<string, unknown>) : null;
    const msg =
      (typeof body.error === "string" && body.error) ||
      (typeof body.message === "string" && body.message) ||
      (nested && typeof nested.message === "string" && nested.message) ||
      `Request failed (${res.status})`;
    throw new AiRequestError(msg, res.status);
  }
  return body as T;
}

const isAgent = (a: unknown): a is ChatAgent =>
  !!a &&
  typeof a === "object" &&
  typeof (a as ChatAgent).id === "string" &&
  typeof (a as ChatAgent).name === "string";

/** Agents this account may use, resolved server-side from its roles. */
export async function fetchAgents(signal?: AbortSignal): Promise<{ agents: ChatAgent[]; defaultId: string }> {
  const body = await call<{ agents?: unknown; default?: unknown }>("/agents", { signal });
  const agents = (Array.isArray(body.agents) ? body.agents : []).filter(isAgent).map((a) => ({
    id: a.id,
    name: a.name,
    tagline: typeof a.tagline === "string" ? a.tagline : "",
    description: typeof a.description === "string" ? a.description : "",
    accent: "",
  }));
  const defaultId = typeof body.default === "string" ? body.default : agents[0]?.id ?? "";
  return { agents, defaultId };
}

/** Today's message allowance. Null when the backend does not report one. */
export async function fetchCredits(signal?: AbortSignal): Promise<AiCredits | null> {
  const body = await call<{ credits?: Partial<AiCredits> }>("/credits", { signal });
  const c = body.credits;
  return c && typeof c.remaining === "number" && typeof c.limit === "number"
    ? { remaining: c.remaining, limit: c.limit }
    : null;
}

export interface ActionOutcome {
  status?: string;
  result?: { error?: string } | null;
}

/** Applies a change the agent proposed. `confirmText` is the typed name for destructive ones. */
export function confirmAiAction(actionId: string, confirmText: string): Promise<ActionOutcome> {
  return call<ActionOutcome>(`/actions/${encodeURIComponent(actionId)}/confirm`, {
    method: "POST",
    body: JSON.stringify({ confirmText }),
  });
}

export function cancelAiAction(actionId: string): Promise<ActionOutcome> {
  return call<ActionOutcome>(`/actions/${encodeURIComponent(actionId)}/cancel`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}
