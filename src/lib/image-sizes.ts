export const IMAGE_WIDTHS = [400, 800, 1200] as const;
export type ImageWidth = (typeof IMAGE_WIDTHS)[number];

export function parseImageWidth(value: string | null) {
  return IMAGE_WIDTHS.find((width) => value === String(width));
}

export function imageSrcSet(src: string) {
  if (!src.startsWith("/uploads/")) return undefined;
  const [pathname, search] = src.split("#", 1)[0].split("?", 2);
  if (!/\.(?:jpe?g|png|webp)$/i.test(pathname) || pathname.endsWith("-memoir.webp")) {
    return undefined;
  }

  const params = new URLSearchParams(search);
  if (params.has("w") || params.has("exif")) return undefined;
  const encoded = pathname.replaceAll(" ", "%20").replaceAll(",", "%2C");
  return IMAGE_WIDTHS.map((width) => {
    params.set("w", String(width));
    return `${encoded}?${params} ${width}w`;
  }).join(", ");
}
