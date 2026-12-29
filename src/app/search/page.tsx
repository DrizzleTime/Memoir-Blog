import type { Metadata } from "next";
import { ArticleListLink } from "@/components/ArticleListLinks";
import { Container, Divider, Input, MutedText, PaginationNav } from "@/components/ui";
import { formatShortDateCN } from "@/lib/date";
import { ArchiveFilters } from "@/components/ArchiveFilters";
import { HighlightedText } from "@/components/HighlightedText";
import { archiveFilters, archiveParams, type ArchiveFilters as Filters } from "@/lib/archive";
import { getPublicSearchPageData } from "@/lib/article-search";
import { getArchiveOptions } from "@/lib/public-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "搜索",
  description: "搜索文章标题和内容。",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "/search",
  },
};

interface SearchParams {
  q?: string;
  page?: string;
  year?: string;
  category?: string;
}

function buildSearchHref(query: string, page: number, filters: Filters): string {
  const params = archiveParams(filters);
  if (query) params.set("q", query);
  params.set("page", String(page));

  return `/search?${params.toString()}`;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const page = Number.parseInt(params.page || "1", 10);
  const filters = archiveFilters(params.year, params.category);
  const [{ articles, total, hasMore, page: currentPage }, options] = await Promise.all([
    getPublicSearchPageData(query, page, filters),
    getArchiveOptions(),
  ]);
  const hasQuery = !!(query || filters.year || filters.category);

  return (
    <Container className="max-w-3xl">
      <form
        key={buildSearchHref(query, currentPage, filters)}
        action="/search"
        method="get"
        className="mb-6 flex flex-col gap-3"
      >
        <div className="flex items-center gap-3">
          <Input
            maxLength={200}
            type="search"
            name="q"
            defaultValue={query}
            placeholder="搜索文章标题或正文关键词..."
            aria-label="搜索关键词"
            autoComplete="off"
            className="w-full rounded-xl py-3 sm:flex-1"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[var(--text-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-page)] transition-opacity hover:opacity-90"
          >
            搜索
          </button>
        </div>
        <ArchiveFilters search filters={filters} options={options} />
      </form>

      {hasQuery ? (
        <p className="mb-6 font-mono text-xs text-[var(--text-muted)]">
          共 {total} 条{query ? `关于「${query}」的` : ""}结果
        </p>
      ) : null}

      {!hasQuery ? (
        <MutedText className="py-10 text-center text-sm text-[var(--text-muted)]">
          输入关键词或选择年份、分类，查找已发布的文章。
        </MutedText>
      ) : articles.length === 0 ? (
        <MutedText className="py-10 text-center text-base">
          {query ? `未找到与「${query}」相关的文章。` : "所选年份和分类下暂无文章。"}
        </MutedText>
      ) : (
        <ul className="space-y-4" aria-label="搜索结果">
          {articles.map((article) => (
            <li key={article.id} className="list-none">
              <ArticleListLink
                articleId={article.id}
                className="glass-panel glass-panel-hover group block rounded-2xl p-5"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                    <HighlightedText text={article.title} query={query} />
                  </h2>
                  <time className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {article.category && `${article.category} · `}{formatShortDateCN(article.displayAt)}
                  </time>
                </div>
                {article.excerpt ? (
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                    <HighlightedText text={article.excerpt} query={query} />
                  </p>
                ) : null}
              </ArticleListLink>
            </li>
          ))}
        </ul>
      )}

      {hasQuery ? (
        <>
          <Divider className="my-12" />
          <PaginationNav
            currentPage={currentPage}
            hasMore={hasMore}
            prevHref={buildSearchHref(query, currentPage - 1, filters)}
            nextHref={buildSearchHref(query, currentPage + 1, filters)}
            ariaLabel="搜索结果分页"
          />
        </>
      ) : null}
    </Container>
  );
}
