"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

interface CustomScrollAreaProps {
  children: ReactNode;
  className?: string;
}

const MIN_THUMB_HEIGHT = 36;
const TRACK_PADDING = 8;

export function CustomScrollArea({ children, className }: CustomScrollAreaProps) {
  const pathname = usePathname();
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const metricsRef = useRef({ thumbHeight: 0, thumbTop: 0, hasOverflow: false });
  const scrollingRef = useRef(false);
  const dragStateRef = useRef<{
    startY: number;
    startScrollTop: number;
    maxScrollTop: number;
    maxThumbTop: number;
  } | null>(null);

  const [hasOverflow, setHasOverflow] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isHoveringTrack, setIsHoveringTrack] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const applyMetricsNow = useCallback(() => {
    rafRef.current = null;
    const el = scrollRef.current;
    if (!el) return;

    const { scrollHeight, clientHeight, scrollTop } = el;
    const overflow = scrollHeight - clientHeight > 1;

    if (overflow !== metricsRef.current.hasOverflow) {
      metricsRef.current.hasOverflow = overflow;
      setHasOverflow(overflow);
    }

    if (!overflow) {
      metricsRef.current.thumbHeight = 0;
      metricsRef.current.thumbTop = 0;
      return;
    }

    const trackHeight = Math.max(clientHeight - TRACK_PADDING * 2, 1);
    const ratio = clientHeight / scrollHeight;
    const nextHeight = Math.max(Math.round(trackHeight * ratio), MIN_THUMB_HEIGHT);
    const maxThumbTop = Math.max(trackHeight - nextHeight, 0);
    const maxScrollTop = Math.max(scrollHeight - clientHeight, 1);
    const nextTop = Math.round((scrollTop / maxScrollTop) * maxThumbTop);

    metricsRef.current.thumbHeight = nextHeight;
    metricsRef.current.thumbTop = nextTop;

    const thumb = thumbRef.current;
    if (thumb) {
      thumb.style.height = `${nextHeight}px`;
      thumb.style.transform = `translate3d(0, ${nextTop}px, 0)`;
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(applyMetricsNow);
  }, [applyMetricsNow]);

  // Reset scroll to top on route change
  useEffect(() => {
    const el = scrollRef.current;
    if (el && !window.location.hash) {
      el.scrollTop = 0;
    }
    scheduleSync();
  }, [pathname, scheduleSync]);

  // Ensure thumb style is synced when hasOverflow flips to true
  useEffect(() => {
    if (hasOverflow) {
      scheduleSync();
    }
  }, [hasOverflow, scheduleSync]);

  // Observe container & content size changes
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    scheduleSync();

    const resizeObserver = new ResizeObserver(scheduleSync);
    resizeObserver.observe(el);

    if (el.firstElementChild) {
      resizeObserver.observe(el.firstElementChild);
    }

    window.addEventListener("resize", scheduleSync, { passive: true });

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleSync);
    };
  }, [scheduleSync]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const handleScroll = useCallback(() => {
    scheduleSync();
    if (!scrollingRef.current) {
      scrollingRef.current = true;
      setIsScrolling(true);
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      scrollingRef.current = false;
      setIsScrolling(false);
    }, 900);
  }, [scheduleSync]);

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const el = scrollRef.current;
    if (!el) return;

    const trackHeight = Math.max(el.clientHeight - TRACK_PADDING * 2, 1);
    const maxThumbTop = Math.max(trackHeight - metricsRef.current.thumbHeight, 1);
    const maxScrollTop = Math.max(el.scrollHeight - el.clientHeight, 1);

    dragStateRef.current = {
      startY: e.clientY,
      startScrollTop: el.scrollTop,
      maxScrollTop,
      maxThumbTop,
    };
    setIsDragging(true);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const state = dragStateRef.current;
      const target = scrollRef.current;
      if (!state || !target) return;

      const deltaY = moveEvent.clientY - state.startY;
      const scrollDelta = (deltaY / state.maxThumbTop) * state.maxScrollTop;
      target.scrollTop = state.startScrollTop + scrollDelta;
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
      setIsDragging(false);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== trackRef.current) return;
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const rect = track.getBoundingClientRect();
    const clickY = e.clientY - rect.top;
    const currentThumbHeight = metricsRef.current.thumbHeight;
    const targetThumbTop = Math.min(
      Math.max(clickY - currentThumbHeight / 2, 0),
      Math.max(rect.height - currentThumbHeight, 0)
    );
    const maxThumbTop = Math.max(rect.height - currentThumbHeight, 1);
    const maxScrollTop = Math.max(el.scrollHeight - el.clientHeight, 0);

    el.scrollTo({
      top: (targetThumbTop / maxThumbTop) * maxScrollTop,
      behavior: "smooth",
    });
  };

  const visible = hasOverflow && (isScrolling || isHoveringTrack || isDragging);

  return (
    <div className={cn("relative flex min-w-0 flex-1 flex-col lg:h-screen", className)}>
      <div
        ref={scrollRef}
        data-page-scroll=""
        onScroll={handleScroll}
        className="memoir-scroll-hide flex min-h-0 min-w-0 flex-1 flex-col lg:overflow-y-auto"
      >
        {children}
      </div>

      {/* Desktop Overlay Custom Scrollbar */}
      {hasOverflow ? (
        <div
          ref={trackRef}
          onMouseEnter={() => setIsHoveringTrack(true)}
          onMouseLeave={() => setIsHoveringTrack(false)}
          onClick={handleTrackClick}
          aria-hidden="true"
          className="pointer-events-auto hidden lg:block fixed right-1.5 top-2 bottom-2 z-30 w-2.5 select-none"
        >
          <div
            ref={thumbRef}
            onPointerDown={handleThumbPointerDown}
            className={cn(
              "mx-auto rounded-full will-change-transform transition-[opacity,width,background-color] duration-200 cursor-grab active:cursor-grabbing",
              isDragging || isHoveringTrack
                ? "w-2 bg-[var(--text-muted)] opacity-75"
                : visible
                  ? "w-1.5 bg-[var(--text-muted)] opacity-45"
                  : "w-1.5 bg-[var(--text-muted)] opacity-0"
            )}
          />
        </div>
      ) : null}
    </div>
  );
}
