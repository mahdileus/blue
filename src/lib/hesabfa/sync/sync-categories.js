import { createHash } from "crypto";

import connectToDB from "@/configs/db";
import Category from "@/models/Category";

import {
  getProductCategories,
} from "@/lib/hesabfa/index.js";

function createCategorySlug(title, fullPath) {
  const normalized = String(title || "category")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  const hash = createHash("sha1")
    .update(String(fullPath || title))
    .digest("hex")
    .slice(0, 8);

  return `${normalized || "category"}-${hash}`;
}

function normalizeCategoryTree(data) {
  if (!data) return [];

  // ساختار واقعی حسابفا
  if (data.Root) {
    return [data.Root];
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data.List)) {
    return data.List;
  }

  return [data];
}

function flattenCategories(nodes, parentPath = null, level = 0) {
  const result = [];

  for (const node of nodes || []) {
    const title =
      String(node?.Name || "").trim();

    const fullPath =
      String(node?.FullPath || "").trim();

    if (!title || !fullPath) {
      continue;
    }

    result.push({
      title,
      fullPath,
      parentPath,
      level,
    });

    const children =
      Array.isArray(node?.Children)
        ? node.Children
        : [];

    if (children.length) {
      result.push(
        ...flattenCategories(
          children,
          fullPath,
          level + 1
        )
      );
    }
  }

  return result;
}

export async function syncHesabfaCategories({
  dryRun = true,
} = {}) {
  await connectToDB();

  const raw =
    await getProductCategories();

  const tree =
    normalizeCategoryTree(raw);

  const categories =
    flattenCategories(tree);

  // والد همیشه باید قبل از فرزند پردازش شود.
  categories.sort(
    (a, b) => a.level - b.level
  );

  const report = {
    total: categories.length,
    create: 0,
    update: 0,
    unchanged: 0,
    error: 0,

    samples: {
      create: [],
      update: [],
      error: [],
    },
  };

  const pathToMongoId = new Map();

  for (const source of categories) {
    try {
      let existing =
        await Category.findOne({
          hesabfaFullPath:
            source.fullPath,
        });

      /*
       * برای Categoryهای قدیمی سایت که هنوز
       * hesabfaFullPath ندارند.
       *
       * فقط وقتی title + parent دقیقاً Match باشد
       * آنها را به حسابفا متصل می‌کنیم.
       */
      if (!existing) {
        let parentId = null;

        if (source.parentPath) {
          parentId =
            pathToMongoId.get(
              source.parentPath
            ) || null;
        }

        existing =
          await Category.findOne({
            title: source.title,
            parent: parentId,
          });
      }

      let parentId = null;

      if (source.parentPath) {
        parentId =
          pathToMongoId.get(
            source.parentPath
          ) || null;
      }

      if (!existing) {
        report.create++;

        if (
          report.samples.create.length <
          20
        ) {
          report.samples.create.push({
            title: source.title,
            fullPath: source.fullPath,
            level: source.level,
          });
        }

        if (dryRun) {
          continue;
        }

        const category =
          await Category.create({
            title: source.title,

            slug: createCategorySlug(
              source.title,
              source.fullPath
            ),

            parent: parentId,

            level: source.level,

            isActive: true,

            hesabfaNodeName:
              source.title,

            hesabfaFullPath:
              source.fullPath,
          });

        pathToMongoId.set(
          source.fullPath,
          category._id
        );

        continue;
      }

      pathToMongoId.set(
        source.fullPath,
        existing._id
      );

      const changes = {};

      if (
        existing.hesabfaFullPath !==
        source.fullPath
      ) {
        changes.hesabfaFullPath =
          source.fullPath;
      }

      if (
        existing.hesabfaNodeName !==
        source.title
      ) {
        changes.hesabfaNodeName =
          source.title;
      }

      if (
        Number(existing.level) !==
        Number(source.level)
      ) {
        changes.level =
          source.level;
      }

      const existingParent =
        existing.parent
          ? String(existing.parent)
          : null;

      const targetParent =
        parentId
          ? String(parentId)
          : null;

      if (
        existingParent !== targetParent
      ) {
        changes.parent =
          parentId;
      }

      if (
        Object.keys(changes).length === 0
      ) {
        report.unchanged++;
        continue;
      }

      report.update++;

      if (
        report.samples.update.length <
        20
      ) {
        report.samples.update.push({
          id: String(existing._id),
          title: existing.title,
          fullPath: source.fullPath,
          changes,
        });
      }

      if (!dryRun) {
        Object.assign(
          existing,
          changes
        );

        await existing.save();
      }
    } catch (error) {
      report.error++;

      if (
        report.samples.error.length <
        50
      ) {
        report.samples.error.push({
          title: source.title,
          fullPath: source.fullPath,
          message:
            error?.message ||
            "Category sync failed",
        });
      }
    }
  }

  return report;
}