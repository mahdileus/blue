
import Link from "next/link";
import { Truck, Plus } from "lucide-react";
import connectDB from "@/configs/db";
import ShippingMethod from "@/models/ShippingMethod";
import ShippingMethodsTable from "@/app/components/template/p-admin/shipping-methods/ShippingMethodsTable";

export default async function ShippingMethodsPage() {
  await connectDB();

  const methods = await ShippingMethod.find({})
    .sort({ sortOrder: 1, createdAt: -1 })
    .lean();

  const serializedMethods = JSON.parse(JSON.stringify(methods));

  return (
    <div dir="rtl" className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
            <Truck className="h-5 w-5" />
          </div>

          <div>
            <h1 className="text-lg font-bold text-[#102657] md:text-xl">
              مدیریت روش‌های ارسال
            </h1>
            <p className="mt-1 text-xs text-[#71809a]">
              مدیریت هزینه، زمان تحویل و وضعیت روش‌های ارسال فروشگاه
            </p>
          </div>
        </div>

        <Link
          href="/p-admin/shipping-methods/create"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2b4685] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#102657] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
        >
          <Plus className="h-4 w-4" />
          افزودن روش ارسال
        </Link>
      </div>

      <ShippingMethodsTable methods={serializedMethods} />
    </div>
  );
}
