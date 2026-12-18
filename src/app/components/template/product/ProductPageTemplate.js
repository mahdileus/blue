"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";

import { getProductPricing } from "@/utils/productPricing";

import { useAddToCart } from "@/hooks/useCart";
import { useCartStore } from "@/stores/useCartStore";

import ProductBreadcrumb from "./ProductBreadcrumb";
import ProductGallery from "./ProductGallery";
import ProductInfo from "./ProductInfo";
import ProductPurchaseBox from "./ProductPurchaseBox";
import ProductDetailsTabs from "./ProductDetailsTabs";
import ProductDetailsSections from "./ProductDetailsSections";
const COLOR_MAP = {
  قرمز: "#ef4444",
  آبی: "#3b82f6",
  زرد: "#eab308",
  سبز: "#22c55e",
  مشکی: "#000000",
  سفید: "#ffffff",
  خاکستری: "#6b7280",
  طوسی: "#9ca3af",
  "نقره‌ای": "#c0c0c0",
  طلایی: "#ffd700",
  نارنجی: "#f97316",
  بنفش: "#a855f7",
  صورتی: "#ec4899",
  "قهوه‌ای": "#92400e",
};

function getColorValue(colorName) {
  return COLOR_MAP[colorName] || "#e5e7eb";
}


function formatPrice(value) {
  return (Number(value) || 0).toLocaleString("fa-IR");
}

function getValidVariants(product) {
  if (!product?.isVariable || !Array.isArray(product?.variants)) return [];

  return product.variants.filter((variant) => {
    const price = Number(variant?.price);
    return !Number.isNaN(price) && price >= 0;
  });
}

function getDefaultVariant(product) {
  const variants = getValidVariants(product);
  if (!variants.length) return null;

  return (
    variants.find((variant) => variant.isDefault) ||
    variants.find((variant) => Number(variant?.stock) > 0) ||
    variants[0]
  );
}

function getSelectableStock(product, selectedVariant) {
  if (product?.isVariable) {
    return Number(selectedVariant?.stock) || 0;
  }

  return Number(product?.stock) || 0;
}

function getTotalProductStock(product) {
  if (product?.isVariable && Array.isArray(product?.variants)) {
    return product.variants.reduce((sum, variant) => {
      return sum + (Number(variant?.stock) || 0);
    }, 0);
  }

  return Number(product?.stock) || 0;
}

function isPurchasable(product) {
  if (!product) return false;
  if (product.publishStatus !== "published") return false;
  if (product.status === "out_of_stock") return false;
  return true;
}

function normalizeColorsFromVariants(product, selectedVariant) {
  if (!product?.isVariable || !Array.isArray(product?.variants)) return [];

  return product.variants.map((variant, index) => {
    const colorName =
      variant?.color ||
      variant?.attributes?.color ||
      variant?.attributes?.["رنگ"] ||
      variant?.name ||
      `مدل ${index + 1}`;

    return {
      id: variant._id || index,
      name: colorName,
      value: getColorValue(colorName),
      selected: selectedVariant?._id === variant?._id,
      variant,
      stock: Number(variant?.stock) || 0,
      pricing: variant?.pricing || getProductPricing(product, variant),
    };
  });
}


function getAttributeKey(attribute) {
  return (
    attribute?.slug ||
    attribute?.key ||
    attribute?.name ||
    attribute?.propertySlug ||
    attribute?.propertyName ||
    attribute?.property
  );
}

function getAttributeValue(attribute) {
  if (!attribute || typeof attribute !== "object") return attribute;

  if ("value" in attribute) return attribute.value;
  if ("values" in attribute) return attribute.values;
  if ("selectedValue" in attribute) return attribute.selectedValue;

  return "";
}

function normalizeAttributes(attributes) {
  if (!attributes) return {};

  if (Array.isArray(attributes)) {
    return attributes.reduce((result, attribute) => {
      const key = getAttributeKey(attribute);
      const value = getAttributeValue(attribute);

      if (key) {
        result[String(key)] = value;
      }

      return result;
    }, {});
  }

  if (typeof attributes === "object") {
    return attributes;
  }

  return {};
}

function getOptionLabel(property, value) {
  if (!Array.isArray(property?.options)) return value;

  const option = property.options.find((item) => {
    if (typeof item === "string") return item === value;

    return (
      item?.value === value ||
      item?.label === value ||
      item?.title === value ||
      item?.name === value
    );
  });

  if (!option) return value;

  if (typeof option === "string") return option;

  return option.label || option.title || option.name || option.value || value;
}

function formatFeatureValue(value, property) {
  if (value === undefined || value === null || value === "") return "";

  if (Array.isArray(value)) {
    return value
      .map((item) => formatFeatureValue(item, property))
      .filter(Boolean)
      .join("، ");
  }

  if (typeof value === "boolean") {
    return value ? "دارد" : "ندارد";
  }

  if (typeof value === "object") {
    return value.label || value.title || value.name || value.value || "";
  }

  const optionLabel = getOptionLabel(property, String(value));
  const unit = property?.unit ? ` ${property.unit}` : "";

  return `${optionLabel}${unit}`;
}

function normalizeFeaturesFromCategory(product, categoryProperties = []) {
  const attributes = normalizeAttributes(product?.attributes);

  if (!Object.keys(attributes).length || !categoryProperties.length) {
    return [];
  }

  return categoryProperties
    .map((property) => {
      if (!property) return null;

      const key = property.slug || property.name;
      const rawValue = attributes[key];
      const value = formatFeatureValue(rawValue, property);

      if (!value) return null;

      return {
        label: property.name || property.title || property.slug,
        value,
      };
    })
    .filter(Boolean);
}



function normalizeProductFeatures(product) {
  if (!Array.isArray(product?.features)) return [];

  return product.features
    .map((feature) => {
      if (typeof feature === "string") {
        return {
          label: "ویژگی",
          value: feature,
        };
      }

      const label = feature?.label || feature?.title || feature?.name || feature?.key;
      const value = formatFeatureValue(feature?.value ?? feature?.description);

      if (!label || !value) return null;

      return {
        label,
        value,
      };
    })
    .filter(Boolean);
}

function normalizeFeaturesFallback(product) {
  const attributes = normalizeAttributes(product?.attributes);

  return Object.entries(attributes)
    .map(([key, value]) => {
      const normalizedValue = formatFeatureValue(value);

      if (!normalizedValue) return null;

      return {
        label: key,
        value: normalizedValue,
      };
    })
    .filter(Boolean);
}

export default function ProductPageTemplate({
  product,
  categoryProperties = [],
}) {
  const initSession = useCartStore((state) => state.initSession);
  const hydrated = useCartStore((state) => state.hydrated);
  const openCart = useCartStore((state) => state.openCart);
  const cartItems = useCartStore((state) => state.items);

  useEffect(() => {
    if (hydrated) initSession?.();
  }, [hydrated, initSession]);

  const defaultVariant = useMemo(() => getDefaultVariant(product), [product]);
  const [selectedVariant, setSelectedVariant] = useState(defaultVariant);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariant(defaultVariant);
    setQuantity(1);
  }, [defaultVariant]);

  const addToCart = useAddToCart();

  const pricing = useMemo(() => {
    if (product?.isVariable && selectedVariant) {
      return selectedVariant?.pricing || getProductPricing(product, selectedVariant);
    }

    return product?.pricing || getProductPricing(product);
  }, [product, selectedVariant]);

  const selectableStock = useMemo(() => {
    return getSelectableStock(product, selectedVariant);
  }, [product, selectedVariant]);

  const totalProductStock = useMemo(() => {
    return getTotalProductStock(product);
  }, [product]);

  const canBuy = useMemo(() => {
    if (!isPurchasable(product)) return false;

    if (product?.isVariable) {
      return Boolean(selectedVariant?._id) && selectableStock > 0;
    }

    return selectableStock > 0;
  }, [product, selectedVariant, selectableStock]);

  const gallery = useMemo(() => {
    return [product?.thumbnail, ...(product?.gallery || [])].filter(Boolean);
  }, [product]);

  const currentInCart = useMemo(() => {
    const existingItem = cartItems.find((item) => {
      if (product?.isVariable && selectedVariant?._id) {
        return (
          item.productId === product._id &&
          item.variantId === selectedVariant._id
        );
      }

      return item.productId === product?._id;
    });

    return existingItem?.quantity ?? 0;
  }, [cartItems, product, selectedVariant]);

  const colors = useMemo(() => {
    // اول چک می‌کنیم variant ها رنگ دارند یا نه
    const variantColors = normalizeColorsFromVariants(product, selectedVariant);
    if (variantColors.length > 0) {
      return variantColors;
    }

    // پیدا کردن property رنگ از categoryProperties
    const colorProperty = categoryProperties.find(
      (prop) => prop.slug === "color"
    );

    if (!colorProperty?.options?.length) {
      return Array.isArray(product?.colors) ? product.colors : [];
    }

    // استخراج رنگ‌های محصول از attributes
    const productAttributes = normalizeAttributes(product?.attributes);
    const productColors = productAttributes?.color ?? productAttributes?.["رنگ"];

    if (!productColors) {
      return [];
    }

    const productColorArray = Array.isArray(productColors)
      ? productColors
      : [productColors];

    // فیلتر کردن options بر اساس رنگ‌های واقعی محصول
    return colorProperty.options
      .filter((colorName) => productColorArray.includes(colorName))
      .map((colorName, index) => ({
        id: index,
        name: colorName,
        value: getColorValue(colorName),
      }));
  }, [product, selectedVariant, categoryProperties]);





  const features = useMemo(() => {
    const categoryFeatures = normalizeFeaturesFromCategory(
      product,
      categoryProperties
    );

    if (categoryFeatures.length > 0) return categoryFeatures;

    const productFeatures = normalizeProductFeatures(product);
    if (productFeatures.length > 0) return productFeatures;

    return normalizeFeaturesFallback(product);
  }, [product, categoryProperties]);

  const breadcrumbItems = useMemo(() => {
    const items = [{ title: "خانه", href: "/" }];

    const categoryBreadcrumb = Array.isArray(product?.categoryBreadcrumb)
      ? product.categoryBreadcrumb
      : [];

    categoryBreadcrumb.forEach((category, index) => {
      const path = categoryBreadcrumb
        .slice(0, index + 1)
        .map((item) => item.slug)
        .filter(Boolean)
        .join("/");

      if (category.title && path) {
        items.push({
          title: category.title,
          href: `/products/category/${path}`,
        });
      }
    });

    items.push({
      title: product?.title || "محصول",
      href: `/products/${product?.slug}`,
    });

    return items;
  }, [product]);


  const handleSelectColor = (color) => {
    if (!product?.variants?.length) return;

    const variant =
      color.variant ||
      product.variants.find((v) => v._id === color.id);

    if (!variant) return;

    setSelectedVariant(variant);
    setQuantity(1);
  };


  const handleQuantityChange = (newQuantity) => {
    if (newQuantity < 1) return;

    if (newQuantity > selectableStock) {
      toast.error(`حداکثر ${formatPrice(selectableStock)} عدد موجود است`);
      return;
    }

    setQuantity(newQuantity);
  };

  const handleAddToCart = async () => {
    if (!isPurchasable(product)) {
      if (product?.publishStatus !== "published") {
        toast.error("این محصول در حال حاضر قابل خرید نیست");
        return;
      }

      if (product?.status === "out_of_stock" || selectableStock < 1) {
        toast.error("محصول ناموجود است");
        return;
      }
    }

    if (product?.isVariable && !selectedVariant?._id) {
      toast.error("لطفاً ابتدا مدل مورد نظر را انتخاب کنید");
      return;
    }

    if (selectableStock < 1) {
      toast.error("محصول ناموجود است");
      return;
    }

    if (currentInCart + quantity > selectableStock) {
      toast.error(
        `حداکثر ${formatPrice(selectableStock)} عدد موجود است (${formatPrice(
          currentInCart
        )} عدد در سبد شماست)`
      );
      return;
    }

    const payload = {
      productId: product._id,
      quantity,
      ...(product?.isVariable && selectedVariant?._id
        ? { variantId: selectedVariant._id }
        : {}),
    };

    try {
      await addToCart.mutateAsync(payload);
      toast.success("محصول به سبد اضافه شد");
      openCart?.();
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error(error?.message || "خطا در افزودن به سبد");
    }
  };

  const detailsSections = {
    specifications: features,
    review: product?.longDescription || product?.shortDescription || "",
    comments: product?.comments || [],
  };




  return (
    <main dir="rtl" className="min-h-screen min-w-0 bg-white pb-12 pt-4 font-yekan-bakh text-text-dark md:pb-16 md:pt-6">
      <ProductBreadcrumb items={breadcrumbItems} />

      <section className="container mt-6 min-w-0 md:mt-9">
        <div className="grid min-w-0 items-start gap-7 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(260px,0.75fr)]">
          <div className="min-w-0">
            <ProductGallery gallery={gallery} title={product?.title} />
          </div>

          <div className="min-w-0">
            <ProductInfo
              product={product}
              colors={colors}
              features={features}
              selectedVariant={selectedVariant}
              onSelectColor={handleSelectColor}
              pricing={pricing}
              selectableStock={selectableStock}
              totalProductStock={totalProductStock}
            />
          </div>

          <aside className="min-w-0 rounded-3xl border border-border bg-linear-to-bl from-primary/5 to-white p-5 lg:col-span-2 xl:sticky xl:top-6 xl:col-span-1">
            <ProductPurchaseBox
              product={product}
              pricing={pricing}
              quantity={quantity}
              onIncrease={() => handleQuantityChange(quantity + 1)}
              onDecrease={() => handleQuantityChange(quantity - 1)}
              onAddToCart={handleAddToCart}
              canBuy={canBuy}
              isLoading={addToCart.isPending}
              selectableStock={selectableStock}
            />
          </aside>
        </div>
      </section>

      <section className="container mt-10 min-w-0 md:mt-14" aria-label="جزئیات محصول">
        <ProductDetailsTabs />
        <ProductDetailsSections sections={detailsSections} />
      </section>
    </main>
  );




}
