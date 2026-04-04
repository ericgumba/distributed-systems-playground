"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PanelProps {
  children: ReactNode;
  title?: string;
  eyebrow?: string;
  actions?: ReactNode;
  className?: string;
}

export function Panel({
  children,
  title,
  eyebrow,
  actions,
  className,
}: PanelProps) {
  return (
    <section
      className={cn(
        "rounded-[28px] border border-[var(--line-soft)] bg-[var(--panel)] p-5 shadow-[var(--shadow-card)] backdrop-blur",
        className,
      )}
    >
      {(title || eyebrow || actions) && (
        <header className="mb-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            {eyebrow ? (
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h2 className="text-lg font-semibold tracking-tight text-[var(--ink-strong)]">
                {title}
              </h2>
            ) : null}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}
