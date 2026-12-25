"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { BlockBoundary } from "./blocks/block-boundary";
import { navigateRoute, needsLiveSurface, parseAction, type SurfaceAction } from "./blocks/actions";
import { EXT_RENDERERS, Frame, StatStripRow } from "./blocks/ext-components";
import { SafeImage } from "./blocks/safe-image";
import { arr, asNumber, asText, asTone, isRecord, linkHost } from "./blocks/values";

/**
 * A2UI v1.0 renderer (https://a2ui.org) for the chat.
 *
 * Draws the A2UI basic catalog plus the Revvie chat catalog (blocks/ext-components.tsx), with
 * the design-system primitives. Only components in those lists are drawn; anything else renders
 * its plain-text `fallback` (or nothing), so an agent can never inject arbitrary UI and a newer
 * backend never breaks this client. Every component renders inside its own error boundary.
 * Input components write to a local data model; nothing leaves the browser until a Button fires.
 * Port of mobile `src/components/ai/A2uiSurface.tsx`.
 */

type Comp = { id: string; component: string } & Record<string, unknown>;
type Model = Record<string, unknown>;
type Binding = { "@path": string };

interface SurfaceState {
  components: Map<string, Comp>;
  data: Model;
}

const MAX_COMPONENTS = 300;
const MAX_DEPTH = 8;
/** Total nodes one render may draw: a cyclic or fan-out tree cannot hang the tab. */
const MAX_RENDERS = 1500;

const isBinding = (v: unknown): v is Binding =>
  typeof v === "object" && v !== null && typeof (v as Binding)["@path"] === "string";

function getPath(data: Model, path: string): unknown {
  return path
    .split("/")
    .filter(Boolean)
    .reduce<unknown>(
      (acc, key) =>
        acc && typeof acc === "object" && Object.prototype.hasOwnProperty.call(acc, key)
          ? (acc as Record<string, unknown>)[key]
          : undefined,
      data,
    );
}

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function setPath(data: Model, path: string, value: unknown): Model {
  const keys = path.split("/").filter(Boolean);
  if (keys.some((k) => UNSAFE_KEYS.has(k))) return data;
  if (!keys.length) return isRecord(value) ? value : {};
  const next: Model = { ...data };
  let cur: Record<string, unknown> = next;
  keys.slice(0, -1).forEach((k) => {
    cur[k] = { ...(isRecord(cur[k]) ? (cur[k] as Record<string, unknown>) : {}) };
    cur = cur[k] as Record<string, unknown>;
  });
  cur[keys[keys.length - 1]!] = value;
  return next;
}

const isComp = (c: unknown): c is Comp =>
  isRecord(c) && typeof c.id === "string" && typeof c.component === "string";

/** Applies A2UI envelope messages for one surface. Malformed messages are skipped, never thrown. */
export function reduceMessages(messages: unknown[], surfaceId: string): SurfaceState | null {
  let state: SurfaceState | null = null;
  for (const raw of Array.isArray(messages) ? messages : []) {
    if (!isRecord(raw)) continue;
    const m = raw as Record<string, Record<string, unknown> | undefined>;
    if (m.createSurface?.surfaceId === surfaceId) {
      const cs = m.createSurface;
      const list = (Array.isArray(cs.components) ? cs.components : []).filter(isComp).slice(0, MAX_COMPONENTS);
      state = {
        components: new Map(list.map((c) => [c.id, c])),
        data: isRecord(cs.dataModel) ? cs.dataModel : {},
      };
    } else if (state && m.updateComponents?.surfaceId === surfaceId) {
      const list = Array.isArray(m.updateComponents.components) ? m.updateComponents.components : [];
      for (const c of list.filter(isComp)) {
        if (state.components.size < MAX_COMPONENTS || state.components.has(c.id)) state.components.set(c.id, c);
      }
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

export type A2uiAction = SurfaceAction;

interface Props {
  surfaceId: string;
  messages: unknown[];
  /** Only the newest assistant message is fillable. */
  interactive: boolean;
  onAction: (action: SurfaceAction) => void;
  /** Plain text shown if the whole surface cannot be drawn. */
  fallback?: string;
}

const JUSTIFY: Record<string, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  spaceBetween: "justify-between",
  spaceAround: "justify-around",
  spaceEvenly: "justify-evenly",
};
const ALIGN: Record<string, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};
const pick = (map: Record<string, string>, key: unknown, fallback: string) =>
  typeof key === "string" && Object.prototype.hasOwnProperty.call(map, key) ? map[key]! : fallback;

const fieldId = (surfaceId: string, id: string) =>
  `a2ui-${surfaceId}-${id}`.replace(/[^\w-]/g, "_").slice(0, 120);

const IMAGE_SIZE: Record<string, string> = {
  icon: "size-6 rounded-full",
  avatar: "size-10 rounded-full",
  smallFeature: "size-20 rounded-sm",
  mediumFeature: "h-36 w-full max-w-sm rounded-sm",
  largeFeature: "h-52 w-full max-w-md rounded-sm",
  header: "h-40 w-full rounded-sm",
};

function Disclosure({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="self-start"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
      </Button>
      {open && <div>{children}</div>}
    </div>
  );
}

function SurfaceView({ surfaceId, messages, interactive, onAction, fallback }: Props) {
  const initial = useMemo(() => reduceMessages(messages, surfaceId), [messages, surfaceId]);
  const [data, setData] = useState<Model>(initial?.data ?? {});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!initial || !initial.components.has("root")) {
    return fallback?.trim() ? (
      <p className="whitespace-pre-wrap type-body-dense text-text-secondary">{fallback}</p>
    ) : null;
  }
  const comps = initial.components;
  const live = interactive && !submitted;

  const set = (binding: unknown, value: unknown) => {
    if (isBinding(binding)) setData((d) => setPath(d, binding["@path"], value));
  };

  const canAct = (a: SurfaceAction | null): boolean => {
    if (!a) return false;
    if (a.kind === "openUrl") return true;
    if (a.name === "navigate") return navigateRoute(a) !== null;
    return needsLiveSurface(a) ? live : true;
  };

  const fire = (a: SurfaceAction) => {
    if (!canAct(a) || a.kind === "openUrl" || a.name === "navigate") return;
    if (a.name === "send_message") {
      onAction(a);
      return;
    }
    const ctx: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(a.context)) ctx[k] = resolve(v, data);
    const missing = (a.required ?? []).filter((k) => {
      const v = ctx[k];
      return v === "" || v === undefined || v === null || (Array.isArray(v) && v.length === 0);
    });
    if (missing.length) {
      setError(`Please fill in: ${missing.join(", ")}`);
      return;
    }
    setError(null);
    setSubmitted(true);
    onAction({ ...a, context: ctx });
  };

  type Ctx = { stack: string[]; budget: { n: number } };
  const ctx: Ctx = { stack: [], budget: { n: MAX_RENDERS } };

  const render = (id: string, depth: number): React.ReactNode => {
    const c = comps.get(id);
    if (!c || depth > MAX_DEPTH || ctx.stack.includes(id) || --ctx.budget.n < 0) return null;
    const fb = typeof c.fallback === "string" ? c.fallback : undefined;
    ctx.stack.push(id);
    try {
      let node: React.ReactNode;
      try {
        node = draw(c, depth);
      } catch {
        node = fb?.trim() ? <p className="whitespace-pre-wrap type-body-dense text-text-secondary">{fb}</p> : null;
      }
      return (
        <BlockBoundary key={id} fallback={fb}>
          {node}
        </BlockBoundary>
      );
    } finally {
      ctx.stack.pop();
    }
  };

  const kids = (list: unknown, depth: number) => arr(list, 60).map((k) => render(String(k), depth + 1));

  const draw = (c: Comp, depth: number): React.ReactNode => {
    const id = c.id;
    const child = (cid: unknown) => render(String(cid), depth + 1);
    switch (c.component) {
      case "Column":
        return (
          <div className={cn("flex min-w-0 flex-col gap-3", pick(JUSTIFY, c.justify, ""), pick(ALIGN, c.align, "items-stretch"))}>
            {kids(c.children, depth)}
          </div>
        );
      case "Row": {
        const childComps = arr(c.children, 60).map((k) => comps.get(String(k)));
        if (childComps.length > 1 && childComps.every((k) => k?.component === "Stat")) {
          ctx.budget.n -= childComps.length;
          return <StatStripRow stats={childComps as Comp[]} />;
        }
        return (
          <div className={cn("flex min-w-0 flex-row flex-wrap gap-2", pick(ALIGN, c.align, "items-center"), pick(JUSTIFY, c.justify, ""))}>
            {kids(c.children, depth)}
          </div>
        );
      }
      case "List":
        return c.direction === "horizontal" ? (
          <div className="flex gap-2 overflow-x-auto pb-1">{kids(c.children, depth)}</div>
        ) : (
          <div className="flex flex-col gap-2">{kids(c.children, depth)}</div>
        );
      case "Card":
        return <Frame>{child(c.child)}</Frame>;
      case "Divider":
        return c.axis === "vertical" ? (
          <span aria-hidden className="w-px self-stretch bg-hairline" />
        ) : (
          <hr className="border-hairline" />
        );
      case "Tabs": {
        const tabs = arr(c.tabs, 8)
          .filter(isRecord)
          .map((t, i) => ({ key: `t${i}`, title: asText(resolve(t.title, data), 40) || `Tab ${i + 1}`, child: String(t.child) }));
        if (!tabs.length) return null;
        return (
          <Tabs defaultValue={tabs[0]!.key} className="gap-3">
            <TabsList variant="line">
              {tabs.map((t) => (
                <TabsTrigger key={t.key} value={t.key}>
                  {t.title}
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((t) => (
              <TabsContent key={t.key} value={t.key}>
                {child(t.child)}
              </TabsContent>
            ))}
          </Tabs>
        );
      }
      case "Modal": {
        // Drawn as a disclosure: the trigger's label opens the content inline.
        const trigger = comps.get(String(c.trigger));
        const labelSource = trigger?.component === "Button" ? comps.get(String(trigger.child)) : trigger;
        const label = asText(resolve(labelSource?.text, data), 60) || "Show details";
        return <Disclosure label={label}>{child(c.content)}</Disclosure>;
      }
      case "Text": {
        const text = asText(resolve(c.text, data), 4000);
        if (!text) return null;
        const v = String(c.variant ?? "body");
        const tone = asTone(c.tone);
        const toneClass =
          tone === "danger"
            ? "text-error-text"
            : tone === "warning"
              ? "text-warning-text"
              : tone === "success"
                ? "text-success-text"
                : tone === "info"
                  ? "text-info-text"
                  : "";
        if (v === "h1" || v === "h2") return <h3 className={cn("type-headline text-text-primary", toneClass)}>{text}</h3>;
        if (/^h[3-5]$/.test(v)) return <h4 className={cn("type-title-sm text-text-primary", toneClass)}>{text}</h4>;
        if (v === "caption") return <p className={cn("type-caption text-text-muted", toneClass)}>{text}</p>;
        return <p className={cn("whitespace-pre-wrap type-body-dense text-text-primary", toneClass)}>{text}</p>;
      }
      case "Image": {
        const url = resolve(c.url ?? c.src, data);
        const v = String(c.variant ?? "mediumFeature");
        return (
          <SafeImage
            src={url}
            alt={asText(resolve(c.description, data), 120)}
            className={IMAGE_SIZE[v] ?? IMAGE_SIZE.mediumFeature}
          />
        );
      }
      case "TextField":
      case "DateTimeInput": {
        // A generated form never asks for a secret: an "obscured" field would send it to the model as chat text.
        if (c.variant === "obscured") return null;
        const isDate = c.component === "DateTimeInput";
        const val = resolve(c.value, data);
        const label = asText(c.label, 80);
        const fid = fieldId(surfaceId, id);
        const type = isDate
          ? c.enableTime && c.enableDate === false
            ? "time"
            : c.enableTime
              ? "datetime-local"
              : "date"
          : c.variant === "number"
            ? "number"
            : "text";
        const common = {
          id: fid,
          disabled: !live,
          value: val === undefined || val === null ? "" : String(val),
          placeholder: !isDate && typeof c.placeholder === "string" ? c.placeholder : undefined,
          "aria-label": label ? undefined : asText(c.placeholder, 80) || "Value",
        };
        return (
          <div className="flex flex-col gap-1.5">
            {label && <Label htmlFor={fid}>{label}</Label>}
            {c.variant === "longText" ? (
              <Textarea {...common} onChange={(e) => set(c.value, e.target.value)} />
            ) : (
              <Input
                {...common}
                type={type}
                inputMode={type === "number" ? "decimal" : undefined}
                onChange={(e) => set(c.value, e.target.value)}
              />
            )}
          </div>
        );
      }
      case "CheckBox": {
        const fid = fieldId(surfaceId, id);
        return (
          <div className="flex min-h-11 items-center gap-3">
            <Checkbox
              id={fid}
              disabled={!live}
              checked={!!resolve(c.value, data)}
              onCheckedChange={(v) => set(c.value, v === true)}
            />
            <Label htmlFor={fid} className="font-sans text-[15px] font-normal tracking-normal text-text-primary">
              {asText(c.label, 80)}
            </Label>
          </div>
        );
      }
      case "Slider": {
        const min = asNumber(c.min, 0);
        const max = Math.max(min + 1, asNumber(c.max, 100));
        const steps = asNumber(c.steps, 0);
        const step = steps >= 1 ? (max - min) / steps : asNumber(c.step, 1) || 1;
        const val = Math.min(max, Math.max(min, asNumber(resolve(c.value, data), min)));
        const fid = fieldId(surfaceId, id);
        const label = asText(c.label, 80);
        return (
          <div className="flex flex-col gap-1.5">
            {label && <Label htmlFor={fid}>{label}</Label>}
            <div className="flex min-h-11 items-center gap-3">
              <input
                id={fid}
                type="range"
                aria-label={label ? undefined : "Value"}
                className="h-2 flex-1 cursor-pointer accent-brand-primary disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!live}
                min={min}
                max={max}
                step={step}
                value={val}
                onChange={(e) => set(c.value, Number(e.target.value))}
              />
              <output htmlFor={fid} className="w-12 text-right type-metric-sm text-text-primary">
                {val}
              </output>
            </div>
          </div>
        );
      }
      case "ChoicePicker": {
        const multi = c.variant === "multipleSelection";
        const current = resolve(c.value, data);
        const selected = new Set(Array.isArray(current) ? current.map(String) : current ? [String(current)] : []);
        const options = arr(c.options, 24).filter(isRecord);
        const label = asText(c.label, 80);
        return (
          <div className="flex flex-col gap-1.5">
            {label && <p className="font-display text-xs font-semibold tracking-[0.033em] text-text-secondary">{label}</p>}
            <div role={multi ? "group" : "radiogroup"} aria-label={label || "Options"} className="flex flex-wrap gap-2">
              {options.map((o) => {
                const value = asText(o.value, 200);
                const on = selected.has(value);
                return (
                  <button
                    key={value}
                    type="button"
                    role={multi ? undefined : "radio"}
                    aria-pressed={multi ? on : undefined}
                    aria-checked={multi ? undefined : on}
                    disabled={!live}
                    onClick={() => {
                      if (multi) {
                        const next = new Set(selected);
                        if (on) next.delete(value);
                        else next.add(value);
                        set(c.value, [...next]);
                      } else set(c.value, value);
                    }}
                    className={cn(
                      "min-h-11 max-w-full rounded-full border px-3.5 py-2 text-left text-[13px] transition-colors disabled:cursor-default",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
                      on
                        ? "border-brand-primary bg-brand-primary-soft font-display font-bold text-brand-primary-text"
                        : "border-border bg-surface font-sans font-medium text-text-secondary hover:text-text-primary",
                      !live && !on && "opacity-50",
                    )}
                  >
                    {asText(resolve(o.label, data), 60) || value}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }
      case "Button": {
        const action = parseAction(c.action);
        const labelComp = comps.get(String(c.child));
        const label = labelComp ? asText(resolve(labelComp.text, data), 60) : "Submit";
        const enabled = canAct(action);
        const variant = c.variant === "primary" ? "default" : c.variant === "borderless" ? "ghost" : "secondary";
        const isSubmit = !!action && action.kind === "event" && needsLiveSurface(action) && action.name !== "send_message";
        const route = navigateRoute(action);
        if (enabled && route)
          return (
            <Button asChild size="sm" variant={variant} className="self-start">
              <Link href={route}>{label}</Link>
            </Button>
          );
        if (enabled && action?.kind === "openUrl")
          return (
            <Button asChild size="sm" variant={variant} className="self-start">
              <a href={action.url} target="_blank" rel="noopener noreferrer nofollow">
                {label}
                <ArrowSquareOutIcon aria-hidden />
                <span className="sr-only">(opens {linkHost(action.url)} in a new tab)</span>
              </a>
            </Button>
          );
        return (
          <Button
            type="button"
            size="sm"
            variant={variant}
            className="max-w-full self-start whitespace-normal"
            disabled={!enabled}
            onClick={() => action && fire(action)}
          >
            {isSubmit && submitted ? "Submitted" : label}
          </Button>
        );
      }
      default: {
        const Ext = Object.prototype.hasOwnProperty.call(EXT_RENDERERS, c.component) ? EXT_RENDERERS[c.component] : undefined;
        if (Ext) {
          // Ext components draw their children in their own render, after this pass has
          // unwound: give them the ancestors seen now so a cycle through them is still caught.
          const ancestors = [...ctx.stack];
          const renderChild = (cid: string) => {
            const saved = ctx.stack;
            ctx.stack = [...ancestors];
            try {
              return render(cid, depth + 1);
            } finally {
              ctx.stack = saved;
            }
          };
          return <Ext comp={c} renderChild={renderChild} onAction={fire} canAct={canAct} />;
        }
        // Not in the approved catalog: show the text the backend attached, never raw JSON.
        return typeof c.fallback === "string" && c.fallback.trim() ? (
          <p className="whitespace-pre-wrap type-body-dense text-text-secondary">{c.fallback}</p>
        ) : null;
      }
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {render("root", 0)}
      {error && (
        <p role="alert" className="type-caption text-error-text">
          {error}
        </p>
      )}
    </div>
  );
}

export const A2uiSurface: React.FC<Props> = (props) => (
  <BlockBoundary fallback={props.fallback} resetKey={props.messages}>
    <SurfaceView {...props} />
  </BlockBoundary>
);
