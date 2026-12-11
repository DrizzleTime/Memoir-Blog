import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ContainerProps {
  children: ReactNode;
  className?: string;
}

export function Container({ children, className }: ContainerProps) {
  return (
    <div
      className={cn(
        "memoir-site font-sans text-[var(--text-primary)] w-full overflow-x-hidden",
        className
      )}
    >
      {children}
    </div>
  );
}
