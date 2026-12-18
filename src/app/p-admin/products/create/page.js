
import Link from "next/link";
import { PackagePlus, ArrowRight } from "lucide-react";

import ProductForm from "@/app/components/template/p-admin/products/ProductForm";
import connectToDB from "@/configs/db";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";

export default async function CreateProductPage() {
  await connectToDB();

  const [categories, manufacturers, categoryProperties] =
    await Promise.all([
      Category.find({ isActive: true })
        .select("title _id parent level sortOrder slug")
        .populate({
          path: "parent",
          select: "title _id slug",
        })
        .sort({ sortOrder: 1, title: 1 })
        .lean(),

      Manufacturer.find({ isActive: true })
        .select("title _id")
        .sort({ title: 1 })
        .lean(),

      CategoryProperty.find({ isActive: true })
        .select(
          "name slug category kind valueType isRequired isMultiple unit options sortOrder"
        )
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
    ]);

  return (
    <div dir="rtl" className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
            <PackagePlus className="h-5 w-5" />
          </div>

          <div>
            <h1 className="text-lg font-bold text-[#102657] md:text-xl">
              ایجاد محصول جدید
            </h1>
            <p className="mt-1 text-xs text-[#71809a]">
              ثبت مشخصات، قیمت، تصاویر و ویژگی‌های محصول
            </p>
          </div>
        </div>

        <Link
          href="/p-admin/products"
          className="inline-flex items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#40577e] transition-colors hover:bg-[#eef2f8]"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به محصولات
        </Link>
      </div>

      <div className="min-w-0">
        <ProductForm
          categories={JSON.parse(JSON.stringify(categories))}
          manufacturers={JSON.parse(JSON.stringify(manufacturers))}
          categoryProperties={JSON.parse(
            JSON.stringify(categoryProperties)
          )}
        />
      </div>
    </div>
  );
}
