import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface SectionTitleProps {
  children: ReactNode;
  prefix?: string;
  className?: string;
}

export function SectionTitle({
  children,
  prefix,
  className,
}: SectionTitleProps) {
  return (
    <h2
      className={cn(
        "font-serif text-xl font-semibold tracking-tight text-[var(--text-primary)] mb-5",
        className
      )}
    >
      {prefix ? <span className="text-[var(--accent)] mr-2">{prefix}</span> : null}
      {children}
    </h2>
  );
}
