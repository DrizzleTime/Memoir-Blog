"use client";

import { useEffect, useState } from "react";
import { ArticleListLink } from "@/components/ArticleListLinks";
import { LoadMore } from "@/components/ui/LoadMore";
import { MutedText } from "@/components/ui";
import { archiveParams, type ArchiveFilters } from "@/lib/archive";
import { pageScroller, scrollPosition } from "@/lib/page-scroll";
import { ARTICLE_STATUS_LABELS } from "@/lib/article-status";
import { getShanghaiDateParts } from "@/lib/date";
import type { PublicArticleListItem } from "@/types";

interface HomeArticleListProps {
  initialArticles: PublicArticleListItem[];
  filters: ArchiveFilters;
  initialHasMore: boolean;
  pageSize?: number;
}

function groupArticlesByYear(articles: PublicArticleListItem[]) {
  const groups: { year: string; items: PublicArticleListItem[] }[] = [];
  const map = new Map<string, PublicArticleListItem[]>();

  for (const article of articles) {
    const { year } = getShanghaiDateParts(article.displayAt);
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
  return getShanghaiDateParts(dateStr).monthDay;
}

// Keep only the last list in memory. A fresh first page or a different filter resets it.
let previousList: {
  key: string;
  articles: PublicArticleListItem[];
  page: number;
  hasMore: boolean;
  top: number;
  expires: number;
} | null = null;

export function HomeArticleList({
  filters,
  initialArticles,
  initialHasMore,
  pageSize = 20,
}: HomeArticleListProps) {
  const [articles, setArticles] = useState<PublicArticleListItem[]>(initialArticles);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const key = JSON.stringify([filters, initialArticles]);
  useEffect(() => {
    const saved = previousList;
    if (!saved || saved.key !== key || saved.expires <= Date.now()) return;
    let frame = 0;
    const restore = requestAnimationFrame(() => {
      previousList = null;
      setArticles(saved.articles);
      setPage(saved.page);
      setHasMore(saved.hasMore);
      frame = requestAnimationFrame(() => pageScroller().scrollTo({ top: saved.top }));
    });
    return () => {
      cancelAnimationFrame(restore);
      cancelAnimationFrame(frame);
    };
  }, [key]);

  function rememberList() {
    previousList = {
      key, articles, page, hasMore, top: scrollPosition(), expires: Date.now() + 300_000,
    };
  }

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setFailed(false);
    setLoading(true);

    try {
      const nextPage = page + 1;
      const params = archiveParams(filters);
      params.set("page", String(nextPage));
      params.set("page_size", String(pageSize));
      const res = await fetch(`/api/articles/home?${params}`);
      if (!res.ok) throw new Error(res.statusText);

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
      setFailed(true);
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
                    <ArticleListLink
                      articleId={article.id}
                      onNavigate={rememberList}
                      className="flex items-baseline justify-between gap-4 transition-colors"
                    >
                      <span className="min-w-0 text-base font-medium text-[var(--text-primary)] underline decoration-transparent underline-offset-4 transition-colors duration-200 group-hover:decoration-[var(--border-strong)] sm:text-[1.0625rem]">
                        {article.title}
                      </span>
                      <time className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-primary)] sm:text-sm">
                        {formatMonthDay(article.displayAt)}
                      </time>
                    </ArticleListLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {hasMore && <LoadMore loading={loading} failed={failed} onClick={loadMore} />}
    </>
  );
}
