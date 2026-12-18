import ProductFilters from "@/app/components/template/p-admin/products/ProductFilters";
import ProductTable from "@/app/components/template/p-admin/products/ProductTable";
import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({ searchParams }) {
  await connectToDB();

  const sParams = await searchParams;

  const page = Math.max(Number(sParams?.page) || 1, 1);

  const allowedLimits = [10, 20, 50, 100];
  const requestedLimit = Number(sParams?.limit) || 10;
  const limit = allowedLimits.includes(requestedLimit) ? requestedLimit : 10;

  const search = sParams?.search || "";
  const publishStatus = sParams?.publishStatus || "";
  const category = sParams?.category || "";
  const brand = sParams?.brand || "";

  const filter = {};

  if (publishStatus) {
    filter.publishStatus = publishStatus;
  }

  // فیلتر دسته‌بندی با پشتیبانی از زیر‌دسته‌ها
  if (category) {
    const subCategories = await Category.find({ parent: category }).select("_id");
    const categoryIds = [category, ...subCategories.map((item) => item._id)];

    filter.category = { $in: categoryIds };
  }

  // چون در محصول manufacturer داری، فیلتر هم باید روی همان باشد
  if (brand) {
    filter.manufacturer = brand;
  }

  if (search) {
    filter.title = {
      $regex: search,
      $options: "i",
    };
  }

  const total = await Product.countDocuments(filter);
  const pages = Math.ceil(total / limit) || 1;

  const safePage = page > pages ? pages : page;
  const safeSkip = (safePage - 1) * limit;

  const [products, categories, brands] = await Promise.all([
    Product.find(filter)
      .populate({
        path: "category",
        select: "title slug parent",
        populate: {
          path: "parent",
          select: "title slug",
        },
      })
      .populate({
        path: "manufacturer",
        select: "title slug",
      })
      .sort({ createdAt: -1 })
      .skip(safeSkip)
      .limit(limit),

    Category.find({}, "title slug parent").sort({ title: 1 }),
    Manufacturer.find({}, "title slug").sort({ title: 1 }),
  ]);

  return (
    <div className="min-w-0 space-y-5 p-4 md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="text-xl font-bold text-slate-800">مدیریت محصولات</h1>

        <a
          href="/p-admin/products/create"
          className="rounded-xl bg-slate-900 px-4 py-2 text-center text-sm font-medium text-white transition hover:bg-slate-800"
        >
          محصول جدید
        </a>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <Suspense fallback={<div>در حال بارگذاری فیلترها...</div>}>
          <ProductFilters
            categories={JSON.parse(JSON.stringify(categories))}
            brands={JSON.parse(JSON.stringify(brands))}
          />
        </Suspense>
      </div>

      <ProductTable
        products={JSON.parse(JSON.stringify(products))}
        pagination={{
          page: safePage,
          pages,
          total,
          limit,
        }}
      />
    </div>
  );
}
