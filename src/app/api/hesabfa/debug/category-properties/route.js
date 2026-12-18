import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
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
    | محصول تستی Hesabfa
    |--------------------------------------------------------------------------
    |
    | Parent:
    | sourceProductId = 36439
    | itemId = 2240
    | code = 000006
    |
    */

    const product = await Product.findOne({
      $or: [
        {
          "hesabfa.sourceProductId": "36439",
        },
        {
          "hesabfa.itemId": 2240,
        },
        {
          "hesabfa.code": "000006",
        },
      ],
    })
      .select(
        "_id title category hesabfa variants"
      )
      .lean();

    if (!product) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Product 36439 / itemId 2240 / code 000006 not found",
        },
        {
          status: 404,
        }
      );
    }

    /*
    |--------------------------------------------------------------------------
    | Category
    |--------------------------------------------------------------------------
    */

    const category = await Category.findById(
      product.category
    )
      .select(
        "_id title parent hesabfaFullPath hesabfaNodeName"
      )
      .lean();

    if (!category) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Product category not found",
        },
        {
          status: 404,
        }
      );
    }

    /*
    |--------------------------------------------------------------------------
    | پیدا کردن Category و تمام والدها
    |--------------------------------------------------------------------------
    */

    const categoryIds = [];

    let currentCategory = category;

    while (currentCategory) {
      categoryIds.push(currentCategory._id);

      if (!currentCategory.parent) {
        break;
      }

      currentCategory =
        await Category.findById(
          currentCategory.parent
        )
          .select("_id parent")
          .lean();
    }

    /*
    |--------------------------------------------------------------------------
    | Variant Properties
    |--------------------------------------------------------------------------
    |
    | propertyهای خود Category
    | +
    | propertyهای والد که appliesToChildren=true دارند
    |
    */

    const properties =
      await CategoryProperty.find({
        category: {
          $in: categoryIds,
        },

        kind: "variant",

        isActive: true,
      })
        .select(
          "name slug category valueType options appliesToChildren sortOrder"
        )
        .sort({
          sortOrder: 1,
        })
        .lean();

    /*
    |--------------------------------------------------------------------------
    | فقط propertyهای معتبر برای Product فعلی
    |--------------------------------------------------------------------------
    */

    const validProperties =
      properties.filter((property) => {
        const isOwnCategory =
          String(property.category) ===
          String(category._id);

        if (isOwnCategory) {
          return true;
        }

        return (
          property.appliesToChildren ===
          true
        );
      });

    return NextResponse.json({
      success: true,

      product: {
        id: String(product._id),

        title:
          product.title,

        category:
          String(product.category),

        hesabfa:
          product.hesabfa || {},

        variants:
          Array.isArray(product.variants)
            ? product.variants.map(
                (variant) => ({
                  id:
                    String(
                      variant._id || ""
                    ),

                  name:
                    variant.name,

                  sku:
                    variant.sku,

                  options:
                    variant.options,

                  hesabfa:
                    variant.hesabfa,
                })
              )
            : [],
      },

      category: {
        id:
          String(category._id),

        title:
          category.title,

        fullPath:
          category.hesabfaFullPath ||
          "",

        nodeName:
          category.hesabfaNodeName ||
          "",
      },

      variantProperties:
        validProperties.map(
          (property) => ({
            id:
              String(property._id),

            name:
              property.name,

            slug:
              property.slug,

            valueType:
              property.valueType,

            options:
              property.options || [],

            appliesToChildren:
              property.appliesToChildren,

            category:
              String(
                property.category
              ),
          })
        ),
    });
  } catch (error) {
    console.error(
      "[HESABFA_CATEGORY_PROPERTIES_DEBUG_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error: {
          name:
            error?.name ||
            "UnknownError",

          message:
            error?.message ||
            "Unable to load category properties",
        },
      },
      {
        status: 500,
      }
    );
  }
}