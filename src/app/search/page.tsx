import type { Metadata } from "next";
import Link from "next/link";
import { Container, Divider, Input, MutedText } from "@/components/ui";
import { getPublicSearchPageData } from "@/lib/public-content";
import { ensureInstalled } from "@/lib/install-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search",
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
}

function buildSearchHref(query: string, page: number): string {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
  });

  return `/search?${params.toString()}`;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  ensureInstalled();
  const params = await searchParams;
  const query = (params.q || "").trim();
  const page = Number.parseInt(params.page || "1", 10);
  const { articles, total, hasMore, page: currentPage } =
    await getPublicSearchPageData(query, page);
  const hasQuery = query.length > 0;

  return (
    <Container className="max-w-3xl">
      <form
        action="/search"
        method="get"
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <Input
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
          className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[var(--text-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-page)] transition-opacity hover:opacity-90"
        >
          搜索
        </button>
      </form>

      {hasQuery ? (
        <p className="mb-6 font-mono text-xs text-[var(--text-muted)]">
          共 {total} 条关于「{query}」的结果
        </p>
      ) : null}

      {!hasQuery ? (
        <MutedText className="py-10 text-center text-sm text-[var(--text-muted)]">
          输入关键词并回车，即可在全站文章中查找相关内容。
        </MutedText>
      ) : articles.length === 0 ? (
        <MutedText className="py-10 text-center text-base">
          未找到与「{query}」相关的文章。
        </MutedText>
      ) : (
        <ul className="space-y-4" aria-label="搜索结果">
          {articles.map((article) => (
            <li key={article.id} className="list-none">
              <Link
                href={`/article/${article.id}`}
                className="glass-panel glass-panel-hover group block rounded-2xl p-5"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                    {article.title}
                  </h2>
                  <time className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {new Date(article.displayAt).toLocaleDateString("zh-CN")}
                  </time>
                </div>
                {article.excerpt ? (
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                    {article.excerpt}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {hasQuery ? (
        <>
          <Divider className="my-12" />

          <nav
            className="flex items-center justify-between gap-4"
            aria-label="搜索结果分页"
          >
            {currentPage > 1 ? (
              <Link
                href={buildSearchHref(query, currentPage - 1)}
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

            <span
              aria-current="page"
              className="font-mono text-xs text-[var(--text-muted)]"
            >
              第 {currentPage} 页
            </span>

            {hasMore ? (
              <Link
                href={buildSearchHref(query, currentPage + 1)}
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
        </>
      ) : null}
    </Container>
  );
}
