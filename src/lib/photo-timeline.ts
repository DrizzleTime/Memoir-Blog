import { cache } from "react";
import { getShanghaiDateParts, formatTimeHM } from "@/lib/date";
import { getPhotoInfoMap } from "@/lib/photo-info";
import { prisma } from "@/lib/prisma";

// Starting at the file means a photo featured in two albums is counted only once.
export const getTimelinePhotos = cache(async () => {
  const files = await prisma.uploadFile.findMany({
    where: { isMissing: false, albumImages: { some: { album: { isPublic: true } } } },
    select: {
      id: true,
      relativePath: true,
      originalName: true,
      createdAt: true,
      albumImages: {
        where: { album: { isPublic: true } },
        select: { album: { select: { id: true, title: true } } },
        orderBy: { id: "asc" },
        take: 1,
      },
    },
  });
  const sources = files.map((file) => `/uploads/${file.relativePath}`);
  const info = await getPhotoInfoMap(sources);

  return files.flatMap((file, index) => {
    const src = sources[index];
    const album = file.albumImages[0]?.album;
    if (!album || !/\.(?:gif|jpe?g|png|webp|avif|svg)$/i.test(src)) return [];
    const photo = info.get(src);
    const { year, monthDay } = getShanghaiDateParts(file.createdAt);
    const date = photo?.takenAt ?? `${year}-${monthDay}T${formatTimeHM(file.createdAt)}:00`;
    return [{
      id: file.id, src, alt: file.originalName || album.title,
      album, date, fromExif: !!photo?.takenAt,
      width: photo?.width, height: photo?.height,
    }];
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
});

export type TimelinePhoto = Awaited<ReturnType<typeof getTimelinePhotos>>[number];
