
"use client";

import CatalogImage from "@/app/components/module/products/CatalogImage";
import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Images,
  Trash2,
  UploadCloud,
  CheckCircle2,
} from "lucide-react";

const UPLOAD_CLASS =
  "flex min-h-36 w-full cursor-pointer flex-col items-center " +
  "justify-center rounded-xl border-2 border-dashed " +
  "border-[#cbd6e6] bg-[#f8f9fb] px-4 py-5 text-center " +
  "transition-colors hover:border-[#8ea6cb] hover:bg-[#eceff5] " +
  "focus-within:border-[#003CFF] focus-within:ring-2 " +
  "focus-within:ring-[#003CFF]/15";

export default function ProductMedia({
  setThumbnail,
  setGallery,
  thumbnailPreview,
  setThumbnailPreview,
  galleryPreview = [],
  removeGalleryImage,
}) {
  const [newGalleryPreview, setNewGalleryPreview] = useState([]);

  const thumbnailObjectUrl = useRef(null);
  const galleryObjectUrls = useRef(new Set());

  useEffect(() => {
    return () => {
      if (thumbnailObjectUrl.current) {
        URL.revokeObjectURL(thumbnailObjectUrl.current);
      }

      galleryObjectUrls.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      galleryObjectUrls.current.clear();
    };
  }, []);

  const handleThumbnail = (file) => {
    if (!file) return;

    if (thumbnailObjectUrl.current) {
      URL.revokeObjectURL(thumbnailObjectUrl.current);
    }

    const url = URL.createObjectURL(file);

    thumbnailObjectUrl.current = url;

    setThumbnail(file);
    setThumbnailPreview(url);
  };

  const handleGallery = (files) => {
    const selectedFiles = Array.from(files || []);

    if (!selectedFiles.length) return;

    const newItems = selectedFiles.map((file) => {
      const url = URL.createObjectURL(file);

      galleryObjectUrls.current.add(url);

      return {
        id: url,
        url,
        file,
      };
    });

    setGallery((previous) => [
      ...(previous || []),
      ...selectedFiles,
    ]);

    setNewGalleryPreview((previous) => [
      ...previous,
      ...newItems,
    ]);
  };

  const removeNewGalleryImage = (item) => {
    setGallery((previous) => {
      const files = [...(previous || [])];
      const index = files.indexOf(item.file);

      if (index !== -1) {
        files.splice(index, 1);
      }

      return files;
    });

    setNewGalleryPreview((previous) =>
      previous.filter((image) => image.id !== item.id)
    );

    galleryObjectUrls.current.delete(item.url);
    URL.revokeObjectURL(item.url);
  };

  return (
    <section
      dir="rtl"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
          <Images className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-sm font-bold text-[#141414]">
            تصاویر محصول
          </h2>

          <p className="mt-1 text-[11px] text-[#5b6e94]">
            مدیریت تصویر شاخص و گالری تصاویر محصول
          </p>
        </div>
      </div>

      <div className="space-y-6 p-4 sm:p-5">
        {/* Thumbnail */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-[#4263ce]">
              تصویر اصلی محصول
            </h3>

            <p className="mt-1 text-[11px] text-[#6a6663]">
              این تصویر به‌عنوان عکس شاخص محصول نمایش داده می‌شود.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px]">
            <label className={UPLOAD_CLASS}>
              <input
                type="file"
                name="thumbnail"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  handleThumbnail(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />

              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#003CFF] shadow-sm">
                <UploadCloud className="h-5 w-5" />
              </span>

              <span className="text-xs font-semibold text-[#4263ce]">
                انتخاب تصویر اصلی
              </span>

              <span className="mt-1 text-[11px] text-[#6a6663]">
                برای انتخاب یا تغییر تصویر کلیک کنید
              </span>
            </label>

            <div className="flex min-h-36 items-center justify-center overflow-hidden rounded-xl border border-[#ebe9f3] bg-[#f8f9fb]">
              {thumbnailPreview ? (
                <div className="relative h-full min-h-36 w-full">
                  <CatalogImage
                    src={thumbnailPreview}
                    alt="پیش‌نمایش تصویر اصلی محصول"
                    className="absolute inset-0 h-full w-full object-contain p-2"
                  />

                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-medium text-[#25805a] shadow-sm">
                    <CheckCircle2 className="h-3 w-3" />
                    تصویر اصلی
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#a0aabd]">
                  <CatalogImage className="h-10 w-10" />
                  <span className="text-[11px]">
                    بدون تصویر
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#eceff5]" />

        {/* Existing gallery */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#4263ce]">
              گالری فعلی
            </h3>

            <span className="rounded-lg bg-[#f8f9fb] px-2.5 py-1 text-[11px] text-[#5b6e94]">
              {galleryPreview.length.toLocaleString("fa-IR")} تصویر
            </span>
          </div>

          {galleryPreview.length > 0 ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {galleryPreview.map((image, index) => (
                <div
                  key={`${image}-${index}`}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-[#ebe9f3] bg-[#f8f9fb]"
                >
                  <CatalogImage
                    src={image}
                    alt={`تصویر گالری ${index + 1}`}
                    className="h-full w-full object-contain p-1.5"
                  />

                  <button
                    type="button"
                    onClick={() => removeGalleryImage(image)}
                    aria-label={`حذف تصویر ${index + 1}`}
                    title="حذف تصویر"
                    className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-[#c74755] shadow-sm transition-colors hover:bg-[#fff1f2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#ebe9f3] bg-[#f8f9fb] px-4 py-6 text-center text-[11px] text-[#6a6663]">
              هنوز تصویری در گالری ثبت نشده است.
            </div>
          )}
        </div>

        <div className="border-t border-[#eceff5]" />

        {/* New gallery */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-[#4263ce]">
              افزودن تصاویر جدید
            </h3>

            <p className="mt-1 text-[11px] text-[#6a6663]">
              می‌توانید چند تصویر را هم‌زمان انتخاب کنید.
            </p>
          </div>

          <label className={UPLOAD_CLASS}>
            <input
              type="file"
              name="gallery"
              multiple
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                handleGallery(event.target.files);
                event.target.value = "";
              }}
            />

            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#003CFF] shadow-sm">
              <ImagePlus className="h-5 w-5" />
            </span>

            <span className="text-xs font-semibold text-[#4263ce]">
              انتخاب تصاویر گالری
            </span>

            <span className="mt-1 text-[11px] text-[#6a6663]">
              برای افزودن تصاویر کلیک کنید
            </span>
          </label>

          {newGalleryPreview.length > 0 && (
            <div className="space-y-3">
              <p className="text-[11px] font-medium text-[#526582]">
                تصاویر آماده بارگذاری
                {" — "}
                {newGalleryPreview.length.toLocaleString("fa-IR")} تصویر
              </p>

              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {newGalleryPreview.map((item, index) => (
                  <div
                    key={item.id}
                    className="relative aspect-square overflow-hidden rounded-xl border border-[#b9c9e1] bg-[#f8f9fb]"
                  >
                    <CatalogImage
                      src={item.url}
                      alt={`تصویر جدید ${index + 1}`}
                      className="h-full w-full object-contain p-1.5"
                    />

                    <button
                      type="button"
                      onClick={() => removeNewGalleryImage(item)}
                      aria-label={`حذف تصویر جدید ${index + 1}`}
                      className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-[#c74755] shadow-sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <span className="absolute bottom-1.5 right-1.5 rounded-md bg-[#eceff5] px-1.5 py-0.5 text-[9px] font-medium text-[#003CFF]">
                      جدید
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
