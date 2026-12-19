
export const dynamic = "force-dynamic";

import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";
import Category from "@/models/Category";
import Article from "@/models/Article";
import "@/models/ArticleCategory";

import { authUser } from "@/utils/auth-server";
import { getProductPricing } from "@/utils/productPricing";

import { getNavbarCategories } from "@/lib/navigation/getNavbarCategories";
import Poster from "@/models/Poster";
import Manufacturer from "@/models/Manufacturer";

import { StoryStrip, CategoryRail, BrandRail, CollectionGrid } from "./components/template/main/BlueNial";

import SpecialOffer from "./components/template/shop/special-offer/SpecialOffer";
import HeroSlider from "./components/template/shop/sliders/HeroSlider";
import { imageUrl, productImage } from "./components/module/products/productImage";
import LastSlider from "./components/template/shop/sliders/LastSlider";
import LatestProduct from "./components/template/main/LatestProducts";
import LatestArticle from "./components/template/main/LatestArticles";
import Navbar from "./components/module/navbar/Navbar";
import Footer from "./components/module/footer/Footer";

export const metadata = {
  title: "بلو نیل | فروشگاه تخصصی لوازم کاشت و طراحی ناخن",
  description:
    "فروشگاه بلو نیل؛ خرید انواع مواد کاشت ناخن، لاک ژل، دستگاه سوهان برقی، سر سوهان، پرایمر، ضد قارچ و لوازم طراحی و مانیکور ناخن.",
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

// دریافت محصولات دسته و زیردسته‌های آن
async function getCategoryProducts(categoryIds, user, limit = 8) {
  if (categoryIds && !categoryIds.length) return [];

  const products = await ProductModel.find({
    ...(categoryIds ? { category: { $in: categoryIds } } : {}),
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

  // Use the same ordered catalog and nested URLs as the storefront menu.
  const [tabs, categories, counts, stories, brands] = await Promise.all([
    getNavbarCategories(),
    Category.find({ isActive: true }).select("_id slug image").lean(),
    ProductModel.aggregate([
      { $match: { publishStatus: "published", status: "in_stock", ...inStockFilter } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
    Poster.getActivePosters("story").select("title subtitle image mobileImage href linkTarget buttonText").lean(),
    Manufacturer.find({ isActive: true }).select("title logo slug").sort({ sortOrder: 1, title: 1 }).limit(12).lean(),
  ]);
  const ids = new Map(categories.map(item => [item.slug, String(item._id)]));
  const stockCounts = new Map(counts.map(item => [String(item._id), item.count]));
  const catalog = tabs.map(tab => {
    const links = [tab, ...tab.sections.flatMap(section => [section, ...section.items])];
    const categoryIds = [...new Set(links.map(item =>
      ids.get(decodeURIComponent(item.path.split("/").pop()))
    ).filter(Boolean))];
    const count = categoryIds.reduce((sum,id) => sum + (stockCounts.get(id) || 0), 0);
    return { id: tab.path, title: tab.title, href: tab.path, count, categoryIds };
  });
  const featured = catalog.filter(item => item.count > 0).slice(0, 8);
  const categorySections = await Promise.all(featured.map(async item => ({
    ...item, products: await getCategoryProducts(item.categoryIds, user, 8),
  })));
  if (!categorySections.some(section => section.products.length)) {
    const products = await getCategoryProducts(null, user, 12);
    if (products.length) categorySections.push({
      id: "latest", title: "جدیدترین محصولات", href: "/products", products,
    });
  }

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

  const available = categorySections.filter(section => section.products.length);
  const highlights = available.flatMap(section => section.products.slice(0, 2)).slice(0, 8).map(product => ({
    title: product.title, href: "/products/" + product.slug,
    image: productImage(product), id: product._id,
  }));
  const covers = new Map(categories.map(item => [String(item._id), imageUrl(item.image)]));
  const categoryCards = await Promise.all(catalog.map(async ({id, title, href, count, categoryIds}) => {
    let image = categoryIds.map(key => covers.get(key)).find(Boolean)
      || available.find(section => section.id === id)?.products.map(productImage).find(Boolean);
    // Some categories have no featured row or no photo among the first eight products.
    if (!image && count) {
      const photos = ProductModel.find({
        category: { $in: categoryIds },
        publishStatus: "published",
        status: "in_stock",
        $and: [inStockFilter],
      }).select("thumbnail gallery variants.image").lean().cursor();
      for await (const product of photos) {
        image = productImage(product);
        if (image) break;
      }
    }
    return { id, title, href, count, image: image || "" };
  }));
  const storyItems = stories.map(({ _id, ...story }) => ({ ...story, id: String(_id) }));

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
          previews={available.map(section => ({
            path: section.href,
            products: section.products.slice(0, 3).map(item => ({
              title: item.title, image: productImage(item), href: "/products/" + item.slug,
            })),
          }))}
          isLogin={Boolean(user)}
          userName={user?.name || null}
          partnerStatus={user?.partnerStatus}
          role={user?.role}
        />

        <main className="bn-home">
          <HeroSlider products={highlights} />
          <StoryStrip stories={storyItems} highlights={highlights} />
          <CategoryRail items={categoryCards} />
          {specialOfferProducts.length > 0 && <SpecialOffer products={specialOfferProducts} />}
          {available.slice(0, 2).map(renderSection)}
          {!available.length && !specialOfferProducts.length && (
            <p className="container text-center">در حال حاضر محصول موجودی برای نمایش نداریم.</p>
          )}
          <CategoryRail items={categoryCards} detailed />
          {available.slice(2, 3).map(renderSection)}
          <BrandRail brands={brands.map(({title,logo,slug}) => ({title,logo,slug}))} />
          {available.slice(3, 4).map(renderSection)}
          <CollectionGrid groups={available.slice(0,4).map(section => ({
            title: section.title, href: section.href,
            items: section.products.slice(0,4).map(product => ({
              title: product.title, href: "/products/" + product.slug, image: productImage(product),
            })),
          }))} />
          {available.slice(4).map(renderSection)}
          <LastSlider />
          {safeArticles.length > 0 && <div className="container">
            <LatestArticle posts={safeArticles} />
          </div>}
        </main>

        <Footer />
      </div>
    </>
  );
}
