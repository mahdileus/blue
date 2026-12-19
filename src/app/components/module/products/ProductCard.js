import Link from "next/link";
import ProductPrice from "./ProductPrice";
import ProductDiscountBadge from "./ProductDiscountBadge";
import ProductAddToCartButton from "./ProductAddToCartButton";
import LikeButton from "@/utils/Like";
import { getProductPricing } from "@/utils/productPricing";

export default function ProductCard({ product }) {
  if (!product) return null;

  const pricing = product.pricing || getProductPricing(product);
  const productHref = `/products/${product.slug}`;
  const isVariable = Boolean(pricing?.isVariable);
  const isRange = Boolean(pricing?.isRange);
  const finalPrice = Number(pricing?.finalPrice) || 0;
  const basePrice = Number(pricing?.basePrice) || 0;
  const minFinalPrice = Number(pricing?.minFinalPrice ?? finalPrice) || 0;
  const maxFinalPrice = Number(pricing?.maxFinalPrice ?? minFinalPrice) || 0;
  const minBasePrice = Number(
    pricing?.minBasePrice ?? pricing?.minOriginalPrice ?? basePrice
  ) || 0;
  const discountPercent = Number(pricing?.discountPercent) || 0;
  const maxDiscountPercent = Number(
    pricing?.maxDiscountPercent ?? discountPercent
  ) || 0;
  const hasDiscount = Boolean(pricing?.hasDiscount);
  const isPartnerPrice = String(pricing?.priceType || "regular").toLowerCase() === "partner";
  const activeDiscountPercent = isVariable ? maxDiscountPercent : discountPercent;
  const imageSrc = product.image || (product.thumbnail !== "/images/default-product.png" && product.thumbnail) || product.gallery?.[0] || product.variants?.find(v => v.image)?.image || "/bluenial/Group.png";

  return (
    <article dir="rtl" className="bn-card group flex h-full min-w-0 flex-col font-yekan-bakh">
      <div className="relative">
        <Link
          href={productHref}
          aria-label={product.title || "مشاهده محصول"}
          className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-white focus-visible:outline-2 focus-visible:outline-action"
        >
          <img
            src={imageSrc}
            alt={product.alt || product.title || "تصویر محصول"}
            loading="lazy"
            className="max-h-[95%] max-w-[95%] object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105"
          />
        </Link>
        {hasDiscount && activeDiscountPercent > 0 && (
          <div className="absolute start-3 -top-[var(--card-pad)]">
            <ProductDiscountBadge percent={activeDiscountPercent} isVariable={isVariable} />
          </div>
        )}
        <div className="absolute end-0 top-0 flex size-9 items-center justify-center rounded-full bg-white/90 text-text-muted">
          <LikeButton productId={product._id} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col pt-3">
        {isPartnerPrice && (
          <span className="mb-2 self-start rounded-sm bg-fourth px-2 py-1 text-[10px] font-semibold text-action">
            قیمت ویژه همکار
          </span>
        )}
        <Link href={productHref} className="mb-3 block rounded-sm focus-visible:outline-2 focus-visible:outline-action">
          <h3 title={product.title} className="line-clamp-2 text-center min-h-12 text-xs font-semibold leading-6 text-text-dark transition-colors group-hover:text-action sm:text-[13px]">
            {product.title}
          </h3>
        </Link>
        <div className="mt-auto flex flex-row-reverse min-h-16 items-center justify-between gap-2 border-t border-border pt-3">
          <div className="min-w-0 flex-1">
            <ProductPrice
              isVariable={isVariable}
              isRange={isRange}
              hasDiscount={hasDiscount}
              finalPrice={finalPrice}
              basePrice={basePrice}
              minFinalPrice={minFinalPrice}
              maxFinalPrice={maxFinalPrice}
              minBasePrice={minBasePrice}
              isPartnerPrice={isPartnerPrice}
            />
          </div>
          <ProductAddToCartButton href={productHref} />
        </div>
      </div>
    </article>
  );
}
