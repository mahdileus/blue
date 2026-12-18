
"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ImageIcon,
  Pencil,
  ExternalLink,
  Images,
} from "lucide-react";

import PosterTypeBadge from "./PosterTypeBadge";
import PosterStatusBadge from "./PosterStatusBadge";
import DeletePosterButton from "./DeletePosterButton";

const actionClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg " +
  "border transition-colors focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-[#003cff] " +
  "focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";

export default function PostersTable({ posters = [], onDeleted }) {
  if (!posters?.length) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-dashed border-[#ebe9f3] bg-white px-6 py-16 text-center"
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#eceff5] text-[#5b6e94]">
          <Images className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold text-[#4263ce]">
          هنوز پوستری ثبت نشده است
        </p>

        <p className="mt-1.5 text-xs text-[#6a6663]">
          پوسترهای ثبت‌شده در این بخش نمایش داده می‌شوند.
        </p>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white text-[#141414]"
    >
      <div className="overflow-x-auto">
        <table
          aria-label="فهرست پوسترها"
          className="w-full min-w-[1050px] border-collapse text-right text-xs"
        >
          <thead>
            <tr className="border-b border-[#e5eaf2] bg-[#f8f9fb] text-[#5b6e94]">
              {[
                "تصویر",
                "عنوان پوستر",
                "نوع",
                "وضعیت",
                "ترتیب نمایش",
                "لینک مقصد",
                "عملیات",
              ].map((title) => (
                <th
                  key={title}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3.5 font-medium ${
                    title === "عملیات" ? "text-center" : ""
                  }`}
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#eceff5]">
            {posters.map((poster) => (
              <tr
                key={poster._id}
                className="transition-colors hover:bg-[#f8f9fb]"
              >
                {/* تصویر پوستر */}
                <td className="px-4 py-3.5">
                  <div className="relative h-[64px] w-[112px] shrink-0 overflow-hidden rounded-xl border border-[#e5eaf2] bg-[#eceff5]">
                    {poster.image ? (
                      <Image
                        src={poster.image}
                        alt={poster.title || "تصویر پوستر"}
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#6a6663]">
                        <ImageIcon
                          className="h-5 w-5"
                          aria-hidden="true"
                        />
                        <span className="text-[10px]">
                          بدون تصویر
                        </span>
                      </div>
                    )}
                  </div>
                </td>

                {/* عنوان */}
                <td className="px-4 py-4">
                  <div className="min-w-0">
                    <p
                      title={poster.title || ""}
                      className="max-w-[210px] truncate font-semibold leading-5 text-[#141414]"
                    >
                      {poster.title || "بدون عنوان"}
                    </p>

                    <p
                      title={String(poster._id || "")}
                      className="mt-1 max-w-[170px] truncate text-[10px] text-[#6a6663]"
                    >
                      شناسه: <bdi>{poster._id || "—"}</bdi>
                    </p>
                  </div>
                </td>

                {/* نوع پوستر */}
                <td className="whitespace-nowrap px-4 py-4">
                  <PosterTypeBadge type={poster.type} />
                </td>

                {/* وضعیت */}
                <td className="whitespace-nowrap px-4 py-4">
                  <PosterStatusBadge isActive={poster.isActive} />
                </td>

                {/* ترتیب */}
                <td className="px-4 py-4">
                  <span className="inline-flex min-w-9 items-center justify-center rounded-lg border border-[#d5deed] bg-[#f8f9fb] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#4263ce]">
                    {typeof poster.order === "number"
                      ? poster.order.toLocaleString("fa-IR")
                      : "—"}
                  </span>
                </td>

                {/* لینک */}
                <td className="px-4 py-4">
                  {poster.href ? (
                    <a
                      href={poster.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={poster.href}
                      className="group/link inline-flex max-w-[220px] items-center gap-2 rounded-lg px-2 py-1.5 text-[#003CFF] transition-colors hover:bg-[#eceff5]"
                    >
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />

                      <span
                        dir="ltr"
                        className="block max-w-[175px] truncate text-left text-[11px] font-medium group-hover/link:underline"
                      >
                        {poster.href}
                      </span>
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#a0aabd]">
                      بدون لینک
                    </span>
                  )}
                </td>

                {/* عملیات */}
                <td className="px-4 py-4">
                  <div className="flex items-center justify-center gap-1.5">
                    <Link
                      href={`/p-admin/posters/edit/${poster._id}`}
                      title="ویرایش پوستر"
                      aria-label={`ویرایش ${poster.title || "پوستر"}`}
                      className={`${actionClass} border-[#e8cfb8] bg-[#fbf1e7] text-[#9a5a27] hover:bg-[#f5e3d1]`}
                    >
                      <Pencil
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </Link>

                    <DeletePosterButton
                      posterId={poster._id}
                      onDeleted={onDeleted}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
