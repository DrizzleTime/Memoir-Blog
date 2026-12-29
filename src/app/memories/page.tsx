import type { Metadata } from "next";
import Link from "next/link";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { YearPicker } from "@/components/YearPicker";
import { Container, RawImg } from "@/components/ui";
import { dayKey, getOnThisDay, getWritingYears, getYearWriting } from "@/lib/memories";
import { getTimelinePhotos } from "@/lib/photo-timeline";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "年度回顾",
  description: "历年的文章、动态、照片与那年今日。",
  alternates: { canonical: "/memories" },
};

export default async function MemoriesPage({ searchParams }: {
  searchParams: Promise<{ year?: string }>;
}) {
  const today = dayKey(new Date());
  const current = Number(today.slice(0, 4));
  const [params, years, photos, memories] = await Promise.all([
    searchParams, getWritingYears(), getTimelinePhotos(), getOnThisDay(today),
  ]);
  const options = [...new Set([current, ...years, ...photos.map((photo) => +photo.date.slice(0, 4))])]
    .sort((a, b) => b - a);
  const year = options.includes(Number(params.year)) ? Number(params.year) : current;
  const { articleCount, memoCount, units, activity } = await getYearWriting(year);
  const album = photos.filter((photo) => photo.date.startsWith(`${year}-`));
  const stats = [
    { label: "文章", value: articleCount },
    { label: "正文字数", value: units },
    { label: "动态", value: memoCount },
    { label: "照片", value: album.length },
  ];

  return (
    <Container className="max-w-3xl">
      <header className="mb-7 flex items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl">年度回顾</h1>
        <YearPicker path="/memories" years={options} value={year} />
      </header>
      <dl className="grid grid-cols-2 gap-y-5 border-y border-[var(--border)] py-6 sm:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse gap-1">
            <dt className="text-sm text-[var(--text-secondary)]">{label}</dt>
            <dd className="font-serif text-3xl font-semibold tabular-nums">{value.toLocaleString("zh-CN")}</dd>
          </div>
        ))}
      </dl>
      <ActivityHeatmap key={year} year={year} activity={activity} today={today} />
      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-serif text-xl font-semibold">那年今日</h2>
          <time dateTime={today} className="font-mono text-xs text-[var(--text-muted)]">{today.slice(5)}</time>
        </div>
        {memories.length ? (
          <ul className="divide-y divide-[var(--border)]">
            {memories.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="flex items-baseline gap-4 py-3 text-sm hover:underline sm:text-base">
                  <time className="font-mono text-sm text-[var(--text-secondary)]">{item.date.slice(0, 4)}</time>
                  <span className="shrink-0 text-xs text-[var(--text-muted)]">{item.kind}</span>
                  <span className="wrap-anywhere">{item.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">往年的今天还没有公开的文章或动态。</p>
        )}
      </section>
      {album.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-serif text-xl font-semibold">照片时间线</h2>
            <Link href={`/albums/timeline?year=${year}`} className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)]">
              查看全部 {album.length} 张 →
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {album.slice(0, 6).map((photo) => (
              <Link key={photo.id} href={`/albums/timeline?year=${year}#photo-${photo.id}`} className="memoir-image-link aspect-square overflow-hidden rounded-lg">
                <RawImg src={photo.src} alt={photo.alt} loading="lazy" className="size-full object-cover" sizes="130px" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}
