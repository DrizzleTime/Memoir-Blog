import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import CommentSection from "@/components/CommentSection";
import MarkdownView from "@/components/MarkdownView";
import { extractFirstMarkdownImageUrl } from "@/lib/markdown-image";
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

  const wordCount = article.content.length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 300));
  const coverImage = resolveAbsoluteCoverImageUrl({
    coverImage: article.coverImage,
    content: article.content,
    siteUrl,
  });
  const articleUrl = await resolveSiteUrl(`/article/${article.id}`);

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
    <Container className="max-w-3xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article>
        <header className="mb-6 border-b border-[var(--border)] pb-5">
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
              {article.category ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium leading-none text-[var(--text-secondary)]">
                    {article.category}
                  </span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">约 {readingTime} 分钟阅读</span>
            </div>

            <Link
              href="/"
              className="text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)] sm:text-sm"
            >
              ← 返回列表
            </Link>
          </div>
        </header>

        <MarkdownView content={article.content} variant="article" />
      </article>

      {/* Previous / Next Navigation Cards */}
      {(article.previousArticle || article.nextArticle) && (
        <nav
          aria-label="文章上下篇导航"
          className="mt-10 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-6 sm:grid-cols-2"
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

      <section aria-label="文章评论">
        <CommentSection
          target={{ type: "article", id: articleId }}
          initialComments={article.comments}
        />
      </section>
    </Container>
  );
}
