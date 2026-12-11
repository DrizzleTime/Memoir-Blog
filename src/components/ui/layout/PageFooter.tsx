import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PageFooterProps {
  children: ReactNode;
  className?: string;
}

export function PageFooter({ children, className }: PageFooterProps) {
  return (
    <footer
      className={cn(
        "mt-14 border-t border-[var(--border)] text-sm text-[var(--text-muted)] lg:hidden",
        className
      )}
    >
      <div className="flex flex-col items-center justify-between gap-3 px-5 py-7 sm:flex-row sm:px-8">
        {children}
      </div>
    </footer>
  );
}
