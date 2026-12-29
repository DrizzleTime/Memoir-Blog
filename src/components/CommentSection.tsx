"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CommentItem from "./CommentItem";
import CommentForm from "./CommentForm";
import { SectionTitle, MutedText, Button } from "@/components/ui";
import { LoadMore } from "@/components/ui/LoadMore";
import { mergeCommentThreads } from "@/lib/comments";
import type { CommentPage, CommentResponse, CommentTarget } from "@/types";

interface CommentSectionProps {
  target: CommentTarget;
  initialPage?: CommentPage;
  initialCount?: number;
  collapsible?: boolean;
}

function insertComment(list: CommentResponse[], comment: CommentResponse): CommentResponse[] {
  if (comment.parent_id === null) return [comment, ...list];

  for (const item of list) {
    const replies = item.id === comment.parent_id
      ? [...item.replies, comment]
      : insertComment(item.replies, comment);

    if (replies !== item.replies) {
      return list.map((entry) => entry === item ? { ...item, replies } : entry);
    }
  }
  return list;
}

export default function CommentSection({
  target,
  initialPage,
  initialCount = 0,
  collapsible = false,
}: CommentSectionProps) {
  const [page, setPage] = useState(initialPage);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(!collapsible);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const apiPath = `/api/comments/${target.type}/${target.id}`;
  const located = useRef("");
  const retry = useRef("");
  const loadComments = useCallback(async (params: string) => {
    setIsLoading(true);
    setFailed(false);
    try {
      const res = await fetch(`${apiPath}?${params}`);
      if (!res.ok) throw new Error(res.statusText);
      if (params.startsWith("thread=")) {
        const thread: CommentResponse[] = await res.json();
        setPage((previous) => previous && ({
          ...previous,
          comments: mergeCommentThreads(previous.comments, thread),
        }));
      } else {
        const data: CommentPage = await res.json();
        setPage((previous) => {
          if (!previous) return data;
          return { ...data, comments: mergeCommentThreads(previous.comments, data.comments) };
        });
      }
    } catch {
      retry.current = params;
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [apiPath]);

  // A notification may point to a reply outside the first page. Fetch only that thread.
  const hasMore = !!page?.nextCursor;
  useEffect(() => {
    if (collapsible || isLoading || failed) return;
    const locate = () => {
      const hash = window.location.hash.slice(1);
      if (located.current === hash) return;
      const match = /^comment-(\d+)$/.exec(hash);
      if (!match) {
        located.current = "";
        return;
      }
      const anchor = document.getElementById(hash);
      if (anchor) {
        located.current = hash;
        anchor.scrollIntoView({ block: "center" });
      } else if (hasMore && located.current !== `pending:${hash}`) {
        located.current = `pending:${hash}`;
        void loadComments(`thread=${match[1]}`);
      }
    };
    const frame = requestAnimationFrame(locate);
    window.addEventListener("hashchange", locate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", locate);
    };
  }, [collapsible, hasMore, page, failed, isLoading, loadComments]);

  const handleSuccess = useCallback((comment: CommentResponse) => {
    if (comment.is_approved) {
      setPage((current) => current && ({
        ...current,
        comments: insertComment(current.comments, comment),
        total: current.total + 1,
      }));
    }
    if (comment.parent_id !== null) {
      setReplyTo((current) => current === comment.parent_id ? null : current);
    }
    setIsExpanded(true);
  }, []);

  const total = page?.total ?? initialCount;
  return (
    <section>
      {collapsible ? (
        <Button
          onClick={() => {
            if (!isExpanded && !page) void loadComments("cursor=0");
            setIsExpanded(!isExpanded);
            setReplyTo(null);
          }}
          variant="link"
          type="button"
          aria-expanded={isExpanded}
          disabled={isLoading}
          className="text-xs leading-5"
        >
          {isLoading && !page ? "加载评论中…" : `${isExpanded ? "收起评论" : "评论"} (${total})`}
        </Button>
      ) : (
        <SectionTitle>评论 ({total})</SectionTitle>
      )}

      {isExpanded && (
        <div className={collapsible ? "mt-4 border-l-2 border-[var(--border)] pl-4" : ""}>
          {page && (
            <>
              <CommentForm target={target} parentId={null} onSuccess={handleSuccess} />
              <div className="mt-8 space-y-4">
                {page.comments.length === 0 ? (
                  <MutedText className="py-4 text-sm text-[var(--text-muted)]">
                    暂无评论，来留下第一条想法吧。
                  </MutedText>
                ) : page.comments.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    target={target}
                    replyingTo={replyTo}
                    onReply={setReplyTo}
                    onReplySuccess={handleSuccess}
                  />
                ))}
              </div>
            </>
          )}
          {(failed || page?.nextCursor) && (
            <LoadMore
              label="加载更多评论"
              loading={isLoading}
              failed={failed}
              onClick={() => loadComments(failed ? retry.current : `cursor=${page?.nextCursor ?? 0}`)}
            />
          )}
        </div>
      )}
    </section>
  );
}
