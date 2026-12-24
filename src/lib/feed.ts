import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkHtmlRender from "@/lib/remark-html-render";

function toAbsoluteUrl(url: string, baseUrl: string): string {
  try {
    return new URL(url, `${baseUrl}/`).toString();
  } catch {
    return url;
  }
}

function rehypeAbsoluteUrls({ baseUrl }: { baseUrl: string }) {
  return (tree: unknown) => {
    traverseHast(tree, baseUrl);
  };
}

function traverseHast(node: unknown, baseUrl: string) {
  if (!node || typeof node !== "object") return;

  const maybeNode = node as {
    type?: unknown;
    children?: unknown[];
    properties?: Record<string, unknown>;
  };

  if (maybeNode.type === "element" && maybeNode.properties) {
    rewriteUrlProperties(maybeNode.properties, baseUrl);
  }

  if (!Array.isArray(maybeNode.children)) return;

  for (const child of maybeNode.children) {
    traverseHast(child, baseUrl);
  }
}

function rewriteUrlProperties(
  properties: Record<string, unknown>,
  baseUrl: string
) {
  const urlKeys = ["href", "src", "poster"];
  for (const key of urlKeys) {
    const value = properties[key];
    if (typeof value === "string") {
      properties[key] = toAbsoluteUrl(value, baseUrl);
    }
  }

  const srcSetValue = properties.srcSet ?? properties.srcset;
  if (typeof srcSetValue === "string") {
    const items = srcSetValue
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [url, ...rest] = item.split(/\s+/);
        if (!url) return "";
        const abs = toAbsoluteUrl(url, baseUrl);
        return rest.length > 0 ? `${abs} ${rest.join(" ")}` : abs;
      })
      .filter(Boolean);
    properties.srcSet = items.join(", ");
    delete properties.srcset;
  }
}

export function renderMarkdownToHtml(markdown: string, baseUrl: string): string {
  const result = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkHtmlRender)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeAbsoluteUrls, { baseUrl })
    .use(rehypeStringify, { allowDangerousHtml: true })
    .processSync(markdown);

  return String(result);
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function getFeedContentType(request: Request): string {
  const accept = request.headers.get("accept") ?? "";

  if (
    accept.includes("application/atom+xml") &&
    !accept.includes("text/html")
  ) {
    return "application/atom+xml; charset=utf-8";
  }

  return "text/xml; charset=utf-8";
}
