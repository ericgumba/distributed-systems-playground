"use client";

import type { SimNode } from "@/features/simulation/simulationTypes";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, titleCase } from "@/lib/utils";

interface NodeViewProps {
  node: SimNode;
  position: { x: number; y: number };
  selected: boolean;
  onSelect: (id: string) => void;
}

export function NodeView({
  node,
  position,
  selected,
  onSelect,
}: NodeViewProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      className={cn(
        "absolute w-40 -translate-x-1/2 -translate-y-1/2 rounded-[26px] border p-4 text-left transition duration-200",
        selected
          ? "border-[rgba(15,118,110,0.45)] bg-white shadow-[0_18px_40px_rgba(15,118,110,0.14)]"
          : "border-[var(--line-soft)] bg-[rgba(255,255,255,0.82)] shadow-[0_12px_30px_rgba(28,26,24,0.08)] hover:border-[rgba(15,118,110,0.24)] hover:bg-white",
      )}
      style={{
        left: `${position.x}%`,
        top: `${position.y}%`,
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--ink-faint)]">
            Node
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-[var(--ink-strong)]">
            {node.id}
          </h3>
        </div>
        <StatusBadge tone={node.status}>{titleCase(node.status)}</StatusBadge>
      </div>

      <div className="mb-3 flex gap-2">
        <StatusBadge tone={node.role}>{titleCase(node.role)}</StatusBadge>
        {node.knownLeaderId ? (
          <StatusBadge tone="info">L:{node.knownLeaderId}</StatusBadge>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm text-[var(--ink-muted)]">
        <div className="rounded-2xl bg-black/4 p-2">
          <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-faint)]">
            Term
          </dt>
          <dd className="mt-1 font-mono text-base text-[var(--ink-strong)]">
            {node.term}
          </dd>
        </div>
        <div className="rounded-2xl bg-black/4 p-2">
          <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-faint)]">
            Commit
          </dt>
          <dd className="mt-1 font-mono text-base text-[var(--ink-strong)]">
            {node.commitIndex}
          </dd>
        </div>
        <div className="rounded-2xl bg-black/4 p-2">
          <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-faint)]">
            Log
          </dt>
          <dd className="mt-1 font-mono text-base text-[var(--ink-strong)]">
            {node.log.length}
          </dd>
        </div>
        <div className="rounded-2xl bg-black/4 p-2">
          <dt className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-faint)]">
            Timeout
          </dt>
          <dd className="mt-1 font-mono text-base text-[var(--ink-strong)]">
            {Number.isFinite(node.electionTimeout) ? node.electionTimeout : "-"}
          </dd>
        </div>
      </dl>
    </button>
  );
}
