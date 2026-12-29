"use client";

import { useEffect, useRef, useState } from "react";

export function CopyLink({ href, label = "复制链接" }: { href: string; label?: string }) {
  const [status, setStatus] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className="cursor-pointer text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(new URL(href, window.location.href).href);
          setStatus("已复制");
        } catch {
          setStatus("复制失败");
        }
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setStatus(""), 1800);
      }}
      aria-live="polite"
      aria-label={label === "#" ? "复制章节链接" : undefined}
      title={label === "#" ? "复制章节链接" : undefined}
    >
      {status || label}
    </button>
  );
}
