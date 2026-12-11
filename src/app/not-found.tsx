import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "404",
  description: "页面未找到",
};

export default function NotFound() {
  return (
    <Container className="mx-auto max-w-2xl py-12 text-center sm:py-20">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent)]">
        Page Not Found
      </p>
      <h1 className="mt-4 font-serif text-6xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-7xl">
        404
      </h1>
      <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-[var(--text-secondary)]">
        你访问的页面不在这里，可能已被移动或链接已过期。
      </p>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center rounded-full bg-[var(--text-primary)] px-6 py-2.5 text-sm font-medium text-[var(--bg-page)] transition-opacity hover:opacity-90"
        >
          返回首页
        </Link>
        <Link
          href="/now"
          className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          查看动态
        </Link>
        <Link
          href="/search"
          className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          站内搜索
        </Link>
      </div>
    </Container>
  );
}
