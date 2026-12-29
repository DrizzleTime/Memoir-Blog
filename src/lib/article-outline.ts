import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import type { ContentBlock } from "@/lib/markdown-blocks";

export interface ArticleHeading {
  id: string;
  title: string;
  level: 2 | 3;
  blockIndex: number;
  offset: number;
}

interface MarkdownNode {
  type: string;
  value?: string;
  children?: MarkdownNode[];
  alt?: string | null;
  depth?: number;
  position?: { start: { offset?: number } };
}

function textOf(node: MarkdownNode): string {
  if (node.type === "text" || node.type === "inlineCode") return node.value || "";
  if (node.type === "image") return node.alt || "";
  return node.children?.map(textOf).join("") || "";
}

export function getArticleHeadings(blocks: ContentBlock[]) {
  const processor = unified().use(remarkParse).use(remarkGfm);
  const headings: ArticleHeading[] = [];
  const ids = new Set<string>();
  function visit(node: MarkdownNode, blockIndex: number) {
    if (node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
      const title = textOf(node).trim();
      const offset = node.position?.start.offset;
      if (title && offset !== undefined) {
        const slug = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
        const base = `section-${slug || "heading"}`;
        let id = base;
        for (let i = 2; ids.has(id); i++) id = `${base}-${i}`;
        ids.add(id);
        headings.push({ id, title, level: node.depth, blockIndex, offset });
      }
    }
    node.children?.forEach((child) => visit(child, blockIndex));
  }
  blocks.forEach((block, index) => {
    if (block.type === "markdown") visit(processor.parse(block.content), index);
  });
  return headings;
}
