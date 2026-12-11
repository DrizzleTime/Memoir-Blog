import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface MetaProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function Meta({ label, children, className }: MetaProps) {
  return (
    <span className={cn("font-mono text-xs sm:text-sm text-[var(--text-muted)]", className)}>
      {label ? <span className="text-[var(--accent)] mr-0.5">{label}</span> : null}
      {children}
    </span>
  );
}
