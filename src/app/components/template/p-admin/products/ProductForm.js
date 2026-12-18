
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import swal from "sweetalert";

import {
  Save,
  LoaderCircle,
  ArrowRight,
  PackageCheck,
  AlertCircle,
  Layers3,
} from "lucide-react";

import ProductBasicInfo from "./ProductBasicInfo";
import ProductMedia from "./ProductMedia";
import ProductVariants from "./ProductVariants";
import ProductAttributes from "./ProductAttributes";
import ProductSEO from "./ProductSEO";
import ProductSimplePricing from "./ProductSimplePricing";

function getId(value) {
  if (!value) return "";
  return String(value?._id || value);
}

function getCategoryChain(categoryId, categories = []) {
  if (!categoryId) return [];

  const byId = new Map(
    categories.map((item) => [
      getId(item._id),
      item,
    ])
  );

  const ids = [];
  const visited = new Set();

  let currentId = getId(categoryId);

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);

    const category = byId.get(currentId);
    if (!category) break;

    ids.push(currentId);
    currentId = getId(category.parent);
  }

  return ids;
}

function sanitizeAttributes(
  attributes = {},
  allowedAttributes = []
) {
  const allowedKeys = new Set(
    allowedAttributes.map((item) => item.slug)
  );

  const next = {};

  for (const [key, value] of Object.entries(
    attributes || {}
  )) {
    if (allowedKeys.has(key)) {
      next[key] = value;
    }
  }

  return next;
}

function sanitizeVariants(
  variants = [],
  allowedVariants = []
) {
  const allowedKeys = new Set(
    allowedVariants.map((item) => item.slug)
  );

  return (variants || []).map((variant) => {
    const nextOptions = {};

    for (const [key, value] of Object.entries(
      variant?.options || {}
    )) {
      if (allowedKeys.has(key)) {
        nextOptions[key] = value;
      }
    }

    return {
      ...variant,
      options: nextOptions,
    };
  });
}

function createInitialForm(product) {
  return {
    title: product?.title || "",
    slug: product?.slug || "",
    longDescription: product?.longDescription || "",
    shortDescription: product?.shortDescription || "",
    category: getId(product?.category),
    manufacturer: getId(product?.manufacturer),
    publishStatus: product?.publishStatus || "draft",
    tags: Array.isArray(product?.tags)
      ? product.tags.join(", ")
      : product?.tags || "",
    badge: product?.badge || "",
    seoTitle: product?.seo?.title || "",
    seoDescription: product?.seo?.description || "",
    price: product?.price ?? "",
    discountPercent: product?.discountPercent ?? "",
    partnerPrice: product?.partnerPrice ?? "",
    partnerDiscountPercent:
      product?.partnerDiscountPercent ?? "",
    stock: product?.stock ?? "",
  };
}

export default function ProductForm({
  categories = [],
  manufacturers = [],
  categoryProperties = [],
  product = null,
}) {
  const router = useRouter();
  const isEditing = Boolean(product?._id);

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState(() =>
    createInitialForm(product)
  );

  const [variants, setVariants] = useState(
    product?.variants || []
  );

  const [attributes, setAttributes] = useState(
    product?.attributes || {}
  );

  const [thumbnail, setThumbnail] = useState(null);
  const [gallery, setGallery] = useState([]);

  const [thumbnailPreview, setThumbnailPreview] = useState(
    product?.thumbnail || null
  );

  const [galleryPreview, setGalleryPreview] = useState(
    product?.gallery || []
  );

  const [deleteGallery, setDeleteGallery] = useState([]);

  // Reset state when editing a different product
  useEffect(() => {
    setForm(createInitialForm(product));
    setVariants(product?.variants || []);
    setAttributes(product?.attributes || {});

    setThumbnail(null);
    setGallery([]);

    setThumbnailPreview(product?.thumbnail || null);
    setGalleryPreview(product?.gallery || []);
    setDeleteGallery([]);
  }, [product]);

  // Properties inherited from category and parents
  const allowedProperties = useMemo(() => {
    const categoryChain = getCategoryChain(
      form.category,
      categories
    );

    const categorySet = new Set(categoryChain);

    const matched = (categoryProperties || []).filter(
      (property) => {
        const categoryId = getId(property.category);
        return categorySet.has(categoryId);
      }
    );

    return {
      attributes: matched.filter(
        (item) => item.kind === "attribute"
      ),
      variants: matched.filter(
        (item) => item.kind === "variant"
      ),
    };
  }, [
    form.category,
    categories,
    categoryProperties,
  ]);

  // Remove properties that don't belong to selected category
  useEffect(() => {
    setAttributes((previous) =>
      sanitizeAttributes(
        previous,
        allowedProperties.attributes
      )
    );

    setVariants((previous) =>
      sanitizeVariants(
        previous,
        allowedProperties.variants
      )
    );
  }, [allowedProperties]);

  const removeGalleryImage = useCallback((image) => {
    setGalleryPreview((previous) =>
      previous.filter((item) => item !== image)
    );

    setDeleteGallery((previous) => {
      if (previous.includes(image)) return previous;
      return [...previous, image];
    });
  }, []);

  const buildVariantName = useCallback(
    (variant) => {
      return allowedProperties.variants
        .map((property) => {
          const value =
            variant?.options?.[property.slug];

          if (Array.isArray(value)) {
            return value.join(" / ");
          }

          return value;
        })
        .filter(Boolean)
        .join(" / ");
    },
    [allowedProperties.variants]
  );

  const submit = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (!String(form.title || "").trim()) {
      await swal({
        title: "عنوان محصول الزامی است",
        text: "لطفاً عنوان محصول را وارد کنید.",
        icon: "warning",
        button: "باشه",
      });
      return;
    }

    if (!form.category) {
      await swal({
        title: "دسته‌بندی انتخاب نشده",
        text: "لطفاً دسته‌بندی محصول را مشخص کنید.",
        icon: "warning",
        button: "باشه",
      });
      return;
    }


    if (variants.length === 0) {
      const numericFields = [
        { key: "price", label: "قیمت مشتری", required: true },
        { key: "discountPercent", label: "تخفیف مشتری", percent: true },
        { key: "partnerPrice", label: "قیمت همکار" },
        {
          key: "partnerDiscountPercent",
          label: "تخفیف همکار",
          percent: true,
        },
        { key: "stock", label: "موجودی", required: true, integer: true },
      ];

      for (const field of numericFields) {
        const raw = String(form[field.key] ?? "").trim();

        if (raw === "") {
          if (!field.required) continue;

          await swal({
            title: "اطلاعات ناقص",
            text: `${field.label} را وارد کنید.`,
            icon: "warning",
            button: "باشه",
          });
          return;
        }

        const value = Number(raw);

        const invalid =
          !Number.isFinite(value) ||
          value < 0 ||
          (field.integer && !Number.isInteger(value)) ||
          (field.percent &&
            (!Number.isInteger(value) || value > 99));

        if (invalid) {
          await swal({
            title: "مقدار نامعتبر",
            text: field.percent
              ? `${field.label} باید عدد صحیح بین صفر تا ۹۹ باشد.`
              : `${field.label} باید عدد غیرمنفی${field.integer ? " و صحیح" : ""
              } باشد.`,
            icon: "warning",
            button: "باشه",
          });
          return;
        }
      }
    }

    setLoading(true);

    try {
      const body = new FormData();

      const normalizedVariants = (variants || [])
        .map((variant) => {
          const generatedName =
            buildVariantName(variant);

          return {
            ...variant,
            name: String(
              variant?.name || generatedName || ""
            ).trim(),
          };
        })
        .filter((variant) => {
          const hasName = Boolean(
            String(variant?.name || "").trim()
          );

          const hasOptions =
            Object.keys(variant?.options || {}).length > 0;

          const hasPrice =
            variant?.price !== "" &&
            variant?.price !== null &&
            variant?.price !== undefined;

          return hasName || hasOptions || hasPrice;
        });

      const normalizedAttributes = sanitizeAttributes(
        attributes,
        allowedProperties.attributes
      );

      const safeNormalizedVariants = sanitizeVariants(
        normalizedVariants,
        allowedProperties.variants
      );

      // Preserve existing FormData field names
      for (const [key, value] of Object.entries(form)) {
        body.append(key, value ?? "");
      }

      body.append(
        "variants",
        JSON.stringify(safeNormalizedVariants)
      );

      body.append(
        "attributes",
        JSON.stringify(normalizedAttributes)
      );

      for (const image of deleteGallery) {
        body.append("removedGallery", image);
      }

      if (thumbnail) {
        body.append("thumbnail", thumbnail);
      }

      for (const image of gallery) {
        body.append("gallery", image);
      }

      const url = isEditing
        ? `/api/admin/products/${product._id}`
        : "/api/admin/products";

      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        body,
      });

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || data?.success === false) {
        throw new Error(
          data?.message ||
          data?.error ||
          "خطا در ثبت اطلاعات محصول"
        );
      }

      await swal({
        title: "عملیات موفق",
        text: isEditing
          ? "محصول با موفقیت ویرایش شد."
          : "محصول با موفقیت ثبت شد.",
        icon: "success",
        button: "تأیید",
      });

      router.push("/p-admin/products");
      router.refresh();
    } catch (error) {
      console.error("Product form submit error:", error);

      await swal({
        title: "خطا در ذخیره محصول",
        text:
          error?.message ||
          "مشکلی در ثبت محصول رخ داده است.",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      dir="rtl"
      onSubmit={submit}
      className="min-w-0 space-y-5"
    >
      {/* Form information */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ebe9f3] bg-white px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
            <Layers3 className="h-5 w-5" />
          </div>

          <div>
            <p className="text-xs font-bold text-[#141414]">
              {isEditing
                ? "ویرایش اطلاعات محصول"
                : "ثبت اطلاعات محصول جدید"}
            </p>

            <p className="mt-1 text-[11px] text-[#5b6e94]">
              اطلاعات، تصاویر، تنوع‌ها و تنظیمات سئو را تکمیل کنید
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] px-3 py-1.5 text-[11px] font-medium text-[#526582]">
          <PackageCheck className="h-3.5 w-3.5" />
          {isEditing ? "حالت ویرایش" : "محصول جدید"}
        </span>
      </div>

      {/* Main sections */}
      <ProductBasicInfo
        form={form}
        setForm={setForm}
        categories={categories}
        manufacturers={manufacturers}
      />

      <ProductMedia
        setThumbnail={setThumbnail}
        setGallery={setGallery}
        thumbnailPreview={thumbnailPreview}
        setThumbnailPreview={setThumbnailPreview}
        galleryPreview={galleryPreview}
        removeGalleryImage={removeGalleryImage}
      />

      {variants.length === 0 && (
        <ProductSimplePricing
          form={form}
          setForm={setForm}
        />
      )}

      <ProductVariants
        variants={variants}
        setVariants={setVariants}
        variantDefinitions={allowedProperties.variants}
      />

      <ProductAttributes
        attributes={attributes}
        setAttributes={setAttributes}
        attributeDefinitions={allowedProperties.attributes}
      />

      <ProductSEO
        form={form}
        setForm={setForm}
      />

      {/* Sticky footer */}
      <div className="sticky bottom-3 z-20 rounded-2xl border border-[#ebe9f3] bg-white/95 p-3 shadow-[0_8px_30px_rgba(16,38,87,0.1)] backdrop-blur-md sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-[#5b6e94]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

            <p className="text-[11px] leading-6">
              قبل از ذخیره، اطلاعات محصول و قیمت‌ها را بررسی کنید.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                router.push("/p-admin/products")
              }
              disabled={loading}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-[#ebe9f3] bg-white px-4 text-xs font-semibold text-[#526582] transition-colors hover:bg-[#f8f9fb] disabled:opacity-50 sm:flex-none"
            >
              <ArrowRight className="h-4 w-4" />
              انصراف
            </button>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {loading ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  در حال ذخیره...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isEditing
                    ? "ذخیره تغییرات"
                    : "ثبت محصول"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
