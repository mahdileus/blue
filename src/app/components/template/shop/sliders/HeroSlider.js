"use client";

import Slideres from "./Slideres";

export default function HeroSlider() {
  return (
    <section
      aria-label="پوسترهای اصلی فروشگاه"
      className="container relative mt-2"
    >
      <a href="/products" className="bn-hero group relative block" aria-label="مشاهده محصولات فروشگاه">
        <img src="/bluenial/02.png" alt="" width="1246" height="722" className="w-full" />
        <span className="bn-glass">
          <img alt="" src="/bluenial/cf4a6dd6-1ec8-4f92-b4c1-2a9ee6d42a78.png" className="h-4/5 max-w-[90%] object-contain drop-shadow-xl motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105" />
          <span dir="ltr">BluNail</span>
        </span>
        <span className="bn-caption"><strong>دست‌ها هرگز فراموش نمی‌کنند</strong><span>مشاهده محصولات ←</span></span>
      </a>
      <Slideres
        type="main"
        wrapperClassName="mt-6 w-full"
        showPagination
        roundedClassName="rounded-2xl"
      />
    </section>
  );
}