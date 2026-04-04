"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeTone =
  | "leader"
  | "candidate"
  | "follower"
  | "up"
  | "down"
  | "info";

interface StatusBadgeProps {
  tone: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  leader: "bg-[rgba(15,118,110,0.14)] text-[var(--accent-strong)]",
  candidate: "bg-[rgba(217,119,6,0.16)] text-[#b45309]",
  follower: "bg-[rgba(59,130,246,0.12)] text-[#1d4ed8]",
  up: "bg-[rgba(21,128,61,0.14)] text-[var(--success)]",
  down: "bg-[rgba(185,28,28,0.14)] text-[var(--danger)]",
  info: "bg-black/5 text-[var(--ink-muted)]",
};

export function StatusBadge({
  tone,
  children,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
