
import Link from "next/link";
import {
  Truck,
  Pencil,
  PackageOpen,
  Clock3,
} from "lucide-react";
import DeleteShippingMethodButton from "./DeleteShippingMethodButton";

const actionClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg " +
  "border transition-colors focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-[#003cff] " +
  "focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString("fa-IR");
}

export default function ShippingMethodsTable({ methods = [] }) {
  if (!methods.length) {
    return (
      <div
        dir="rtl"
        className="rounded-2xl border border-dashed border-[#ebe9f3] bg-white px-6 py-16 text-center"
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#eceff5] text-[#5b6e94]">
          <PackageOpen className="h-6 w-6" />
        </div>

        <p className="text-sm font-semibold text-[#4263ce]">
          هنوز روش ارسالی ثبت نشده است
        </p>

        <p className="mt-1.5 text-xs text-[#6a6663]">
          روش‌های ارسال ایجادشده در این بخش نمایش داده می‌شوند.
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
          aria-label="فهرست روش‌های ارسال"
          className="w-full min-w-[1000px] border-collapse text-right text-xs"
        >
          <thead>
            <tr className="border-b border-[#e5eaf2] bg-[#f8f9fb] text-[#5b6e94]">
              {[
                "روش ارسال",
                "هزینه ارسال",
                "ارسال رایگان",
                "زمان تحویل",
                "وضعیت",
                "ترتیب",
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
            {methods.map((method) => (
              <tr
                key={method._id}
                className="transition-colors hover:bg-[#f8f9fb]"
              >
                <td className="px-4 py-4">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eceff5] text-[#003CFF]">
                      <Truck className="h-4 w-4" />
                    </div>

                    <div className="min-w-0">
                      <p
                        title={method.name}
                        className="max-w-[190px] truncate font-semibold leading-5 text-[#141414]"
                      >
                        {method.name || "—"}
                      </p>

                      <p
                        title={method.description || ""}
                        className="mt-0.5 max-w-[190px] truncate text-[10px] text-[#6a6663]"
                      >
                        {method.description || "بدون توضیحات"}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="whitespace-nowrap px-4 py-4">
                  <span className="font-semibold tabular-nums text-[#4263ce]">
                    {formatNumber(method.price)}
                  </span>
                  <span className="mr-1 text-[10px] text-[#6a6663]">
                    تومان
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-4">
                  {Number(method.freeShippingThreshold) > 0 ? (
                    <div>
                      <p className="font-medium text-[#4263ce]">
                        از {formatNumber(method.freeShippingThreshold)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#6a6663]">
                        تومان
                      </p>
                    </div>
                  ) : (
                    <span className="text-[#a0aabd]">ندارد</span>
                  )}
                </td>

                <td className="whitespace-nowrap px-4 py-4">
                  <span className="inline-flex items-center gap-1.5 text-[#526582]">
                    <Clock3 className="h-3.5 w-3.5 text-[#6a6663]" />
                    {method.estimatedDays?.min ?? "—"} تا{" "}
                    {method.estimatedDays?.max ?? "—"} روز
                  </span>
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      method.isActive
                        ? "border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]"
                        : "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]"
                    }`}
                  >
                    <span className="h-[5px] w-[5px] rounded-full bg-current" />
                    {method.isActive ? "فعال" : "غیرفعال"}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <span className="inline-flex min-w-9 items-center justify-center rounded-lg border border-[#d5deed] bg-[#f8f9fb] px-2.5 py-1.5 font-semibold tabular-nums text-[#4263ce]">
                    {formatNumber(method.sortOrder)}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <div className="flex items-center justify-center gap-1.5">
                    <Link
                      href={`/p-admin/shipping-methods/${method._id}`}
                      title="ویرایش روش ارسال"
                      aria-label={`ویرایش ${method.name}`}
                      className={`${actionClass} border-[#e8cfb8] bg-[#fbf1e7] text-[#9a5a27] hover:bg-[#f5e3d1]`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>

                    <DeleteShippingMethodButton
                      id={method._id}
                      name={method.name}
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
