import ProductColors from "./ProductColors";
import ProductFeatures from "./ProductFeatures";

export default function ProductInfo({ product, colors = [], features = [], selectedVariant, onSelectColor, selectableStock, totalProductStock }) {
  const variantId = selectedVariant?._id ?? selectedVariant?.id;
  const selected = colors.find(color => variantId != null && [color?.variant?._id, color?.variant?.id, color?.variant, color?.id].some(id => id != null && String(id) === String(variantId)))
    || colors.find(color => color?.selected) || colors[0];
  const stock = product?.isVariable
    ? Number(selectableStock) || 0
    : Number(selectableStock ?? totalProductStock) || 0;
  const available = product?.publishStatus === "published" &&
    product?.status !== "out_of_stock" && stock > 0;
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2 text-xs">
      <span className={available ? "text-green" : "text-red"}>{available ? "موجود در انبار" : "ناموجود"}</span>
      {product?.isVariable && <span className="text-text-muted">محصول متغیر</span>}
    </div>
    <h1 className="text-lg font-semibold leading-8 text-text md:text-2xl">{product?.title}</h1>
    {product?.slug && <p className="break-words text-xs text-text-muted">کد محصول <bdi>{product.slug}</bdi></p>}
    {product?.shortDescription && <p className="text-sm leading-8 text-text-muted">{product.shortDescription}</p>}
    <ProductColors colors={colors} selectedColor={selected} onChange={onSelectColor} />
    <ProductFeatures features={features} />
  </div>;
}
