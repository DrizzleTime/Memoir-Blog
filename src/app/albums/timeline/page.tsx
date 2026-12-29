import type { Metadata } from "next";
import Link from "next/link";
import { PhotoTimeline } from "@/components/PhotoTimeline";
import { YearPicker } from "@/components/YearPicker";
import { Container, MutedText, PaginationNav } from "@/components/ui";
import { getTimelinePhotos } from "@/lib/photo-timeline";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "照片时间线",
  description: "按时间浏览公开相册中的照片。",
  alternates: { canonical: "/albums/timeline" },
};

const PAGE_SIZE = 36;

export default async function TimelinePage({ searchParams }: {
  searchParams: Promise<{ year?: string; page?: string }>;
}) {
  const [params, photos] = await Promise.all([searchParams, getTimelinePhotos()]);
  const years = [...new Set(photos.map((photo) => Number(photo.date.slice(0, 4))))];
  const year = years.includes(Number(params.year)) ? Number(params.year) : undefined;
  const matching = year ? photos.filter((photo) => photo.date.startsWith(`${year}-`)) : photos;
  const pageCount = Math.ceil(matching.length / PAGE_SIZE);
  const page = Math.max(1, Math.min(pageCount, Number.parseInt(params.page ?? "1", 10) || 1));
  const href = (number: number) => `/albums/timeline?${year ? "year=" + year + "&" : ""}page=${number}`;

  return (
    <Container>
      <Link href="/albums" className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]">← 全部相册</Link>
      <header className="mb-8 mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">照片时间线</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-[var(--text-secondary)]">{matching.length} 张照片</span>
          <YearPicker path="/albums/timeline" years={years} value={year} allowAll />
        </div>
      </header>
      {matching.length ? (
        <PhotoTimeline
          key={href(page)}
          photos={matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
        />
      ) : (
        <MutedText className="py-12 text-center text-base">还没有公开的照片。</MutedText>
      )}
      {pageCount > 1 && (
        <div className="mt-10">
          <PaginationNav
            currentPage={page}
            prevHref={href(page - 1)}
            nextHref={href(page + 1)}
            hasMore={page < pageCount}
            ariaLabel="照片时间线分页"
          />
        </div>
      )}
    </Container>
  );
}
