import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { HomeArticleList } from "@/components/HomeArticleList";
import { getPublicHomeArticles } from "@/lib/public-content";
import { getSiteConfig } from "@/lib/site";
import { ensureInstalled } from "@/lib/install-guard";

export const revalidate = 300;

const HOME_PAGE_SIZE = 20;

export async function generateMetadata(): Promise<Metadata> {
  ensureInstalled();
  const siteConfig = await getSiteConfig();

  return {
    description: siteConfig.description,
    alternates: {
      canonical: "/",
    },
  };
}

export default async function Home() {
  ensureInstalled();
  const [siteConfig, { articles, hasMore }] = await Promise.all([
    getSiteConfig(),
    getPublicHomeArticles(1, HOME_PAGE_SIZE),
  ]);

  return (
    <Container className="max-w-3xl">
      {/* Mobile-only site intro (desktop shows this in the sticky left sidebar) */}
      <section className="mb-8 border-b border-[var(--border)] pb-6 lg:hidden">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          {siteConfig.name}
        </h1>
        {siteConfig.tagline ? (
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {siteConfig.tagline}
          </p>
        ) : null}
      </section>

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
