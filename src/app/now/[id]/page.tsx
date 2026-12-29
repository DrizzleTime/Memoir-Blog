import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CommentSection from "@/components/CommentSection";
import { CopyLink } from "@/components/CopyLink";
import MarkdownView from "@/components/MarkdownView";
import { Container, Divider } from "@/components/ui";
import { getCommentPage } from "@/lib/comment-pages";
import { formatDateTimeCN } from "@/lib/date";
import { highlightCode } from "@/lib/highlight";
import { getPhotoInfoMap } from "@/lib/photo-info";
import { extractFirstMarkdownImageUrl, extractMarkdownImages, stripMarkdownImages } from "@/lib/markdown-image";
import { getPublicMemoRecord } from "@/lib/public-content";

export const dynamic = "force-dynamic";

type MemoPageProps = { params: Promise<{ id: string }> };

async function loadMemo({ params }: MemoPageProps) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) notFound();
  const memo = await getPublicMemoRecord(Number(id));
  if (!memo) notFound();
  return memo;
}

export async function generateMetadata(props: MemoPageProps): Promise<Metadata> {
  const memo = await loadMemo(props);
  const title = `动态 · ${formatDateTimeCN(memo.createdAt)}`;
  const description = stripMarkdownImages(memo.content).trim().slice(0, 160) || title;
  const image = extractFirstMarkdownImageUrl(memo.content);
  const url = `/now/${memo.id}`;
  return {
    title,
    description,
    alternates: { canonical: url, types: { "application/atom+xml": "/feed/now" } },
    openGraph: {
      title, description, url, type: "article",
      publishedTime: memo.createdAt.toISOString(),
      modifiedTime: memo.updatedAt.toISOString(),
      images: image ? [image] : undefined,
    },
    twitter: {
      title, description, card: image ? "summary_large_image" : "summary",
      images: image ? [image] : undefined,
    },
  };
}

export default async function MemoDetail(props: MemoPageProps) {
  const memo = await loadMemo(props);
  const target = { type: "memo" as const, id: memo.id };
  const [page, photos] = await Promise.all([
    getCommentPage(target),
    getPhotoInfoMap(extractMarkdownImages(memo.content).map((image) => image.src)),
  ]);

  return (
    <Container className="max-w-3xl">
      <article id={`memo-${memo.id}`}>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-5">
          <h1 className="font-serif text-lg font-medium">
            <time dateTime={memo.createdAt.toISOString()}>{formatDateTimeCN(memo.createdAt)}</time>
          </h1>
          <div className="flex gap-4 text-xs text-[var(--text-muted)]">
            <CopyLink href={`/now/${memo.id}`} />
            <Link href="/now" className="hover:text-[var(--accent)]">← 全部动态</Link>
          </div>
        </header>
        <MarkdownView content={memo.content} variant="memo" highlight={highlightCode} photos={photos} />
      </article>
      <Divider className="my-8" />
      <CommentSection target={target} initialPage={page} />
    </Container>
  );
}
