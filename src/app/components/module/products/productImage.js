export const BLUE_NAIL_LOGO = "/bluenial/Group.png";

export function imageUrl(value) {
  const src = typeof value === "string" ? value.trim() : value?.url;
  if (typeof src !== "string" || !src.trim()) return "";
  const path = src.split(/[?#]/)[0];
  return /(?:^|\/)images\/(?:default-product|default\/product|placeholder-product)\.png$/i.test(path)
    || path === BLUE_NAIL_LOGO ? "" : src.trim();
}

export function productImage(product = {}) {
  const gallery = Array.isArray(product?.gallery) ? product.gallery : [];
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  return [product?.image, product?.thumbnail, ...gallery, ...variants.map(v => v?.image)]
    .map(imageUrl).find(Boolean) || "";
}
