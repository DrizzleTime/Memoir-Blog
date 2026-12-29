import assert from "node:assert/strict";
import { test } from "node:test";
import { archiveFilters, archiveParams, yearBounds } from "@/lib/archive";
import { getArticleHeadings } from "@/lib/article-outline";
import { getMarkdownBlocks } from "@/lib/markdown-blocks";
import { highlightCode } from "@/lib/highlight";
import { countWritingUnits } from "@/lib/writing";

test("archive links retain both filters and use Shanghai year boundaries", () => {
  const filters = archiveFilters("2025", "7");
  assert.equal(archiveParams(filters).toString(), "year=2025&category=7");
  assert.equal(archiveParams(archiveFilters("2025-02", "2foo")).size, 0);
  assert.equal(archiveParams(archiveFilters("9999", "2147483648")).size, 0);
  const range = yearBounds(2025);
  assert.equal(range.gte.toISOString(), "2024-12-31T16:00:00.000Z");
  assert.equal(range.lt.toISOString(), "2025-12-31T16:00:00.000Z");
});

test("section IDs are unique across galleries, ignore code and retain inline formatting text", () => {
  const markdown = [
    "# 标题", "## 章节 **一**", "### 使用 `Bun`",
    "![](a.jpg)", "![](b.jpg)", "![](c.jpg)",
    "## 章节 一", "~~~~", "## 这不是标题",
    "![](d.jpg)", "![](e.jpg)", "![](f.jpg)", "~~~~", "#### 小标题",
  ].join("\n");
  const blocks = getMarkdownBlocks(markdown);
  assert.deepEqual(blocks.map(({ type }) => type), ["markdown", "gallery", "markdown"]);
  const headings = getArticleHeadings(blocks);
  assert.deepEqual(headings.map(({ id }) => id), ["section-章节-一", "section-使用-bun", "section-章节-一-2"]);
  assert.deepEqual(headings.map(({ level }) => level), [2, 3, 2]);
  for (const heading of headings) {
    assert.equal(blocks[heading.blockIndex].content[heading.offset], "#");
  }
});

test("word counts skip media, links and code fences", () => {
  assert.equal(countWritingUnits("## 中文 Markdown [链接](https://example.org)"), 5);
  assert.equal(countWritingUnits("Hello世界 2026"), 4);
  assert.equal(countWritingUnits("Hello你好Bun\r\n~~~ts\r\n1 + 1\r\n~~~~\r\nEnd"), 5);
  assert.equal(countWritingUnits("开头\n~~~\n未关闭"), 2);
  assert.equal(countWritingUnits("![](photo.jpg)\n\n```ts\nlet year = 2025;\n```"), 0);
  assert.equal(countWritingUnits("繁體中文\n\n~~~\nEnglish text\n~~~\n\n星空"), 6);
});

test("syntax highlighting handles aliases and renders unknown languages as text", () => {
  assert.match(highlightCode("const ok = true", "ts"), /hljs-keyword/);
  assert.equal(highlightCode("<i> & </i>", "unknown"), "&lt;i&gt; &amp; &lt;/i&gt;");
});
