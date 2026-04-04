"use client";

import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useSimulationStore } from "@/features/simulation/useSimulationStore";
import { titleCase } from "@/lib/utils";

export function ControlPanel() {
  const state = useSimulationStore((store) => store.state);
  const running = useSimulationStore((store) => store.running);
  const step = useSimulationStore((store) => store.step);
  const start = useSimulationStore((store) => store.start);
  const pause = useSimulationStore((store) => store.pause);
  const reset = useSimulationStore((store) => store.reset);
  const sendWrite = useSimulationStore((store) => store.sendWrite);

  const leader = Object.values(state.nodes).find(
    (node) => node.role === "leader" && node.status === "up",
  );
  const healthyNodes = Object.values(state.nodes).filter(
    (node) => node.status === "up",
  ).length;

  return (
    <Panel
      eyebrow="Controls"
      title="Simulation Clock"
      actions={
        running ? (
          <StatusBadge tone="leader">Live Ticking</StatusBadge>
        ) : (
          <StatusBadge tone="info">Paused</StatusBadge>
        )
      }
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid gap-3 sm:grid-cols-4">
          <Metric label="Tick" value={String(state.time)} />
          <Metric label="Leader" value={leader?.id ?? "None"} />
          <Metric
            label="Healthy"
            value={`${healthyNodes}/${Object.keys(state.nodes).length}`}
          />
          <Metric label="Queued" value={String(state.messages.length)} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={step} disabled={running}>
            Step
          </Button>
          <Button variant="primary" onClick={start} disabled={running}>
            Start
          </Button>
          <Button variant="ghost" onClick={pause} disabled={!running}>
            Pause
          </Button>
          <Button variant="secondary" onClick={reset}>
            Reset
          </Button>
          <Button variant="primary" onClick={sendWrite}>
            Send Write
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-[var(--ink-muted)]">
        <span>Current regime:</span>
        <StatusBadge tone={leader ? leader.role : "info"}>
          {leader ? `${titleCase(leader.role)} ${leader.id}` : "Leaderless"}
        </StatusBadge>
        <span>
          Heartbeats and elections are clock-driven; writes enqueue through the active leader.
        </span>
      </div>
    </Panel>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-[var(--line-soft)] bg-white/70 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ink-faint)]">
        {label}
      </p>
      <p className="mt-2 font-mono text-2xl text-[var(--ink-strong)]">{value}</p>
    </div>
  );
}
