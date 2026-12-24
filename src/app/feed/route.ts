import { NextResponse } from "next/server";
import { escapeXml, getFeedContentType, renderMarkdownToHtml } from "@/lib/feed";
import { getPublishedArticlesForFeed } from "@/lib/public-content";
import { getSiteConfig, getSiteUrl } from "@/lib/site";

export const revalidate = 3600;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const [baseUrl, siteConfig, articles] = await Promise.all([
      getSiteUrl(),
      getSiteConfig(),
      getPublishedArticlesForFeed(),
    ]);

    const lastUpdated = articles.length > 0
      ? articles.reduce(
          (latest: Date, article: (typeof articles)[number]) =>
            article.updatedAt > latest ? article.updatedAt : latest,
          articles[0].updatedAt
        ).toISOString()
      : new Date().toISOString();

    const entries = articles.map((article: (typeof articles)[number]) => {
      const authorName = article.author.nickname || article.author.username;
      const publishedAt = article.publishedAt?.toISOString() || article.createdAt.toISOString();
      const updatedAt = article.updatedAt.toISOString();
      const articleUrl = `${baseUrl}/article/${article.id}`;

      const summary = article.summary || article.content.slice(0, 200) + "...";
      const contentHtml = renderMarkdownToHtml(article.content, baseUrl);

      return `  <entry>
    <title>${escapeXml(article.title)}</title>
    <link href="${escapeXml(articleUrl)}" rel="alternate" type="text/html"/>
    <id>${escapeXml(articleUrl)}</id>
    <published>${publishedAt}</published>
    <updated>${updatedAt}</updated>
    <author>
      <name>${escapeXml(authorName)}</name>
    </author>
    <summary type="html">${escapeXml(summary)}</summary>
    <content type="html">${escapeXml(contentHtml)}</content>
  </entry>`;
    }).join("\n");

    const atomFeed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${siteConfig.name}</title>
  <subtitle>${siteConfig.tagline}</subtitle>
  <link href="${baseUrl}/feed" rel="self" type="application/atom+xml"/>
  <link href="${baseUrl}" rel="alternate" type="text/html"/>
  <id>${baseUrl}/</id>
  <updated>${lastUpdated}</updated>
  <generator>Memoir</generator>
${entries}
</feed>`;

    return new NextResponse(atomFeed, {
      status: 200,
      headers: {
        "Content-Type": getFeedContentType(request),
        Vary: "Accept",
      },
    });
  } catch (error) {
    console.error("Generate feed error:", error);
    return NextResponse.json(
      { detail: "服务器内部错误" },
      { status: 500 }
    );
  }
}
