import type { Prisma } from "@/generated/prisma/client";
import { md5 } from "@/lib/md5";
import type { CommentResponse, CommentTarget, CommentTargetType } from "@/types";

export const commentSelect = {
  id: true,
  content: true,
  articleId: true,
  memoId: true,
  guestName: true,
  guestEmail: true,
  guestWebsite: true,
  parentId: true,
  isApproved: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, username: true, nickname: true, email: true } },
} satisfies Prisma.CommentSelect;

export type CommentRecordWithAuthor = Prisma.CommentGetPayload<{ select: typeof commentSelect }>;

export function getCommentTargetType(input: {
  articleId: number | null;
  memoId: number | null;
}): CommentTargetType {
  if (input.articleId) {
    return "article";
  }

  if (input.memoId) {
    return "memo";
  }

  throw new Error("评论缺少目标");
}

export function getCommentTarget(input: {
  articleId: number | null;
  memoId: number | null;
}): CommentTarget {
  const type = getCommentTargetType(input);

  return {
    type,
    id: type === "article" ? input.articleId as number : input.memoId as number,
  };
}

export function mapCommentResponse(
  comment: CommentRecordWithAuthor
): CommentResponse {
  const target = getCommentTarget(comment);
  const email = comment.author?.email || comment.guestEmail;

  return {
    id: comment.id,
    content: comment.content,
    article_id: comment.articleId,
    memo_id: comment.memoId,
    target_type: target.type,
    target_id: target.id,
    author: comment.author
      ? { username: comment.author.username, nickname: comment.author.nickname }
      : null,
    guest_name: comment.guestName,
    avatar_url: email
      ? `https://cn.cravatar.com/avatar/${md5(email.trim().toLowerCase())}?d=identicon&s=72`
      : null,
    guest_website: comment.guestWebsite,
    parent_id: comment.parentId,
    is_approved: comment.isApproved,
    created_at: comment.createdAt.toISOString(),
    replies: [],
  };
}

function newestThreadFirst(a: CommentResponse, b: CommentResponse) {
  return Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id;
}

// An older thread can arrive before its page when a reader follows a notification.
export function mergeCommentThreads(current: CommentResponse[], incoming: CommentResponse[]) {
  const threads = new Map(current.map((thread) => [thread.id, thread]));
  for (const thread of incoming) {
    // Keep replies submitted in this tab while a request was in flight.
    if (!threads.has(thread.id)) threads.set(thread.id, thread);
  }
  return Array.from(threads.values()).sort(newestThreadFirst);
}

export function buildPublicCommentTree(
  comments: CommentRecordWithAuthor[]
): CommentResponse[] {
  const commentMap = new Map<number, CommentResponse>();
  const rootComments: CommentResponse[] = [];

  for (const comment of comments) {
    const mapped = mapCommentResponse(comment);
    commentMap.set(comment.id, mapped);

    if (comment.parentId === null) {
      rootComments.push(mapped);
    }
  }

  for (const comment of comments) {
    if (!comment.parentId) {
      continue;
    }

    const parent = commentMap.get(comment.parentId);
    const current = commentMap.get(comment.id);

    if (!parent || !current) {
      continue;
    }

    parent.replies.push(current);
  }

  return rootComments.sort(newestThreadFirst);
}
