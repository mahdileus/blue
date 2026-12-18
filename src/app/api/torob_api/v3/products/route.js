import { NextResponse } from "next/server";
import { importSPKI, jwtVerify } from "jose";
import mongoose from "mongoose";
import CategoryModel from "@/models/Category";
import CategoryPropertyModel from "@/models/CategoryProperty";

import connectToDB from "@/configs/db";
import ProductModel from "@/models/Product";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;
const MAX_LOOKUP_ITEMS = 100;
const MAX_PAGE_NUMBER = 100000;
const JWT_CLOCK_TOLERANCE_SECONDS = 60;

const OFFICIAL_TOROB_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=
-----END PUBLIC KEY-----`;

const TOROB_PUBLIC_KEY = String(
  process.env.TOROB_PUBLIC_KEY || OFFICIAL_TOROB_PUBLIC_KEY
).trim();

let publicKeyPromise = null;

function jsonError(message, status = 400) {
  return NextResponse.json(
    {
      error: message,
    },
    {
      status,
    }
  );
}

function getSiteUrl() {
  const value = String(
    process.env.NEXT_PUBLIC_APP_URL || "https://www.digi-barber.com"
  ).trim();

  return value.replace(/\/+$/, "");
}
function getImageSource(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "object") {
    return String(
      value.url || value.src || value.path || value.href || ""
    ).trim();
  }

  return String(value).trim();
}

function getConfiguredSiteHost() {
  const siteUrl = getSiteUrl();

  if (!siteUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is not configured");
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(siteUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_APP_URL must be a valid URL");
  }

  if (
    parsedUrl.protocol !== "https:" &&
    process.env.NODE_ENV === "production"
  ) {
    throw new Error("NEXT_PUBLIC_APP_URL must use HTTPS in production");
  }

  return parsedUrl.host.toLowerCase();
}

function normalizePem(value) {
  const pem = String(value || "")
    .trim()
    .replace(/\\n/g, "\n");

  if (pem.includes("BEGIN PUBLIC KEY")) {
    return pem;
  }

  return `-----BEGIN PUBLIC KEY-----\n${pem}\n-----END PUBLIC KEY-----`;
}

function getPublicKey() {
  if (!publicKeyPromise) {
    publicKeyPromise = importSPKI(
      normalizePem(TOROB_PUBLIC_KEY),
      "EdDSA"
    ).catch((error) => {
      publicKeyPromise = null;
      throw error;
    });
  }

  return publicKeyPromise;
}

function addAudienceCandidate(candidates, value) {
  if (!value) {
    return;
  }

  const host = String(value)
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:(443|80)$/, "");

  if (!host) {
    return;
  }

  candidates.add(host);

  if (host.startsWith("www.")) {
    candidates.add(host.slice(4));
    return;
  }

  if (!host.includes(":")) {
    candidates.add(`www.${host}`);
  }
}

function getAudienceCandidates(request) {
  const candidates = new Set();

  addAudienceCandidate(candidates, request.headers.get("x-forwarded-host"));
  addAudienceCandidate(candidates, request.headers.get("host"));
  addAudienceCandidate(candidates, process.env.TOROB_API_AUDIENCE);

  try {
    const siteUrl = getSiteUrl();

    if (siteUrl) {
      addAudienceCandidate(candidates, new URL(siteUrl).host);
    }
  } catch {
    // NEXT_PUBLIC_APP_URL is validated later for product URLs.
  }

  return [...candidates];
}

function getBearerToken(authorization) {
  if (!authorization) {
    return "";
  }

  const [scheme, bearerToken] = authorization.trim().split(/\s+/);

  if (scheme?.toLowerCase() !== "bearer") {
    return "";
  }

  return bearerToken || "";
}

async function verifyTorobToken(request) {
  const xTorobToken = request.headers.get("x-torob-token");
  const authorization = request.headers.get("authorization");
  const tokenVersion = request.headers.get("x-torob-token-version");
  const token = xTorobToken || getBearerToken(authorization);

  if (!token) {
    console.error("Torob authentication failed: token missing", {
      hasXTorobToken: Boolean(xTorobToken),
      hasAuthorization: Boolean(authorization),
      tokenVersion,
    });

    throw new Error("Missing Torob authentication token");
  }

  if (tokenVersion && tokenVersion !== "1") {
    throw new Error("Invalid X-Torob-Token-Version header");
  }

  const publicKey = await getPublicKey();
  const audiences = getAudienceCandidates(request);

  if (audiences.length === 0) {
    throw new Error("Unable to resolve Torob JWT audience");
  }

  try {
    await jwtVerify(token, publicKey, {
      algorithms: ["EdDSA"],
      audience: audiences,
      requiredClaims: ["aud", "exp", "nbf"],
      clockTolerance: JWT_CLOCK_TOLERANCE_SECONDS,
    });
  } catch (error) {
    console.error("Torob JWT verification failed", {
      name: error?.name,
      code: error?.code,
      message: error?.message,
      requestHost: request.headers.get("host"),
      forwardedHost: request.headers.get("x-forwarded-host"),
      expectedAudiences: audiences,
    });

    throw new Error("Invalid Torob JWT");
  }
}

function getPublishedProductQuery() {
  return {
    publishStatus: "published",
  };
}

function toSafeInteger(value, fallback = 0) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.round(number);
}

function getDiscountedPrice(price, discountPercent) {
  const normalizedPrice = Math.max(0, toSafeInteger(price));
  const normalizedDiscount = Number(discountPercent || 0);

  if (!Number.isFinite(normalizedDiscount) || normalizedDiscount <= 0) {
    return normalizedPrice;
  }

  if (normalizedDiscount >= 100) {
    return 0;
  }

  return Math.max(
    0,
    Math.round(normalizedPrice - (normalizedPrice * normalizedDiscount) / 100)
  );
}

function getVariantPrice(variant, product) {
  const oldPrice = Math.max(0, toSafeInteger(variant?.price));
  const discountPercent = Number(
    variant?.discountPercent ?? product?.discountPercent ?? 0
  );
  const currentPrice = getDiscountedPrice(oldPrice, discountPercent);

  return {
    currentPrice,
    oldPrice: oldPrice > currentPrice ? oldPrice : null,
  };
}

function getProductPrices(product, selectedVariant = null) {
  if (selectedVariant) {
    return getVariantPrice(selectedVariant, product);
  }

  const variants = Array.isArray(product?.variants) ? product.variants : [];

  if (variants.length > 0) {
    const prices = variants.map((variant) => getVariantPrice(variant, product));

    return (
      prices.reduce((cheapest, item) => {
        if (!cheapest) {
          return item;
        }

        return item.currentPrice < cheapest.currentPrice ? item : cheapest;
      }, null) || {
        currentPrice: 0,
        oldPrice: null,
      }
    );
  }

  const productPrice = Math.max(0, toSafeInteger(product?.price));

  if (productPrice > 0) {
    const currentPrice = getDiscountedPrice(
      productPrice,
      product?.discountPercent
    );

    return {
      currentPrice,
      oldPrice: currentPrice < productPrice ? productPrice : null,
    };
  }

  const rangeMin = Math.max(0, toSafeInteger(product?.priceRange?.min));

  if (rangeMin > 0) {
    return {
      currentPrice: rangeMin,
      oldPrice: null,
    };
  }

  return {
    currentPrice: 0,
    oldPrice: null,
  };
}

function isStatusAvailable(value) {
  return !value || value === "in_stock";
}

function isVariantAvailable(variant) {
  if (!variant) {
    return false;
  }

  return isStatusAvailable(variant.status) && toSafeInteger(variant.stock) > 0;
}

function getAvailability(product, selectedVariant = null) {
  if (product?.publishStatus !== "published") {
    return false;
  }

  if (selectedVariant) {
    return isVariantAvailable(selectedVariant);
  }

  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants.some(isVariantAvailable);
  }

  return (
    isStatusAvailable(product?.status) && toSafeInteger(product?.stock) > 0
  );
}

function getAbsoluteUrl(value, maxLength = 1000) {
  const rawValue = getImageSource(value);

  if (!rawValue) {
    return "";
  }

  try {
    let absoluteUrl = "";

    if (/^https?:\/\//i.test(rawValue)) {
      absoluteUrl = new URL(rawValue).toString();
    } else if (rawValue.startsWith("//")) {
      absoluteUrl = new URL(`https:${rawValue}`).toString();
    } else {
      const siteUrl = getSiteUrl();

      if (!siteUrl) {
        return "";
      }

      absoluteUrl = new URL(
        rawValue.startsWith("/") ? rawValue : `/${rawValue}`,
        `${siteUrl}/`
      ).toString();
    }

    if (!/^https?:\/\//i.test(absoluteUrl)) {
      return "";
    }

    return absoluteUrl.slice(0, maxLength);
  } catch {
    return "";
  }
}

function getImages(product, selectedVariant = null) {
  const sourceImages = [
    selectedVariant?.image,
    product?.thumbnail,
    ...(Array.isArray(product?.gallery) ? product.gallery : []),
  ];

  return [
    ...new Set(
      sourceImages
        .map((src) => getAbsoluteUrl(src))
        .filter(Boolean)
    ),
  ].slice(0, 20);
}

function getSpec(product, selectedVariant = null) {
  const spec = {};

  if (
    product?.attributes &&
    typeof product.attributes === "object" &&
    !Array.isArray(product.attributes)
  ) {
    Object.entries(product.attributes).forEach(([key, value]) => {
      if (value !== null && value !== undefined && String(value).trim()) {
        spec[String(key).slice(0, 200)] = String(value).slice(0, 500);
      }
    });
  }

  if (selectedVariant?.name) {
    spec.variant = String(selectedVariant.name).slice(0, 500);
  }

  return spec;
}

function normalizeWarrantyName(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200d]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function readWarrantyValue(source, key) {
  if (!source || !key) return undefined;

  if (source instanceof Map) {
    return source.get(key);
  }

  if (
    typeof source === "object" &&
    Object.prototype.hasOwnProperty.call(source, key)
  ) {
    return source[key];
  }

  return undefined;
}

async function loadWarrantyRules() {
  const [categories, properties] = await Promise.all([
    CategoryModel.find({})
      .select("_id parent")
      .lean(),

    CategoryPropertyModel.find({})
      .select(
        "_id name slug category kind isActive appliesToChildren sortOrder"
      )
      .sort({ sortOrder: 1, _id: 1 })
      .lean(),
  ]);

  const categoryMap = new Map(
    categories.map((category) => [
      String(category._id),
      category,
    ])
  );

  const propertiesByCategory = new Map();

  for (const property of properties) {
    const categoryId = String(property.category);

    if (!propertiesByCategory.has(categoryId)) {
      propertiesByCategory.set(categoryId, []);
    }

    propertiesByCategory.get(categoryId).push(property);
  }

  const rulesByCategory = new Map();

  for (const category of categories) {
    const rules = {
      variant: [],
      attribute: [],
    };

    const visited = new Set();
    const resolvedSlugs = new Set();

    let currentId = String(category._id);
    let isOwnCategory = true;

    while (currentId) {
      if (visited.has(currentId)) {
        throw new Error("CATEGORY_PARENT_CYCLE");
      }

      visited.add(currentId);

      const currentCategory = categoryMap.get(currentId);

      if (!currentCategory) break;

      const definitions =
        propertiesByCategory.get(currentId) || [];

      for (const property of definitions) {
        // ویژگی والد باید اجازه استفاده در فرزندان را داشته باشد.
        if (
          !isOwnCategory &&
          property.appliesToChildren !== true
        ) {
          continue;
        }

        const slug = String(property.slug || "").trim();

        if (!slug || resolvedSlugs.has(slug)) continue;

        // تعریف نزدیک‌تر نسبت به تعریف هم‌نام والد اولویت دارد.
        resolvedSlugs.add(slug);

        if (property.isActive !== true) continue;

        const name = normalizeWarrantyName(property.name);

        if (!/گارانتی|ضمانت|warranty|guarantee/i.test(name)) {
          continue;
        }

        if (property.kind === "variant") {
          rules.variant.push(slug);
        } else if (property.kind === "attribute") {
          rules.attribute.push(slug);
        }
      }

      currentId = currentCategory.parent
        ? String(currentCategory.parent)
        : "";

      isOwnCategory = false;
    }

    rulesByCategory.set(String(category._id), rules);
  }

  return rulesByCategory;
}

function getGuarantee(
  product,
  selectedVariant = null,
  warrantyRules = null
) {
  const values = [];

  // خواندن قدیمی گارانتی حفظ شده است.
  const variantWarranty =
    readWarrantyValue(selectedVariant?.options, "warranty") ??
    selectedVariant?.warranty ??
    "";

  const productWarranty =
    readWarrantyValue(product?.options, "warranty") ??
    product?.warranty ??
    "";

  function addValue(value) {
    if (Array.isArray(value)) {
      value.forEach(addValue);
      return;
    }

    if (
      value !== null &&
      value !== undefined &&
      String(value).trim()
    ) {
      values.push(String(value).trim());
    }
  }

  // مقادیر ساختاریافته در ویژگی‌های جدید نیز پشتیبانی می‌شوند.
  function addDefinedValue(value) {
    if (Array.isArray(value)) {
      value.forEach(addDefinedValue);
      return;
    }

    if (value && typeof value === "object") {
      addDefinedValue(
        value.label ??
        value.title ??
        value.name ??
        value.value
      );
      return;
    }

    if (
      typeof value === "string" ||
      typeof value === "number"
    ) {
      addValue(value);
    }
  }

  addValue(variantWarranty);
  addValue(productWarranty);

  // category در کوئری فعلی populate می‌شود و _id را دارد.
  const categoryId =
    product?.category?._id ?? product?.category;

  const rules = warrantyRules?.get(
    String(categoryId || "")
  );

  if (rules) {
    for (const key of rules.variant) {
      addDefinedValue(
        readWarrantyValue(selectedVariant?.options, key)
      );
    }

    for (const key of rules.attribute) {
      addDefinedValue(
        readWarrantyValue(product?.attributes, key)
      );
    }
  }

  return [...new Set(values)].join("، ").slice(0, 200);
}

function getPageUnique(product, variant = null) {
  const productId = String(product?._id || "");

  if (variant?._id) {
    return `${productId}_${String(variant._id)}`;
  }

  return productId;
}

function getProductUrl(product, variant = null) {
  const siteUrl = getSiteUrl();

  if (!siteUrl || !product?.slug) {
    return "";
  }

  const encodedSlug = encodeURIComponent(String(product.slug));
  const baseUrl = `${siteUrl}/products/${encodedSlug}`;

  if (variant?._id) {
    return `${baseUrl}?variant=${encodeURIComponent(String(variant._id))}`;
  }

  return baseUrl;
}

function getSelectedVariantByPageUnique(product, pageUnique) {
  if (!pageUnique || !Array.isArray(product?.variants)) {
    return null;
  }

  const productId = String(product._id);
  const prefix = `${productId}_`;

  if (!pageUnique.startsWith(prefix)) {
    return null;
  }

  const variantId = pageUnique.slice(prefix.length);

  if (!mongoose.Types.ObjectId.isValid(variantId)) {
    return null;
  }

  return (
    product.variants.find((variant) => String(variant?._id) === variantId) ||
    null
  );
}

function getVariantFromUrl(product, url) {
  const variantId = url.searchParams.get("variant");

  if (!variantId || !Array.isArray(product?.variants)) {
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(variantId)) {
    return null;
  }

  return (
    product.variants.find(
      (variant) => String(variant?._id) === String(variantId)
    ) || null
  );
}

function getProductDate(product, field) {
  const value = product?.[field];

  if (value) {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
  }

  if (field === "updatedAt") {
    const createdAt = product?.createdAt;

    if (createdAt) {
      const createdDate = new Date(createdAt);

      if (!Number.isNaN(createdDate.getTime())) {
        return createdDate.toISOString();
      }
    }
  }

  return "";
}

function toTorobProduct(
  product,
  selectedVariant = null,
  requestedPageUnique = "",
  warrantyRules = null
) {
  const prices = getProductPrices(product, selectedVariant);
  const availability = getAvailability(product, selectedVariant);
  const pageUnique =
    requestedPageUnique || getPageUnique(product, selectedVariant);
  const currentPrice = availability
    ? Math.max(0, toSafeInteger(prices.currentPrice))
    : 0;
  const productGroupId = String(product?._id || "");
  const title = String(product?.title || "").trim();
  const productUrl = getProductUrl(product, selectedVariant);


  return {
    page_unique: pageUnique.slice(0, 200),
    page_url: productUrl.slice(0, 1500),
    product_group_id: productGroupId.slice(0, 200),
    title: title.slice(0, 500),
    subtitle: product?.shortDescription
      ? String(product.shortDescription).slice(0, 500)
      : undefined,
    current_price: currentPrice,
    ...(availability && prices.oldPrice !== null
      ? {
        old_price: Math.max(0, toSafeInteger(prices.oldPrice)),
      }
      : {}),
    availability,
    category_name: product?.category?.title
      ? String(product.category.title).slice(0, 200)
      : undefined,
    image_links: getImages(product, selectedVariant),
    spec: getSpec(product, selectedVariant),
    guarantee:
      getGuarantee(product, selectedVariant, warrantyRules) ||
      undefined,
    short_desc: product?.shortDescription
      ? String(product.shortDescription).slice(0, 500)
      : undefined,
    date_added: getProductDate(product, "createdAt"),
    date_updated: getProductDate(product, "updatedAt"),
  };
}

function cleanUndefinedValues(value) {
  if (Array.isArray(value)) {
    return value.map(cleanUndefinedValues);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, cleanUndefinedValues(item)])
    );
  }

  return value;
}

function getBaseProductId(pageUnique) {
  if (typeof pageUnique !== "string" || !pageUnique.trim()) {
    return null;
  }

  const rawId = pageUnique.trim().split("_")[0];

  return mongoose.Types.ObjectId.isValid(rawId) ? rawId : null;
}

function isValidPageUniqueFormat(pageUnique) {
  if (
    typeof pageUnique !== "string" ||
    !pageUnique.trim() ||
    pageUnique.length > 200
  ) {
    return false;
  }

  const trimmed = pageUnique.trim();
  const baseProductId = getBaseProductId(trimmed);

  if (!baseProductId) {
    return false;
  }

  const parts = trimmed.split("_");

  if (parts.length === 1) {
    return true;
  }

  if (parts.length !== 2) {
    return false;
  }

  return mongoose.Types.ObjectId.isValid(parts[1]);
}

function expandProduct(product, warrantyRules) {
  if (
    Array.isArray(product?.variants) &&
    product.variants.length > 0
  ) {
    return product.variants.map((variant) =>
      toTorobProduct(
        product,
        variant,
        "",
        warrantyRules
      )
    );
  }

  return [
    toTorobProduct(
      product,
      null,
      "",
      warrantyRules
    ),
  ];
}

function decodeUrlPart(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseProductUrl(value) {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value.trim());
    const siteHost = getConfiguredSiteHost();

    if (url.protocol !== "https:" && process.env.NODE_ENV === "production") {
      return null;
    }

    if (url.host.toLowerCase() !== siteHost) {
      return null;
    }

    const segments = url.pathname.split("/").filter(Boolean).map(decodeUrlPart);
    const productsIndex = segments.indexOf("products");

    if (
      productsIndex === -1 ||
      !segments[productsIndex + 1] ||
      productsIndex !== segments.length - 2
    ) {
      return null;
    }

    return {
      url,
      slug: segments[productsIndex + 1],
      variantId: url.searchParams.get("variant"),
    };
  } catch {
    return null;
  }
}

function validateLookupArray(value, fieldName) {
  if (!Array.isArray(value)) {
    return `${fieldName} must be an array`;
  }

  if (value.length < 1 || value.length > MAX_LOOKUP_ITEMS) {
    return `${fieldName} must contain between 1 and ${MAX_LOOKUP_ITEMS} items`;
  }

  if (value.some((item) => typeof item !== "string" || !item.trim())) {
    return `${fieldName} must contain non-empty strings`;
  }

  return null;
}

async function getProductsBySlugs(slugs) {
  return ProductModel.find({
    ...getPublishedProductQuery(),
    slug: {
      $in: slugs,
    },
  })
    .populate("category", "title")
    .lean();
}

async function getProductsByIds(ids) {
  return ProductModel.find({
    ...getPublishedProductQuery(),
    _id: {
      $in: ids,
    },
  })
    .populate("category", "title")
    .lean();
}

function torobResponse({ currentPage, total, maxPages, products }) {
  return NextResponse.json({
    api_version: "torob_api_v3",
    current_page: currentPage,
    total,
    max_pages: maxPages,
    products: products.map(cleanUndefinedValues),
  });
}

export async function POST(request) {
  try {
    try {
      await verifyTorobToken(request);
    } catch {
      return jsonError("Unauthorized", 401);
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body", 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("Invalid request body", 400);
    }

    const hasPageUrls = Object.hasOwn(body, "page_urls");
    const hasPageUniques = Object.hasOwn(body, "page_uniques");
    const hasPage = Object.hasOwn(body, "page");
    const hasSort = Object.hasOwn(body, "sort");
    const hasPagination = hasPage || hasSort;

    const selectedModes = [hasPageUrls, hasPageUniques, hasPagination].filter(
      Boolean
    ).length;

    if (selectedModes !== 1) {
      return jsonError(
        "Request must contain exactly one supported format",
        400
      );
    }

    await connectToDB();

    const warrantyRules = await loadWarrantyRules();

    if (hasPageUrls) {
      const validationError = validateLookupArray(body.page_urls, "page_urls");

      if (validationError) {
        return jsonError(validationError, 400);
      }

      const parsedUrls = body.page_urls.map(parseProductUrl);

      if (parsedUrls.some((item) => !item)) {
        return jsonError(
          "page_urls must contain valid product URLs from the shop domain",
          400
        );
      }

      const slugs = [...new Set(parsedUrls.map((item) => item.slug))];
      const products = await getProductsBySlugs(slugs);

      const result = parsedUrls
        .map((parsed) => {
          const product = products.find(
            (item) => String(item.slug) === String(parsed.slug)
          );

          if (!product) {
            return null;
          }

          let selectedVariant = null;

          if (parsed.variantId) {
            selectedVariant = getVariantFromUrl(product, parsed.url);

            if (!selectedVariant) {
              return null;
            }
          }

          return toTorobProduct(
            product,
            selectedVariant,
            "",
            warrantyRules
          );
        })
        .filter(Boolean);

      return torobResponse({
        currentPage: 1,
        total: result.length,
        maxPages: 1,
        products: result,
      });
    }

    if (hasPageUniques) {
      const validationError = validateLookupArray(
        body.page_uniques,
        "page_uniques"
      );

      if (validationError) {
        return jsonError(validationError, 400);
      }

      if (body.page_uniques.some((pageUnique) => !isValidPageUniqueFormat(pageUnique))) {
        return jsonError("page_uniques contains an invalid identifier", 400);
      }

      const requestedPageUniques = body.page_uniques.map((item) => item.trim());
      const productIds = [
        ...new Set(requestedPageUniques.map(getBaseProductId).filter(Boolean)),
      ];
      const products = await getProductsByIds(productIds);

      const result = requestedPageUniques
        .map((pageUnique) => {
          const productId = getBaseProductId(pageUnique);
          const product = products.find((item) => String(item._id) === productId);

          if (!product) {
            return null;
          }

          const hasVariant = pageUnique.includes("_");
          const selectedVariant = getSelectedVariantByPageUnique(
            product,
            pageUnique
          );

          if (hasVariant && !selectedVariant) {
            return null;
          }

          return toTorobProduct(
            product,
            selectedVariant,
            pageUnique,
            warrantyRules
          );
        })
        .filter(Boolean);

      return torobResponse({
        currentPage: 1,
        total: result.length,
        maxPages: 1,
        products: result,
      });
    }

    if (!hasPage) {
      return jsonError("page parameter is not provided", 400);
    }

    if (!hasSort) {
      return jsonError("sort parameter is not provided", 400);
    }

    if (
      !Number.isInteger(body.page) ||
      body.page < 1 ||
      body.page > MAX_PAGE_NUMBER
    ) {
      return jsonError("page parameter must be an integer greater than 0", 400);
    }

    if (body.sort !== "date_added_desc" && body.sort !== "date_updated_desc") {
      return jsonError("sort parameter is invalid", 400);
    }

    const sortField =
      body.sort === "date_updated_desc"
        ? {
          updatedAt: -1,
          createdAt: -1,
          _id: -1,
        }
        : {
          createdAt: -1,
          updatedAt: -1,
          _id: -1,
        };

    const sourceProducts = await ProductModel.find(getPublishedProductQuery())
      .populate("category", "title")
      .sort(sortField)
      .lean();

    const allProducts = sourceProducts.flatMap((product) =>
      expandProduct(product, warrantyRules)
    ); const total = allProducts.length;
    const maxPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const startIndex = (body.page - 1) * PAGE_SIZE;
    const products = allProducts.slice(startIndex, startIndex + PAGE_SIZE);

    return torobResponse({
      currentPage: body.page,
      total,
      maxPages,
      products,
    });
  } catch (error) {
    console.error("Torob API v3 error:", error);

    return jsonError("Internal server error", 500);
  }
}
