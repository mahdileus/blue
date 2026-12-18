
import { BadgePercent } from "lucide-react";
import BulkPriceEditor from "@/app/components/template/p-admin/products/BulkPriceEditor/BulkPriceEditor";

export const metadata = {
  title: "ویرایش سریع قیمت محصولات",
};

export default function BulkPricePage() {
  return (
    <div dir="rtl" className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
          <BadgePercent className="h-5 w-5" />
        </div>

        <div>
          <h1 className="text-lg font-bold text-[#102657] md:text-xl">
            ویرایش گروهی قیمت محصولات
          </h1>
          <p className="mt-1 text-xs text-[#71809a]">
            مدیریت سریع و گروهی قیمت محصولات فروشگاه
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <BulkPriceEditor />
      </div>
    </div>
  );
}
