
"use client";

import { ImagePlus, UploadCloud, FileImage } from "lucide-react";

export default function PosterImageUpload({
  label,
  file,
  onChange,
  required = false,
  previewUrl,
}) {
  return (
    <div className="min-w-0">
      <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#4263ce]">
        <FileImage className="h-3.5 w-3.5 text-[#5b6e94]" />
        {label}
        {required && <span className="text-[#a52332]">*</span>}
      </label>

      <div className="rounded-xl border border-dashed border-[#cbd6e6] bg-[#f8f9fb] p-3 transition hover:border-[#9eb2d1]">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg px-3 py-5 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8eef7] text-[#003CFF]">
            <UploadCloud className="h-5 w-5" />
          </div>

          <span className="text-xs font-semibold text-[#4263ce]">
            انتخاب یا تغییر تصویر
          </span>
          <span className="text-[10px] text-[#6a6663]">
            PNG، JPG، WEBP، GIF یا SVG
          </span>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            onChange={onChange}
            required={required && !file && !previewUrl}
            className="sr-only"
          />
        </label>

        {file?.name && (
          <p className="mt-2 truncate rounded-lg bg-white px-3 py-2 text-[11px] text-[#526582]">
            فایل انتخاب‌شده: <bdi>{file.name}</bdi>
          </p>
        )}
      </div>

      {previewUrl ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#ebe9f3] bg-[#eceff5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={label}
            className="h-44 w-full object-contain"
          />
        </div>
      ) : (
        <div className="mt-3 flex h-24 items-center justify-center rounded-xl border border-[#eceff5] bg-[#f8f9fb] text-[#a0aabd]">
          <ImagePlus className="h-6 w-6" />
        </div>
      )}
    </div>
  );
}
