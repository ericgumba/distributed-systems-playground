"use client";

import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useSimulationStore } from "@/features/simulation/useSimulationStore";
import { titleCase } from "@/lib/utils";

export function NodeInspector() {
  const state = useSimulationStore((store) => store.state);
  const selectedNodeId = useSimulationStore((store) => store.selectedNodeId);
  const crashNode = useSimulationStore((store) => store.crashNode);
  const restartNode = useSimulationStore((store) => store.restartNode);
  const toggleLink = useSimulationStore((store) => store.toggleLink);

  const node =
    state.nodes[selectedNodeId] ??
    Object.values(state.nodes).sort((left, right) =>
      left.id.localeCompare(right.id),
    )[0];

  const peers = Object.values(state.nodes)
    .filter((candidate) => candidate.id !== node.id)
    .map((candidate) => ({
      id: candidate.id,
      link:
        state.links.find(
          (link) => link.from === node.id && link.to === candidate.id,
        ) ?? null,
    }));

  return (
    <Panel eyebrow="Inspector" title={`Node ${node.id}`}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone={node.role}>{titleCase(node.role)}</StatusBadge>
          <StatusBadge tone={node.status}>{titleCase(node.status)}</StatusBadge>
          {node.knownLeaderId ? (
            <StatusBadge tone="info">Leader {node.knownLeaderId}</StatusBadge>
          ) : null}
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <InspectorMetric label="Term" value={String(node.term)} />
          <InspectorMetric label="Commit Index" value={String(node.commitIndex)} />
          <InspectorMetric
            label="Election Timeout"
            value={Number.isFinite(node.electionTimeout) ? String(node.electionTimeout) : "-"}
          />
          <InspectorMetric label="Voted For" value={node.votedFor ?? "nobody"} />
        </dl>

        <div className="space-y-3 rounded-[24px] border border-[var(--line-soft)] bg-white/72 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--ink-faint)]">
              Log Entries
            </h3>
            <span className="font-mono text-sm text-[var(--ink-muted)]">
              {node.log.length} total
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {node.log.length > 0 ? (
              node.log.map((entry) => (
                <span
                  key={`${node.id}-${entry}`}
                  className="rounded-full bg-[rgba(15,118,110,0.12)] px-3 py-1.5 font-mono text-sm text-[var(--accent-strong)]"
                >
                  {entry}
                </span>
              ))
            ) : (
              <span className="text-sm text-[var(--ink-muted)]">
                No replicated entries yet.
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-[24px] border border-[var(--line-soft)] bg-white/72 p-4">
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--ink-faint)]">
            Peer Links
          </h3>
          <div className="space-y-2">
            {peers.map(({ id, link }) => (
              <div
                key={`${node.id}-${id}`}
                className="flex items-center justify-between rounded-[18px] bg-black/4 px-3 py-2"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[var(--ink-strong)]">
                    {node.id} <span className="text-[var(--ink-faint)]">to</span> {id}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {link?.connected ? `Latency ${link.latency} ticks` : "Partitioned"}
                  </p>
                </div>
                <Button
                  variant={link?.connected ? "ghost" : "secondary"}
                  onClick={() => toggleLink(node.id, id)}
                >
                  {link?.connected ? "Partition" : "Heal"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            className="flex-1"
            variant="danger"
            onClick={() => crashNode(node.id)}
            disabled={node.status === "down"}
          >
            Crash Node
          </Button>
          <Button
            className="flex-1"
            variant="secondary"
            onClick={() => restartNode(node.id)}
            disabled={node.status === "up"}
          >
            Restart Node
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function InspectorMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[20px] border border-[var(--line-soft)] bg-white/72 px-4 py-3">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-faint)]">
        {label}
      </dt>
      <dd className="mt-2 font-mono text-lg text-[var(--ink-strong)]">{value}</dd>
    </div>
  );
}
