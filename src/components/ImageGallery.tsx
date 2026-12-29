"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { RawImg } from "@/components/ui";

const ImageLightbox = dynamic(() => import("./ImageLightbox"), { ssr: false });

interface ImageGalleryProps {
  images: { src: string; alt: string; width?: number; height?: number }[];
}

export default function ImageGallery({ images }: ImageGalleryProps) {
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  if (images.length === 0) return null;
  const currentIndex = Math.min(index, images.length - 1);
  const image = images[currentIndex];
  const goToPrev = () => setIndex((currentIndex - 1 + images.length) % images.length);
  const goToNext = () => setIndex((currentIndex + 1) % images.length);

  return (
    <div
      className="image-gallery my-6"
      onKeyDown={(event) => {
        if (lightboxOpen) return;
        if (event.key === "ArrowLeft") goToPrev();
        if (event.key === "ArrowRight") goToNext();
      }}
    >
      <div className="relative overflow-hidden rounded-lg">
        <button
          type="button"
          aria-label={`放大查看第 ${currentIndex + 1} 张图片`}
          className="block w-full cursor-zoom-in"
          onClick={() => setLightboxOpen(true)}
        >
          <RawImg
            src={image.src}
            width={image.width}
            height={image.height}
            sizes="(min-width: 1024px) 760px, 95vw"
            alt={image.alt}
            className="m-0! w-full max-h-[70vh] object-cover rounded-lg"
            loading="lazy"
          />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrev}
              className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-black/30 hover:bg-black/50 text-white rounded-full transition-colors backdrop-blur-sm"
              aria-label="上一张"
            >
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={goToNext}
              className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-black/30 hover:bg-black/50 text-white rounded-full transition-colors backdrop-blur-sm"
              aria-label="下一张"
            >
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </>
        )}

        {images.length > 1 && (
          <div className="absolute top-3 right-3 px-2.5 py-1 bg-black/40 text-white text-sm rounded-full backdrop-blur-sm font-mono">
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="pt-2 flex justify-center-safe gap-1.5 sm:gap-2 overflow-x-auto pb-2 px-1 scrollbar-thin">
          {images.map((image, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={currentIndex === index}
              onClick={() => setIndex(index)}
              className={`flex-shrink-0 w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden transition-all duration-200 ${
                index === currentIndex
                  ? "ring-2 ring-[var(--accent)] ring-offset-1 sm:ring-offset-2 opacity-100 scale-105"
                  : "opacity-60 hover:opacity-100"
              }`}
              aria-label={`查看第 ${index + 1} 张图片`}
            >
              <RawImg
                src={image.src}
                sizes="64px"
                alt={image.alt}
                className="m-0! w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen ? (
        <ImageLightbox
          images={images}
          initialIndex={currentIndex}
          isOpen={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
    </div>
  );
}
