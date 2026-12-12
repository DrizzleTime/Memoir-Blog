import type { Metadata } from "next";
import { Container, Divider, MutedText, RawImg } from "@/components/ui";
import { getPublicLinksPageData } from "@/lib/public-content";
import { getSiteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "友情链接",
  description: "朋友与组织的链接收录页。",
  alternates: {
    canonical: "/links",
  },
};

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function LinkAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const initial = name ? name[0].toUpperCase() : "?";

  if (!avatarUrl) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-serif text-base font-semibold text-[var(--text-secondary)]">
        {initial}
      </span>
    );
  }

  return (
    <RawImg
      src={avatarUrl}
      alt={name}
      className="h-11 w-11 shrink-0 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] object-cover"
      loading="lazy"
      decoding="async"
    />
  );
}

function LinkGrid({
  items,
}: {
  items: Awaited<ReturnType<typeof getPublicLinksPageData>>["friends"];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="glass-panel glass-panel-hover group flex items-center gap-3.5 rounded-2xl p-4"
        >
          <LinkAvatar name={item.name} avatarUrl={item.avatarUrl} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                {item.name}
              </span>
              <span
                aria-hidden="true"
                className="shrink-0 text-xs text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]"
              >
                ↗
              </span>
            </div>
            <p className="mt-0.5 truncate font-mono text-xs text-[var(--text-muted)]">
              {getHostname(item.url)}
            </p>
          </div>
        </a>
      ))}
    </div>
  );
}

export default async function LinksPage() {
  const [siteConfig, linksPageData] = await Promise.all([
    getSiteConfig(),
    getPublicLinksPageData(),
  ]);
  const { friends, communities } = linksPageData;

  return (
    <Container>
      <section className="mb-12">
        <h2 className="mb-5 font-serif text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          朋友们
        </h2>
        {friends.length > 0 ? (
          <LinkGrid items={friends} />
        ) : (
          <MutedText className="text-sm">暂无友链。</MutedText>
        )}
      </section>

      <section className="mb-12">
        <h2 className="mb-5 font-serif text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          组织与社区
        </h2>
        {communities.length > 0 ? (
          <LinkGrid items={communities} />
        ) : (
          <MutedText className="text-sm">暂无组织链接。</MutedText>
        )}
      </section>

      <Divider />

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-6">
        <h3 className="font-serif text-base font-semibold text-[var(--text-primary)]">
          交换友链
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          如果你也喜欢写作与记录，欢迎发送站点名称、链接与头像地址至{" "}
          <a
            href={`mailto:${siteConfig.contactEmail}`}
            className="font-mono text-[var(--accent)] underline underline-offset-4 hover:text-[var(--accent-hover)]"
          >
            {siteConfig.contactEmail}
          </a>
          。
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
          注：会不定期检查友链状态，长期无法访问或已失效的链接将会被删除。
        </p>
      </section>
    </Container>
  );
}
