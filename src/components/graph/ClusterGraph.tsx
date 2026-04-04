"use client";

import { EdgeView } from "@/components/graph/EdgeView";
import { NodeView } from "@/components/graph/NodeView";
import { Panel } from "@/components/ui/Panel";
import { useSimulationStore } from "@/features/simulation/useSimulationStore";
import { getUndirectedLinks } from "@/sim/network";

export function ClusterGraph() {
  const nodes = useSimulationStore((store) => store.state.nodes);
  const links = useSimulationStore((store) => store.state.links);
  const selectedNodeId = useSimulationStore((store) => store.selectedNodeId);
  const selectNode = useSimulationStore((store) => store.selectNode);

  const orderedNodes = Object.values(nodes).sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const ringRadius = orderedNodes.length > 4 ? 34 : 28;

  const positions = Object.fromEntries(
    orderedNodes.map((node, index) => {
      const angle = -Math.PI / 2 + (index / orderedNodes.length) * Math.PI * 2;

      return [
        node.id,
        {
          x: 50 + Math.cos(angle) * ringRadius,
          y: 50 + Math.sin(angle) * ringRadius,
        },
      ];
    }),
  );

  return (
    <Panel
      className="min-h-[540px]"
      eyebrow="Cluster"
      title="Consensus Topology"
    >
      <div className="relative min-h-[460px] overflow-hidden rounded-[30px] border border-[var(--line-soft)] bg-[radial-gradient(circle_at_top,rgba(15,118,110,0.12),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(217,119,6,0.1),transparent_32%),rgba(255,255,255,0.52)]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          {getUndirectedLinks(links).map((link) => {
            const from = positions[link.from];
            const to = positions[link.to];

            return (
              <EdgeView
                key={`${link.from}-${link.to}`}
                link={link}
                from={from}
                to={to}
              />
            );
          })}
        </svg>

        {orderedNodes.map((node) => (
          <NodeView
            key={node.id}
            node={node}
            position={positions[node.id]}
            selected={selectedNodeId === node.id}
            onSelect={selectNode}
          />
        ))}
      </div>
    </Panel>
  );
}
