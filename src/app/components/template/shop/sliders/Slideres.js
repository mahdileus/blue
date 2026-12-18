"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { Swiper, SwiperSlide } from "swiper/react";
import {
  Pagination,
  Autoplay,
  EffectFade,
  A11y,
} from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-fade";

import usePosters from "@/hooks/usePosters";

export default function Slideres({
  type = "main",
  wrapperClassName = "",
  sliderClassName = "",
  showNavigation = false,
  showPagination = false,
  roundedClassName = "rounded-sm",
  loadingClassName =
    "bg-light-gray animate-pulse motion-reduce:animate-none",
}) {
  const swiperRef = useRef(null);
  const { posters, loading } = usePosters(type);

  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const updateMotion = () => {
      setReducedMotion(media.matches);
    };

    updateMotion();
    media.addEventListener("change", updateMotion);

    return () => {
      media.removeEventListener("change", updateMotion);
    };
  }, []);

  const slides = Array.isArray(posters)
    ? posters.filter((item) => item?.image)
    : [];

  const hasMultiple = slides.length > 1;

  const showControls =
    hasMultiple && (showNavigation || showPagination);

  function updateHeight() {
    const swiper = swiperRef.current;

    if (!swiper || swiper.destroyed) return;

    swiper.updateAutoHeight(0);
  }

  if (loading) {
    return (
      <div
        className={wrapperClassName}
        role="status"
        aria-label="در حال بارگذاری پوسترها"
      >
        <div
          className={`
            w-full aspect-[4/3] md:aspect-[2048/600]
            ${roundedClassName}
            ${loadingClassName}
          `}
        />
      </div>
    );
  }

  if (!slides.length) return null;

  return (
    <div
      dir="rtl"
      role="region"
      aria-label="پیشنهادهای دیجی باربر"
      className={`min-w-0 ${wrapperClassName}`}
      onFocusCapture={() => {
        swiperRef.current?.autoplay?.stop();
      }}
    >
      <Swiper
        key={reducedMotion ? "reduced-motion" : "animated"}
        dir="rtl"
        modules={[Pagination, Autoplay, EffectFade, A11y]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onResize={updateHeight}
        autoHeight
        slidesPerView={1}
        spaceBetween={0}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={reducedMotion ? 0 : 600}
        loop={hasMultiple}
        watchOverflow
        allowTouchMove={hasMultiple}
        autoplay={
          hasMultiple && !reducedMotion
            ? {
                delay: 5500,
                disableOnInteraction: true,
                pauseOnMouseEnter: true,
              }
            : false
        }
        pagination={
          showControls
            ? {
                clickable: true,
                bulletElement: "button",
                renderBullet: (index, className) =>
                  `<button type="button" class="${className}" aria-label="نمایش اسلاید ${index + 1}"></button>`,
              }
            : false
        }
        a11y={{
          enabled: true,
          paginationBulletMessage: "نمایش اسلاید {{index}}",
          slideLabelMessage:
            "اسلاید {{index}} از {{slidesLength}}",
        }}
        className={`
          digi-minimal-slider digi-poster-slider
          ${roundedClassName}
          ${sliderClassName}
        `}
      >
        {slides.map((item, index) => {
          const isFirstHero = type === "main" && index === 0;

          const imageContent = (
            <picture className="digi-poster-picture">
              {item.mobileImage && (
                <source
                  media="(max-width: 767px)"
                  srcSet={item.mobileImage}
                />
              )}

              <img
                src={item.image}
                alt={item.title || "پیشنهاد ویژه دیجی باربر"}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={isFirstHero ? "high" : "auto"}
                decoding="async"
                draggable={false}
                onLoad={updateHeight}
                className="digi-poster-image"
              />
            </picture>
          );

          return (
            <SwiperSlide
              key={item._id || `${item.image}-${index}`}
              className="digi-poster-slide"
            >
              {item.href ? (
                <Link
                  href={item.href}
                  target={item.linkTarget || "_self"}
                  rel={
                    item.linkTarget === "_blank"
                      ? "noopener noreferrer"
                      : undefined
                  }
                  className="block w-full focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-action"
                >
                  {imageContent}
                </Link>
              ) : (
                imageContent
              )}
            </SwiperSlide>
          );
        })}
      </Swiper>
    </div>
  );
}