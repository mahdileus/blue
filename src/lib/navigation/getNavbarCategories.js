import "server-only";

import { cache } from "react";
import connectToDB from "@/configs/db";
import Category from "@/models/Category";

// یکسان‌سازی حروف فارسی و عربی
function normalizeTitle(value = "") {
  return String(value)
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getParentId(parent) {
  if (!parent) return null;

  return String(parent._id ?? parent);
}

function sortCategories(a, b) {
  const orderA = Number(a?.sortOrder) || 0;
  const orderB = Number(b?.sortOrder) || 0;

  return (
    orderA - orderB ||
    String(a?.title || "").localeCompare(
      String(b?.title || ""),
      "fa"
    )
  );
}

function isVisibleCategory(category) {
  return Boolean(category?.title && category?.slug);
}

// ساخت مسیر کامل دسته‌بندی؛ والد «کالا» در URL حفظ می‌شود.
function categoryPath(node, nodes) {
  const slugs = [];
  const visited = new Set();

  let current = node;

  while (current && !visited.has(current.id)) {
    visited.add(current.id);

    if (current.slug) {
      slugs.unshift(current.slug);
    }

    current = current.parentId
      ? nodes.get(current.parentId)
      : null;
  }

  if (!slugs.length) return "/products";

  return `/products/category/${slugs
    .map((slug) => encodeURIComponent(slug))
    .join("/")}`;
}

// لینک‌های زیرمجموعه‌های عمیق‌تر هر بخش
function flattenChildren(
  children = [],
  nodes,
  visited = new Set()
) {
  const result = [];

  for (const child of children) {
    if (visited.has(child.id)) continue;

    visited.add(child.id);

    if (isVisibleCategory(child)) {
      result.push({
        name: child.title,
        path: categoryPath(child, nodes),
      });
    }

    result.push(
      ...flattenChildren(child.children, nodes, visited)
    );
  }

  return result;
}

async function loadNavbarCategories() {
  await connectToDB();

  const categories = await Category.find({
    isActive: true,
  })
    .select("_id title slug parent sortOrder")
    .lean();

  if (!categories.length) {
    console.warn(
      "[DIGI_BARBER_NAVBAR] هیچ دسته‌بندی فعالی پیدا نشد."
    );

    return [];
  }

  const nodes = new Map();

  // ساخت نقشه دسته‌بندی‌ها
  for (const category of categories) {
    const id = String(category._id);

    nodes.set(id, {
      id,
      title: String(category.title || "").trim(),
      slug: String(category.slug || "").trim(),
      parentId: getParentId(category.parent),
      sortOrder: Number(category.sortOrder) || 0,
      children: [],
    });
  }

  // اتصال هر دسته به والد خودش
  for (const node of nodes.values()) {
    if (!node.parentId || node.parentId === node.id) {
      continue;
    }

    const parent = nodes.get(node.parentId);

    if (parent) {
      parent.children.push(node);
    }
  }

  // مرتب‌سازی زیرمجموعه‌ها
  for (const node of nodes.values()) {
    node.children.sort(sortCategories);
  }

  const allNodes = [...nodes.values()];

  const rootCategories = allNodes
    .filter((node) => !node.parentId)
    .sort(sortCategories);

  const isProductsRoot = (node) =>
    ["کالا", "کالاها"].includes(
      normalizeTitle(node.title)
    );

  // ابتدا والد اصلی بررسی می‌شود؛ سپس سایر دسته‌ها.
  const productsRoot =
    rootCategories.find(isProductsRoot) ||
    allNodes.find(isProductsRoot);

  // ستون راست:
  // فرزندان «کالا» بدون نمایش خود آن
  const mainCategories = (
    productsRoot
      ? productsRoot.children
      : rootCategories
  )
    .filter(isVisibleCategory)
    .sort(sortCategories);

  if (!mainCategories.length) {
    console.warn(
      "[DIGI_BARBER_NAVBAR] دسته اصلی قابل نمایش پیدا نشد؛ فرزندان کالا، وضعیت فعال و اسلاگ‌ها را بررسی کنید."
    );

    return [];
  }

  return mainCategories.map((category) => ({
    title: category.title,
    path: categoryPath(category, nodes),

    // ستون چپ: زیرمجموعه‌های مستقیم دسته اصلی
    sections: category.children
      .filter(isVisibleCategory)
      .map((section) => ({
        title: section.title,
        path: categoryPath(section, nodes),

        // زیرمجموعه‌های عمیق‌تر زیر عنوان هر بخش
        items: flattenChildren(
          section.children,
          nodes,
          new Set([category.id, section.id])
        ),
      })),
  }));
}

export const getNavbarCategories = cache(
  loadNavbarCategories
);