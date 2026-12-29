import { NextRequest, NextResponse } from "next/server";
import {
  CONVERTIBLE_EXTENSIONS,
  WEBP_SUFFIX,
  getWebpPath,
  isConvertibleImage,
  isMemoirWebp,
  readImageExif,
} from "@/lib/webp";
import { getImageVariant } from "@/lib/image-variants";
import { parseImageWidth } from "@/lib/image-sizes";
import fs from "fs";
import path from "path";
import { Readable } from "stream";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
};

function findOriginalPath(webpPath: string) {
  const basePath = webpPath.slice(0, -WEBP_SUFFIX.length);
  return CONVERTIBLE_EXTENSIONS.map((ext) => `${basePath}${ext}`).find(
    (candidate) => fs.statSync(candidate, { throwIfNoEntry: false })?.isFile()
  );
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathSegments } = await params;
  const uploadsDir = path.resolve(process.cwd(), "data", "uploads");
  let resolvedPath = path.resolve(uploadsDir, ...pathSegments);
  const relativeToUploads = path.relative(uploadsDir, resolvedPath);
  if (relativeToUploads.startsWith("..") || path.isAbsolute(relativeToUploads)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (request.nextUrl.searchParams.get("exif") === "1") {
    const webpPath = isConvertibleImage(resolvedPath)
      ? getWebpPath(resolvedPath)
      : resolvedPath;
    const exif = await readImageExif(webpPath)
      ?? (webpPath !== resolvedPath ? await readImageExif(resolvedPath) : null);

    return NextResponse.json(exif, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const width = parseImageWidth(request.nextUrl.searchParams.get("w"));
  if (width) {
    resolvedPath = await getImageVariant(resolvedPath, width) ?? resolvedPath;
  }

  // 如果请求的是图片文件（非 memoir.webp），检查是否有 WebP 版本
  // 并且客户端支持 WebP 格式，则优先返回 WebP 版本
  const acceptHeader = request.headers.get("accept") || "";
  const supportsWebp = acceptHeader.includes("image/webp");

  if (
    supportsWebp &&
    isConvertibleImage(resolvedPath) &&
    !isMemoirWebp(resolvedPath)
  ) {
    const webpPath = getWebpPath(resolvedPath);
    if (fs.existsSync(webpPath)) {
      resolvedPath = webpPath;
    }
  }

  if (!fs.existsSync(resolvedPath)) {
    if (isMemoirWebp(resolvedPath)) {
      const originalPath = findOriginalPath(resolvedPath);
      if (originalPath) {
        const redirectPath = path.relative(uploadsDir, originalPath)
          .split(path.sep).map(encodeURIComponent).join("/");
        return new NextResponse(null, {
          status: 302,
          headers: {
            Location: `/uploads/${redirectPath}`,
            "Cache-Control": "no-store",
          },
        });
      }
    }

    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const stat = fs.statSync(resolvedPath);
  if (!stat.isFile()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const file = Readable.toWeb(fs.createReadStream(resolvedPath)) as ReadableStream;
  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  return new NextResponse(file, {
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(stat.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      // 告诉 CDN/代理根据 Accept 头缓存不同版本
      "Vary": "Accept",
    },
  });
}
