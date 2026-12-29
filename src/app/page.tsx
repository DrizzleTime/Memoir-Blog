import type { Metadata } from "next";
import { connection } from "next/server";
import { Container } from "@/components/ui";
import { HomeArticleList } from "@/components/HomeArticleList";
import { archiveFilters, archiveParams } from "@/lib/archive";
import { ArchiveFilters } from "@/components/ArchiveFilters";
import { getArchiveOptions, getPublicHomeArticles } from "@/lib/public-content";
import { getSiteConfig } from "@/lib/site";

const HOME_PAGE_SIZE = 20;

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await getSiteConfig();

  return {
    description: siteConfig.description,
    alternates: {
      canonical: "/",
    },
  };
}

export default async function Home({ searchParams }: {
  searchParams: Promise<{ year?: string; category?: string }>;
}) {
  // The production database is first available at runtime.
  await connection();

  const params = await searchParams;
  const filters = archiveFilters(params.year, params.category);
  const [{ articles, hasMore }, options] = await Promise.all([
    getPublicHomeArticles(1, HOME_PAGE_SIZE, filters),
    getArchiveOptions(),
  ]);

  return (
    <Container className="max-w-3xl">
      <section key={archiveParams(filters).toString()} aria-label="文章列表">
        <div className="mb-8">
          <ArchiveFilters filters={filters} options={options} />
        </div>
        <HomeArticleList
          filters={filters}
          initialArticles={articles}
          initialHasMore={hasMore}
          pageSize={HOME_PAGE_SIZE}
        />
      </section>
    </Container>
  );
}
