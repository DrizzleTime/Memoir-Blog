import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import CommentSection from "@/components/CommentSection";
import MarkdownView from "@/components/MarkdownView";
import { extractFirstMarkdownImageUrl } from "@/lib/markdown-image";
import { Container, Divider } from "@/components/ui";
import {
  getPublicArticleDetail,
  getPublicArticleRecord,
} from "@/lib/public-content";
import { getSiteConfig, getSiteUrl, resolveSiteUrl } from "@/lib/site";
import { ensureInstalled } from "@/lib/install-guard";

export const revalidate = 3600;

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
  ensureInstalled();
  const { id } = await params;
  const articleId = parseInt(id, 10);

  if (isNaN(articleId)) {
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
  ensureInstalled();
  const { id } = await params;
  const articleId = parseInt(id, 10);

  if (isNaN(articleId)) {
    notFound();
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
        <header className="mb-10 border-b border-[var(--border)] pb-8">
          {article.category ? (
            <div className="mb-3">
              <span className="inline-flex items-center rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
                {article.category}
              </span>
            </div>
          ) : null}

          <h1 className="font-serif text-3xl font-semibold tracking-tight leading-snug text-[var(--text-primary)] sm:text-[2.25rem] sm:leading-tight">
            {article.title}
          </h1>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-medium text-[var(--text-secondary)]">
                {article.authorName}
              </span>
              <span aria-hidden="true">·</span>
              <time className="font-mono text-xs sm:text-sm tabular-nums">
                {article.publishedAt
                  ? new Date(article.publishedAt).toLocaleDateString("zh-CN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "草稿"}
              </time>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs sm:text-sm">
                约 {readingTime} 分钟阅读
              </span>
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
          className="mt-14 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-8 sm:grid-cols-2"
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
                  {new Date(article.previousArticle.publishedAt).toLocaleDateString("zh-CN")}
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
                  {new Date(article.nextArticle.publishedAt).toLocaleDateString("zh-CN")}
                </time>
              ) : null}
            </Link>
          ) : null}
        </nav>
      )}

      <Divider className="my-12" />

      <section aria-label="文章评论">
        <CommentSection
          target={{ type: "article", id: articleId }}
          initialComments={article.comments}
        />
      </section>
    </Container>
  );
}
