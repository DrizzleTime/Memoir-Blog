import type { Metadata } from "next";
import { connection } from "next/server";
import { Container } from "@/components/ui";
import { HomeArticleList } from "@/components/HomeArticleList";
import { getPublicHomeArticles } from "@/lib/public-content";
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

export default async function Home() {
  // The production database is first available at runtime.
  await connection();

  const { articles, hasMore } = await getPublicHomeArticles(1, HOME_PAGE_SIZE);

  return (
    <Container className="max-w-3xl">
      <section aria-label="文章列表">
        <HomeArticleList
          initialArticles={articles}
          initialHasMore={hasMore}
          pageSize={HOME_PAGE_SIZE}
        />
      </section>
    </Container>
  );
}
