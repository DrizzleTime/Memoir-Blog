"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: ReactNode }) {
  // Query-dependent pages key their own controls. Static articles must hydrate
  // just once so that reading position and comment links survive the transition.
  const pathname = usePathname();

  return (
    <div key={pathname} className="memoir-page-transition">
      {children}
    </div>
  );
}
