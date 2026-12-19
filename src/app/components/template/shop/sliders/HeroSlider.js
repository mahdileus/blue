"use client";

import {useState, useEffect} from "react";
import {FiArrowLeft, FiChevronLeft, FiChevronRight} from "react-icons/fi";

export default function HeroSlider({ posters = [], products = [] }) {
  const [index,setIndex] = useState(0);
  const count = posters.length || products.length;
  const current = posters[index - 1];
  const product = !posters.length && products[index - 1];
  useEffect(() => {
    if (!posters.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex(value => (value + 1) % (posters.length + 1)), 6500);
    return () => clearInterval(timer);
  }, [posters.length]);
  const move = step => setIndex(value => (value + step + count + 1) % (count + 1));
  return (
    <section aria-label="پوسترهای اصلی فروشگاه" className="container relative">
      {current ? (
        <a href={/^(?:\/(?![\/\\])|https?:\/\/)/i.test(current.href || "") ? current.href : "/products"} target={current.linkTarget} rel="noopener noreferrer">
          <picture>
            {current.mobileImage && <source media="(max-width:767px)" srcSet={current.mobileImage} />}
            <img src={current.image} alt={current.title} className="w-full aspect-[1246/722] object-contain rounded-3xl" />
          </picture>
        </a>
      ) : (
        <a href={product?.href || "/products"} className="bn-hero group relative block" aria-label={product?.title || "مشاهده محصولات فروشگاه"}>
          <img src="/bluenial/02.png" alt="" width="1246" height="722" className="w-full" />
          <span className="bn-glass">
            <img alt="" src={product?.image && product.image !== "/images/default-product.png" ? product.image : "/bluenial/cf4a6dd6-1ec8-4f92-b4c1-2a9ee6d42a78.png"} className="h-4/5 max-w-[90%] object-contain drop-shadow-xl motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105" />
            <span dir="ltr">BluNail</span>
          </span>
        </a>
      )}
      <div className="bn-hero-foot">
        <a className="bn-caption" href="/products?hasDiscount=true">
          <img src="/bluenial/Bag.png" alt="" />
          <strong>دست‌ها هرگز فراموش نمی‌کنند</strong>
          <span>پیشنهادهای ویژه بلو نیل</span>
          <b>مشاهده تخفیف‌ها</b><FiArrowLeft />
        </a>
        {!!count && <div className="flex gap-2">
          <button aria-label="پوستر قبلی" type="button" onClick={() => move(-1)}><FiChevronRight /></button>
          <button aria-label="پوستر بعدی" type="button" onClick={() => move(1)}><FiChevronLeft /></button>
        </div>}
      </div>
    </section>
  );
}
