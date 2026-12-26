import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import React from "react";
import { AiCoPilot } from "../AiCoPilot";

const auth = vi.hoisted(() => ({
  value: {
    user: { id: "u1", name: "Club Manager", email: "manager@example.com" } as unknown,
    hasSession: true,
    isPending: false,
  },
}));

vi.mock("@/lib/use-auth", () => ({ useAuth: () => auth.value }));

vi.mock("../chat-types", () => ({
  ChatHttpError: class ChatHttpError extends Error {},
  streamChat: async function* () {
    yield { event: "status", data: { text: "Searching rides" } };
    yield { event: "done", data: { reply: "Two rides this weekend.", blocks: [], credits: { remaining: 9, limit: 10 } } };
  },
}));

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/agents"))
        return new Response(
          JSON.stringify({ agents: [{ id: "copilot", name: "Revvie Co-Pilot", tagline: "Rides", description: "Plan rides." }], default: "copilot" }),
        );
      if (url.endsWith("/credits")) return new Response(JSON.stringify({ credits: { remaining: 10, limit: 10 } }));
      return new Response("{}", { status: 404 });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("AiCoPilot", () => {
  it("opens a labelled panel from the trigger and loads agents and credits through the BFF", async () => {
    render(<AiCoPilot />);
    fireEvent.click(screen.getByRole("button", { name: /revvie ai/i }));

    expect(screen.getByRole("dialog", { name: "Revvie AI" })).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/10 of 10 messages left today/)).toBeTruthy());
    const urls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => String(c[0]));
    expect(urls).toEqual(expect.arrayContaining(["/api/gw/ai/agents", "/api/gw/ai/credits"]));
  });

  it("sends a starter, shows the answer and keeps the conversation for this user", async () => {
    render(<AiCoPilot />);
    fireEvent.click(screen.getByRole("button", { name: /revvie ai/i }));
    fireEvent.click(await screen.findByRole("button", { name: /find upcoming rides/i }));

    await waitFor(() => expect(screen.getByText("Two rides this weekend.")).toBeTruthy());
    expect(window.localStorage.getItem("revvie-copilot:u1")).toContain("Two rides this weekend.");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    render(<AiCoPilot />);
    fireEvent.click(screen.getByRole("button", { name: /revvie ai/i }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: /revvie ai/i })));
  });

  it("renders nothing without a session", () => {
    auth.value = { ...auth.value, user: null, hasSession: false };
    const { container } = render(<AiCoPilot />);
    expect(container.innerHTML).toBe("");
    auth.value = { ...auth.value, user: { id: "u1" }, hasSession: true };
  });
});
