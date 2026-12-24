import { revalidatePath, revalidateTag } from "next/cache";

export const HOME_ARTICLES_CACHE_TAG = "public-home-articles";

function expireHomeArticles() {
  revalidateTag(HOME_ARTICLES_CACHE_TAG, { expire: 0 });
}

export function revalidateSiteConfig() {
  revalidatePath("/");
  revalidatePath("/article/[id]", "page");
  revalidatePath("/about");
}

export function revalidateArticlePages() {
  revalidatePath("/article/[id]", "page");
}

export function revalidateAllArticles() {
  expireHomeArticles();
  revalidatePath("/");
  revalidatePath("/feed");
  revalidatePath("/sitemap.xml");
  revalidateArticlePages();
}

export function revalidateArticle(articleId: number, affectsNavigation = false) {
  expireHomeArticles();
  revalidatePath("/");
  revalidatePath("/feed");
  revalidatePath("/sitemap.xml");
  if (affectsNavigation) revalidateArticlePages();
  revalidatePath(`/article/${articleId}`);
}

export function revalidateMemos() {
  revalidatePath("/now");
  revalidatePath("/feed/now");
  revalidatePath("/sitemap.xml");
}

export function revalidateLinks() {
  revalidatePath("/links");
  revalidatePath("/sitemap.xml");
}

export function revalidateAlbums(albumId?: number) {
  revalidatePath("/albums");
  revalidatePath("/sitemap.xml");
  if (albumId) {
    revalidatePath(`/albums/${albumId}`);
  }
}

export function revalidateCommentTarget(target: {
  articleId?: number | null;
  memoId?: number | null;
}) {
  if (target.articleId) {
    revalidatePath(`/article/${target.articleId}`);
  }

  if (target.memoId) {
    revalidatePath("/now");
  }
}
