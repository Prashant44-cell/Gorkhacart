"use client";
import Image, { type ImageProps } from "next/image";
import { useState } from "react";
export function ProductImage({ src, alt, ...props }: ImageProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const safe = typeof src === "string" && (src.startsWith("/") && !src.startsWith("//") || src.startsWith("https://")) ? src : "";
  const fallback = !safe || failed === safe;
  return <Image {...props} src={fallback ? "/product-placeholder.svg" : safe} alt={fallback ? `${alt} — image unavailable` : alt}
    onError={() => setFailed(safe)} />;
}
