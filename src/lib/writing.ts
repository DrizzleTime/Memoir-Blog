import { nextFence } from "@/lib/markdown-blocks";
import { stripMarkdownImages } from "@/lib/markdown-image";

// Count CJK characters individually and other words as units. Ignore code fences,
// image destinations and formatting so long URLs don't inflate the reading time.
export function countWritingUnits(markdown: string) {
  let fence: string | undefined;
  let count = 0;
  for (const line of markdown.split("\n")) {
    const previous = fence;
    fence = nextFence(line, fence);
    if (previous || fence) continue;
    const words = stripMarkdownImages(line)
      .replace(/\[([^\]]*)\]\([^)]+\)/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu, () => {
        count++;
        return " ";
      });
    count += words.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  }
  return count;
}
