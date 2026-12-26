import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeBlocks } from "../blocks/normalize";
import { routeFor } from "../blocks/actions";
import { ChatHttpError, CLIENT_FEATURES, CLIENT_FEATURES_HEADER, parseFrame, streamChat } from "../chat-types";
import { toMessage } from "../chat-store";
import { describeTurnError } from "../use-assistant-turn";

function sseResponse(frames: string[]) {
  const enc = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const f of frames) controller.enqueue(enc.encode(f));
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("streamChat", () => {
  it("declares the rich-UI capability, sends the timezone and parses split frames", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      sseResponse(['event: status\ndata: {"text":"Thinking"}\n\nevent: del', 'ta\r\ndata: {"text":"Hi"}\r\n\r\n']),
    );
    vi.stubGlobal("fetch", fetchMock);

    const events = [];
    for await (const ev of streamChat("/chat/stream", { message: "hey", history: [] })) events.push(ev);

    expect(events).toEqual([
      { event: "status", data: { text: "Thinking" } },
      { event: "delta", data: { text: "Hi" } },
    ]);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.headers[CLIENT_FEATURES_HEADER]).toBe(CLIENT_FEATURES);
    expect(JSON.parse(init.body)).toMatchObject({ message: "hey", timezone: expect.any(String) });
  });

  it("throws ChatHttpError with the backend body before streaming", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "limit", remainingCredits: 0, dailyLimit: 20 }), { status: 429 }),
      ),
    );
    const it = streamChat("/chat/stream", { message: "x", history: [] });
    await expect(it.next()).rejects.toMatchObject({ status: 429, body: { remainingCredits: 0 } });
  });

  it("treats an HTML page (login redirect) as an expired session", async () => {
    const res = new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } });
    Object.defineProperty(res, "redirected", { value: true });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(res));
    await expect(streamChat("/chat/stream", { message: "x", history: [] }).next()).rejects.toMatchObject({ status: 401 });
  });

  it("skips keep-alives and malformed frames", () => {
    expect(parseFrame(": ping")).toBeNull();
    expect(parseFrame("event: delta\ndata: {nope")).toBeNull();
  });
});

describe("describeTurnError", () => {
  it("does not offer a retry once the daily allowance is used up", () => {
    const e = describeTurnError(new ChatHttpError(429, { error: "Daily limit", remainingCredits: 0, dailyLimit: 20 }));
    expect(e.retryable).toBe(false);
    expect(e.message).toMatch(/today's AI messages/);
  });
  it("asks to sign in on 401 and allows retry for network failures", () => {
    expect(describeTurnError(new ChatHttpError(401, {})).signIn).toBe(true);
    expect(describeTurnError(new TypeError("fetch failed")).retryable).toBe(true);
  });
});

describe("normalizeBlocks / toMessage", () => {
  it("drops malformed blocks, keeps readable text from unknown types and refuses non-https media", () => {
    const blocks = normalizeBlocks([
      null,
      { type: "choices", options: [] },
      { type: "hologram", fallback: "Range: 120 km" },
      { type: "images", images: [{ url: "http://x/a.jpg", thumb: "http://x/a.jpg" }] },
      { type: "sources", sources: [{ title: "Manual", url: "https://example.com/m" }, { title: "bad", url: "javascript:alert(1)" }] },
    ]);
    expect(blocks).toEqual([
      { type: "note", text: "Range: 120 km" },
      { type: "sources", sources: [{ title: "Manual", url: "https://example.com/m" }] },
    ]);
  });

  it("rebuilds stored messages field by field", () => {
    expect(toMessage({ sender: "system", text: "x" })).toBeNull();
    const m = toMessage({ sender: "assistant", text: "ok", rideCards: [{ rideId: "r1" }], toolPills: [{ tool: "search_rides" }, 5] });
    expect(m).toMatchObject({ sender: "assistant", text: "ok", toolPills: [{ tool: "search_rides" }] });
    expect(m?.rideCards).toBeUndefined();
  });

  it("maps agent records to web routes only where the web has a page", () => {
    expect(routeFor("club", "c_1")).toBe("/clubs/c_1");
    expect(routeFor("listing", "l1")).toBe("/marketplace/l1");
    expect(routeFor("bike", "b1")).toBeNull();
    expect(routeFor("ride", "a/b")).toBeNull();
  });
});
