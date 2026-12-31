import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { ChatWorkspace } from "../ChatWorkspace";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/chat",
}));

vi.mock("@/lib/auth-client", () => ({
  signOut: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/use-auth", () => ({
  useAuth: () => ({
    user: { id: "u1", name: "Krithik M", email: "rider@example.com" },
    hasSession: true,
    isAuthenticated: true,
    isPending: false,
    error: null,
  }),
}));

// The transport is covered by chat-stream.test.ts; here we only care that the workspace
// renders the stream and persists the thread.
const streamBody = vi.hoisted(() => ({ calls: [] as unknown[] }));
vi.mock("../chat-types", () => ({
  ChatHttpError: class ChatHttpError extends Error {},
  streamChat: async function* (_url: string, body: unknown) {
    streamBody.calls.push(body);
    if ((body as { message?: string }).message === "fail please") throw new Error("offline");
    yield { event: "status", data: { text: "Thinking" } };
    yield { event: "delta", data: { text: "Hello rider" } };
    yield {
      event: "done",
      data: {
        reply: "Hello rider",
        blocks: [],
        tools: [{ tool: "search_rides" }],
        credits: { remaining: 18, limit: 20 },
      },
    };
  },
}));

beforeEach(() => {
  window.localStorage.clear();
  push.mockReset();
  streamBody.calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/agents"))
        return new Response(
          JSON.stringify({
            agents: [
              { id: "copilot", name: "Revvie Co-Pilot", tagline: "Rides & discovery", description: "Plan rides." },
              { id: "admin", name: "Revvie Admin", tagline: "Platform control", description: "Users, clubs and ops." },
            ],
            default: "admin",
          }),
        );
      if (url.endsWith("/credits")) return new Response(JSON.stringify({ credits: { remaining: 19, limit: 20 } }));
      return new Response("{}", { status: 404 });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("ChatWorkspace", () => {
  it("greets the user with the default agent, its starters and a composer", async () => {
    render(<ChatWorkspace />);

    expect(screen.getByRole("heading", { name: /what are we working on/i })).toBeDefined();
    expect(screen.getByLabelText("Message Revvie AI")).toBeDefined();
    // Sidebar and header both offer a new chat.
    expect(screen.getAllByRole("button", { name: /new chat/i }).length).toBeGreaterThan(0);
    // Agent list comes from GET /ai/agents; the backend default is preselected.
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Assistant" }).textContent).toContain("Revvie Admin"));
    expect(screen.getByRole("button", { name: /platform snapshot/i })).toBeDefined();
    await waitFor(() => expect(screen.getByText(/19 of 20 messages left today/)).toBeDefined());
  });

  it("streams an answer into the thread, sends the chosen agent and saves the thread", async () => {
    render(<ChatWorkspace />);
    await waitFor(() => screen.getByRole("combobox", { name: "Assistant" }));

    const box = screen.getByLabelText("Message Revvie AI");
    fireEvent.change(box, { target: { value: "What is the service interval?" } });
    fireEvent.submit(box.closest("form")!);

    await waitFor(() => {
      const saved = window.localStorage.getItem("revvie-chat:v1:u1") ?? "";
      expect(saved).toContain("What is the service interval?");
      expect(saved).toContain("Hello rider");
    });
    expect(streamBody.calls[0]).toMatchObject({ message: "What is the service interval?", agent: "admin" });
    expect(screen.getByText(/Used Search rides/)).toBeDefined();
    expect(screen.getByText(/18 of 20 messages left today/)).toBeDefined();
  });

  it("deletes a chat only after confirming", async () => {
    window.localStorage.setItem(
      "revvie-chat:v1:u1",
      JSON.stringify([
        { id: "t1", title: "Chain lube", createdAt: Date.now(), updatedAt: Date.now(), messages: [{ id: "m1", sender: "user", text: "Chain lube?", createdAt: 1 }] },
      ]),
    );
    render(<ChatWorkspace />);
    const history = await screen.findByRole("navigation", { name: "Chat history" });
    fireEvent.click(within(history).getByRole("button", { name: "Delete “Chain lube”" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/removed from this browser/)).toBeDefined();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete chat" }));

    await waitFor(() => expect(window.localStorage.getItem("revvie-chat:v1:u1")).toBe("[]"));
  });

  it("drops the failure notice when the chat it belongs to is deleted", async () => {
    render(<ChatWorkspace />);
    const box = screen.getByLabelText("Message Revvie AI");
    fireEvent.change(box, { target: { value: "fail please" } });
    fireEvent.submit(box.closest("form")!);
    await screen.findByText(/couldn't get an answer/i);

    fireEvent.click(screen.getByRole("button", { name: "Delete “fail please”" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete chat" }));

    await waitFor(() => expect(screen.queryByText(/couldn't get an answer/i)).toBeNull());
  });
});
