import { NextResponse } from "next/server";
import ExcelJS from "exceljs";

import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";
import CategoryModel from "@/models/Category";
import { authAdmin } from "@/utils/auth-server";
import { getOrderItemPricing } from "@/utils/productPricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SELECTED_PRODUCTS = 500;

// سقف ردیف هر شیت اکسل، با احتساب عنوان
const MAX_SHEET_ROWS = 1048576;

function errorResponse(message, status = 400) {
    return NextResponse.json(
        {
            success: false,
            message,
        },
        {
            status,
            headers: {
                "Cache-Control": "no-store",
            },
        }
    );
}

function getPublishStatusLabel(status) {
    return (
        {
            published: "منتشرشده",
            draft: "پیش‌نویس",
            archived: "بایگانی‌شده",
        }[status] || "نامشخص"
    );
}

function createSheet(workbook, priceType, index) {
    const title =
        priceType === "partner" ? "قیمت همکار" : "قیمت مشتری";

    const sheet = workbook.addWorksheet(
        index === 1 ? title : `${title} ${index}`,
        {
            views: [
                {
                    state: "frozen",
                    ySplit: 1,
                    rightToLeft: true,
                },
            ],
        }
    );

    // شناسه محصول و شناسه تنوع در خروجی وجود ندارند.
    sheet.columns = [
        { header: "ردیف", key: "rowNumber", width: 8 },
        { header: "نام محصول", key: "title", width: 55 },
        { header: "تنوع", key: "variant", width: 35 },
        { header: "دسته‌بندی", key: "category", width: 25 },
        {
            header: "قیمت نهایی (تومان)",
            key: "finalPrice",
            width: 24,
        },
    ];

    sheet.getRow(1).height = 34;

    sheet.getRow(1).eachCell((cell) => {
        cell.font = {
            name: "Tahoma",
            size: 10,
            bold: true,
            color: { argb: "FFFFFFFF" },
        };

        cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF173372" },
        };

        cell.alignment = {
            vertical: "middle",
            horizontal: "right",
            wrapText: true,
        };
    });

    sheet.getColumn("finalPrice").numFmt = "#,##0";

    return sheet;
}

export async function POST(req) {
    try {
        await connectToDB();

        const admin = await authAdmin();

        if (!admin) {
            return errorResponse(
                "برای دریافت خروجی، با حساب مدیر وارد شوید.",
                401
            );
        }

        const categories = await CategoryModel.find({})
            .select("_id title parent")
            .lean();

        const categoryMap = new Map(
            categories.map((category) => [
                String(category._id),
                category,
            ])
        );

        function getRootCategoryTitle(categoryId) {
            let current = categoryMap.get(String(categoryId || ""));

            if (!current) return "";

            const visited = new Set();

            while (current.parent) {
                const currentId = String(current._id);

                if (visited.has(currentId)) break;
                visited.add(currentId);

                const parent = categoryMap.get(String(current.parent));

                if (!parent) break;

                current = parent;
            }

            return String(current.title || "");
        }

        const body = await req.json();

        const scope = body?.scope ?? "selected";
        const priceType = body?.priceType;

        if (!["selected", "all"].includes(scope)) {
            return errorResponse("محدوده خروجی معتبر نیست.");
        }

        if (!["regular", "partner"].includes(priceType)) {
            return errorResponse("نوع قیمت معتبر نیست.");
        }

        let ids = [];
        const filter = {};

        if (scope === "selected") {
            if (
                !Array.isArray(body?.ids) ||
                body.ids.length === 0 ||
                body.ids.length > MAX_SELECTED_PRODUCTS ||
                body.ids.some(
                    (id) =>
                        typeof id !== "string" ||
                        !/^[a-f0-9]{24}$/i.test(id)
                )
            ) {
                return errorResponse(
                    "برای خروجی انتخابی، بین ۱ تا ۵۰۰ محصول انتخاب کنید."
                );
            }

            ids = [
                ...new Set(body.ids.map((id) => id.toLowerCase())),
            ];

            filter._id = { $in: ids };

            const count = await ProductModel.countDocuments(filter);

            if (count !== ids.length) {
                return errorResponse(
                    "بعضی محصولات انتخاب‌شده دیگر وجود ندارند؛ صفحه را تازه کنید.",
                    409
                );
            }
        }

        const pricingUser =
            priceType === "partner"
                ? {
                      customerType: "PARTNER",
                      partnerStatus: "APPROVED",
                  }
                : null;

        const workbook = new ExcelJS.Workbook();

        workbook.creator = "Memory Center";
        workbook.created = new Date();

        let sheetIndex = 1;
        let sheet = createSheet(workbook, priceType, sheetIndex);
        let rowNumber = 0;
        let exportedProducts = 0;

        /*
         * در حالت all هیچ محدودیت صفحه یا فیلتر انتشار نداریم.
         * محصولات به‌تدریج از دیتابیس خوانده می‌شوند.
         */
        const cursor = ProductModel.find(filter)
            .select(
                "_id title sku category publishStatus " +
                    "isVariable price discountPercent " +
                    "partnerPrice partnerDiscountPercent stock totalStock " +
                    "variants._id variants.name variants.sku " +
                    "variants.price variants.discountPercent " +
                    "variants.partnerPrice variants.partnerDiscountPercent " +
                    "variants.stock"
            )
            .sort({ _id: 1 })
            .lean()
            .cursor();

        try {
            for await (const product of cursor) {
                const hasVariants =
                    Boolean(product.isVariable) &&
                    Array.isArray(product.variants) &&
                    product.variants.length > 0;

                const variants = hasVariants
                    ? product.variants
                    : [null];

                let productHasValidRow = false;

                for (const variant of variants) {
                    const pricing = getOrderItemPricing(
                        product,
                        pricingUser,
                        variant?._id || null
                    );

                    const numbers = [
                        pricing.basePrice,
                        pricing.discountPercent,
                        pricing.finalPrice,
                        pricing.quantityAvailable,
                    ];

                    if (
                        numbers.some(
                            (value) =>
                                !Number.isFinite(value) || value < 0
                        )
                    ) {
                        const error = new Error(
                            `قیمت یا موجودی محصول «${product.title}» معتبر نیست.`
                        );

                        error.status = 422;
                        throw error;
                    }

                    // === فیلتر قیمت صفر ===
                    if (pricing.finalPrice === 0) {
                        continue;
                    }

                    if (sheet.rowCount >= MAX_SHEET_ROWS) {
                        sheetIndex += 1;
                        sheet = createSheet(
                            workbook,
                            priceType,
                            sheetIndex
                        );
                    }

                    rowNumber += 1;
                    productHasValidRow = true;

                    const row = sheet.addRow({
                        rowNumber,
                        title: String(product.title || ""),
                        variant: String(pricing.variantName || ""),
                        category: getRootCategoryTitle(product.category),
                        finalPrice: pricing.finalPrice,
                    });

                    row.font = {
                        name: "Tahoma",
                        size: 10,
                    };

                    row.alignment = {
                        vertical: "middle",
                        horizontal: "right",
                        wrapText: true,
                    };
                }

                // فقط محصولاتی که حداقل یک ردیف معتبر داشتن رو شمارش کن
                if (productHasValidRow) {
                    exportedProducts += 1;
                }
            }
        } finally {
            await cursor.close();
        }

        if (
            scope === "selected" &&
            exportedProducts === 0 &&
            ids.length > 0
        ) {
            // همه محصولات انتخاب‌شده قیمت صفر داشتن
            return errorResponse(
                "هیچ‌کدام از محصولات انتخاب‌شده قیمت معتبر (غیر صفر) ندارند.",
                404
            );
        }

        if (rowNumber === 0) {
            return errorResponse(
                "محصولی با قیمت غیر صفر برای تهیه خروجی وجود ندارد.",
                404
            );
        }

        for (const worksheet of workbook.worksheets) {
            worksheet.autoFilter = {
                from: "A1",
                to: `E${worksheet.rowCount}`,
            };

            // تنظیم چاپ و خروجی PDF
            worksheet.pageSetup = {
                paperSize: 9, // A4
                orientation: "landscape",
                fitToPage: true,
                fitToWidth: 1,
                fitToHeight: 0, // تعداد صفحات عمودی آزاد
                horizontalCentered: true,
                printArea: `A1:E${worksheet.rowCount}`,
                printTitlesRow: "1:1",
                margins: {
                    left: 0.25,
                    right: 0.25,
                    top: 0.4,
                    bottom: 0.4,
                    header: 0.15,
                    footer: 0.2,
                },
            };

            worksheet.headerFooter.oddFooter =
                "صفحه &P از &N";

            worksheet.eachRow((row, rowNumber) => {
                row.height = rowNumber === 1 ? 32 : 42;

                row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
                    cell.font = {
                        name: "Tahoma",
                        size: 10,
                        bold: rowNumber === 1,
                        color: {
                            argb: rowNumber === 1
                                ? "FFFFFFFF"
                                : "FF111827",
                        },
                    };

                    cell.alignment = {
                        vertical: "middle",
                        horizontal: columnNumber === 1 || columnNumber === 5
                            ? "center"
                            : "right",
                        wrapText: true,
                    };

                    cell.border = {
                        top: {
                            style: "thin",
                            color: { argb: "FFD1D5DB" },
                        },
                        bottom: {
                            style: "thin",
                            color: { argb: "FFD1D5DB" },
                        },
                        left: {
                            style: "thin",
                            color: { argb: "FFD1D5DB" },
                        },
                        right: {
                            style: "thin",
                            color: { argb: "FFD1D5DB" },
                        },
                    };

                    cell.fill = {
                        type: "pattern",
                        pattern: "solid",
                        fgColor: {
                            argb: rowNumber === 1
                                ? "FF173372"
                                : rowNumber % 2 === 0
                                  ? "FFF3F6FA"
                                  : "FFFFFFFF",
                        },
                    };
                });
            });
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const date = new Date().toISOString().slice(0, 10);
        const filename =
            `products-${scope}-${priceType}-${date}.xlsx`;

        return new Response(new Uint8Array(buffer), {
            status: 200,
            headers: {
                "Content-Type":
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "Content-Disposition":
                    `attachment; filename="${filename}"`,
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
            },
        });
    } catch (error) {
        if (error instanceof SyntaxError) {
            return errorResponse("اطلاعات درخواست معتبر نیست.");
        }

        if (error?.status === 422) {
            return errorResponse(error.message, 422);
        }

        console.error("Admin products export failed:", {
            name: error?.name,
            message: error?.message,
        });

        return errorResponse(
            "ساخت فایل اکسل انجام نشد؛ دوباره تلاش کنید.",
            500
        );
    }
}