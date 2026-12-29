"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { RawImg } from "@/components/ui";
import type { TimelinePhoto } from "@/lib/photo-timeline";

const ImageLightbox = dynamic(() => import("./ImageLightbox"), { ssr: false });

export function PhotoTimeline({ photos }: { photos: TimelinePhoto[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const months = new Map<string, number[]>();
  photos.forEach((photo, index) => {
    const key = photo.date.slice(0, 7);
    const group = months.get(key) ?? [];
    group.push(index);
    months.set(key, group);
  });

  return (
    <div className="space-y-10">
      {Array.from(months, ([month, indices]) => (
        <section key={month} aria-label={month}>
          <h2 className="mb-4 border-b border-[var(--border)] pb-3 font-serif text-xl font-semibold">
            {month.slice(0, 4)} 年 {Number(month.slice(5))} 月
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
            {indices.map((index) => {
              const photo = photos[index];
              return (
                <li key={photo.id} id={`photo-${photo.id}`} className="min-w-0 scroll-mt-32 lg:scroll-mt-8">
                  <button
                    type="button"
                    className="memoir-image-link block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-xl bg-[var(--bg-subtle)]"
                    onClick={() => setSelected(index)}
                    aria-label={`放大查看 ${photo.alt}`}
                  >
                    <RawImg
                      src={photo.src}
                      alt={photo.alt}
                      sizes="(min-width: 1024px) 300px, (min-width: 640px) 30vw, 45vw"
                      loading="lazy"
                      className="size-full object-cover"
                      width={photo.width}
                      height={photo.height}
                    />
                  </button>
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1 text-xs text-[var(--text-muted)]">
                    <time dateTime={photo.date} className="tabular-nums">
                      {photo.date.slice(5, 10)} · {photo.fromExif ? "拍摄" : "上传"}
                    </time>
                    <Link href={`/albums/${photo.album.id}`} className="truncate hover:text-[var(--accent)]">
                      {photo.album.title}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {selected !== null && (
        <ImageLightbox
          images={photos}
          initialIndex={selected}
          isOpen
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
