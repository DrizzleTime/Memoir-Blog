import { NextResponse } from "next/server";
import { escapeXml, getFeedContentType, renderMarkdownToHtml } from "@/lib/feed";
import { formatDateTimeCN } from "@/lib/date";
import { getPublishedMemosForFeed } from "@/lib/public-content";
import { getSiteConfig, getSiteUrl } from "@/lib/site";

export const revalidate = 3600;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const [baseUrl, siteConfig, memos] = await Promise.all([
      getSiteUrl(),
      getSiteConfig(),
      getPublishedMemosForFeed(),
    ]);

    const lastUpdated =
      memos.length > 0
        ? memos
            .reduce(
              (latest: Date, memo: (typeof memos)[number]) =>
                memo.updatedAt > latest ? memo.updatedAt : latest,
              memos[0].updatedAt
            )
            .toISOString()
        : new Date().toISOString();

    const entries = memos
      .map((memo: (typeof memos)[number]) => {
        const memoUrl = `${baseUrl}/now/${memo.id}`;
        // Keep entry IDs stable for readers subscribed before permalinks.
        const entryId = `${baseUrl}/now#memo-${memo.id}`;
        const title = `动态 · ${formatDateTimeCN(memo.createdAt)}`;
        const contentHtml = renderMarkdownToHtml(memo.content, baseUrl);

        return `  <entry>
    <title>${escapeXml(title)}</title>
    <link href="${escapeXml(memoUrl)}" rel="alternate" type="text/html"/>
    <id>${escapeXml(entryId)}</id>
    <published>${memo.createdAt.toISOString()}</published>
    <updated>${memo.updatedAt.toISOString()}</updated>
    <author>
      <name>${escapeXml(siteConfig.name)}</name>
    </author>
    <content type="html">${escapeXml(contentHtml)}</content>
  </entry>`;
      })
      .join("\n");

    const atomFeed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(`${siteConfig.name} · 动态`)}</title>
  <subtitle>${escapeXml("最近的动态和想法")}</subtitle>
  <link href="${escapeXml(`${baseUrl}/feed/now`)}" rel="self" type="application/atom+xml"/>
  <link href="${escapeXml(`${baseUrl}/now`)}" rel="alternate" type="text/html"/>
  <id>${escapeXml(`${baseUrl}/feed/now`)}</id>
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
    console.error("Generate now feed error:", error);
    return NextResponse.json({ detail: "服务器内部错误" }, { status: 500 });
  }
}
