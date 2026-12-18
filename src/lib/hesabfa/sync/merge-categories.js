import connectToDB from "@/configs/db";

import Category from "@/models/Category";
import Product from "@/models/Product";
import CategoryProperty from "@/models/CategoryProperty";
import Manufacturer from "@/models/Manufacturer";

/*
|--------------------------------------------------------------------------
| ترتیب مهم است:
|--------------------------------------------------------------------------
| ابتدا والدها Merge می‌شوند، سپس فرزندان.
*/

const CATEGORY_MERGES = [
  {
    legacyId: "6a7f499001c0510cd216671b",
    hesabfaId: "6aa84c31a667ab4f86068ab6",
    reason: "مواد كاشت ناخن",
  },

  {
    legacyId: "6a79841fe08841fee5a2573e",
    hesabfaId: "6aa84c31a667ab4f86068aaa",
    reason: "لاک ژل سطح اول",
  },

  {
    legacyId: "6a7f499001c0510cd2166717",
    hesabfaId: "6aa84c31a667ab4f86068b4a",
    reason: "كاشت پودر",
  },
];

async function analyzeMerge({
  legacyId,
  hesabfaId,
  reason,
}) {
  const legacy = await Category.findById(
    legacyId
  ).lean();

  const hesabfa = await Category.findById(
    hesabfaId
  ).lean();

  if (!legacy) {
    return {
      success: false,
      reason,
      code: "LEGACY_NOT_FOUND",
      legacyId,
      hesabfaId,
    };
  }

  if (!hesabfa) {
    return {
      success: false,
      reason,
      code: "HESABFA_CATEGORY_NOT_FOUND",
      legacyId,
      hesabfaId,
    };
  }

  const [
    legacyProducts,
    hesabfaProducts,
    legacyProperties,
    hesabfaProperties,
    hesabfaChildren,
    legacyChildren,
    manufacturerCount,
  ] = await Promise.all([
    Product.countDocuments({
      category: legacy._id,
    }),

    Product.countDocuments({
      category: hesabfa._id,
    }),

    CategoryProperty.countDocuments({
      category: legacy._id,
    }),

    CategoryProperty.countDocuments({
      category: hesabfa._id,
    }),

    Category.countDocuments({
      parent: hesabfa._id,
    }),

    Category.countDocuments({
      parent: legacy._id,
    }),

    Manufacturer.countDocuments({
      categories: hesabfa._id,
    }),
  ]);

  const hesabfaChildDocs =
    await Category.find({
      parent: hesabfa._id,
    })
      .select("_id title")
      .lean();

  const legacyChildDocs =
    await Category.find({
      parent: legacy._id,
    })
      .select("_id title")
      .lean();

  const legacyTitles = new Set(
    legacyChildDocs.map((item) =>
      String(item.title || "").trim()
    )
  );

  const childConflicts =
    hesabfaChildDocs.filter((child) =>
      legacyTitles.has(
        String(child.title || "").trim()
      )
    );

  return {
    success: childConflicts.length === 0,

    reason,

    legacy: {
      id: String(legacy._id),
      title: legacy.title,

      parent: legacy.parent
        ? String(legacy.parent)
        : null,

      level: legacy.level,

      fullPath:
        legacy.hesabfaFullPath || "",

      products: legacyProducts,
      properties: legacyProperties,
      children: legacyChildren,
    },

    hesabfa: {
      id: String(hesabfa._id),
      title: hesabfa.title,

      parent: hesabfa.parent
        ? String(hesabfa.parent)
        : null,

      level: hesabfa.level,

      fullPath:
        hesabfa.hesabfaFullPath || "",

      nodeName:
        hesabfa.hesabfaNodeName || "",

      nodeId:
        hesabfa.hesabfaNodeId ?? null,

      products: hesabfaProducts,
      properties: hesabfaProperties,
      children: hesabfaChildren,

      manufacturers:
        manufacturerCount,
    },

    childConflicts:
      childConflicts.map((item) => ({
        id: String(item._id),
        title: item.title,
      })),
  };
}

async function executeMerge({
  legacyId,
  hesabfaId,
}) {
  const legacy =
    await Category.findById(legacyId);

  const hesabfa =
    await Category.findById(hesabfaId);

  if (!legacy || !hesabfa) {
    throw new Error(
      "Category merge source or target not found"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | اطلاعاتی که بعد از حذف Duplicate نیاز داریم
  |--------------------------------------------------------------------------
  */

  let targetParentId =
    hesabfa.parent || null;

  const targetLevel =
    hesabfa.level;

  const targetFullPath =
    hesabfa.hesabfaFullPath || "";

  const targetNodeName =
    hesabfa.hesabfaNodeName || "";

  const targetNodeId =
    hesabfa.hesabfaNodeId ?? null;

  /*
  |--------------------------------------------------------------------------
  | اگر Parent خودش قبلاً Merge شده باشد
  |--------------------------------------------------------------------------
  |
  | مثال:
  | كاشت پودر
  | parent قبلی = Category حسابفای مواد كاشت ناخن
  |
  | ولی آن Category در مرحله قبل حذف شده و Legacy حفظ شده.
  |
  | بنابراین از FullPath والد کمک می‌گیریم.
  */

  if (targetParentId) {
    const targetParentExists =
      await Category.exists({
        _id: targetParentId,
      });

    if (!targetParentExists) {
      const parts =
        targetFullPath
          .split(":")
          .map((part) => part.trim())
          .filter(Boolean);

      if (parts.length > 1) {
        const parentPath =
          parts
            .slice(0, -1)
            .join(" : ");

        const mappedParent =
          await Category.findOne({
            hesabfaFullPath:
              parentPath,
          })
            .select("_id")
            .lean();

        targetParentId =
          mappedParent?._id || null;
      }
    }
  }

  /*
  |--------------------------------------------------------------------------
  | 1. انتقال Productها
  |--------------------------------------------------------------------------
  */

  await Product.updateMany(
    {
      category: hesabfa._id,
    },
    {
      $set: {
        category: legacy._id,
      },
    }
  );

  /*
  |--------------------------------------------------------------------------
  | 2. انتقال CategoryPropertyها
  |--------------------------------------------------------------------------
  */

  const hesabfaProperties =
    await CategoryProperty.find({
      category: hesabfa._id,
    });

  for (const property of hesabfaProperties) {
    const duplicate =
      await CategoryProperty.findOne({
        category: legacy._id,
        slug: property.slug,

        _id: {
          $ne: property._id,
        },
      });

    if (duplicate) {
      await property.deleteOne();
      continue;
    }

    property.category =
      legacy._id;

    await property.save();
  }

  /*
  |--------------------------------------------------------------------------
  | 3. انتقال فرزندان
  |--------------------------------------------------------------------------
  */

  const children =
    await Category.find({
      parent: hesabfa._id,
    });

  for (const child of children) {
    const duplicateChild =
      await Category.findOne({
        parent: legacy._id,
        title: child.title,

        _id: {
          $ne: child._id,
        },
      });

    if (duplicateChild) {
      throw new Error(
        `Child category conflict: ${child.title}`
      );
    }

    child.parent =
      legacy._id;

    await child.save();
  }

  /*
  |--------------------------------------------------------------------------
  | 4. انتقال Manufacturer referenceها
  |--------------------------------------------------------------------------
  */

  const manufacturers =
    await Manufacturer.find({
      categories: hesabfa._id,
    });

  for (const manufacturer of manufacturers) {
    const ids =
      manufacturer.categories.map(
        (id) => String(id)
      );

    const nextIds =
      ids.filter(
        (id) =>
          id !== String(hesabfa._id)
      );

    if (
      !nextIds.includes(
        String(legacy._id)
      )
    ) {
      nextIds.push(
        String(legacy._id)
      );
    }

    manufacturer.categories =
      nextIds;

    await manufacturer.save();
  }

  /*
  |--------------------------------------------------------------------------
  | 5. حالا Duplicate حسابفا حذف می‌شود
  |--------------------------------------------------------------------------
  |
  | این قسمت کلید حل E11000 است.
  |
  */

  await Category.deleteOne({
    _id: hesabfa._id,
  });

  /*
  |--------------------------------------------------------------------------
  | 6. حالا Category قدیمی را روی ساختار حسابفا می‌نشانیم
  |--------------------------------------------------------------------------
  |
  | چون Duplicate حذف شده، دیگر parent + title تکراری نداریم.
  |
  */

  legacy.parent =
    targetParentId;

  legacy.level =
    targetLevel;

  legacy.hesabfaFullPath =
    targetFullPath;

  legacy.hesabfaNodeName =
    targetNodeName;

  /*
  | اگر Legacy قبلاً NodeId معتبر داشته،
  | آن را بی‌دلیل با null جایگزین نمی‌کنیم.
  */

  if (targetNodeId != null) {
    legacy.hesabfaNodeId =
      targetNodeId;
  }

  await legacy.save();

  return {
    legacyId:
      String(legacy._id),

    removedId:
      String(hesabfa._id),

    title:
      legacy.title,

    fullPath:
      legacy.hesabfaFullPath,

    parent:
      legacy.parent
        ? String(legacy.parent)
        : null,

    level:
      legacy.level,
  };
}

export async function mergeHesabfaCategories({
  dryRun = true,
} = {}) {
  await connectToDB();

  const report = {
    dryRun,

    total:
      CATEGORY_MERGES.length,

    ready: 0,
    merged: 0,
    error: 0,

    items: [],
  };

  for (const mapping of CATEGORY_MERGES) {
    try {
      const analysis =
        await analyzeMerge(mapping);

      if (!analysis.success) {
        report.error++;

        report.items.push({
          status: "error",
          ...analysis,
        });

        continue;
      }

      report.ready++;

      if (dryRun) {
        report.items.push({
          status: "ready",
          ...analysis,
        });

        continue;
      }

      const merged =
        await executeMerge(mapping);

      report.merged++;

      report.items.push({
        status: "merged",
        ...merged,
      });
    } catch (error) {
      report.error++;

      report.items.push({
        status: "error",

        legacyId:
          mapping.legacyId,

        hesabfaId:
          mapping.hesabfaId,

        reason:
          mapping.reason,

        message:
          error?.message ||
          "Category merge failed",
      });
    }
  }

  return report;
}