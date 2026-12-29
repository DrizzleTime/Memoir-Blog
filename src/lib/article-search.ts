import { Prisma } from "@/generated/prisma/client";
import { yearBounds, type ArchiveFilters } from "@/lib/archive";
import { stripMarkdownImages } from "@/lib/markdown-image";
import { prisma } from "@/lib/prisma";
import type { PublicArticleSearchItem } from "@/types";

const SEARCH_EXCERPT_LENGTH = 140;
const PAGE_SIZE = 10;

function normalizeSearchText(text: string): string {
  return stripMarkdownImages(text)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+>]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSearchExcerpt(content: string, query: string): string {
  const normalizedContent = normalizeSearchText(content);

  if (!normalizedContent) {
    return "";
  }

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const contentForMatch = normalizedContent.toLocaleLowerCase();
  const matchedIndex = normalizedQuery
    ? contentForMatch.indexOf(normalizedQuery)
    : -1;

  if (matchedIndex < 0) {
    return normalizedContent.length > SEARCH_EXCERPT_LENGTH
      ? `${normalizedContent.slice(0, SEARCH_EXCERPT_LENGTH).trim()}...`
      : normalizedContent;
  }

  const start = Math.max(0, matchedIndex - 40);
  const end = Math.min(
    normalizedContent.length,
    matchedIndex + query.length + 80
  );
  const excerpt = normalizedContent.slice(start, end).trim();

  return `${start > 0 ? "..." : ""}${excerpt}${end < normalizedContent.length ? "..." : ""}`;
}

interface SearchRow {
  id: number;
  title: string;
  content: string;
  category: string | null;
  display_at: Date;
  total: number;
}

export async function getPublicSearchPageData(
  query: string,
  page: number,
  filters: ArchiveFilters
): Promise<{ page: number; total: number; hasMore: boolean; articles: PublicArticleSearchItem[] }> {
  const currentPage = Number.isInteger(page) && page > 0 && page <= 2147483647 ? page : 1;
  if (!query && !filters.category && !filters.year) {
    return { page: 1, total: 0, hasMore: false, articles: [] };
  }

  const conditions = [Prisma.sql`a.status = 'PUBLISHED'`];
  if (filters.category) conditions.push(Prisma.sql`a.category_id = ${filters.category}`);
  if (filters.year) {
    const range = yearBounds(filters.year);
    conditions.push(Prisma.sql`coalesce(a.published_at, a.created_at) >= ${range.gte.toISOString()}::timestamp
      AND coalesce(a.published_at, a.created_at) < ${range.lt.toISOString()}::timestamp`);
  }

  // Match literal substrings, including %, _ and other characters in code snippets.
  const titleMatch = Prisma.sql`strpos(lower(a.title), lower(${query})) > 0`;
  if (query) {
    conditions.push(Prisma.sql`(${titleMatch} OR strpos(lower(a.content), lower(${query})) > 0)`);
  }

  const where = Prisma.join(conditions, " AND ");
  const rows = await prisma.$queryRaw<SearchRow[]>`
    SELECT a.id, a.title, a.content, c.name AS category,
           coalesce(a.published_at, a.created_at) AS display_at, count(*) OVER ()::float8 AS total
    FROM articles a LEFT JOIN categories c ON c.id = a.category_id
    WHERE ${where}
    ORDER BY (${titleMatch}) DESC, a.published_at DESC NULLS LAST, a.created_at DESC, a.id DESC
    LIMIT ${PAGE_SIZE} OFFSET ${(currentPage - 1) * PAGE_SIZE}
  `;
  const total = rows[0]?.total ?? (currentPage === 1 ? 0 :
    (await prisma.$queryRaw<{ total: number }[]>`
      SELECT count(*)::float8 AS total FROM articles a WHERE ${where}
    `)[0].total);

  return {
    page: currentPage,
    total,
    hasMore: currentPage * PAGE_SIZE < total,
    articles: rows.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      excerpt: buildSearchExcerpt(row.content, query),
      displayAt: row.display_at.toISOString(),
    })),
  };
}
