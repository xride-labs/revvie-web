"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchAgents, fetchCredits, type AiCredits } from "./ai-client";
import type { ChatAgent } from "./chat-types";

const AGENT_KEY = "revvie-chat-agent";

function readStoredAgent(): string | null {
  try {
    return window.localStorage.getItem(AGENT_KEY);
  } catch {
    return null;
  }
}

/**
 * Agents this account may use (GET /ai/agents, resolved server-side from its roles) and the
 * chosen one, remembered in this browser. If the list fails to load the picker is simply not
 * shown and the backend picks its default agent; chatting still works.
 */
export function useChatAgents(enabled: boolean) {
  const [agents, setAgents] = useState<ChatAgent[]>([]);
  const [agentId, setAgentId] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetchAgents(controller.signal)
      .then(({ agents: list, defaultId }) => {
        setAgents(list);
        const saved = readStoredAgent();
        setAgentId(list.some((a) => a.id === saved) ? saved! : defaultId);
      })
      .catch(() => {
        // picker hidden; backend default applies
      });
    return () => controller.abort();
  }, [enabled]);

  const chooseAgent = useCallback((id: string) => {
    setAgentId(id);
    try {
      window.localStorage.setItem(AGENT_KEY, id);
    } catch {
      // storage unavailable: the choice lasts for this page only
    }
  }, []);

  const agent = agents.find((a) => a.id === agentId) ?? null;
  return { agents, agentId, agent, chooseAgent };
}

/** Today's AI message allowance (GET /ai/credits). Null until known or when unavailable. */
export function useAiCredits(enabled: boolean) {
  const [credits, setCredits] = useState<AiCredits | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetchCredits(controller.signal)
      .then(setCredits)
      .catch(() => {
        // allowance unknown: show nothing rather than a guess
      });
    return () => controller.abort();
  }, [enabled]);
  return [credits, setCredits] as const;
}

/** "18 of 20 messages left today" (null limit or remaining → nothing). */
export function creditsLabel(c: AiCredits | null): string | null {
  if (!c || c.limit <= 0) return null;
  return `${c.remaining} of ${c.limit} messages left today`;
}

/**
 * Prompts to start from, per agent. They are only messages the user can send; every answer
 * comes from the backend tools the agent really has (see backend `src/mcp/tools`).
 */
export const STARTERS: Record<string, Array<{ title: string; text: string }>> = {
  admin: [
    { title: "Platform snapshot", text: "Give me a platform snapshot: users, clubs, rides and listings." },
    { title: "Clubs to verify", text: "List clubs that are not verified yet." },
    { title: "Campaigns", text: "Show the ad campaigns that are running right now." },
  ],
  copilot: [
    { title: "Plan a club ride", text: "Plan a breakfast ride to Nandi Hills this Sunday at 6 AM." },
    { title: "Upcoming rides", text: "Find upcoming rides this weekend." },
    { title: "My profile", text: "What does my Revvie profile look like?" },
  ],
  garage: [
    { title: "Service schedule", text: "What's the service schedule for a Royal Enfield Classic 350?" },
    { title: "Compare two bikes", text: "Compare the Bajaj Pulsar NS200 and the KTM Duke 200." },
    { title: "Diagnose a problem", text: "My bike vibrates at 60 km/h. What could it be?" },
  ],
};

export function startersFor(agentId: string) {
  return STARTERS[agentId] ?? [...STARTERS.copilot!.slice(0, 2), STARTERS.garage![0]!];
}
