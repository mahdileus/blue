"use client";

import { useRef } from "react";
import { Pagination, A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import SpecialOfferIntro from "./SpecialOfferIntro";
import ProductCard from "@/app/components/module/products/ProductCard";

import "swiper/css";
import "swiper/css/pagination";

export default function SpecialOffer({ products = [] }) {
  const slider = useRef(null);
  const items = Array.isArray(products)
    ? products.filter(Boolean)
    : [];

  if (!items.length) return null;

  return (
    <section
      dir="rtl"
      aria-label="پیشنهادهای ویژه بلو نیل"
      className="bn-deals font-yekan-bakh"
    >
      <div className="site-container flex flex-col gap-5 py-5 lg:flex-row lg:items-stretch lg:gap-6">
        <SpecialOfferIntro slider={slider} />

        <div className="min-w-0 flex-1">
          <Swiper
            onSwiper={instance => { slider.current = instance; }}
            rewind
            dir="rtl"
            modules={[Pagination, A11y]}
            slidesPerView={1}
            spaceBetween={8}
            speed={450}
            watchOverflow
            pagination={{
              clickable: true,
              bulletElement: "button",
              renderBullet: (index, className) =>
                `<button type="button" class="${className}" aria-label="نمایش گروه محصولات ${index + 1}"></button>`,
            }}
            a11y={{
              enabled: true,
              paginationBulletMessage:
                "نمایش گروه محصولات {{index}}",
              slideLabelMessage:
                "محصول {{index}} از {{slidesLength}}",
            }}
            breakpoints={{
              400: {
                slidesPerView: 1.7,
                spaceBetween: 10,
              },
              540: {
                slidesPerView: 2.2,
                spaceBetween: 10,
              },
              768: {
                slidesPerView: 3,
                spaceBetween: 12,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 12,
              },
              1280: {
                slidesPerView: 5,
                spaceBetween: 12,
              },
            }}
            className="special-offer-minimal"
          >
            {items.map((product) => (
              <SwiperSlide
                key={String(product._id || product.slug)}
                className="h-auto!"
              >
                <ProductCard product={product} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}