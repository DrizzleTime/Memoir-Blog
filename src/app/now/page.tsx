import type { Metadata } from "next";
import { Container, Divider, MutedText, PaginationNav } from "@/components/ui";
import MemoItem from "@/components/MemoItem";
import { getShanghaiDayInfo } from "@/lib/date";
import { getPublicNowPageData } from "@/lib/public-content";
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

export default async function NowPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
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

      <PaginationNav
        currentPage={currentPage}
        hasMore={hasMore}
        prevHref={`/now?page=${currentPage - 1}`}
        nextHref={`/now?page=${currentPage + 1}`}
        ariaLabel="动态分页"
      />
    </Container>
  );
}
