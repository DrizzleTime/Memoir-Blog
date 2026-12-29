import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, MutedText, RawImg } from "@/components/ui";
import { getPhotoInfoMap } from "@/lib/photo-info";
import { formatLongDateCN } from "@/lib/date";
import { getPublicAlbumDetail } from "@/lib/public-content";

export const revalidate = 300;
export const dynamic = "force-dynamic";

interface AlbumPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: AlbumPageProps): Promise<Metadata> {
  const { id } = await params;
  const albumId = Number.parseInt(id, 10);
  const album = await getPublicAlbumDetail(albumId);

  if (!album) return { title: "相册不存在" };

  return {
    title: album.title,
    description: album.description || `${album.title} 的图片记录。`,
    alternates: { canonical: `/albums/${album.id}` },
  };
}

export default async function AlbumDetailPage({ params }: AlbumPageProps) {
  const { id } = await params;
  const albumId = Number.parseInt(id, 10);
  const album = await getPublicAlbumDetail(albumId);

  if (!album) notFound();
  const photos = await getPhotoInfoMap(album.images.map((image) => image.url));

  return (
    <Container>
      <header className="mb-8 border-b border-[var(--border)] pb-6">
        <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {album.title}
        </h1>
        {album.description ? (
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {album.description}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)] sm:text-sm">
          <div className="flex items-center gap-3 font-mono">
            <span>{album.images.length} 张图片</span>
            <span aria-hidden="true">·</span>
            <time className="tabular-nums">
              {formatLongDateCN(album.createdAt)}
            </time>
          </div>
          <Link
            href="/albums"
            className="transition-colors hover:text-[var(--accent)]"
          >
            ← 返回相册
          </Link>
        </div>
      </header>

      {album.images.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {album.images.map((image) => (
            <a
              key={image.id}
              href={image.url}
              target="_blank"
              rel="noopener noreferrer"
              className="memoir-image-link block overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
            >
              <RawImg
                sizes="(min-width: 1024px) 420px, (min-width: 640px) 45vw, 95vw"
                src={image.url}
                alt={image.alt}
                width={photos.get(image.url)?.width}
                height={photos.get(image.url)?.height}
                className="h-auto w-full object-cover"
                loading="lazy"
              />
            </a>
          ))}
        </div>
      ) : (
        <MutedText className="py-12 text-center text-base">这个相册还没有图片。</MutedText>
      )}
    </Container>
  );
}
