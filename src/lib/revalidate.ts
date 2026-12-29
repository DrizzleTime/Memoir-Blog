import { revalidatePath, revalidateTag } from "next/cache";

export const MEMORIES_CACHE_TAG = "public-memories";
export const HOME_ARTICLES_CACHE_TAG = "public-home-articles";

function expireMemories() {
  revalidateTag(MEMORIES_CACHE_TAG, { expire: 0 });
  revalidatePath("/memories");
}

function expireHomeArticles() {
  expireMemories();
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
  expireMemories();
  revalidatePath("/now/[id]", "page");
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
  revalidatePath("/albums/timeline");
  revalidatePath("/memories");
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
    revalidatePath(`/now/${target.memoId}`);
    revalidatePath("/now");
  }
}
