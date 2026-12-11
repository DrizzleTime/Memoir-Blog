import Link from "next/link";

interface PaginationNavProps {
  currentPage: number;
  hasMore: boolean;
  prevHref?: string;
  nextHref?: string;
  ariaLabel: string;
}

export function PaginationNav({
  currentPage,
  hasMore,
  prevHref,
  nextHref,
  ariaLabel,
}: PaginationNavProps) {
  const showPrev = currentPage > 1 && Boolean(prevHref);
  const showNext = hasMore && Boolean(nextHref);

  return (
    <nav className="flex items-center justify-between gap-4" aria-label={ariaLabel}>
      {showPrev && prevHref ? (
        <Link
          href={prevHref}
          aria-label="上一页"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          ← 上一页
        </Link>
      ) : (
        <span
          aria-disabled="true"
          aria-label="上一页，不可用"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-muted)] opacity-45 select-none"
        >
          ← 上一页
        </span>
      )}

      <span aria-current="page" className="font-mono text-xs text-[var(--text-muted)]">
        第 {currentPage} 页
      </span>

      {showNext && nextHref ? (
        <Link
          href={nextHref}
          aria-label="下一页"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          下一页 →
        </Link>
      ) : (
        <span
          aria-disabled="true"
          aria-label="下一页，不可用"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-muted)] opacity-45 select-none"
        >
          下一页 →
        </span>
      )}
    </nav>
  );
}
