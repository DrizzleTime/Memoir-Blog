"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/cn";

interface SiteSidebarProps {
  siteName: string;
  siteTagline?: string;
}

const NAV_ITEMS = [
  {
    href: "/",
    label: "文章",
    en: "Articles",
    match: (p: string) => p === "/" || p.startsWith("/article/"),
  },
  {
    href: "/now",
    label: "动态",
    en: "Now",
    match: (p: string) => p === "/now" || p.startsWith("/now/"),
  },
  {
    href: "/albums",
    label: "相册",
    en: "Albums",
    match: (p: string) => p === "/albums" || p.startsWith("/albums/"),
  },
  {
    href: "/memories",
    label: "回顾",
    en: "Memories",
    match: (p: string) => p === "/memories",
  },
  {
    href: "/links",
    label: "友邻",
    en: "Links",
    match: (p: string) => p === "/links",
  },
  {
    href: "/about",
    label: "关于",
    en: "About",
    match: (p: string) => p === "/about",
  },
];

export function SiteSidebar({ siteName, siteTagline }: SiteSidebarProps) {
  const pathname = usePathname();
  const isSearchActive = pathname === "/search";

  return (
    <>
      {/* Desktop Sticky Left Sidebar */}
      <aside className="memoir-scroll-hide hidden lg:flex lg:shrink-0 lg:self-start lg:justify-end lg:h-screen lg:overflow-y-auto lg:border-r lg:border-[var(--border)] lg:w-[max(276px,calc(276px+(100vw-1220px)/2))] xl:w-[max(296px,calc(296px+(100vw-1220px)/2))]">
        <div className="flex h-full w-[276px] xl:w-[296px] flex-col justify-between px-8 py-12">
        <div>
          {/* Masthead */}
          <div className="mb-10">
            <Link
              href="/"
              className="block font-serif text-[1.75rem] font-semibold leading-tight tracking-tight text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
            >
              {siteName}
            </Link>
            {siteTagline ? (
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {siteTagline}
              </p>
            ) : null}
          </div>

          {/* Search trigger */}
          <Link
            href="/search"
            className={cn(
              "mb-8 flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-sm transition-colors",
              isSearchActive
                ? "glass-nav-active text-[var(--text-primary)] font-medium"
                : "glass-panel glass-panel-hover text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <span className="inline-flex items-center gap-2">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={isSearchActive ? "text-[var(--accent)]" : undefined}
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span>搜索文章...</span>
            </span>
            <span className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              /
            </span>
          </Link>

          {/* Editorial Index Navigation */}
          <nav aria-label="主导航" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 transition-colors duration-150",
                    active
                      ? "glass-nav-active text-[var(--text-primary)]"
                      : "border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <span className={cn("text-sm", active ? "font-semibold" : "font-medium")}>
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "font-mono text-[11px] transition-all",
                      active
                        ? "text-[var(--text-muted)]"
                        : "text-[var(--text-muted)] opacity-0 group-hover:opacity-75"
                    )}
                  >
                    {item.en}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="space-y-4 border-t border-[var(--border)] pt-6">
          <div className="flex items-center justify-between gap-2">
            <ThemeToggle variant="pill" />
            <Link
              href="/feed"
              className="rounded-full border border-[var(--border)] px-3 py-1 font-mono text-[11px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent)]"
            >
              RSS
            </Link>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            © 2016-2027 {siteName}
          </p>
        </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-header)] backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="font-serif text-lg font-semibold tracking-tight text-[var(--text-primary)] truncate"
          >
            {siteName}
          </Link>

          <div className="flex items-center gap-1">
            <Link
              href="/search"
              aria-label="搜索"
              title="搜索"
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                isSearchActive
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              )}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </Link>
            <ThemeToggle variant="icon" />
          </div>
        </div>

        <nav
          aria-label="移动端主导航"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--border)] px-4 py-2 sm:px-6 scrollbar-thin"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex shrink-0 items-center rounded-full px-3 py-1 text-sm transition-all",
                  active
                    ? "glass-nav-active font-medium text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
