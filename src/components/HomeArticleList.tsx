"use client";

import { useState } from "react";
import Link from "next/link";
import { MutedText } from "@/components/ui";
import { ARTICLE_STATUS_LABELS } from "@/lib/article-status";
import type { PublicArticleListItem } from "@/types";

interface HomeArticleListProps {
  initialArticles: PublicArticleListItem[];
  initialHasMore: boolean;
  pageSize?: number;
}

function groupArticlesByYear(articles: PublicArticleListItem[]) {
  const groups: { year: string; items: PublicArticleListItem[] }[] = [];
  const map = new Map<string, PublicArticleListItem[]>();

  for (const article of articles) {
    const year = String(new Date(article.displayAt).getFullYear());
    let list = map.get(year);
    if (!list) {
      list = [];
      map.set(year, list);
      groups.push({ year, items: list });
    }
    list.push(article);
  }

  return groups;
}

function formatMonthDay(dateStr: string): string {
  const date = new Date(dateStr);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}-${day}`;
}

export function HomeArticleList({
  initialArticles,
  initialHasMore,
  pageSize = 20,
}: HomeArticleListProps) {
  const [articles, setArticles] = useState<PublicArticleListItem[]>(initialArticles);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);

    try {
      const nextPage = page + 1;
      const res = await fetch(
        `/api/articles/home?page=${nextPage}&page_size=${pageSize}`
      );
      if (!res.ok) return;

      const data = (await res.json()) as {
        articles: PublicArticleListItem[];
        hasMore: boolean;
        page: number;
      };

      setArticles((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const incoming = data.articles.filter((item) => !existingIds.has(item.id));
        return [...prev, ...incoming];
      });
      setPage(data.page);
      setHasMore(data.hasMore);
    } catch (error) {
      console.error("Failed to load more articles:", error);
    } finally {
      setLoading(false);
    }
  };

  if (articles.length === 0) {
    return (
      <MutedText className="py-12 text-center text-base">
        暂无已发布的文章。
      </MutedText>
    );
  }

  const yearGroups = groupArticlesByYear(articles);

  return (
    <>
      <div className="space-y-10">
        {yearGroups.map((group) => (
          <div
            key={group.year}
            className="grid grid-cols-1 gap-3 sm:grid-cols-[92px_1fr] sm:gap-8"
          >
            <div className="pt-1">
              <span className="font-serif text-2xl font-semibold tabular-nums tracking-tight text-[var(--text-muted)] opacity-75 sm:text-[1.75rem]">
                {group.year}
              </span>
            </div>

            <ul className="divide-y divide-[var(--border)]">
              {group.items.map((article) => (
                <li
                  key={article.id}
                  className="group list-none py-4 first:pt-1.5 last:pb-1.5"
                >
                  {article.status === "PRIVATE" ? (
                    <div className="flex items-baseline justify-between gap-4">
                      <span
                        className="min-w-0 truncate text-base text-[var(--text-muted)] line-through sm:text-[1.0625rem]"
                        title={ARTICLE_STATUS_LABELS[article.status]}
                      >
                        {article.title}
                      </span>
                      <time className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)] sm:text-sm">
                        {formatMonthDay(article.displayAt)}
                      </time>
                    </div>
                  ) : (
                    <Link
                      href={`/article/${article.id}`}
                      className="flex items-baseline justify-between gap-4 transition-colors"
                    >
                      <span className="min-w-0 text-base font-medium text-[var(--text-primary)] underline decoration-transparent underline-offset-4 transition-all duration-200 group-hover:translate-x-1 group-hover:decoration-[var(--border-strong)] sm:text-[1.0625rem]">
                        {article.title}
                      </span>
                      <time className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)] sm:text-sm">
                        {formatMonthDay(article.displayAt)}
                      </time>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {hasMore ? (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="glass-panel glass-panel-hover inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {loading ? "加载中..." : "加载更多"}
          </button>
        </div>
      ) : null}
    </>
  );
}
