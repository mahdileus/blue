"use client";
import { useState } from "react";
import CategoryIcon from "../../template/shop/categories/CategoryIcon";

export default function CatalogImage({ src, name, alt = "", ...props }) {
  const [failed, setFailed] = useState(null);
  if (!src || failed === src) {
    return <span className="bn-image-empty" aria-hidden="true"><CategoryIcon name={name} /></span>;
  }
  return (
    <img {...props} key={src} alt={alt} src={src}
      ref={node => {
        // A server-rendered image can fail before React attaches the error handler.
        if (node?.complete && !node.naturalWidth) setFailed(src);
      }}
      onError={() => setFailed(src)}
    />
  );
}
