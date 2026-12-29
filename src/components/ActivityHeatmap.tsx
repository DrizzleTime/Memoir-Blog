"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { activityCalendar } from "@/lib/activity-calendar";
import type { Activity } from "@/lib/memories";
import { cn } from "@/lib/cn";

const colors = [
  "bg-[var(--bg-subtle)]",
  "bg-teal-700/30 dark:bg-teal-200/30",
  "bg-teal-700/55 dark:bg-teal-200/50",
  "bg-teal-700/80 dark:bg-teal-200/70",
  "bg-teal-800 dark:bg-teal-200",
];

export function ActivityHeatmap({ year, activity, today }: {
  year: number;
  activity: Activity;
  today: string;
}) {
  const calendar = useMemo(() => activityCalendar(year), [year]);
  const days = Object.keys(activity).sort();
  const [selected, setSelected] = useState(days.at(-1));
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = scroller.current;
    const active = area?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!area || !active) return;
    area.scrollLeft = active.offsetLeft - area.clientWidth / 2;
  }, [year]);

  const grid = { gridTemplateColumns: `repeat(${calendar.columns}, minmax(0, 1fr))` };
  return (
    <section aria-labelledby="heatmap-title" className="mt-9">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 id="heatmap-title" className="font-serif text-xl font-semibold">写作热力图</h2>
        <span className="text-sm text-[var(--text-secondary)]">记录了 {days.length} 天</span>
      </div>
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <div ref={scroller} className="relative overflow-x-auto pb-2">
          <div className="min-w-[660px] px-1">
            <div className="mb-2 grid gap-[3px] text-[11px] text-[var(--text-muted)]" style={grid}>
              {calendar.months.map(({ month, column }) => (
                <span key={month} style={{ gridColumn: `${column} / span 3` }}>{month}月</span>
              ))}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={grid}>
              {calendar.dates.map((date, i) => {
                const count = activity[date]?.length ?? 0;
                const label = `${date} · ${count} 条记录`;
                const style = i === 0 ? { gridRowStart: calendar.firstWeekday + 1 } : undefined;
                const className = cn(
                  "aspect-square rounded-[2px]",
                  colors[Math.min(count, 4)],
                  date > today && "opacity-40"
                );
                return count ? (
                  <button
                    key={date}
                    type="button"
                    aria-label={label}
                    title={label}
                    aria-pressed={selected === date}
                    style={style}
                    className={cn(className, "cursor-pointer hover:ring-1 focus-visible:ring-2", selected === date && "ring-1 ring-offset-1 ring-offset-[var(--bg-surface-solid)]")}
                    onClick={() => setSelected(date)}
                  />
                ) : (
                  <span key={date} aria-hidden="true" title={label} style={style} className={className} />
                );
              })}
            </div>
          </div>
        </div>
        <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-[var(--text-muted)]">
          少
          {colors.map((color) => <span key={color} className={cn("size-2.5 rounded-[2px]", color)} />)}
          多
        </div>
        <div aria-live="polite" className="mt-4 border-t border-[var(--border)] pt-4">
          {selected ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-5">
              <time className="pt-0.5 font-mono text-xs tabular-nums text-[var(--text-muted)]">{selected}</time>
              <ul className="min-w-0 space-y-2">
                {activity[selected].map((item) => (
                  <li key={item.href} className="flex items-baseline gap-2 text-sm">
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">{item.kind}</span>
                    <Link href={item.href} className="wrap-anywhere hover:underline">{item.title}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className="text-sm text-[var(--text-secondary)]">这一年还没有公开的文章或动态。</p>}
        </div>
      </div>
    </section>
  );
}
