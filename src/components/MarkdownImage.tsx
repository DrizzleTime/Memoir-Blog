"use client";

import { useState } from "react";
import type { ImgHTMLAttributes } from "react";
import dynamic from "next/dynamic";
import { RawImg } from "@/components/ui";
import { cn } from "@/lib/cn";

const ImageLightbox = dynamic(() => import("./ImageLightbox"), { ssr: false });

interface MarkdownImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> {
  src: string;
  alt: string;
}

export default function MarkdownImage({
  src,
  alt,
  className,
  onClick,
  ...props
}: MarkdownImageProps) {
  const normalizedSrc = src.trim();
  const [isOpen, setIsOpen] = useState(false);

  if (!normalizedSrc) {
    return null;
  }

  return (
    <>
      <RawImg
        src={normalizedSrc}
        sizes="(min-width: 1024px) 760px, 95vw"
        alt={alt}
        {...props}
        className={cn("cursor-pointer", className)}
        onClick={(event) => {
          onClick?.(event);
          setIsOpen(true);
        }}
      />
      {isOpen ? (
        <ImageLightbox
          images={[{ src: normalizedSrc, alt }]}
          initialIndex={0}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
        />
      ) : null}
    </>
  );
}
