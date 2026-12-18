
export const dynamic = "force-dynamic";

import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";
import Category from "@/models/Category";
import Article from "@/models/Article";
import "@/models/ArticleCategory";

import { authUser } from "@/utils/auth-server";
import { getProductPricing } from "@/utils/productPricing";

import { categoriesData } from "./components/template/shop/categories/categoriesData";

import { StoryStrip, CategoryPosters } from "./components/template/main/BlueNial";
import Categories from "./components/template/shop/categories/Categories";
import SpecialOffer from "./components/template/shop/special-offer/SpecialOffer";
import HeroSlider from "./components/template/shop/sliders/HeroSlider";
import MiddleSlider from "./components/template/shop/sliders/MiddleSlider";
import LastSlider from "./components/template/shop/sliders/LastSlider";
import LatestProduct from "./components/template/main/LatestProducts";
import LatestArticle from "./components/template/main/LatestArticles";
import Navbar from "./components/module/navbar/Navbar";
import Footer from "./components/module/footer/Footer";

export const metadata = {
  title: "دیجی باربر | فروشگاه تخصصی لوازم کاشت و طراحی ناخن",
  description:
    "فروشگاه دیجی باربر؛ خرید انواع مواد کاشت ناخن، لاک ژل، دستگاه سوهان برقی، سر سوهان، پرایمر، ضد قارچ و لوازم طراحی و مانیکور ناخن.",
};

// محصولات ساده موجود
const simpleProductFilter = {
  $or: [
    { variants: { $exists: false } },
    { variants: { $size: 0 } },
  ],
  stock: { $gt: 0 },
};

// محصولات متغیر موجود
const variableProductFilter = {
  variants: {
    $elemMatch: {
      stock: { $gt: 0 },
    },
  },
};

const inStockFilter = {
  $or: [
    simpleProductFilter,
    variableProductFilter,
  ],
};

// محصولات دارای تخفیف
const specialOfferFilter = {
  $or: [
    {
      $and: [
        simpleProductFilter,
        {
          $or: [
            { discountPercent: { $gt: 0 } },
            { partnerDiscountPercent: { $gt: 0 } },
          ],
        },
      ],
    },
    {
      variants: {
        $elemMatch: {
          stock: { $gt: 0 },
          $or: [
            { discountPercent: { $gt: 0 } },
            { partnerDiscountPercent: { $gt: 0 } },
          ],
        },
      },
    },
  ],
};

function serializeProducts(products, user) {
  if (!Array.isArray(products)) return [];

  const availableProducts = products.filter((product) => {
    if (!product) return false;

    if (product.publishStatus !== "published") {
      return false;
    }

    if (product.status !== "in_stock") {
      return false;
    }

    const hasVariants =
      Array.isArray(product.variants) &&
      product.variants.length > 0;

    if (hasVariants) {
      return product.variants.some(
        (variant) => Number(variant?.stock || 0) > 0
      );
    }

    return Number(product.stock || 0) > 0;
  });

  const serializedProducts = availableProducts.map(
    (product) => {
      const hasVariants =
        Array.isArray(product.variants) &&
        product.variants.length > 0;

      const availableVariants = hasVariants
        ? product.variants.filter(
          (variant) => Number(variant?.stock || 0) > 0
        )
        : [];

      const normalizedProduct = {
        ...product,
        variants: availableVariants,
        stock: hasVariants
          ? availableVariants.reduce(
            (total, variant) =>
              total + Number(variant?.stock || 0),
            0
          )
          : Number(product.stock || 0),
        status: "in_stock",
      };

      return {
        ...normalizedProduct,
        _id: String(product._id),
        category: product.category
          ? String(product.category)
          : null,
        manufacturer: product.manufacturer
          ? String(product.manufacturer)
          : null,
        pricing: getProductPricing(
          normalizedProduct,
          null,
          user
        ),
        variants: availableVariants.map((variant) => ({
          ...variant,
          _id: variant._id
            ? String(variant._id)
            : null,
          stock: Number(variant.stock || 0),
          pricing: getProductPricing(
            normalizedProduct,
            variant,
            user
          ),
        })),
      };
    }
  );

  return JSON.parse(JSON.stringify(serializedProducts));
}

// دریافت مسیر کامل والد و فرزند
async function buildCategoryPath(category, categoryMap) {
  const path = [];
  const visited = new Set();

  let current = category;

  while (current) {
    const id = String(current._id);

    if (visited.has(id)) break;

    visited.add(id);
    path.unshift(current.slug);

    if (!current.parent) break;

    const parentId = String(current.parent);

    current = categoryMap.get(parentId) || null;
  }

  return path;
}

// دریافت محصولات دسته و زیردسته‌های آن
async function getCategoryProducts(categoryIds, user, limit = 8) {
  if (!categoryIds.length) return [];

  const products = await ProductModel.find({
    category: { $in: categoryIds },
    publishStatus: "published",
    status: "in_stock",
    $and: [inStockFilter],
  })
    .sort({
      createdAt: -1,
      publishedAt: -1,
    })
    .limit(limit)
    .lean();

  return serializeProducts(products, user);
}

async function getSpecialOfferProducts(user, limit = 12) {
  const products = await ProductModel.find({
    publishStatus: "published",
    status: "in_stock",
    $and: [
      inStockFilter,
      specialOfferFilter,
    ],
  })
    .sort({
      createdAt: -1,
      publishedAt: -1,
    })
    .limit(limit)
    .lean();

  return serializeProducts(products, user);
}

export default async function HomePage() {
  await connectToDB();

  const user = await authUser();

  // تمام دسته‌بندی‌ها برای شناسایی روابط والد و فرزند
  const allCategories = await Category.find({})
    .select("_id title slug parent isActive")
    .lean();

  const categoryMap = new Map(
    allCategories.map((category) => [
      String(category._id),
      category,
    ])
  );

  const childrenMap = new Map();

  for (const category of allCategories) {
    if (!category.parent) continue;

    const parentId = String(category.parent);

    if (!childrenMap.has(parentId)) {
      childrenMap.set(parentId, []);
    }

    childrenMap.get(parentId).push(category);
  }

  function getDescendantIds(categoryId) {
    const ids = [];
    const visited = new Set();
    const queue = [String(categoryId)];

    while (queue.length) {
      const id = queue.shift();

      if (visited.has(id)) continue;

      visited.add(id);
      ids.push(id);

      const children = childrenMap.get(id) || [];

      for (const child of children) {
        queue.push(String(child._id));
      }
    }

    return ids;
  }

  // پیدا کردن 9 دسته‌بندی دیجی باربر
  const categorySections = await Promise.all(
    categoriesData.map(async (item) => {
      const category = allCategories.find(
        (category) => category.slug === item.slug
      );

      if (!category) {
        console.warn(
          "[BLUE_NAIL_CATEGORY_NOT_FOUND]",
          item.title,
          item.slug
        );

        return {
          ...item,
          products: [],
          href: `/products/category/${encodeURIComponent(
            item.slug
          )}`,
        };
      }

      const path = await buildCategoryPath(
        category,
        categoryMap
      );

      const href =
        "/products/category/" +
        path.map(encodeURIComponent).join("/");

      const categoryIds = getDescendantIds(
        category._id
      );

      const products = await getCategoryProducts(
        categoryIds,
        user,
        8
      );

      return {
        ...item,
        href,
        products,
      };
    })
  );

  const [specialOfferProducts, articles] =
    await Promise.all([
      getSpecialOfferProducts(user, 12),

      Article.find({
        status: "published",
      })
        .select(
          "title slug excerpt cover authorName publishedAt readingTime category"
        )
        .populate({
          path: "category",
          select: "title slug",
        })
        .sort({
          publishedAt: -1,
          createdAt: -1,
        })
        .limit(8)
        .lean(),
    ]);

  const safeArticles = JSON.parse(
    JSON.stringify(articles)
  );

  // تقسیم دسته‌بندی‌ها بین اسلایدرها
  const firstSections = categorySections.slice(0, 3);
  const middleSections = categorySections.slice(3, 6);
  const lastSections = categorySections.slice(6, 9);

  function renderSection(section) {
    if (!section.products.length) return null;

    return (
      <LatestProduct
        key={section.id}
        products={section.products}
        title={section.title}
        iconKey={section.icon}
        viewAllLink={section.href}
      />
    );
  }

  return (
    <>
      <div className="relative z-10 font-yekan-bakh">
        <Navbar
          isLogin={Boolean(user)}
          userName={user?.name || null}
          partnerStatus={user?.partnerStatus}
          role={user?.role}
        />

        <HeroSlider />
        <StoryStrip posts={safeArticles} />


        <Categories
          categories={categorySections.map((section) => ({
            id: section.id,
            title: section.title,
            icon: section.icon,
            alt: section.alt,
            href: section.href,
          }))}
        />

        {specialOfferProducts.length > 0 && (
          <SpecialOffer products={specialOfferProducts} />
        )}

        <CategoryPosters sections={categorySections.slice(0, 4)} />
        {firstSections.map(renderSection)}

        <MiddleSlider />

        {middleSections.map(renderSection)}

        <CategoryPosters sections={categorySections.slice(4, 8)} />
        <LastSlider />

        {lastSections.map(renderSection)}

        <div className="container">
          <LatestArticle posts={safeArticles} />
        </div>

        <Footer />
      </div>
    </>
  );
}
