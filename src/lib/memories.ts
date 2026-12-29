import { unstable_cache } from "next/cache";
import { yearBounds } from "@/lib/archive";
import { getShanghaiDateParts } from "@/lib/date";
import { stripMarkdownImages } from "@/lib/markdown-image";
import { prisma } from "@/lib/prisma";
import { MEMORIES_CACHE_TAG } from "@/lib/revalidate";
import { countWritingUnits } from "@/lib/writing";

export type Memory = { title: string; href: string; kind: "文章" | "动态" };
export type Activity = Record<string, Memory[]>;

function memoTitle(content: string) {
  return stripMarkdownImages(content).replace(/\s+/g, " ").trim().slice(0, 64) || "图片动态";
}

export function dayKey(date: Date) {
  const { year, monthDay } = getShanghaiDateParts(date);
  return `${year}-${monthDay}`;
}

const cacheOptions = { revalidate: 3600, tags: [MEMORIES_CACHE_TAG] };

export const getWritingYears = unstable_cache(async () => {
  const years = await prisma.$queryRaw<{ year: number }[]>`
    SELECT extract(year FROM coalesce(published_at, created_at) + interval '8 hours')::int AS year
    FROM articles WHERE status = 'PUBLISHED'
    UNION
    SELECT extract(year FROM created_at + interval '8 hours')::int AS year
    FROM memos WHERE is_published
    ORDER BY year DESC
  `;
  return years.map(({ year }) => year);
}, ["writing-years"], cacheOptions);

export const getYearWriting = unstable_cache(async (year: number) => {
  const range = yearBounds(year);
  const activity: Activity = {};
  let units = 0;
  let articleCount = 0;
  let after = 0;
  // Read long articles in bounded batches. The cache only retains totals, dates and links.
  const batchSize = 40;
  for (;;) {
    const articles = await prisma.article.findMany({
      where: {
        status: "PUBLISHED", id: { gt: after },
        OR: [{ publishedAt: range }, { publishedAt: null, createdAt: range }],
      },
      select: { id: true, title: true, content: true, publishedAt: true, createdAt: true },
      take: batchSize,
      orderBy: { id: "asc" },
    });
    for (const article of articles) {
      const day = dayKey(article.publishedAt ?? article.createdAt);
      (activity[day] ??= []).push({
        title: article.title, href: `/article/${article.id}`, kind: "文章",
      });
      units += countWritingUnits(article.content);
      articleCount++;
      after = article.id;
    }
    if (articles.length < batchSize) break;
  }

  const memos = await prisma.$queryRaw<{ id: number; content: string; created_at: Date }[]>`
    SELECT id, left(content, 512) AS content, created_at
    FROM memos WHERE is_published AND created_at >= ${range.gte.toISOString()}::timestamp
      AND created_at < ${range.lt.toISOString()}::timestamp
    ORDER BY created_at DESC, id DESC
  `;
  for (const memo of memos) {
    const day = dayKey(memo.created_at);
    (activity[day] ??= []).push({
      title: memoTitle(memo.content), href: `/now/${memo.id}`, kind: "动态",
    });
  }
  return { activity, units, articleCount, memoCount: memos.length };
}, ["year-writing"], cacheOptions);

export const getOnThisDay = unstable_cache(async (today: string) => {
  const rows = await prisma.$queryRaw<{
    id: number;
    kind: "article" | "memo";
    label: string;
    posted: Date;
  }[]>`
    SELECT * FROM (
      SELECT id, 'article' AS kind, title AS label, coalesce(published_at, created_at) AS posted
      FROM articles WHERE status = 'PUBLISHED'
      UNION ALL
      SELECT id, 'memo', left(content, 512), created_at FROM memos WHERE is_published
    ) history
    WHERE to_char(posted + interval '8 hours', 'MM-DD') = ${today.slice(5)}
      AND posted + interval '8 hours' < ${today}::date
    ORDER BY posted DESC, id DESC
  `;
  return rows.map((row) => ({
    date: dayKey(row.posted),
    kind: row.kind === "article" ? "文章" : "动态",
    title: row.kind === "article" ? row.label : memoTitle(row.label),
    href: `/${row.kind === "article" ? "article" : "now"}/${row.id}`,
  }));
}, ["on-this-day"], cacheOptions);
