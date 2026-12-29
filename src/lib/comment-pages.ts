import { Prisma } from "@/generated/prisma/client";
import { buildPublicCommentTree, commentSelect } from "@/lib/comments";
import { prisma } from "@/lib/prisma";
import type { CommentPage, CommentTarget, CommentTargetType } from "@/types";

const THREADS_PER_PAGE = 20;

function visibleComments(target: CommentTarget) {
  return {
    isApproved: true,
    ...(target.type === "article" ? { articleId: target.id } : { memoId: target.id }),
  };
}

// An approved reply below a moderated parent is absent from the public tree.
// Traverse only hidden branches when counting, including on the memo list.
export async function getCommentCounts(type: CommentTargetType, targetIds: number[]) {
  if (!targetIds.length) return new Map<number, number>();
  const column = type === "article" ? Prisma.sql`c.article_id` : Prisma.sql`c.memo_id`;
  const scope = Prisma.sql`${column} IN (${Prisma.join(targetIds)})`;
  const rows = await prisma.$queryRaw<{ target_id: number; total: number }[]>`
    WITH RECURSIVE hidden(id) AS (
      SELECT c.id FROM comments c WHERE ${scope} AND NOT c.is_approved
      UNION
      SELECT c.id FROM comments c JOIN hidden h ON c.parent_id = h.id WHERE ${scope}
    )
    SELECT ${column} AS target_id, count(*)::int AS total
    FROM comments c WHERE ${scope} AND c.is_approved AND c.id NOT IN (SELECT id FROM hidden)
    GROUP BY ${column}
  `;
  return new Map(rows.map(({ target_id, total }) => [target_id, total]));
}

export async function getCommentPage(
  target: CommentTarget,
  cursor?: number
): Promise<CommentPage> {
  const where = visibleComments(target);
  const [roots, counts] = await Promise.all([
    prisma.comment.findMany({
      where: { ...where, parentId: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: THREADS_PER_PAGE + 1,
      select: { id: true },
    }),
    getCommentCounts(target.type, [target.id]),
  ]);

  const total = counts.get(target.id) ?? 0;
  if (!roots.length) return { comments: [], total, nextCursor: null };

  const page = roots.slice(0, THREADS_PER_PAGE);
  return {
    comments: await getThreads(target, page.map(({ id }) => id)),
    total,
    nextCursor: roots.length > page.length ? page[page.length - 1].id : null,
  };
}

function targetSql(target: CommentTarget) {
  return target.type === "article"
    ? Prisma.sql`c.article_id = ${target.id}`
    : Prisma.sql`c.memo_id = ${target.id}`;
}

async function getThreads(target: CommentTarget, roots: number[]) {
  if (!roots.length) return [];
  const targetFilter = targetSql(target);
  // Fetch whole threads, stopping at unapproved parents regardless of nesting depth.
  const ids = await prisma.$queryRaw<{ id: number }[]>`
    WITH RECURSIVE thread(id) AS (
      SELECT c.id FROM comments c
      WHERE c.id IN (${Prisma.join(roots)}) AND c.is_approved AND ${targetFilter}
      UNION ALL
      SELECT c.id FROM comments c JOIN thread t ON c.parent_id = t.id
      WHERE c.is_approved AND ${targetFilter}
    )
    SELECT id FROM thread
  `;
  const rows = await prisma.comment.findMany({
    where: { ...visibleComments(target), id: { in: ids.map(({ id }) => id) } },
    select: commentSelect,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return buildPublicCommentTree(rows);
}

export async function findThreadRoot(target: CommentTarget, commentId: number) {
  const filter = targetSql(target);
  const roots = await prisma.$queryRaw<{ id: number }[]>`
    WITH RECURSIVE ancestors(id, parent_id) AS (
      SELECT c.id, c.parent_id FROM comments c
      WHERE c.id = ${commentId} AND c.is_approved AND ${filter}
      UNION
      SELECT c.id, c.parent_id FROM comments c JOIN ancestors a ON c.id = a.parent_id
      WHERE c.is_approved AND ${filter}
    )
    SELECT id FROM ancestors WHERE parent_id IS NULL
  `;
  return roots[0]?.id ?? null;
}

export async function getCommentList(request: Request, target: CommentTarget) {
  const params = new URL(request.url).searchParams;
  if (params.has("thread")) {
    const id = Number(params.get("thread"));
    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
      return Response.json({ detail: "无效的评论编号" }, { status: 400 });
    }
    const root = await findThreadRoot(target, id);
    return Response.json(root ? await getThreads(target, [root]) : []);
  }
  if (params.has("cursor")) {
    const cursor = Number(params.get("cursor"));
    if (!Number.isInteger(cursor) || cursor < 0 || cursor > 2147483647) {
      return Response.json({ detail: "无效的评论游标" }, { status: 400 });
    }
    return Response.json(await getCommentPage(target, cursor));
  }

  // Keep the original array response for existing clients.
  const rows = await prisma.comment.findMany({
    where: visibleComments(target),
    select: commentSelect,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return Response.json(buildPublicCommentTree(rows));
}
