import { ClusterGraph } from "@/components/graph/ClusterGraph";
import { ControlPanel } from "@/components/controls/ControlPanel";
import { NodeInspector } from "@/components/inspector/NodeInspector";
import { EventTimeline } from "@/components/timeline/EventTimeline";

export default function PlaygroundPage() {
  return (
    <main className="min-h-screen px-4 py-6 lg:px-8 lg:py-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <section className="rounded-[32px] border border-[var(--line-soft)] bg-[rgba(255,251,246,0.62)] p-6 shadow-[var(--shadow-card)] backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[var(--ink-faint)]">
            Distributed Systems Playground
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-end">
            <div className="space-y-3">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-[var(--ink-strong)] sm:text-5xl">
                Separate simulation logic from rendering, then let the UI probe the state machine.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-[var(--ink-muted)] sm:text-lg">
                This scaffold keeps the engine pure, routes user actions through a small Zustand bridge,
                and exposes enough controls to inspect leadership changes, link partitions, and log replication.
              </p>
            </div>
            <div className="rounded-[28px] border border-[var(--line-soft)] bg-white/72 p-4">
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Route
              </p>
              <p className="mt-1 font-mono text-lg text-[var(--ink-strong)]">
                /playground
              </p>
              <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
                The current engine models elections, heartbeats, writes, node crashes, and coarse network partitions.
              </p>
            </div>
          </div>
        </section>

        <ControlPanel />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_360px]">
          <ClusterGraph />
          <NodeInspector />
        </div>

        <EventTimeline />
      </div>
    </main>
  );
}
