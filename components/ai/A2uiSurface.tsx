"use client";

import React, { useMemo, useState } from "react";

/**
 * Minimal A2UI v1.0 renderer (https://a2ui.org) for the chat.
 *
 * Only components in the allow-list below are drawn; anything else renders
 * nothing, so an agent can never inject arbitrary UI. Input components write to
 * a local data model; nothing leaves the device until a Button action fires.
 */

type Comp = { id: string; component: string } & Record<string, unknown>;
type Model = Record<string, unknown>;
type Binding = { "@path": string };

interface SurfaceState {
  components: Map<string, Comp>;
  data: Model;
}

const isBinding = (v: unknown): v is Binding =>
  typeof v === "object" && v !== null && typeof (v as Binding)["@path"] === "string";

function getPath(data: Model, path: string): unknown {
  return path
    .split("/")
    .filter(Boolean)
    .reduce<unknown>((acc, key) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined), data);
}

function setPath(data: Model, path: string, value: unknown): Model {
  const keys = path.split("/").filter(Boolean);
  if (!keys.length) return (value as Model) ?? {};
  const next: Model = { ...data };
  let cur: Record<string, unknown> = next;
  keys.slice(0, -1).forEach((k) => {
    cur[k] = { ...((cur[k] as Record<string, unknown>) ?? {}) };
    cur = cur[k] as Record<string, unknown>;
  });
  cur[keys[keys.length - 1]!] = value;
  return next;
}

/** Applies A2UI envelope messages for one surface. */
export function reduceMessages(messages: unknown[], surfaceId: string): SurfaceState | null {
  let state: SurfaceState | null = null;
  for (const raw of messages) {
    const m = raw as Record<string, Record<string, unknown> | undefined>;
    if (m.createSurface?.surfaceId === surfaceId) {
      const cs = m.createSurface;
      state = {
        components: new Map(((cs.components as Comp[]) ?? []).map((c) => [c.id, c])),
        data: (cs.dataModel as Model) ?? {},
      };
    } else if (state && m.updateComponents?.surfaceId === surfaceId) {
      for (const c of (m.updateComponents.components as Comp[]) ?? []) state.components.set(c.id, c);
    } else if (state && m.updateDataModel?.surfaceId === surfaceId) {
      const u = m.updateDataModel;
      state.data = setPath(state.data, String(u.path ?? "/"), u.value);
    } else if (m.deleteSurface?.surfaceId === surfaceId) {
      state = null;
    }
  }
  return state;
}

const resolve = (v: unknown, data: Model) => (isBinding(v) ? getPath(data, v["@path"]) : v);

export interface A2uiAction {
  name: string;
  userMessage?: string;
  context: Record<string, unknown>;
}

interface Props {
  surfaceId: string;
  messages: unknown[];
  /** Only the newest assistant message is fillable. */
  interactive: boolean;
  onAction: (action: A2uiAction) => void;
}

const input =
  "w-full rounded-lg border border-[#3a3a3c] bg-black/30 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#ff1d2d] disabled:opacity-50";

export const A2uiSurface: React.FC<Props> = ({ surfaceId, messages, interactive, onAction }) => {
  const initial = useMemo(() => reduceMessages(messages, surfaceId), [messages, surfaceId]);
  const [data, setData] = useState<Model>(initial?.data ?? {});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!initial) return null;
  const comps = initial.components;
  const live = interactive && !submitted;

  const set = (binding: unknown, value: unknown) => {
    if (isBinding(binding)) setData((d) => setPath(d, binding["@path"], value));
  };

  const fire = (event: Record<string, unknown>) => {
    const ctx: Record<string, unknown> = {};
    for (const [k, v] of Object.entries((event.context as Record<string, unknown>) ?? {})) ctx[k] = resolve(v, data);
    const missing = ((event.required as string[]) ?? []).filter((k) => {
      const v = ctx[k];
      return v === "" || v === undefined || v === null || (Array.isArray(v) && v.length === 0);
    });
    if (missing.length) {
      setError(`Please fill in: ${missing.join(", ")}`);
      return;
    }
    setError(null);
    setSubmitted(true);
    onAction({ name: String(event.name ?? "action"), userMessage: event.userMessage as string | undefined, context: ctx });
  };

  const render = (id: string, depth = 0): React.ReactNode => {
    const c = comps.get(id);
    if (!c || depth > 8) return null;
    const kids = (list: unknown) => (Array.isArray(list) ? list.map((k) => render(String(k), depth + 1)) : null);

    switch (c.component) {
      case "Column":
        return <div key={id} className="flex flex-col gap-2">{kids(c.children)}</div>;
      case "Row":
        return <div key={id} className="flex flex-row flex-wrap items-center gap-2">{kids(c.children)}</div>;
      case "Card":
        return <div key={id} className="rounded-xl border border-[#3a3a3c] bg-[#1c1c1e] p-3">{render(String(c.child), depth + 1)}</div>;
      case "Divider":
        return <hr key={id} className="border-[#3a3a3c]" />;
      case "Text": {
        const text = String(resolve(c.text, data) ?? "");
        const cls =
          c.variant === "h3" || c.variant === "h2" || c.variant === "h1"
            ? "text-sm font-semibold text-white"
            : c.variant === "caption"
              ? "text-[11px] text-[#8e8e93]"
              : "text-xs text-white";
        return <p key={id} className={cls}>{text}</p>;
      }
      case "Image": {
        const url = String(resolve(c.url ?? c.src, data) ?? "");
        // eslint-disable-next-line @next/next/no-img-element
        return /^https:\/\//.test(url) ? <img key={id} src={url} alt="" className="max-h-48 rounded-lg" /> : null;
      }
      case "TextField": {
        const val = resolve(c.value, data);
        return (
          <label key={id} className="block">
            <span className="mb-1 block text-[11px] text-[#8e8e93]">{String(c.label ?? "")}</span>
            <input
              className={input}
              disabled={!live}
              type={c.variant === "number" ? "number" : "text"}
              inputMode={c.variant === "number" ? "decimal" : undefined}
              placeholder={typeof c.placeholder === "string" ? c.placeholder : undefined}
              value={val === undefined || val === null ? "" : String(val)}
              onChange={(e) => set(c.value, e.target.value)}
            />
          </label>
        );
      }
      case "DateTimeInput":
        return (
          <label key={id} className="block">
            <span className="mb-1 block text-[11px] text-[#8e8e93]">{String(c.label ?? "")}</span>
            <input className={input} disabled={!live} type="date" value={String(resolve(c.value, data) ?? "")} onChange={(e) => set(c.value, e.target.value)} />
          </label>
        );
      case "CheckBox":
        return (
          <label key={id} className="flex items-center gap-2 text-xs text-white">
            <input type="checkbox" disabled={!live} checked={!!resolve(c.value, data)} onChange={(e) => set(c.value, e.target.checked)} />
            {String(c.label ?? "")}
          </label>
        );
      case "Slider": {
        const val = Number(resolve(c.value, data) ?? c.min ?? 0);
        return (
          <div key={id} className="flex items-center gap-2">
            <input
              type="range"
              className="flex-1 accent-[#ff1d2d]"
              disabled={!live}
              min={Number(c.min ?? 0)}
              max={Number(c.max ?? 100)}
              step={Number(c.step ?? 1)}
              value={val}
              onChange={(e) => set(c.value, Number(e.target.value))}
            />
            <span className="w-10 text-right text-xs text-white">{val}</span>
          </div>
        );
      }
      case "ChoicePicker": {
        const multi = c.variant === "multipleSelection";
        const current = resolve(c.value, data);
        const selected = new Set(Array.isArray(current) ? (current as string[]) : current ? [String(current)] : []);
        const options = (Array.isArray(c.options) ? c.options : []) as Array<{ label: string; value: string }>;
        return (
          <div key={id} className="flex flex-wrap gap-2">
            {options.map((o) => {
              const on = selected.has(o.value);
              return (
                <button
                  key={o.value}
                  type="button"
                  disabled={!live}
                  onClick={() => {
                    if (multi) {
                      const next = new Set(selected);
                      if (on) next.delete(o.value);
                      else next.add(o.value);
                      set(c.value, [...next]);
                    } else set(c.value, o.value);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-default ${
                    on ? "border-[#ff1d2d] bg-[#ff1d2d]/20 text-white" : "border-[#3a3a3c] bg-[#1c1c1e] text-[#8e8e93]"
                  } ${!live && !on ? "opacity-50" : ""}`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        );
      }
      case "Button": {
        const event = ((c.action as Record<string, unknown> | undefined)?.event ?? null) as Record<string, unknown> | null;
        const labelComp = comps.get(String(c.child));
        const label = labelComp ? String(resolve(labelComp.text, data) ?? "") : "Submit";
        return (
          <button
            key={id}
            type="button"
            disabled={!live || !event}
            onClick={() => event && fire(event)}
            className="self-start rounded-full bg-[#ff1d2d] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            {submitted ? "Submitted" : label}
          </button>
        );
      }
      default:
        return null; // not in the approved catalog
    }
  };

  return (
    <div className="rounded-xl border border-[#3a3a3c] bg-[#1c1c1e] p-3">
      {render("root")}
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
};
