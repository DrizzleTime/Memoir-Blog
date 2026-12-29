"use client";

import { useRouter } from "next/navigation";

interface Props {
  value?: number;
  years: number[];
  path: string;
  allowAll?: boolean;
}

export function YearPicker({ value, years, path, allowAll }: Props) {
  const router = useRouter();
  return (
    <select
      className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-secondary)]"
      aria-label="切换年份"
      value={value ?? ""}
      onChange={(event) => {
        const selected = event.currentTarget.value;
        router.push(selected ? `${path}?year=${selected}` : path);
      }}
    >
      {allowAll && <option value="">全部年份</option>}
      {years.map((year) => <option key={year} value={year}>{year} 年</option>)}
    </select>
  );
}
