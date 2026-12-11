import { cn } from "@/lib/cn";

interface DividerProps {
  className?: string;
}

export function Divider({ className }: DividerProps) {
  return (
    <hr
      className={cn("my-10 border-0 border-t border-[var(--border)]", className)}
    />
  );
}
