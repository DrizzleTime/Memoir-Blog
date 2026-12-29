import type { Metadata } from "next";
import Link from "next/link";
import { Container, MutedText, RawImg } from "@/components/ui";
import { formatShortDateCN } from "@/lib/date";
import { getPublicAlbumsPageData } from "@/lib/public-content";

export const revalidate = 300;
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "相册",
  description: "公开相册列表。",
  alternates: { canonical: "/albums" },
};

export default async function AlbumsPage() {
  const albums = await getPublicAlbumsPageData();

  return (
    <Container>
      <header className="mb-7 flex items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-semibold">相册</h1>
        <Link href="/albums/timeline" className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]">
          照片时间线 →
        </Link>
      </header>
      {albums.length > 0 ? (
        <ul
          className="grid grid-cols-1 gap-6 sm:grid-cols-2"
          aria-label="相册列表"
        >
          {albums.map((album) => (
            <li key={album.id} className="list-none">
              <Link
                href={`/albums/${album.id}`}
                className="memoir-image-link glass-panel group flex h-full flex-col overflow-hidden rounded-2xl"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-subtle)]">
                  {album.coverImage ? (
                    <RawImg
                      sizes="(min-width: 1024px) 420px, (min-width: 640px) 45vw, 95vw"
                      src={album.coverImage}
                      alt={album.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-xs text-[var(--text-muted)]">
                      NO COVER
                    </div>
                  )}
                  <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-xs text-white backdrop-blur-sm dark:bg-black/75 dark:text-[var(--accent)]">
                    {album.imageCount} 张
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-serif text-lg font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-xl">
                      {album.title}
                    </h2>
                    <time className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                      {formatShortDateCN(album.createdAt)}
                    </time>
                  </div>
                  {album.description ? (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {album.description}
                    </p>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <MutedText className="py-12 text-center text-base">暂无公开相册。</MutedText>
      )}
    </Container>
  );
}
