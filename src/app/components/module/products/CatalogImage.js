"use client";

import { useState } from "react";
import Image from "next/image";
import { BLUE_NAIL_LOGO, imageUrl } from "./productImage";

export default function CatalogImage({ src, alt = "", name, fill, priority, sizes, ...props }) {
  const [failed, setFailed] = useState(null);
  const url = imageUrl(src);
  const fallback = !url || failed === url;
  const attributes = {
    ...props,
    alt: fallback ? "لوگوی بلو نیل" : alt,
    src: fallback ? BLUE_NAIL_LOGO : url,
    "data-product-logo": fallback || undefined,
    ref: node => {
      // A server-rendered image may fail before the error handler is attached.
      if (!fallback && node?.complete && !node.naturalWidth) setFailed(url);
    },
    onError: fallback ? undefined : () => setFailed(url),
  };
  if (fill) {
    return <Image key={attributes.src} {...attributes} alt={attributes.alt} fill
      unoptimized={fallback || !url.startsWith("/")} sizes={sizes} priority={priority} />;
  }
  return <img key={attributes.src} {...attributes} alt={attributes.alt} />;
}
