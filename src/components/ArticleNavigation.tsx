"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ArticleHeading } from "@/lib/article-outline";
import { pageScroller, scrollPosition } from "@/lib/page-scroll";
import { cn } from "@/lib/cn";

interface Props {
  id: number;
  version: string;
  headings: Pick<ArticleHeading, "id" | "title" | "level">[];
}

export default function ArticleNavigation({ id, version, headings }: Props) {
  const [current, setCurrent] = useState("");
  const [showTop, setShowTop] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const desktopList = useRef<HTMLElement>(null);

  useEffect(() => {
    const key = `memoir:reading:${id}`;
    const body = document.getElementById("article-body");
    const elements = headings.map(({ id }) => document.getElementById(id));
    const area = document.querySelector<HTMLElement>("[data-page-scroll]");
    let frame = 0;
    let timer = 0;
    let savedY: number | undefined;

    const save = () => {
      if (savedY === undefined) return;
      try {
        if (savedY < 120) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify({ version, y: savedY }));
      } catch {
        // The page is still readable when browser storage is unavailable.
      }
    };

    const measure = () => {
      frame = 0;
      const top = scrollPosition();
      const offset = pageScroller() === window ? 142 : 64;
      let active = "";
      for (const element of elements) {
        if (element && element.getBoundingClientRect().top <= offset) active = element.id;
      }
      setCurrent(active);
      setShowTop(top > 480);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
      // Don't reopen an article at a comment form far below its last paragraph.
      savedY = body && body.getBoundingClientRect().bottom < 100 ? 0 : scrollPosition();
      window.clearTimeout(timer);
      timer = window.setTimeout(save, 350);
    };

    const restore = requestAnimationFrame(() => {
      if (window.location.hash) {
        try {
          const hash = decodeURIComponent(window.location.hash.slice(1));
          document.getElementById(hash)?.scrollIntoView();
        } catch { /* Ignore malformed fragments. */ }
      } else {
        try {
          const saved = JSON.parse(localStorage.getItem(key) || "null");
          if (saved?.version === version && Number.isFinite(saved.y)) {
            pageScroller().scrollTo({ top: saved.y });
          }
        } catch { /* Storage is optional. */ }
      }
      measure();
      area?.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pagehide", save);
    });
    return () => {
      cancelAnimationFrame(restore);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      area?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [headings, id, version]);

  useEffect(() => {
    const list = desktopList.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!list || !active) return;
    const item = active.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom) {
      list.scrollTop += item.top - bounds.top - bounds.height / 2;
    }
  }, [current]);

  const links = headings.map((heading) => (
    <a
      key={heading.id}
      href={`#${heading.id}`}
      aria-current={current === heading.id ? "location" : undefined}
      onClick={() => { if (details.current) details.current.open = false; }}
      className={cn(
        "block border-l py-1.5 pr-1 text-[13px] leading-5 wrap-anywhere hover:text-[var(--text-primary)]",
        heading.level === 3 ? "pl-6" : "pl-3",
        current === heading.id
          ? "border-[var(--accent)] font-medium text-[var(--text-primary)]"
          : "border-[var(--border-strong)] text-[var(--text-secondary)]"
      )}
    >
      {heading.title}
    </a>
  ));

  return (
    <>
      {links.length > 0 && (
        <aside className="mb-6 min-w-0 xl:sticky xl:top-12 xl:col-start-2 xl:row-start-1 xl:self-start">
          <details ref={details} className="rounded-xl border border-[var(--border)] px-4 py-3 xl:hidden">
            <summary className="cursor-pointer text-sm text-[var(--text-secondary)]">文章目录</summary>
            <nav aria-label="文章目录" className="mt-3 max-h-[45vh] overflow-y-auto">{links}</nav>
          </details>
          <div className="hidden xl:block">
            <p className="mb-3 pl-3 text-xs font-medium tracking-widest text-[var(--text-muted)]">文章目录</p>
            <nav aria-label="文章目录" ref={desktopList} className="max-h-[75vh] overflow-y-auto">{links}</nav>
          </div>
        </aside>
      )}
      {showTop && createPortal(
        <button
          type="button"
          aria-label="返回顶部"
          title="返回顶部"
          onClick={() => {
            if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
            pageScroller().scrollTo({ top: 0 });
          }}
          className="glass-panel glass-panel-hover fixed right-5 bottom-6 z-20 flex size-10 cursor-pointer items-center justify-center rounded-full text-lg"
        >
          ↑
        </button>, document.body
      )}
    </>
  );
}
