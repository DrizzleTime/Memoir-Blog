"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

let origin: { id: number; url: string } | null = null;

interface ListLinkProps {
  articleId: number;
  children: ReactNode;
  className: string;
  onNavigate?: () => void;
}

export function ArticleListLink({ articleId, children, className, onNavigate }: ListLinkProps) {
  return (
    <Link
      href={`/article/${articleId}`}
      onNavigate={() => {
        origin = { id: articleId, url: window.location.pathname + window.location.search };
        onNavigate?.();
      }}
      className={className}
    >
      {children}
    </Link>
  );
}

export function ArticleBackLink({ articleId }: { articleId: number }) {
  const router = useRouter();
  return (
    <Link
      href="/"
      onNavigate={(event) => {
        if (origin?.id === articleId && origin.url !== "/") {
          event.preventDefault();
          router.push(origin.url);
        }
        origin = null;
      }}
      className="text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)] sm:text-sm"
    >
      ← 返回列表
    </Link>
  );
}
