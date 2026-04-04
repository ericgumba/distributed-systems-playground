"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-white shadow-[0_14px_30px_rgba(15,118,110,0.22)] hover:bg-[var(--accent-strong)]",
  secondary:
    "bg-white/80 text-[var(--ink-strong)] ring-1 ring-[var(--line-soft)] hover:bg-white",
  ghost:
    "bg-transparent text-[var(--ink-muted)] ring-1 ring-transparent hover:bg-white/70 hover:text-[var(--ink-strong)]",
  danger:
    "bg-[var(--danger)] text-white shadow-[0_14px_30px_rgba(185,28,28,0.18)] hover:bg-[#991b1b]",
};

export function Button({
  className,
  variant = "secondary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
