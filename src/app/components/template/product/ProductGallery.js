"use client";

import { useEffect, useRef, useState } from "react";
import CatalogImage from "@/app/components/module/products/CatalogImage";
import { BLUE_NAIL_LOGO, imageUrl } from "@/app/components/module/products/productImage";
import { FiShare2, FiX, FiChevronLeft, FiChevronRight, FiZoomIn } from "react-icons/fi";

const controlClass = "grid size-11 shrink-0 place-items-center rounded-sm border border-border bg-white text-action hover:bg-fourth focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action";

export default function ProductGallery({ gallery = [], title }) {
  const validImages = Array.isArray(gallery) ? gallery.map(imageUrl).filter(Boolean) : [];
  const images = validImages.length ? validImages : [BLUE_NAIL_LOGO];

  return <Gallery key={JSON.stringify(images)} images={images} title={title} />;
}

function Gallery({ images, title }) {
  const [index, setIndex] = useState(0);
  const [shareMessage, setShareMessage] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef(null);
  const shareTimer = useRef(null);
  const multiple = images.length > 1;

  function previous() {
    setIndex(value => (value - 1 + images.length) % images.length);
  }

  function next() {
    setIndex(value => (value + 1) % images.length);
  }

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => () => clearTimeout(shareTimer.current), []);

  function showMessage(message) {
    clearTimeout(shareTimer.current);
    setShareMessage(message);
    shareTimer.current = setTimeout(() => setShareMessage(""), 2500);
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: title || "محصول", url: window.location.href });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        showMessage("لینک کپی شد");
      } else {
        showMessage("لینک صفحه را از نوار آدرس کپی کنید");
      }
    } catch (error) {
      if (error.name !== "AbortError") showMessage("اشتراک‌گذاری انجام نشد");
    }
  }

  function thumbnails() {
    return (
      <div className="flex gap-2 overflow-x-auto p-1">
        {images.map((src, imageIndex) => (
          <button
            key={imageIndex}
            type="button"
            aria-label={`نمایش تصویر ${imageIndex + 1}`}
            aria-pressed={index === imageIndex}
            onClick={() => setIndex(imageIndex)}
            className="relative size-16 shrink-0 rounded-xl border border-border bg-white focus-visible:outline-2 focus-visible:outline-action aria-pressed:border-action"
          >
            <CatalogImage src={src} alt={title || "تصویر محصول"} fill sizes="64px" className="object-contain p-1" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-w-0 space-y-3">
      <div className="relative rounded-3xl border border-border bg-linear-to-t from-light-gray to-white">
        <button
          type="button"
          aria-label="بزرگ‌نمایی تصویر محصول"
          onClick={() => {
            dialogRef.current.showModal();
            setIsOpen(true);
          }}
          className="relative block aspect-square w-full rounded-md focus-visible:outline-2 focus-visible:outline-action"
        >
          <CatalogImage src={images[index]} alt={title || "تصویر محصول"} fill priority sizes="(max-width: 1023px) 100vw, (max-width: 1279px) 50vw, 35vw" className="object-contain p-8" />
          <span className="absolute bottom-3 right-3 flex items-center gap-2 bg-white px-2 py-1 text-xs text-text-muted">
            <FiZoomIn aria-hidden="true" /> مشاهده بزرگ‌تر
          </span>
        </button>
        <button type="button" aria-label="اشتراک‌گذاری محصول" onClick={share} className={`absolute left-3 top-3 ${controlClass}`}>
          <FiShare2 aria-hidden="true" className="size-4" />
        </button>
        {multiple && (
          <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
            <button type="button" aria-label="تصویر قبلی" onClick={previous} className={`pointer-events-auto ${controlClass}`}><FiChevronRight aria-hidden="true" /></button>
            <button type="button" aria-label="تصویر بعدی" onClick={next} className={`pointer-events-auto ${controlClass}`}><FiChevronLeft aria-hidden="true" /></button>
          </div>
        )}
      </div>
      <p role="status" className="text-xs text-action">{shareMessage}</p>
      {multiple && thumbnails()}

      <dialog
        ref={dialogRef}
        aria-label={title || "گالری تصاویر محصول"}
        onClose={() => setIsOpen(false)}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialogRef.current.close();
        }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            next();
          }
          if (event.key === "ArrowRight") {
            event.preventDefault();
            previous();
          }
        }}
        className="fixed inset-0 m-auto h-[90dvh] max-h-[90dvh] w-[94vw] max-w-5xl rounded-2xl border border-border bg-white p-3 text-text-dark backdrop:bg-black/60"
      >
        {isOpen && (
          <div className="flex h-full min-h-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{title || "تصاویر محصول"}</p>
                <p className="mt-1 text-xs text-text-muted">تصویر {(index + 1).toLocaleString("fa-IR")} از {images.length.toLocaleString("fa-IR")}</p>
              </div>
              <button type="button" aria-label="بستن گالری" onClick={() => dialogRef.current.close()} className={controlClass}><FiX aria-hidden="true" /></button>
            </div>
            <div className="relative min-h-0 flex-1 bg-light-gray">
              <CatalogImage src={images[index]} alt={title || "تصویر محصول"} fill sizes="90vw" className="object-contain p-4 sm:p-12" />
              {multiple && (
                <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
                  <button type="button" aria-label="تصویر قبلی" onClick={previous} className={controlClass}><FiChevronRight aria-hidden="true" /></button>
                  <button type="button" aria-label="تصویر بعدی" onClick={next} className={controlClass}><FiChevronLeft aria-hidden="true" /></button>
                </div>
              )}
            </div>
            {multiple && thumbnails()}
          </div>
        )}
      </dialog>
    </div>
  );
}
