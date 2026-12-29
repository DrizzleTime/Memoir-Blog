"use client";

import { useEffect, useRef, useState } from "react";

const languageNames: Record<string, string> = {
  typescript: "TypeScript", ts: "TypeScript", javascript: "JavaScript", js: "JavaScript",
  cpp: "C++", cs: "C#", csharp: "C#", jsx: "JSX", tsx: "TSX", html: "HTML", css: "CSS",
  xml: "XML", json: "JSON", sql: "SQL", yaml: "YAML", yml: "YAML", http: "HTTP", toml: "TOML",
};

function getLanguageLabel(language?: string) {
  if (!language) return "Text";
  const normalized = language.toLowerCase();
  if (normalized === "sh" || normalized === "shell" || normalized === "zsh") {
    return "Bash";
  }
  if (Object.hasOwn(languageNames, normalized)) return languageNames[normalized];
  return normalized[0].toUpperCase() + normalized.slice(1);
}

type CodeBlockProps = {
  language?: string;
} & ({ code: string; html?: never } | { html: string; code?: never });

export default function CodeBlock({ code, html, language }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const element = useRef<HTMLElement>(null);
  const [preview, setPreview] = useState<{ code: string; language: string; html: string }>();

  // Articles supply ready-to-render markup. Only interactive previews load the grammar bundle.
  useEffect(() => {
    if (code === undefined || !language) return;
    let active = true;
    import("@/lib/highlight").then(({ highlightCode }) => {
      if (active) setPreview({ code, language, html: highlightCode(code, language) });
    }).catch(() => {});
    return () => { active = false; };
  }, [code, language]);

  const highlighted = html ?? (preview && preview.code === code && preview.language === language
    ? preview.html
    : undefined);
  const languageLabel = getLanguageLabel(language);

  return (
    <div className="not-prose my-7">
      <div className="group overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs font-medium tracking-wide text-[var(--text-secondary)]">
              {languageLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
            <button type="button" aria-pressed={wrap} onClick={() => setWrap(!wrap)} className="cursor-pointer hover:text-[var(--accent)]">
              {wrap ? "取消换行" : "换行"}
            </button>
            <button type="button" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} className="cursor-pointer hover:text-[var(--accent)]">
              {collapsed ? "展开" : "折叠"}
            </button>
            {copied ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)]">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
                已复制
              </span>
            ) : null}
            <button
              type="button"
              className="inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              aria-label="复制代码"
              title="复制"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(element.current?.textContent ?? "");
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                } catch {
                  setCopied(false);
                }
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </svg>
            </button>
          </div>
        </div>

        <pre hidden={collapsed} className="m-0 overflow-x-auto bg-[var(--bg-surface-solid)] p-4 font-mono text-[13px] leading-relaxed text-[var(--text-primary)]">
          <code
            className={`hljs${language ? ` language-${language}` : ""}`}
            ref={element}
            style={{ background: "transparent", whiteSpace: wrap ? "pre-wrap" : "pre", overflowWrap: "anywhere" }}
            {...(highlighted === undefined
              ? { children: code }
              : { dangerouslySetInnerHTML: { __html: highlighted } })}
          />
        </pre>
      </div>
    </div>
  );
}
