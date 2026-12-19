"use client";

import CatalogImage from "../../../module/products/CatalogImage";
import {useState} from "react";
import {FiArrowLeft, FiChevronLeft, FiChevronRight} from "react-icons/fi";

export default function HeroSlider({ products = [] }) {
  const [index,setIndex] = useState(0);
  const count = products.length;
  const product = products[index] || products[0];
  const move = step => setIndex(value => (value + step + count) % count);
  return (
    <section aria-label="پوسترهای اصلی فروشگاه" className="container relative">
        <a href={product?.href || "/products"} className="bn-hero group relative block" aria-label={product?.title || "مشاهده محصولات فروشگاه"}>
          <img src="/bluenial/02.png" alt="" width="1246" height="722" className="w-full" />
          {product && <span className="bn-glass">
            <CatalogImage name={product?.title || "ناخن"} src={product?.image} className="h-4/5 max-w-[90%] object-contain drop-shadow-xl motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105" />
            <span dir="ltr">BluNail</span>
          </span>}
        </a>
      <div className="bn-hero-foot">
        <a className="bn-caption" href="/products?hasDiscount=true">
          <img src="/bluenial/Bag.png" alt="" />
          <strong>دست‌ها هرگز فراموش نمی‌کنند</strong>
          <span>پیشنهادهای ویژه بلو نیل</span>
          <b>مشاهده تخفیف‌ها</b><FiArrowLeft />
        </a>
        {count > 1 && <div className="flex gap-2">
          <button aria-label="پوستر قبلی" type="button" onClick={() => move(-1)}><FiChevronRight /></button>
          <button aria-label="پوستر بعدی" type="button" onClick={() => move(1)}><FiChevronLeft /></button>
        </div>}
      </div>
    </section>
  );
}
