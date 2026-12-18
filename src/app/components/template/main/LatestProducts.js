"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import { FiArrowLeft, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import ProductCard from "../../module/products/ProductCard";
import CategoryIcon from "../shop/categories/CategoryIcon";
import "swiper/css";

export default function LatestProduct({
  products,
  title,
  iconKey,
  iconName,
  viewAllLink = "/products",
}) {
  const swiperRef = useRef(null);
  const [navigation, setNavigation] = useState({ previous: false, next: false });
  const validProducts = Array.isArray(products) ? products.filter(Boolean) : [];

  function updateNavigation(swiper) {
    if (!swiper || swiper.destroyed) return;

    const previous = !swiper.isLocked && !swiper.isBeginning;
    const next = !swiper.isLocked && !swiper.isEnd;

    setNavigation((current) =>
      current.previous === previous && current.next === next
        ? current
        : { previous, next }
    );
  }

  function moveSlide(direction) {
    const swiper = swiperRef.current;

    if (!swiper || swiper.destroyed || swiper.isLocked) return;

    if (direction === "previous") {
      if (!navigation.previous || swiper.isBeginning) return;
      swiper.slidePrev();
      return;
    }

    if (!navigation.next || swiper.isEnd) return;
    swiper.slideNext();
  }

  if (!validProducts.length) return null;

  const controlClass = "grid size-11 place-items-center rounded-sm border border-border bg-white text-text-dark transition-colors hover:border-primary hover:text-action focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action disabled:cursor-default disabled:opacity-30";

  return (
    <section dir="rtl" aria-label={title || "محصولات فروشگاه"} className="container bn-row relative mt-12 font-yekan-bakh md:mt-16">
      <header className="mb-5 flex items-center justify-between gap-3 md:mb-7">
        <div className="flex min-w-0 items-center gap-3">
          <CategoryIcon name={iconKey ?? iconName} className="size-5 shrink-0 text-action" />
          <h2 className="text-base font-bold leading-7 text-text-dark md:text-xl">{title}</h2>
        </div>
        <span aria-hidden="true" className="hidden h-px flex-1 bg-border md:block" />
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              aria-label="محصول قبلی"
              aria-disabled={!navigation.previous}
              onClick={() => moveSlide("previous")}
              className={controlClass}
            >
              <FiChevronRight
                aria-hidden="true"
                strokeWidth={1.5}
                className="size-[18px]"
              />
            </button>

            <button
              type="button"
              aria-label="محصول بعدی"
              aria-disabled={!navigation.next}
              onClick={() => moveSlide("next")}
              className={controlClass}
            >
              <FiChevronLeft
                aria-hidden="true"
                strokeWidth={1.5}
                className="size-[18px]"
              />
            </button>
          </div>
          <Link href={viewAllLink} className="inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-xs font-semibold text-action hover:underline focus-visible:outline-2 focus-visible:outline-action">
            مشاهده همه <FiArrowLeft aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </header>
      <Swiper
        modules={[Autoplay]}
        onSwiper={swiper => {
          swiperRef.current = swiper;
          updateNavigation(swiper);
        }}
        onSlideChange={updateNavigation}
        onResize={updateNavigation}
        onUpdate={updateNavigation}
        onLock={updateNavigation}
        onUnlock={updateNavigation}
        spaceBetween={12}
        slidesPerView={1.35}
        watchOverflow
        autoplay={validProducts.length > 1 ? {
          delay: 3500,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        } : false}
        breakpoints={{
          320: { slidesPerView: 1.35, spaceBetween: 12 },
          480: { slidesPerView: 1.6, spaceBetween: 14 },
          640: { slidesPerView: 2, spaceBetween: 16 },
          900: { slidesPerView: 3, spaceBetween: 18 },
          1200: { slidesPerView: 5, spaceBetween: 18 },
        }}
        className="!p-1 [&_.swiper-wrapper]:!items-stretch"
      >
        {validProducts.map(product => (
          <SwiperSlide key={String(product._id || product.slug)} className="!h-auto">
            <ProductCard product={product} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
