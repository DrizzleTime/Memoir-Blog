import { cn } from "@/lib/cn";

interface LoadMoreProps {
  loading: boolean;
  failed: boolean;
  onClick: () => void;
  label?: string;
  className?: string;
}

export function LoadMore({
  loading, failed, onClick, label = "加载更多", className,
}: LoadMoreProps) {
  return (
    <div className={cn("mt-8 flex flex-col items-center gap-2", className)}>
      {failed && <p role="alert" className="text-sm text-[var(--text-muted)]">加载失败，请稍后重试。</p>}
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="glass-panel glass-panel-hover inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-55"
      >
        {loading ? "加载中…" : failed ? "重新加载" : label}
      </button>
    </div>
  );
}
