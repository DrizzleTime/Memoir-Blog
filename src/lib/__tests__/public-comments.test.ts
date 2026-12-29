import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPublicCommentTree, mapCommentResponse, mergeCommentThreads, type CommentRecordWithAuthor } from "@/lib/comments";

function comment(id: number, parentId: number | null = null): CommentRecordWithAuthor {
  return {
    id, parentId, isApproved: true, articleId: 1, memoId: null, content: "留言",
    guestName: "读者", guestWebsite: null, guestEmail: "reader@example.org",
    author: null, createdAt: new Date(0), updatedAt: new Date(0),
  };
}

test("public guest and author comments contain avatar URLs without raw email fields", () => {
  const guest = mapCommentResponse(comment(1));
  const member = mapCommentResponse({
    ...comment(2), guestEmail: null, guestName: null, articleId: null, memoId: 2,
    author: { id: 6, nickname: "读者", username: "reader", email: "Reader@example.org" },
  });
  assert.deepEqual(member.author, { nickname: "读者", username: "reader" });
  assert.equal(member.target_type, "memo");
  assert.equal(member.avatar_url, guest.avatar_url);
  assert.match(guest.avatar_url ?? "", /^https:\/\/cn\.cravatar\.com\/avatar\//);
  assert.doesNotMatch(JSON.stringify([guest, member]), /@example|email|updatedAt/i);
});

test("comments with equal timestamps are stable, nested replies stay with their visible parent", () => {
  const tree = buildPublicCommentTree([
    comment(1), comment(2), comment(3, 1), comment(4, 3), comment(5, 99),
  ]);
  assert.deepEqual(tree.map(({ id }) => id), [2, 1]);
  assert.equal(tree[1].replies[0].replies[0].id, 4);
  assert.ok(!JSON.stringify(tree).includes('"id":5'));
});

test("a notification loaded before its page stays in order and keeps local replies", () => {
  const current = buildPublicCommentTree([comment(4), comment(1), comment(5, 1)]);
  const next = buildPublicCommentTree([comment(3), comment(2), comment(1)]);
  const merged = mergeCommentThreads(current, next);
  assert.deepEqual(merged.map(({ id }) => id), [4, 3, 2, 1]);
  assert.equal(merged[3].replies[0].id, 5);
});
