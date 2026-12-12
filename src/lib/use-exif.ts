"use client";

import { useState, useEffect } from "react";
import type { ExifData } from "@/lib/exif";

async function fetchExif(imageSrc: string, signal: AbortSignal): Promise<ExifData | null> {
  const url = new URL(imageSrc, window.location.href);
  const isUpload = url.origin === window.location.origin && url.pathname.startsWith("/uploads/");
  if (!isUpload && !url.pathname.toLowerCase().endsWith(".webp")) return null;
  if (isUpload) url.searchParams.set("exif", "1");

  const response = await fetch(url, {
    signal,
    redirect: "error",
    headers: isUpload ? { Accept: "application/json" } : undefined,
  });
  if (!response.ok) return null;
  const contentType = response.headers.get("content-type")?.split(";", 1)[0].trim();
  if (isUpload) {
    if (contentType === "application/json") return response.json();
    await response.body?.cancel();
    return null;
  }
  if (contentType !== "image/webp") {
    await response.body?.cancel();
    return null;
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const { formatExif, readExifTags } = await import("@/lib/exif");
  return formatExif(readExifTags(bytes));
}

export function useExif(imageSrc: string | null): {
  exifData: ExifData | null;
  loading: boolean;
} {
  const [result, setResult] = useState<{ src: string; data: ExifData | null }>();

  useEffect(() => {
    if (!imageSrc) return;
    const controller = new AbortController();

    fetchExif(imageSrc, controller.signal)
      .catch(() => null)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ src: imageSrc, data });
      });

    return () => controller.abort();
  }, [imageSrc]);

  return {
    exifData: result?.src === imageSrc ? result.data : null,
    loading: imageSrc !== null && result?.src !== imageSrc,
  };
}
