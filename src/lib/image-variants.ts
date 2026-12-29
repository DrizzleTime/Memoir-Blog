import { randomUUID } from "node:crypto";
import { rename, stat, unlink } from "node:fs/promises";
import sharp from "sharp";
import { IMAGE_WIDTHS, type ImageWidth } from "@/lib/image-sizes";
import { WEBP_SUFFIX, getWebpPath, isConvertibleImage, isMemoirWebp } from "@/lib/webp";

function variantPath(original: string, width: ImageWidth) {
  // The existing media sync and cleanup tools recognize this suffix.
  return `${original}-${width}${WEBP_SUFFIX}`;
}

const generating = new Map<string, Promise<string | null>>();

async function resize(original: string, target: string, width: ImageWidth) {
  const temp = `${target}.${randomUUID()}.tmp`;
  try {
    const image = sharp(original);
    const metadata = await image.metadata();
    if ((metadata.pages ?? 1) > 1) return null;
    await image.rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(temp);
    await rename(temp, target);
    return target;
  } catch {
    await unlink(temp).catch(() => {});
    return null;
  }
}

export async function getImageVariant(original: string, width: ImageWidth) {
  if (!/\.(?:jpe?g|png|webp)$/i.test(original) || isMemoirWebp(original)) return null;
  const target = variantPath(original, width);
  const [source, cached] = await Promise.all([
    stat(original).catch(() => null),
    stat(target).catch(() => null),
  ]);
  if (!source?.isFile()) return null;
  if (cached?.isFile() && cached.mtimeMs >= source.mtimeMs) return target;
  const pending = generating.get(target);
  if (pending) return pending;
  const task = resize(original, target, width).finally(() => generating.delete(target));
  generating.set(target, task);
  return task;
}

export async function removeImageVariants(original: string) {
  if (!/\.(?:jpe?g|png|gif|webp)$/i.test(original) || isMemoirWebp(original)) return;
  const paths = IMAGE_WIDTHS.map((width) => variantPath(original, width));
  if (isConvertibleImage(original)) paths.push(getWebpPath(original));
  await Promise.all(paths.map(async (target) => {
    await generating.get(target);
    await unlink(target).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }));
}
