import { parseMarkdownImageLine } from "@/lib/markdown-image";

export interface ContentBlock {
  type: "markdown" | "gallery";
  content: string;
  images?: { src: string; alt: string }[];
}

export function nextFence(line: string, fence?: string) {
  const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
  if (!marker) return fence;
  if (!fence) return marker;
  return marker.startsWith(fence) && line.trim() === marker ? undefined : fence;
}

function parseContentBlocks(content: string): ContentBlock[] {
  const lines = content.split("\n");
  const blocks: ContentBlock[] = [];

  let currentMarkdown: string[] = [];
  let currentImages: { src: string; alt: string; raw: string }[] = [];

  const flushMarkdown = () => {
    if (currentMarkdown.length === 0) return;
    const text = currentMarkdown.join("\n").trim();
    if (text) {
      blocks.push({ type: "markdown", content: text });
    }
    currentMarkdown = [];
  };

  const flushImages = () => {
    if (currentImages.length === 0) return;

    if (currentImages.length > 2) {
      blocks.push({
        type: "gallery",
        content: "",
        images: currentImages.map(({ src, alt }) => ({ src, alt })),
      });
    } else {
      for (const img of currentImages) {
        blocks.push({
          type: "markdown",
          content: img.raw,
        });
      }
    }

    currentImages = [];
  };

  let fence: string | undefined;
  for (const line of lines) {
    fence = nextFence(line, fence);
    const parsed = fence ? null : parseMarkdownImageLine(line);

    if (parsed) {
      flushMarkdown();
      currentImages.push({ alt: parsed.alt, src: parsed.src, raw: parsed.raw });
      continue;
    }

    if (line.trim() === "" && currentImages.length > 0) {
      currentMarkdown.push(line);
      continue;
    }

    flushImages();
    currentMarkdown.push(line);
  }

  flushImages();
  flushMarkdown();

  return blocks;
}

function mergeMarkdownBlocks(blocks: ContentBlock[]): ContentBlock[] {
  const merged: ContentBlock[] = [];

  for (const block of blocks) {
    if (
      block.type === "markdown" &&
      merged.length > 0 &&
      merged[merged.length - 1].type === "markdown"
    ) {
      merged[merged.length - 1].content += "\n\n" + block.content;
    } else {
      merged.push(block);
    }
  }

  return merged;
}

export function getMarkdownBlocks(content: string) {
  return mergeMarkdownBlocks(parseContentBlocks(content));
}
