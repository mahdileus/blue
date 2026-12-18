
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, ArrowRight } from "lucide-react";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";
import ProductForm from "@/app/components/template/p-admin/products/ProductForm";

export default async function EditProductPage({ params }) {
  await connectToDB();

  const { slug } = await params;

  const product = await Product.findOne({ slug })
    .populate({
      path: "category",
      select: "title slug parent",
      populate: {
        path: "parent",
        select: "title slug",
      },
    })
    .populate("manufacturer", "title")
    .lean();

  if (!product) {
    notFound();
  }

  const [categories, manufacturers, categoryProperties] =
    await Promise.all([
      Category.find({ isActive: true })
        .select("title _id parent level sortOrder")
        .populate({
          path: "parent",
          select: "title _id",
        })
        .sort({ sortOrder: 1, title: 1 })
        .lean(),

      Manufacturer.find({ isActive: true })
        .select("title _id")
        .sort({ title: 1 })
        .lean(),

      CategoryProperty.find({ isActive: true })
        .select(
          "name slug kind valueType options isMultiple isRequired unit category sortOrder"
        )
        .populate({
          path: "category",
          select: "title _id parent",
        })
        .sort({ sortOrder: 1, name: 1 })
        .lean(),
    ]);

  return (
    <div dir="rtl" className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]">
            <Pencil className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h1 className="text-lg font-bold text-[#102657] md:text-xl">
              ویرایش محصول
            </h1>
            <p className="mt-1 truncate text-xs text-[#71809a]">
              {product.title || product.name || "ویرایش اطلاعات محصول"}
            </p>
          </div>
        </div>

        <Link
          href="/p-admin/products"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#40577e] transition-colors hover:bg-[#eef2f8]"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به محصولات
        </Link>
      </div>

      <div className="min-w-0">
        <ProductForm
          product={JSON.parse(JSON.stringify(product))}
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
