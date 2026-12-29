export function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${literal})`, "gi")).map((part, index) =>
    index % 2 === 0 ? part : (
      <mark key={index} className="rounded-sm bg-amber-200/70 text-inherit dark:bg-amber-400/30">
        {part}
      </mark>
    )
  );
}
