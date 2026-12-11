"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const STORAGE_KEY = "memoir-theme";

type ThemeMode = "light" | "dark";

function readEffectiveTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "dark" || stored === "light") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyStoredSiteTheme() {
  if (typeof window === "undefined") return;
  const theme = readEffectiveTheme();
  document.documentElement.classList.toggle("dark", theme === "dark");
}

function SunIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

interface ThemeToggleProps {
  variant?: "icon" | "pill";
  className?: string;
}

export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => {
      setTheme(
        document.documentElement.classList.contains("dark") ? "dark" : "light"
      );
      setMounted(true);
    };

    sync();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (!window.localStorage.getItem(STORAGE_KEY)) {
        const next: ThemeMode = e.matches ? "dark" : "light";
        document.documentElement.classList.toggle("dark", next === "dark");
        setTheme(next);
      }
    };

    media.addEventListener("change", handleMediaChange);
    return () => media.removeEventListener("change", handleMediaChange);
  }, []);

  const setMode = (next: ThemeMode) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    window.localStorage.setItem(STORAGE_KEY, next);
    setTheme(next);
  };

  const toggle = () => {
    setMode(theme === "dark" ? "light" : "dark");
  };

  if (variant === "pill") {
    const isDark = mounted && theme === "dark";
    return (
      <div
        role="group"
        aria-label="主题切换"
        className={cn(
          "inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5",
          className
        )}
      >
        <button
          type="button"
          onClick={() => setMode("light")}
          aria-pressed={!isDark}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-all",
            !isDark
              ? "bg-[var(--bg-surface-solid)] font-medium text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <SunIcon />
          <span>浅色</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("dark")}
          aria-pressed={isDark}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-all",
            isDark
              ? "bg-[var(--bg-surface-solid)] font-medium text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <MoonIcon />
          <span>深色</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mounted && theme === "dark" ? "切换到浅色模式" : "切换到深色模式"}
      title={mounted && theme === "dark" ? "切换到浅色模式" : "切换到深色模式"}
      className={cn(
        "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        className
      )}
    >
      {mounted && theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
