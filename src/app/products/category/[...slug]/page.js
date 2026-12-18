import Link from "next/link";
import { notFound } from "next/navigation";
import { FiChevronLeft, FiGrid, FiHome } from "react-icons/fi";

import Footer from "@/app/components/module/footer/Footer";
import Navbar from "@/app/components/module/navbar/Navbar";
import ShopArchive from "@/app/components/module/shop/ShopArchive";

import connectToDB from "@/configs/db";
import Category from "@/models/Category";
import ProductModel from "@/models/Product";

import { authUser } from "@/utils/auth-server";
import { getProductPricing } from "@/utils/productPricing";

export const dynamic = "force-dynamic";

function normalizeSlug(value) {
  if (typeof value !== "string") return "";

  const slug = value.trim();

  try {
    return decodeURIComponent(slug).trim();
  } catch {
    return slug;
  }
}

function getReferenceId(value) {
  if (!value) return null;

  const id = value?._id ?? value?.id ?? value;

  return String(id);
}

function serializeProducts(products, user) {
  const serialized = products.map((product) => ({
    ...product,

    _id: getReferenceId(product._id),
    category: getReferenceId(product.category),
    manufacturer: getReferenceId(product.manufacturer),

    pricing: getProductPricing(product, null, user),

    variants: Array.isArray(product.variants)
      ? product.variants.map((variant) => ({
          ...variant,
          _id: getReferenceId(variant._id),
          pricing: getProductPricing(product, variant, user),
        }))
      : [],
  }));

  return JSON.parse(JSON.stringify(serialized));
}

function serializeCategories(categories) {
  return JSON.parse(
    JSON.stringify(
      categories.map((category) => ({
        ...category,
        _id: getReferenceId(category._id),
        parent: getReferenceId(category.parent),
      }))
    )
  );
}

function createCategoryHref(slugs) {
  return `/products/category/${slugs
    .map((slug) => encodeURIComponent(slug))
    .join("/")}`;
}

function isWrapperCategory(title) {
  const normalized = String(title || "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized === "کالا" || normalized === "کالاها";
}

async function resolveCategoryByPath(slugPath) {
  if (!slugPath.length) return null;

  const currentSlug = slugPath[slugPath.length - 1];

  const category = await Category.findOne({
    slug: currentSlug,
  }).lean();

  if (!category) return null;

  const chain = [];
  const visited = new Set();

  let current = category;

  while (current) {
    const id = String(current._id);

    if (visited.has(id)) {
      console.warn("[CATEGORY_PARENT_CYCLE]", {
        categoryId: id,
      });

      break;
    }

    visited.add(id);

    chain.unshift({
      _id: id,
      title: current.title || "دسته‌بندی",
      slug: String(current.slug || ""),
    });

    const parentId = getReferenceId(current.parent);

    if (!parentId) break;

    const parent = await Category.findById(parentId)
      .select("_id title slug parent")
      .lean();

    if (!parent) {
      console.warn("[CATEGORY_PARENT_NOT_FOUND]", {
        categoryId: id,
        parentId,
      });

      break;
    }

    current = parent;
  }

  return {
    category,
    chain,
    canonicalPath: chain
      .map((item) => item.slug)
      .filter(Boolean),
  };
}

function CategoryBreadcrumb({ chain }) {
  const items = [
    {
      key: "home",
      title: "صفحه اصلی",
      href: "/",
      isHome: true,
    },
    {
      key: "products",
      title: "فروشگاه",
      href: "/products",
    },
  ];

  chain.forEach((category, index) => {
    const isCurrent = index === chain.length - 1;

    // «کالاها» از نمایش حذف می‌شود، اما در مسیر لینک باقی می‌ماند.
    if (!isCurrent && isWrapperCategory(category.title)) {
      return;
    }

    items.push({
      key: category._id,
      title: category.title,
      href: createCategoryHref(
        chain
          .slice(0, index + 1)
          .map((item) => item.slug)
          .filter(Boolean)
      ),
    });
  });

  return (
    <nav aria-label="مسیر دسته‌بندی">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li
              key={item.key}
              className="flex min-w-0 items-center gap-2"
            >
              {index > 0 && (
                <FiChevronLeft
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-text-muted"
                />
              )}

              {isLast ? (
                <span
                  aria-current="page"
                  className="break-words text-xs font-medium leading-6 text-text-dark"
                >
                  {item.title}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="
                    inline-flex items-center gap-1.5
                    rounded-sm text-xs leading-6 text-text-muted
                    transition-colors hover:text-action
                    focus-visible:outline-2
                    focus-visible:outline-offset-4
                    focus-visible:outline-action
                  "
                >
                  {item.isHome && (
                    <FiHome
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0"
                    />
                  )}

                  {item.title}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default async function CategoryProductsPage({ params }) {
  const resolvedParams = await params;
  const rawSlug = resolvedParams?.slug;

  const slugPath = (
    Array.isArray(rawSlug) ? rawSlug : [rawSlug]
  )
    .map(normalizeSlug)
    .filter(Boolean);

  if (!slugPath.length) notFound();

  await connectToDB();

  const [user, resolvedCategory] = await Promise.all([
    authUser(),
    resolveCategoryByPath(slugPath),
  ]);

  if (!resolvedCategory) notFound();

  const { category, chain, canonicalPath } = resolvedCategory;

  const [rawProducts, sidebarCategories] = await Promise.all([
    ProductModel.find({
      category: category._id,
      publishStatus: "published",
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(12)
      .lean(),

    Category.find({
      isActive: true,
      parent: category._id,
    })
      .select("_id title slug parent sortOrder level")
      .sort({ sortOrder: 1, title: 1, _id: 1 })
      .lean(),
  ]);

  const safeProducts = serializeProducts(rawProducts, user);
  const safeCategories = serializeCategories(sidebarCategories);

  return (
    <div
      dir="rtl"
      className="
        min-h-screen min-w-0
        bg-light-gray font-yekan-bakh text-text
      "
    >
      <Navbar
        isLogin={Boolean(user)}
        userName={user?.name || null}
        partnerStatus={user?.partnerStatus}
        role={user?.role}
      />

      <main className="min-w-0 pb-10 pt-5 md:pb-14 md:pt-7">
        <div className="container">
          <header className="rounded-md border border-border bg-white p-4 sm:p-6">
            <CategoryBreadcrumb chain={chain} />

            <div className="mt-5 flex items-start gap-3 border-t border-border pt-5">
              <span
                className="
                  grid h-10 w-10 shrink-0 place-items-center
                  rounded-md bg-fourth text-action
                "
              >
                <FiGrid
                  aria-hidden="true"
                  className="h-5 w-5"
                  strokeWidth={1.6}
                />
              </span>

              <div className="min-w-0">
                <h1 className="break-words text-lg font-bold leading-8 text-text-dark md:text-2xl md:leading-10">
                  {category.title}
                </h1>

                <p className="mt-1 text-xs leading-7 text-text-muted sm:text-sm">
                  محصولات این دسته را بررسی کنید و با استفاده از
                  فیلترها، انتخاب دقیق‌تری داشته باشید.
                </p>
              </div>
            </div>
          </header>
        </div>

        <ShopArchive
          key={String(category._id)}
          initialCategorySlug={category.slug}
          initialCategoryPath={canonicalPath}
          initialProducts={safeProducts}
          initialCategories={safeCategories}
        />
      </main>

      <Footer />
    </div>
  );
}