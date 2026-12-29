import type { MetadataRoute } from "next";
import {
  getPublicAlbumsForSitemap,
  getPublicSitemapPageTimestamps,
  getPublishedArticlesForSitemap,
  getPublishedMemosForSitemap,
} from "@/lib/public-content";
import { getSiteUrl } from "@/lib/site";

export const revalidate = 3600;
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [siteUrl, articles, albums, memos, pageTimestamps] = await Promise.all([
    getSiteUrl(),
    getPublishedArticlesForSitemap(),
    getPublicAlbumsForSitemap(),
    getPublishedMemosForSitemap(),
    getPublicSitemapPageTimestamps(),
  ]);

  const articleUrls: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${siteUrl}/article/${article.id}`,
    lastModified: article.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const albumUrls: MetadataRoute.Sitemap = albums.map((album) => ({
    url: `${siteUrl}/albums/${album.id}`,
    lastModified: album.updatedAt,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const memoUrls: MetadataRoute.Sitemap = memos.map((memo) => ({
    url: `${siteUrl}/now/${memo.id}`,
    lastModified: memo.updatedAt,
    changeFrequency: "weekly",
    priority: 0.5,
  }));

  const staticUrls: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/memories`,
      changeFrequency: "daily",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/albums/timeline`,
      lastModified: pageTimestamps.albumsLastModified,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/about`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/links`,
      lastModified: pageTimestamps.linksLastModified,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/albums`,
      lastModified: pageTimestamps.albumsLastModified,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/now`,
      lastModified: pageTimestamps.nowLastModified,
      changeFrequency: "daily",
      priority: 0.7,
    },
  ];

  return [...staticUrls, ...articleUrls, ...albumUrls, ...memoUrls];
}
