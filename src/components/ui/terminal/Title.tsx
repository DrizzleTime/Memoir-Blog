import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type TitleSize = "lg" | "md" | "sm";

interface TitleProps {
  children: ReactNode;
  size?: TitleSize;
  className?: string;
}

const SIZE_CLASS: Record<TitleSize, string> = {
  lg: "font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-[var(--text-primary)] break-words",
  md: "font-serif text-2xl sm:text-[2rem] font-semibold tracking-tight leading-snug text-[var(--text-primary)] break-words",
  sm: "font-serif text-xl sm:text-2xl font-semibold tracking-tight leading-snug text-[var(--text-primary)] break-words",
};

export function Title({ children, size = "lg", className }: TitleProps) {
  const base = SIZE_CLASS[size];
  return <h1 className={cn(base, className)}>{children}</h1>;
}
