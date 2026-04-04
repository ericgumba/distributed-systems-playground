"use client";

import { Panel } from "@/components/ui/Panel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useSimulationStore } from "@/features/simulation/useSimulationStore";

const toneMap = {
  info: "info",
  election: "candidate",
  replication: "leader",
  failure: "down",
  network: "follower",
} as const;

export function EventTimeline() {
  const events = useSimulationStore((store) => store.state.events);

  return (
    <Panel eyebrow="Timeline" title="Recent Events">
      <div className="space-y-3">
        {events.map((event) => (
          <div
            key={event.id}
            className="flex flex-col gap-2 rounded-[22px] border border-[var(--line-soft)] bg-white/74 p-4 md:flex-row md:items-center md:justify-between"
          >
            <div className="flex items-start gap-3">
              <span className="rounded-full bg-black/5 px-2 py-1 font-mono text-xs text-[var(--ink-muted)]">
                t={event.time}
              </span>
              <p className="text-sm leading-6 text-[var(--ink-strong)]">
                {event.summary}
              </p>
            </div>
            <StatusBadge tone={toneMap[event.tone]}>{event.tone}</StatusBadge>
          </div>
        ))}
      </div>
    </Panel>
  );
}
