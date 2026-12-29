import Link from "next/link";
import type { ArchiveFilters as Filters } from "@/lib/archive";

interface Props {
  filters: Filters;
  options: {
    categories: { id: number; name: string }[];
    years: number[];
  };
}

export function ArchiveFilters({ filters, options }: Props) {
  const style = "max-w-[45%] cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-1.5 text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)]";
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <select
        name="year"
        aria-label="按年份筛选"
        className={style}
        defaultValue={filters.year ?? ""}
      >
        <option value="">全部年份</option>
        {options.years.map((year) => <option key={year} value={year}>{year} 年</option>)}
      </select>
      <select
        name="category"
        aria-label="按分类筛选"
        className={style}
        defaultValue={filters.category ?? ""}
      >
        <option value="">全部分类</option>
        {options.categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      {(filters.year || filters.category) && (
        <Link href="/search" className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)]">
          重置
        </Link>
      )}
    </div>
  );
}
