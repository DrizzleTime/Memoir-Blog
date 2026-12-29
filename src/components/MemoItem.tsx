"use client";

import Link from "next/link";
import { CopyLink } from "@/components/CopyLink";
import MarkdownView from "@/components/MarkdownView";
import CommentSection from "@/components/CommentSection";
import { formatTimeHM } from "@/lib/date";

interface Memo {
  id: number;
  content: string;
  createdAt: Date | string;
  commentCount: number;
}

interface MemoItemProps {
  memo: Memo;
  isLastInDay?: boolean;
}

export default function MemoItem({ memo, isLastInDay = false }: MemoItemProps) {
  return (
    <article id={`memo-${memo.id}`} className="group relative flex gap-3.5 sm:gap-4">
      {/* Timeline icon & vertical connector */}
      <div className="relative flex w-7 shrink-0 flex-col items-center pt-1.5">
        <span className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-page)] text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent)]">
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        </span>
        {!isLastInDay ? (
          <span
            aria-hidden="true"
            className="mt-1 w-px flex-1 bg-[var(--border)]"
          />
        ) : null}
      </div>

      {/* Chat-bubble style content */}
      <div className={isLastInDay ? "min-w-0 flex-1 pb-2" : "min-w-0 flex-1 pb-6"}>
        <div className="inline-block max-w-full rounded-2xl rounded-tl-md border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 transition-colors group-hover:border-[var(--border-strong)]">
          <MarkdownView
            content={memo.content}
            variant="memo"
            className="[&>p:first-child]:mt-0 [&>p:last-child]:mb-0"
          />
        </div>

        <div className="mt-1.5 flex flex-wrap items-start gap-x-3 gap-y-1 pl-1">
          <Link
            href={`/now/${memo.id}`}
            className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] leading-5 hover:text-[var(--accent)]"
            title="查看动态详情"
          >
            <time dateTime={new Date(memo.createdAt).toISOString()}>{formatTimeHM(memo.createdAt)}</time>
          </Link>
          <CopyLink href={`/now/${memo.id}`} />
          <div className="min-w-0 flex-1">
            <CommentSection
              target={{ type: "memo", id: memo.id }}
              initialCount={memo.commentCount}
              collapsible
            />
          </div>
        </div>
      </div>
    </article>
  );
}
