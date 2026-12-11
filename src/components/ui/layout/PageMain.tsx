import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PageMainProps {
  children: ReactNode;
  className?: string;
}

export function PageMain({ children, className }: PageMainProps) {
  return (
    <main
      className={cn(
        "w-full min-w-0 flex-1 px-5 py-8 sm:px-8 sm:py-10 lg:px-14 lg:py-12",
        className
      )}
    >
      <div className="max-w-4xl">{children}</div>
    </main>
  );
}
