import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import slugify from "slugify";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";
import { authAdmin } from "@/utils/auth-server";
import { uploadImage } from "@/lib/uploadImage";

function safeParseJSON(value, fallback) {
    try {
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
}

function parseOptionalNumber(value, fallback = null) {
    if (value === undefined || value === null || value === "") return fallback;
    const num = Number(value);
    return Number.isNaN(num) ? NaN : num;
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\\]\\\]/g, "\\$&");
}

function normalizePlainObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value;
}

async function getCategoryWithAncestors(categoryId) {
    const ids = [];
    let currentId = categoryId;

    while (currentId) {
        const category = await Category.findById(currentId).select("_id parent").lean();
        if (!category) break;
        ids.push(category._id);
        currentId = category.parent;
    }

    return ids;
}

function validatePropertyValue(property, value) {
    if (value === undefined || value === null || value === "") {
        return {
            ok: !property.isRequired,
            value,
            error: `${property.name} الزامی است`,
        };
    }

    if (property.valueType === "number") {
        const numberValue = Number(value);

        if (Number.isNaN(numberValue)) {
            return {
                ok: false,
                error: `${property.name} باید عددی باشد`,
            };
        }

        return {
            ok: true,
            value: numberValue,
        };
    }

    if (property.valueType === "boolean") {
        if (typeof value === "boolean") {
            return { ok: true, value };
        }

        if (value === "true" || value === "1") {
            return { ok: true, value: true };
        }

        if (value === "false" || value === "0") {
            return { ok: true, value: false };
        }

        return {
            ok: false,
            error: `${property.name} باید صحیح یا غلط باشد`,
        };
    }

    if (property.valueType === "select") {
        if (property.isMultiple) {
            const values = Array.isArray(value) ? value : [value];

            const invalidValue = values.find(
                (item) => !property.options.includes(String(item))
            );

            if (invalidValue) {
                return {
                    ok: false,
                    error: `مقدار "${invalidValue}" برای ${property.name} معتبر نیست`,
                };
            }

            return {
                ok: true,
                value: values.map(String),
            };
        }

        if (!property.options.includes(String(value))) {
            return {
                ok: false,
                error: `مقدار "${value}" برای ${property.name} معتبر نیست`,
            };
        }

        return {
            ok: true,
            value: String(value),
        };
    }

    return {
        ok: true,
        value: String(value).trim(),
    };
}

function validateValuesAgainstProperties(values, properties, label) {
    const normalizedValues = normalizePlainObject(values);
    const propertyMap = new Map(properties.map((property) => [property.slug, property]));
    const cleanValues = {};

    for (const key of Object.keys(normalizedValues)) {
        const property = propertyMap.get(key);

        if (!property) {
            return {
                ok: false,
                error: `${label} "${key}" برای این دسته‌بندی مجاز نیست`,
            };
        }

        const result = validatePropertyValue(property, normalizedValues[key]);

        if (!result.ok) {
            return {
                ok: false,
                error: result.error,
            };
        }

        if (result.value !== undefined && result.value !== null && result.value !== "") {
            cleanValues[key] = result.value;
        }
    }

    for (const property of properties) {
        if (!property.isRequired) continue;

        const value = cleanValues[property.slug];

        if (value === undefined || value === null || value === "") {
            return {
                ok: false,
                error: `${label} "${property.name}" الزامی است`,
            };
        }
    }

    return {
        ok: true,
        values: cleanValues,
    };
}

async function getAllowedCategoryProperties(categoryId) {
    const categoryIds = await getCategoryWithAncestors(categoryId);

    const properties = await CategoryProperty.find({
        category: { $in: categoryIds },
        isActive: true,
    }).lean();

    const orderMap = new Map(
        categoryIds.map((id, index) => [id.toString(), index])
    );

    const sortedProperties = [...properties].sort((a, b) => {
        const aIndex = orderMap.get(a.category?.toString()) ?? 9999;
        const bIndex = orderMap.get(b.category?.toString()) ?? 9999;

        if (aIndex !== bIndex) return aIndex - bIndex;

        const aSort = a.sortOrder ?? 0;
        const bSort = b.sortOrder ?? 0;
        if (aSort !== bSort) return aSort - bSort;

        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    });

    const uniqueBySlug = new Map();

    for (const property of sortedProperties) {
        if (!property?.slug) continue;
        if (!uniqueBySlug.has(property.slug)) {
            uniqueBySlug.set(property.slug, property);
        }
    }

    const finalProperties = [...uniqueBySlug.values()];

    return {
        attributes: finalProperties.filter((property) => property.kind === "attribute"),
        variants: finalProperties.filter((property) => property.kind === "variant"),
    };
}


export async function GET(request) {
    try {
        const admin = await authAdmin();
        if (!admin) {
            return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
        }

        await connectToDB();

        const { searchParams } = new URL(request.url);

        const page = Math.max(1, Number(searchParams.get("page") || 1));
        const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));

        const q = String(searchParams.get("q") || "").trim();
        const category = String(searchParams.get("category") || "").trim();
        const manufacturer = String(searchParams.get("manufacturer") || "").trim();
        const publishStatus = String(searchParams.get("publishStatus") || "").trim();

        const filter = {};

        if (q) {
            const regex = { $regex: escapeRegex(q), $options: "i" };
            filter.$or = [
                { title: regex },
                { slug: regex },
                { sku: regex },
                { shortDescription: regex },
            ];
        }

        if (category && mongoose.Types.ObjectId.isValid(category)) {
            filter.category = category;
        }

        if (manufacturer) {
            if (manufacturer === "none" || manufacturer === "null") {
                filter.manufacturer = null;
            } else if (mongoose.Types.ObjectId.isValid(manufacturer)) {
                filter.manufacturer = manufacturer;
            }
        }

        if (publishStatus) {
            filter.publishStatus = publishStatus;
        }

        const [items, total] = await Promise.all([
            Product.find(filter)
                .populate("category", "title slug")
                .populate("manufacturer", "title slug")
                .select(
                    "title slug sku category manufacturer price discountPercent partnerPrice partnerDiscountPercent totalStock publishStatus isVariable createdAt updatedAt thumbnail"
                )
                .sort({ createdAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Product.countDocuments(filter),
        ]);

        const pages = Math.ceil(total / limit);

        return NextResponse.json({
            success: true,
            items,
            pagination: {
                total,
                pages,
                page,
                limit,
                hasMore: page < pages,
            },
        });
    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                message: error.message || "خطا در دریافت محصولات",
            },
            { status: 500 }
        );
    }
}

export async function POST(request) {
    try {
        const admin = await authAdmin();
        if (!admin) {
            return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
        }

        await connectToDB();

        const formData = await request.formData();

        const title = formData.get("title")?.toString().trim();
        const category = formData.get("category")?.toString().trim();
        const priceRaw = formData.get("price");
        const discountPercent = parseOptionalNumber(formData.get("discountPercent"), 0);
        const partnerPriceRaw = formData.get("partnerPrice");
        const partnerDiscountPercent = parseOptionalNumber(
            formData.get("partnerDiscountPercent"),
            0
        );

        if (!title || !category) {
            return NextResponse.json(
                { success: false, message: "عنوان و دسته‌بندی الزامی هستند" },
                { status: 422 }
            );
        }

        if (!mongoose.Types.ObjectId.isValid(category)) {
            return NextResponse.json(
                { success: false, message: "دسته‌بندی نامعتبر است" },
                { status: 422 }
            );
        }

        const parsedPrice = parseOptionalNumber(priceRaw, null);

        if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
            return NextResponse.json(
                { success: false, message: "قیمت نامعتبر است" },
                { status: 422 }
            );
        }

        if (
            Number.isNaN(discountPercent) ||
            discountPercent < 0 ||
            discountPercent > 99
        ) {
            return NextResponse.json(
                { success: false, message: "درصد تخفیف باید بین 0 تا 99 باشد" },
                { status: 422 }
            );
        }

        const parsedPartnerPrice = parseOptionalNumber(partnerPriceRaw, null);

        if (
            parsedPartnerPrice !== null &&
            (Number.isNaN(parsedPartnerPrice) || parsedPartnerPrice < 0)
        ) {
            return NextResponse.json(
                { success: false, message: "قیمت همکار نامعتبر است" },
                { status: 422 }
            );
        }

        if (
            Number.isNaN(partnerDiscountPercent) ||
            partnerDiscountPercent < 0 ||
            partnerDiscountPercent > 99
        ) {
            return NextResponse.json(
                { success: false, message: "درصد تخفیف همکار باید بین 0 تا 99 باشد" },
                { status: 422 }
            );
        }

        const categoryExists = await Category.findById(category).lean();
        if (!categoryExists) {
            return NextResponse.json(
                { success: false, message: "دسته‌بندی نامعتبر است" },
                { status: 422 }
            );
        }
        const allowedProperties = await getAllowedCategoryProperties(category);
        const rawAttributes = safeParseJSON(formData.get("attributes")?.toString(), {});

        console.log("[PRODUCT POST] category:", category);
        console.log(
            "[PRODUCT POST] allowed attribute slugs:",
            allowedProperties.attributes.map((item) => item.slug)
        );
        console.log(
            "[PRODUCT POST] allowed variant slugs:",
            allowedProperties.variants.map((item) => item.slug)
        );
        console.log("[PRODUCT POST] rawAttributes:", rawAttributes);




        const manufacturerId = formData.get("manufacturer")?.toString().trim() || "";

        if (manufacturerId) {
            if (!mongoose.Types.ObjectId.isValid(manufacturerId)) {
                return NextResponse.json(
                    { success: false, message: "تولیدکننده نامعتبر است" },
                    { status: 422 }
                );
            }

            const manufacturerExists = await Manufacturer.findById(manufacturerId).lean();

            if (!manufacturerExists) {
                return NextResponse.json(
                    { success: false, message: "تولیدکننده نامعتبر است" },
                    { status: 422 }
                );
            }
        }

        let thumbnail = "/images/default-product.png";
        const thumbnailFile = formData.get("thumbnail");

        if (thumbnailFile && thumbnailFile.size > 0) {
            thumbnail = await uploadImage(thumbnailFile);
        }

        const gallery = [];
        const galleryFiles = formData.getAll("gallery");

        for (const file of galleryFiles) {
            if (file && file.size > 0) {
                gallery.push(await uploadImage(file));
            }
        }

        const rawSlug = formData.get("slug")?.toString().trim() || title;
        let slug = slugify(rawSlug, { lower: true, strict: true });

        const slugExists = await Product.findOne({ slug }).lean();
        if (slugExists) {
            slug = `${slug}-${randomUUID().slice(0, 6)}`;
        }

        const variantsRaw = safeParseJSON(formData.get("variants")?.toString(), []);

        const variants = Array.isArray(variantsRaw)
            ? variantsRaw
                .filter((item) => item && item.name?.toString().trim())
                .map((item, index) => ({
                    name: item.name?.toString().trim() || `variant-${index + 1}`,
                    sku: item.sku?.toString().trim() || "",
                    price: parseOptionalNumber(item.price, null),
                    discountPercent: parseOptionalNumber(item.discountPercent, 0),
                    partnerPrice: parseOptionalNumber(item.partnerPrice, null),
                    partnerDiscountPercent: parseOptionalNumber(
                        item.partnerDiscountPercent,
                        0
                    ),
                    stock: parseOptionalNumber(item.stock, 0),
                    image: item.image?.toString() || "",
                    isDefault: Boolean(item.isDefault),
                    options: normalizePlainObject(item.options),
                }))
            : [];

        const hasVariants = variants.length > 0;

        for (const variant of variants) {
            if (
                variant.price === null ||
                variant.price === undefined ||
                Number.isNaN(variant.price) ||
                variant.price < 0
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message: `قیمت Variant "${variant.name}" الزامی یا نامعتبر است`,
                    },
                    { status: 422 }
                );
            }

            if (
                Number.isNaN(variant.discountPercent) ||
                variant.discountPercent < 0 ||
                variant.discountPercent > 99
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message: `تخفیف Variant "${variant.name}" باید بین 0 تا 99 باشد`,
                    },
                    { status: 422 }
                );
            }

            if (
                variant.partnerPrice !== null &&
                variant.partnerPrice !== undefined &&
                (Number.isNaN(variant.partnerPrice) || variant.partnerPrice < 0)
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message: `قیمت همکار Variant "${variant.name}" نامعتبر است`,
                    },
                    { status: 422 }
                );
            }

            if (
                Number.isNaN(variant.partnerDiscountPercent) ||
                variant.partnerDiscountPercent < 0 ||
                variant.partnerDiscountPercent > 99
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        message: `تخفیف همکار Variant "${variant.name}" باید بین 0 تا 99 باشد`,
                    },
                    { status: 422 }
                );
            }

            if (Number.isNaN(variant.stock) || variant.stock < 0) {
                return NextResponse.json(
                    {
                        success: false,
                        message: `موجودی Variant "${variant.name}" نامعتبر است`,
                    },
                    { status: 422 }
                );
            }

            const variantOptionsValidation = validateValuesAgainstProperties(
                variant.options,
                allowedProperties.variants,
                `گزینه Variant "${variant.name}"`
            );

            if (!variantOptionsValidation.ok) {
                return NextResponse.json(
                    { success: false, message: variantOptionsValidation.error },
                    { status: 422 }
                );
            }

            variant.options = variantOptionsValidation.values;
        }

        if (!hasVariants && parsedPrice === null) {
            return NextResponse.json(
                { success: false, message: "قیمت الزامی است" },
                { status: 422 }
            );
        }



        const attributesValidation = validateValuesAgainstProperties(
            rawAttributes,
            allowedProperties.attributes,
            "ویژگی"
        );

        if (!attributesValidation.ok) {
            return NextResponse.json(
                { success: false, message: attributesValidation.error },
                { status: 422 }
            );
        }

        const attributes = attributesValidation.values;

        const price = hasVariants
            ? parsedPrice ?? Math.min(...variants.map((variant) => variant.price))
            : parsedPrice;

        const stock = hasVariants
            ? variants.reduce((sum, variant) => sum + (variant.stock || 0), 0)
            : parseOptionalNumber(formData.get("stock"), 0);

        if (Number.isNaN(stock) || stock < 0) {
            return NextResponse.json(
                { success: false, message: "موجودی محصول نامعتبر است" },
                { status: 422 }
            );
        }

        const product = await Product.create({
            title,
            slug,
            sku: formData.get("sku")?.toString().trim() || undefined,
            price,
            discountPercent,
            partnerPrice: parsedPartnerPrice ?? undefined,
            partnerDiscountPercent,
            condition: formData.get("condition") || "new",
            category,
            manufacturer: manufacturerId || null,
            stock,
            shortDescription: formData.get("shortDescription") || "",
            longDescription: formData.get("longDescription") || "",
            thumbnail,
            gallery,
            badges: safeParseJSON(formData.get("badges")?.toString(), []),
            variants,
            attributes,
            tags: safeParseJSON(formData.get("tags")?.toString(), []),
            seo: {
                title: formData.get("seoTitle") || undefined,
                description: formData.get("seoDescription") || undefined,
                keywords: safeParseJSON(formData.get("seoKeywords")?.toString(), []),
            },
            publishStatus: formData.get("publishStatus") || "draft",
            isVariable: hasVariants,
        });

        return NextResponse.json(
            {
                success: true,
                message: "محصول ایجاد شد",
                item: product,
            },
            { status: 201 }
        );
    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                message:
                    process.env.NODE_ENV === "development" ? error.message : "خطای سرور",
            },
            { status: 500 }
        );
    }
}
