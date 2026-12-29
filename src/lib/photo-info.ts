import path from "node:path";
import sharp from "sharp";
import { formatExif, readExifTags } from "@/lib/exif";

export type PhotoInfo = {
  width: number;
  height: number;
  takenAt: string | null;
};

// EXIF normally stores the camera's local wall clock, without a UTC offset.
export function parsePhotoDate(value?: string) {
  const match = value?.match(/^(\d{4})[-:](\d{2})[-:](\d{2})[ T](\d{2}:\d{2}:\d{2})/);
  if (!match || match[1] === "0000") return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}`;
  const date = new Date(iso + "Z");
  return Number.isFinite(+date) && date.toISOString().startsWith(iso) ? iso : null;
}

async function inspectPhoto(src: string): Promise<PhotoInfo | null> {
  try {
    const root = path.resolve(process.cwd(), "data", "uploads");
    const relative = decodeURIComponent(src.split(/[?#]/, 1)[0].slice("/uploads/".length));
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) return null;
    const { exif, width, height, orientation } = await sharp(file).metadata();
    const swap = orientation != null && orientation >= 5 && orientation <= 8;
    let takenAt = null;
    if (exif) {
      try {
        takenAt = parsePhotoDate(formatExif(readExifTags(exif))?.dateTimeOriginal);
      } catch {
        // A malformed EXIF block should not discard valid image dimensions.
      }
    }
    return { width: swap ? height : width, height: swap ? width : height, takenAt };
  } catch {
    return null;
  }
}

const metadata = new Map<string, { expires: number; value: ReturnType<typeof inspectPhoto> }>();

function getInfo(src: string) {
  const entry = metadata.get(src);
  if (entry && entry.expires > Date.now()) return entry.value;
  if (metadata.size >= 4096) metadata.delete(metadata.keys().next().value!);
  const value = inspectPhoto(src);
  metadata.set(src, { expires: Date.now() + 3600_000, value });
  return value;
}

export async function getPhotoInfoMap(sources: string[]) {
  const unique = [...new Set(sources.filter((src) => src.startsWith("/uploads/")))];
  const result = new Map<string, PhotoInfo>();
  // Avoid opening an entire photo library at once on a cold start.
  for (let i = 0; i < unique.length; i += 8) {
    await Promise.all(unique.slice(i, i + 8).map(async (src) => {
      const info = await getInfo(src);
      if (info) result.set(src, info);
    }));
  }
  return result;
}
