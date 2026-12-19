export function productImage(product) {
  return [product.image, product.thumbnail, ...(product.gallery || []),
    ...(product.variants || []).map(variant => variant?.image)]
    .find(src => typeof src === "string" && src.trim() &&
      !/^\/images\/(default-product|default\/product)\.png/.test(src)) || "";
}
