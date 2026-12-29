"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoadMore } from "@/components/ui/LoadMore";
import { MutedText } from "@/components/ui";
import MemoItem from "@/components/MemoItem";
import { getShanghaiDayInfo } from "@/lib/date";
import type { PublicMemoListItem } from "@/types";

interface NowMemoListProps {
  initialMemos: PublicMemoListItem[];
  initialHasMore: boolean;
  pageSize?: number;
}

interface DayGroup {
  key: string;
  year: number;
  monthDay: string;
  weekday: string;
  items: PublicMemoListItem[];
}

function groupMemosByDay(memos: PublicMemoListItem[]): DayGroup[] {
  const groups: DayGroup[] = [];
  const map = new Map<string, DayGroup>();

  for (const memo of memos) {
    const info = getShanghaiDayInfo(memo.createdAt);
    let group = map.get(info.key);
    if (!group) {
      group = { ...info, items: [] };
      map.set(info.key, group);
      groups.push(group);
    }
    group.items.push(memo);
  }

  return groups;
}

export function NowMemoList({
  initialMemos,
  initialHasMore,
  pageSize = 10,
}: NowMemoListProps) {
  const router = useRouter();
  useEffect(() => {
    const openLegacyLink = () => {
      const match = /^#memo-([1-9]\d*)$/.exec(window.location.hash);
      if (match) router.replace(`/now/${match[1]}`);
    };
    openLegacyLink();
    window.addEventListener("hashchange", openLegacyLink);
    return () => window.removeEventListener("hashchange", openLegacyLink);
  }, [router]);

  const [memos, setMemos] = useState<PublicMemoListItem[]>(initialMemos);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setFailed(false);
    setLoading(true);

    try {
      const nextPage = page + 1;
      const res = await fetch(
        `/api/memos/now?page=${nextPage}&page_size=${pageSize}`
      );
      if (!res.ok) throw new Error(res.statusText);

      const data = (await res.json()) as {
        memos: PublicMemoListItem[];
        hasMore: boolean;
        page: number;
      };

      setMemos((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const incoming = data.memos.filter((item) => !existingIds.has(item.id));
        return [...prev, ...incoming];
      });
      setPage(data.page);
      setHasMore(data.hasMore);
    } catch (error) {
      setFailed(true);
      console.error("Failed to load more memos:", error);
    } finally {
      setLoading(false);
    }
  };

  if (memos.length === 0) {
    return (
      <MutedText className="py-12 text-center text-base">
        暂无动态记录。
      </MutedText>
    );
  }

  const dayGroups = groupMemosByDay(memos);

  return (
    <>
      <div className="space-y-8">
        {dayGroups.map((group, groupIndex) => {
          const prevYear = groupIndex > 0 ? dayGroups[groupIndex - 1].year : null;
          const showYear = groupIndex === 0 || prevYear !== group.year;

          return (
            <section key={group.key} aria-label={`${group.year}年${group.monthDay}`}>
              {showYear ? (
                <div className="mb-4 flex items-center gap-3">
                  <span className="font-serif text-lg font-semibold tabular-nums text-[var(--text-muted)]">
                    {group.year}
                  </span>
                  <span className="h-px flex-1 bg-[var(--border)]" />
                </div>
              ) : null}

              <div className="mb-3 flex items-baseline gap-2.5 pl-0.5">
                <span className="font-mono text-sm font-semibold tabular-nums tracking-tight text-[var(--text-primary)]">
                  {group.monthDay}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {group.weekday}
                </span>
              </div>

              <div>
                {group.items.map((memo, index) => (
                  <MemoItem
                    key={memo.id}
                    memo={memo}
                    isLastInDay={index === group.items.length - 1}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {hasMore && <LoadMore loading={loading} failed={failed} onClick={loadMore} />}
    </>
  );
}
