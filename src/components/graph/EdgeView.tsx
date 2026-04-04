"use client";

import type { NetworkLink } from "@/features/simulation/simulationTypes";

interface EdgeViewProps {
  link: NetworkLink;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export function EdgeView({ link, from, to }: EdgeViewProps) {
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;

  return (
    <g>
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={link.connected ? "rgba(15,118,110,0.34)" : "rgba(185,28,28,0.32)"}
        strokeDasharray={link.connected ? "0" : "2.2 2.2"}
        strokeWidth={link.connected ? 0.65 : 0.55}
      />
      <text
        x={midX}
        y={midY}
        textAnchor="middle"
        className="fill-[var(--ink-faint)] text-[2.8px] font-medium"
      >
        {link.connected ? `${link.latency}t` : "cut"}
      </text>
    </g>
  );
}
