import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "link";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  className?: string;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    "cursor-pointer px-4 py-2 rounded-lg bg-[var(--text-primary)] text-[var(--bg-page)] font-medium hover:opacity-90",
  secondary:
    "cursor-pointer px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
  link: "cursor-pointer p-0 text-sm text-[var(--text-muted)] hover:text-[var(--accent)]",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonProps) {
  const base = `text-sm transition-all disabled:opacity-50 ${VARIANT_CLASS[variant]}`;
  return <button className={cn(base, className)} {...props} />;
}
