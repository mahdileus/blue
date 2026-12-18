
import { Factory } from "lucide-react";
import ReferenceCrudPage from "@/app/components/template/p-admin/products/ReferenceCrudPage";
import connectToDB from "@/configs/db";
import CategoryModel from "@/models/Category";

export const dynamic = "force-dynamic";

export default async function AdminManufacturersPage() {
  await connectToDB();

  const categoriesData = await CategoryModel.find({})
    .select("_id title parent")
    .lean();

  const categories = JSON.parse(JSON.stringify(categoriesData));

  return (
    <div dir="rtl" className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
          <Factory className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <h1 className="text-lg font-bold text-[#102657] md:text-xl">
            مدیریت شرکت‌های سازنده
          </h1>
          <p className="mt-1 text-xs leading-5 text-[#71809a]">
            افزودن، ویرایش و مدیریت برندها و شرکت‌های سازنده محصولات
          </p>
        </div>
      </div>

      <div className="min-w-0">
        <ReferenceCrudPage
          title="شرکت سازنده"
          endpoint="/api/admin/manufacturer"
          titleLabel="نام شرکت"
          codeLabel="اسلاگ (Slug)"
          codeKey="slug"
          hasLogo={true}
          hasWebsite={true}
          updateMethod="PATCH"
          hasCategories={true}
          categories={categories}
        />
      </div>
    </div>
  );
}
