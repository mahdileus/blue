
import { ListFilter } from "lucide-react";
import CategoryPropertiesCrudPage from "@/app/components/template/p-admin/category-properties/CategoryPropertiesCrudPage";

export const dynamic = "force-dynamic";

export default function AdminCategoryPropertiesPage() {
  return (
    <div dir="rtl" className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
          <ListFilter className="h-5 w-5" />
        </div>

        <div>
          <h1 className="text-lg font-bold text-[#102657] md:text-xl">
            مدیریت ویژگی‌های محصولات
          </h1>
          <p className="mt-1 text-xs text-[#71809a]">
            تعریف و مدیریت ویژگی‌های اختصاصی دسته‌بندی‌ها
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <CategoryPropertiesCrudPage />
      </div>
    </div>
  );
}
