import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import CommentSection from "@/components/CommentSection";
import MarkdownView from "@/components/MarkdownView";
import { ArticleBackLink } from "@/components/ArticleListLinks";
import ArticleNavigation from "@/components/ArticleNavigation";
import { getMarkdownBlocks } from "@/lib/markdown-blocks";
import { getArticleHeadings } from "@/lib/article-outline";
import { countWritingUnits } from "@/lib/writing";
import { highlightCode } from "@/lib/highlight";
import { getPhotoInfoMap } from "@/lib/photo-info";
import { extractFirstMarkdownImageUrl, extractMarkdownImages } from "@/lib/markdown-image";
import { Container, Divider } from "@/components/ui";
import { formatLongDateCN, formatShortDateCN } from "@/lib/date";
import {
  getPublicArticleDetail,
  getPublicArticleRecord,
} from "@/lib/public-content";
import { getSiteConfig, getSiteUrl, resolveSiteUrl } from "@/lib/site";

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

function resolveAbsoluteCoverImageUrl(input: {
  coverImage: string | null;
  content: string;
  siteUrl: string;
}): string | undefined {
  const cover = input.coverImage || extractFirstMarkdownImageUrl(input.content);
  if (!cover) return undefined;
  return new URL(cover, input.siteUrl).toString();
}

interface PageParams {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { id } = await params;
  const articleId = parseInt(id, 10);

  if (
    articleId.toString() !== id ||
    !Number.isInteger(articleId) ||
    articleId <= 0 ||
    articleId > 2147483647
  ) {
    return { title: "文章未找到" };
  }

  const article = await getPublicArticleRecord(articleId);

  if (!article) {
    return { title: "文章未找到" };
  }

  const authorName = article.author.nickname || article.author.username;
  const description = article.summary || article.content.slice(0, 160).replace(/\n/g, " ");
  const siteUrl = await getSiteUrl();
  const coverImage = resolveAbsoluteCoverImageUrl({
    coverImage: article.coverImage,
    content: article.content,
    siteUrl,
  });

  return {
    title: article.title,
    description,
    authors: [{ name: authorName }],
    openGraph: {
      title: article.title,
      description,
      type: "article",
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      authors: [authorName],
      images: coverImage ? [coverImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: coverImage ? [coverImage] : undefined,
    },
    alternates: {
      canonical: `/article/${article.id}`,
    },
  };
}

export default async function ArticleDetail({ params }: PageParams) {
  const { id } = await params;
  const articleId = parseInt(id, 10);

  if (!Number.isInteger(articleId) || articleId <= 0 || articleId > 2147483647) {
    notFound();
  }

  if (articleId.toString() !== id) {
    permanentRedirect(`/article/${articleId}`);
  }

  const [siteConfig, article, siteUrl] = await Promise.all([
    getSiteConfig(),
    getPublicArticleDetail(articleId),
    getSiteUrl(),
  ]);

  if (!article) {
    notFound();
  }

  const coverImage = resolveAbsoluteCoverImageUrl({
    coverImage: article.coverImage,
    content: article.content,
    siteUrl,
  });
  const blocks = getMarkdownBlocks(article.content);
  const headings = getArticleHeadings(blocks);
  const units = countWritingUnits(article.content);
  const [articleUrl, photos] = await Promise.all([
    resolveSiteUrl(`/article/${article.id}`),
    getPhotoInfoMap(extractMarkdownImages(article.content).map((image) => image.src)),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary || article.content.slice(0, 160),
    author: {
      "@type": "Person",
      name: article.authorName,
    },
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    publisher: {
      "@type": "Person",
      name: siteConfig.name,
    },
    ...(coverImage && {
      image: coverImage,
    }),
  };

  return (
    <Container className="overflow-visible!">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article>
        <header className="mb-6 max-w-3xl border-b border-[var(--border)] pb-5">
          <h1 className="font-serif text-3xl font-semibold tracking-tight leading-snug text-[var(--text-primary)] sm:text-[2.25rem] sm:leading-tight">
            {article.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm leading-6 text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="font-medium text-[var(--text-secondary)]">
                {article.authorName}
              </span>
              <span aria-hidden="true">·</span>
              <time className="tabular-nums">
                {article.publishedAt ? formatLongDateCN(article.publishedAt) : "草稿"}
              </time>
              <span aria-hidden="true">·</span>
              <span>{units.toLocaleString("zh-CN")} 字 · 约 {Math.max(1, Math.ceil(units / 350))} 分钟</span>
              {article.category ? (
                  <Link
                    href={`/?category=${article.categoryId}`}
                    className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium leading-none text-[var(--text-secondary)] hover:text-[var(--accent)]"
                  >
                    {article.category}
                  </Link>
              ) : null}
            </div>

            <ArticleBackLink articleId={article.id} />
          </div>
        </header>

        <div className={headings.length ? "xl:grid xl:grid-cols-[minmax(0,1fr)_10rem] xl:gap-10" : ""}>
          <ArticleNavigation
            id={article.id}
            version={article.updatedAt}
            headings={headings.map(({ id, title, level }) => ({ id, title, level }))}
          />
          <div id="article-body" className="min-w-0 max-w-3xl xl:col-start-1 xl:row-start-1">
            <MarkdownView
              content={article.content}
              variant="article"
              blocks={blocks}
              photos={photos}
              headings={headings}
              highlight={highlightCode}
            />
          </div>
        </div>
      </article>

      {/* Previous / Next Navigation Cards */}
      {(article.previousArticle || article.nextArticle) && (
        <nav
          aria-label="文章上下篇导航"
          className="mt-10 grid max-w-3xl grid-cols-1 gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-2"
        >
          {article.previousArticle ? (
            <Link
              href={`/article/${article.previousArticle.id}`}
              className="glass-panel glass-panel-hover group flex flex-col justify-between rounded-2xl p-4"
            >
              <span className="font-mono text-xs text-[var(--text-muted)]">
                ← 上一篇
              </span>
              <span className="mt-2 font-serif text-base font-medium text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] line-clamp-2">
                {article.previousArticle.title}
              </span>
              {article.previousArticle.publishedAt ? (
                <time className="mt-2 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                  {formatShortDateCN(article.previousArticle.publishedAt)}
                </time>
              ) : null}
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}

          {article.nextArticle ? (
            <Link
              href={`/article/${article.nextArticle.id}`}
              className="glass-panel glass-panel-hover group flex flex-col justify-between rounded-2xl p-4 text-left sm:text-right"
            >
              <span className="font-mono text-xs text-[var(--text-muted)]">
                下一篇 →
              </span>
              <span className="mt-2 font-serif text-base font-medium text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] line-clamp-2">
                {article.nextArticle.title}
              </span>
              {article.nextArticle.publishedAt ? (
                <time className="mt-2 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                  {formatShortDateCN(article.nextArticle.publishedAt)}
                </time>
              ) : null}
            </Link>
          ) : null}
        </nav>
      )}

      <Divider className="my-8" />

      <section aria-label="文章评论" className="max-w-3xl">
        <CommentSection
          target={{ type: "article", id: articleId }}
          initialPage={article.commentPage}
        />
      </section>
    </Container>
  );
}
