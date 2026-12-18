
import Link from "next/link";
import { ArrowRight, PackagePlus } from "lucide-react";
import ShippingMethodForm from "@/app/components/template/p-admin/shipping-methods/ShippingMethodForm";

export default function CreateShippingMethodPage() {
  return (
    <div dir="rtl" className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
            <PackagePlus className="h-5 w-5" />
          </div>

          <div>
            <h1 className="text-lg font-bold text-[#102657] md:text-xl">
              ایجاد روش ارسال
            </h1>
            <p className="mt-1 text-xs text-[#71809a]">
              تعریف روش جدید برای ارسال سفارش‌های فروشگاه
            </p>
          </div>
        </div>

        <Link
          href="/p-admin/shipping-methods"
          className="inline-flex items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-3.5 py-2 text-xs font-semibold text-[#40577e] transition hover:bg-[#eef2f8]"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت
        </Link>
      </div>

      <ShippingMethodForm />
    </div>
  );
}
