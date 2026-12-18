import Link from "next/link";
import Navbar from "@/app/components/module/navbar/Navbar";
import Footer from "@/app/components/module/footer/Footer";
import "@/models/Manufacturer";
import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";
import CategoryModel from "@/models/Category";
import CategoryPropertyModel from "@/models/CategoryProperty";
import ProductPageTemplate from "@/app/components/template/product/ProductPageTemplate";
import { authUser } from "@/utils/auth-server";
import { getProductPricing } from "@/utils/productPricing";

export const dynamic = "force-dynamic";

async function getCategoryChain(categoryId) {
  if (!categoryId) return [];
  const categories = await CategoryModel.find({}).select("_id title slug parent").lean();
  const byId = new Map(categories.map(item => [String(item._id), item]));
  const chain = [];
  const visited = new Set();
  let id = String(categoryId);
  while (id && !visited.has(id)) {
    const category = byId.get(id);
    if (!category) break;
    visited.add(id);
    chain.push({ _id: id, title: category.title, slug: category.slug });
    id = String(category.parent?._id ?? category.parent ?? "");
  }
  return chain.reverse();
}

export default async function ProductPage({ params }) {
  await connectToDB();
  const { slug } = await params;
  const [user, product] = await Promise.all([
    authUser(),
    ProductModel.findOne({ slug }).populate("category", "title slug parent").populate("manufacturer", "title").lean(),
  ]);
  if (!product) {
    return (
      <main dir="rtl" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-white px-4 text-center font-yekan-bakh">
        <h1 className="text-xl font-semibold text-text-dark">محصول یافت نشد</h1>
        <p className="text-sm text-text-muted">این محصول وجود ندارد یا حذف شده است.</p>
        <Link href="/products" className="rounded-sm bg-action px-5 py-3 text-sm text-white">مشاهده محصولات</Link>
      </main>
    );
  }

  const categoryId = product.category?._id || product.category;
  const chain = await getCategoryChain(categoryId);
  const properties = await CategoryPropertyModel.find({
    isActive: true, category: { $in: chain.map(item => item._id) },
  }).select("name title slug kind valueType unit options sortOrder isRequired isFilterable isMultiple category appliesToChildren")
    .sort({ sortOrder: 1, createdAt: 1 }).lean();
  const applicable = properties.filter(item => String(item.category) === String(categoryId) || item.appliesToChildren === true);
  const safeProduct = {
    ...product,
    categoryBreadcrumb: chain,
    pricing: getProductPricing(product, null, user),
    variants: Array.isArray(product.variants)
      ? product.variants.map(variant => ({ ...variant, pricing: getProductPricing(product, variant, user) }))
      : product.variants,
  };
  return <div dir="rtl" className="min-h-screen bg-white font-yekan-bakh text-text">
    <Navbar isLogin={Boolean(user)} userName={user?.name || null} partnerStatus={user?.partnerStatus} role={user?.role} />
    <ProductPageTemplate product={JSON.parse(JSON.stringify(safeProduct))} categoryProperties={JSON.parse(JSON.stringify(applicable))} />
    <Footer />
  </div>;
}
