import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import Category from "@/models/Category";
import Product from "@/models/Product";
import CategoryProperty from "@/models/CategoryProperty";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    await connectToDB();

    /*
    |--------------------------------------------------------------------------
    | Categoryهای قدیمی
    |--------------------------------------------------------------------------
    |
    | Categoryهایی که هنوز به Hesabfa FullPath متصل نشده‌اند.
    |
    */

    const legacyCategories = await Category.find({
      $or: [
        { hesabfaFullPath: { $exists: false } },
        { hesabfaFullPath: "" },
        { hesabfaFullPath: null },
      ],
    })
      .select(
        "_id title parent level hesabfaNodeId hesabfaNodeName hesabfaFullPath"
      )
      .lean();

    const candidates = [];

    for (const legacy of legacyCategories) {
      /*
      |--------------------------------------------------------------------------
      | Category حسابفا با همان عنوان
      |--------------------------------------------------------------------------
      */

      const syncedMatches = await Category.find({
        _id: { $ne: legacy._id },

        title: legacy.title,

        hesabfaFullPath: {
          $exists: true,
          $nin: ["", null],
        },
      })
        .select(
          "_id title parent level hesabfaNodeId hesabfaNodeName hesabfaFullPath"
        )
        .lean();

      if (syncedMatches.length === 0) {
        continue;
      }

      /*
      |--------------------------------------------------------------------------
      | تعداد Productهای متصل به Category قدیمی
      |--------------------------------------------------------------------------
      */

      const productsCount =
        await Product.countDocuments({
          category: legacy._id,
        });

      /*
      |--------------------------------------------------------------------------
      | تعداد Propertyهای متصل
      |--------------------------------------------------------------------------
      */

      const propertiesCount =
        await CategoryProperty.countDocuments({
          category: legacy._id,
        });

      candidates.push({
        legacy: {
          id: String(legacy._id),
          title: legacy.title,

          parent:
            legacy.parent
              ? String(legacy.parent)
              : null,

          fullPath:
            legacy.hesabfaFullPath || "",

          nodeId:
            legacy.hesabfaNodeId ?? null,

          nodeName:
            legacy.hesabfaNodeName || "",

          productsCount,
          propertiesCount,
        },

        hesabfaMatches:
          syncedMatches.map((category) => ({
            id: String(category._id),

            title: category.title,

            parent:
              category.parent
                ? String(category.parent)
                : null,

            level:
              category.level,

            fullPath:
              category.hesabfaFullPath,

            nodeId:
              category.hesabfaNodeId ?? null,

            nodeName:
              category.hesabfaNodeName || "",
          })),

        safeToAutoMerge:
          syncedMatches.length === 1,
      });
    }

    return NextResponse.json({
      success: true,

      stats: {
        legacyCategories:
          legacyCategories.length,

        duplicateCandidates:
          candidates.length,

        safeToAutoMerge:
          candidates.filter(
            (item) =>
              item.safeToAutoMerge
          ).length,

        ambiguous:
          candidates.filter(
            (item) =>
              !item.safeToAutoMerge
          ).length,
      },

      candidates,
    });
  } catch (error) {
    console.error(
      "[HESABFA_CATEGORY_DUPLICATES_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error: {
          message:
            error?.message ||
            "Unable to analyze category duplicates",
        },
      },
      {
        status: 500,
      }
    );
  }
}