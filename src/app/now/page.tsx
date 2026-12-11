import type { Metadata } from "next";
import Link from "next/link";
import { Container, Divider, MutedText } from "@/components/ui";
import MemoItem from "@/components/MemoItem";
import { getPublicNowPageData } from "@/lib/public-content";
import { ensureInstalled } from "@/lib/install-guard";
import type { PublicMemoListItem } from "@/types";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Now",
  description: "最近的动态和想法",
  alternates: {
    canonical: "/now",
  },
};

interface SearchParams {
  page?: string;
}

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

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
    const d = new Date(memo.createdAt);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const key = `${year}-${month}-${day}`;

    let group = map.get(key);
    if (!group) {
      group = {
        key,
        year,
        monthDay: `${month}.${day}`,
        weekday: WEEKDAYS[d.getDay()],
        items: [],
      };
      map.set(key, group);
      groups.push(group);
    }
    group.items.push(memo);
  }

  return groups;
}

export default async function NowPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  ensureInstalled();
  const params = await searchParams;
  const page = Number.parseInt(params.page || "1", 10);
  const { memos, hasMore, page: currentPage } =
    await getPublicNowPageData(page);

  const dayGroups = groupMemosByDay(memos);

  return (
    <Container className="max-w-3xl">
      {memos.length === 0 ? (
        <MutedText className="py-12 text-center text-base">暂无动态记录。</MutedText>
      ) : (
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

                {/* Day header aligned with timeline rail */}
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
      )}

      <Divider className="my-12" />

      <nav className="flex items-center justify-between gap-4" aria-label="动态分页">
        {currentPage > 1 ? (
          <Link
            href={`/now?page=${currentPage - 1}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            ← 上一页
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-muted)] opacity-45 select-none"
          >
            ← 上一页
          </span>
        )}

        <span className="font-mono text-xs text-[var(--text-muted)]">
          第 {currentPage} 页
        </span>

        {hasMore ? (
          <Link
            href={`/now?page=${currentPage + 1}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            下一页 →
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-muted)] opacity-45 select-none"
          >
            下一页 →
          </span>
        )}
      </nav>
    </Container>
  );
}
