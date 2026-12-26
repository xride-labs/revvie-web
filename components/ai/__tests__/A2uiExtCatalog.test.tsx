import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import React from "react";
import { A2uiSurface } from "../A2uiSurface";

/** Builds a one-surface A2UI message list the way backend `compileUi` does. */
const surface = (components: Array<Record<string, unknown>>) => [
  { version: "1.0", createSurface: { surfaceId: "s", catalogId: "x", components, dataModel: {} } },
];

const draw = (components: Array<Record<string, unknown>>, interactive = true, onAction = vi.fn()) =>
  render(<A2uiSurface surfaceId="s" messages={surface(components)} interactive={interactive} onAction={onAction} />);

describe("A2UI Revvie extension catalog", () => {
  it("renders a Table with headers, right-aligned numbers and a dash for empty cells", () => {
    draw([
      { id: "root", component: "Column", children: ["tb"] },
      {
        id: "tb",
        component: "Table",
        title: "Top clubs",
        columns: [
          { key: "name", label: "Club" },
          { key: "members", label: "Members", align: "end" },
        ],
        rows: [
          { name: "Night Owls", members: 42 },
          { name: "Hill Climbers", members: null },
        ],
      },
    ]);
    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Members" })).toBeTruthy();
    expect(within(table).getByText("Night Owls")).toBeTruthy();
    expect(within(table).getByText("42").className).toContain("text-right");
    expect(within(table).getByText("—")).toBeTruthy();
    expect(screen.getByText("Top clubs")).toBeTruthy();
  });

  it("gives a Chart's numbers to screen readers as a table", () => {
    draw([
      { id: "root", component: "Column", children: ["ch"] },
      {
        id: "ch",
        component: "Chart",
        kind: "bar",
        title: "Rides per week",
        labels: ["W1", "W2"],
        series: [{ name: "Rides", values: [3, 7] }],
      },
    ]);
    const table = screen.getByRole("table");
    expect(within(table).getByRole("rowheader", { name: "W2" })).toBeTruthy();
    expect(within(table).getByText("7")).toBeTruthy();
  });

  it("draws a Row of Stats as one strip, not one card per number", () => {
    const { container } = draw([
      { id: "root", component: "Row", children: ["a", "b"] },
      { id: "a", component: "Stat", label: "Members", value: 120, delta: "+4" },
      { id: "b", component: "Stat", label: "Rides", value: 9 },
    ]);
    expect(screen.getByText("120")).toBeTruthy();
    expect(screen.getByText("+4").className).toContain("text-success-text");
    // One strip, no per-stat card frames.
    expect(container.querySelectorAll('[data-slot="chat-stat-strip"]').length).toBe(1);
    expect(container.querySelectorAll('[data-slot="chat-frame"]').length).toBe(0);
  });

  it("links navigate actions to web routes and drops targets the web has no page for", () => {
    draw([
      { id: "root", component: "Column", children: ["ls"] },
      {
        id: "ls",
        component: "ItemList",
        items: [
          { title: "Sunday run", action: { event: { name: "navigate", context: { target: "ride", id: "r_1" } } } },
          { title: "My Duke", action: { event: { name: "navigate", context: { target: "bike", id: "b_1" } } } },
          { title: "Bad id", action: { event: { name: "navigate", context: { target: "ride", id: "../admin" } } } },
        ],
      },
    ]);
    expect(screen.getByText("Sunday run").closest("a")?.getAttribute("href")).toBe("/rides/r_1");
    expect(screen.getByText("My Duke").closest("a")).toBeNull();
    expect(screen.getByText("My Duke").closest("button")).toBeNull();
    expect(screen.getByText("Bad id").closest("a")).toBeNull();
  });

  it("opens https links in a new tab and names the host", () => {
    draw([
      { id: "root", component: "Column", children: ["btn"] },
      { id: "lbl", component: "Text", text: "Manual" },
      { id: "btn", component: "Button", child: "lbl", action: { functionCall: { call: "openUrl", args: { url: "https://example.com/manual" } } } },
    ]);
    const link = screen.getByRole("link", { name: /manual/i });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.textContent).toContain("example.com");
  });

  it("send buttons reply once on the newest message and are disabled on older ones", () => {
    const comps = [
      { id: "root", component: "Column", children: ["btn"] },
      { id: "lbl", component: "Text", text: "Yes, create it" },
      { id: "btn", component: "Button", child: "lbl", action: { event: { name: "send_message", userMessage: "Yes", context: {} } } },
    ];
    const onAction = vi.fn();
    const { unmount } = draw(comps, true, onAction);
    fireEvent.click(screen.getByRole("button", { name: "Yes, create it" }));
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ name: "send_message", userMessage: "Yes" }));
    unmount();
    draw(comps, false);
    expect((screen.getByRole("button", { name: "Yes, create it" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows the backend fallback text for unknown components and survives cycles", () => {
    draw([
      { id: "root", component: "Column", children: ["x", "loop"] },
      { id: "x", component: "Hologram", fallback: "Speed: 80 km/h" },
      { id: "loop", component: "Column", children: ["root"] },
    ]);
    expect(screen.getByText("Speed: 80 km/h")).toBeTruthy();
  });

  it("never draws a secret field and never loads untrusted images without a click", () => {
    const { container } = draw([
      { id: "root", component: "Column", children: ["pw", "img"] },
      { id: "pw", component: "TextField", label: "Password", variant: "obscured", value: { "@path": "/pw" } },
      { id: "img", component: "Image", url: "https://tracker.example/pixel.png" },
    ]);
    expect(screen.queryByLabelText("Password")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /load image/i }));
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://tracker.example/pixel.png");
  });
});
