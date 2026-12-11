import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type LinkVariant = "primary" | "muted" | "subtle";

interface ActionLinkProps extends ComponentProps<typeof Link> {
  variant?: LinkVariant;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASS: Record<LinkVariant, string> = {
  primary:
    "text-[var(--text-primary)] hover:text-[var(--accent)] font-medium break-words",
  muted: "text-[var(--text-secondary)] hover:text-[var(--accent)]",
  subtle: "text-[var(--text-muted)] hover:text-[var(--text-primary)]",
};

export function ActionLink({
  variant = "muted",
  className,
  children,
  ...props
}: ActionLinkProps) {
  const base = `rounded-sm transition-colors underline-offset-4 focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${VARIANT_CLASS[variant]}`;
  return (
    <Link {...props} className={cn(base, className)}>
      {children}
    </Link>
  );
}
