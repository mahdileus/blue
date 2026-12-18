"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import {
  FiArrowLeft,
  FiBookOpen,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import ArticleCard from "../../module/articles/ArticleCard";

const controlClass = `
  grid h-9 w-9 place-items-center
  rounded-sm border border-border bg-white text-text-muted
  transition-colors hover:border-action hover:text-action
  focus-visible:outline-2 focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-35
`;

export default function LatestArticle({ posts = [] }) {
  const swiperRef = useRef(null);

  const [navigation, setNavigation] = useState({
    beginning: true,
    end: false,
    locked: false,
  });

  const items = Array.isArray(posts)
    ? posts.filter((post) => post?.slug)
    : [];

  if (!items.length) return null;

  function syncNavigation(swiper) {
    setNavigation({
      beginning: swiper.isBeginning,
      end: swiper.isEnd,
      locked: swiper.isLocked,
    });
  }

  return (
    <section
      dir="rtl"
      aria-label="تازه‌های مجله دیجی باربر"
      className="bn-row relative mt-12 min-w-0 font-yekan-bakh md:mt-16"
    >
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <FiBookOpen aria-hidden="true" className="h-5 w-5 text-action" />

          <h2 className="text-lg font-bold text-text-dark md:text-xl">
            مجله دیجی باربر
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              aria-label="مقالات قبلی"
              disabled={navigation.beginning || navigation.locked}
              onClick={() => swiperRef.current?.slidePrev()}
              className={controlClass}
            >
              <FiChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="مقالات بعدی"
              disabled={navigation.end || navigation.locked}
              onClick={() => swiperRef.current?.slideNext()}
              className={controlClass}
            >
              <FiChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <Link
            href="/articles"
            className="
              inline-flex min-h-9 items-center gap-2
              rounded-sm text-xs font-medium text-action
              hover:text-text-dark
              focus-visible:outline-2 focus-visible:outline-action
            "
          >
            همه مقالات
            <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <Swiper
        dir="rtl"
        slidesPerView={1.15}
        spaceBetween={14}
        watchOverflow
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
          syncNavigation(swiper);
        }}
        onSlideChange={syncNavigation}
        onResize={syncNavigation}
        onLock={syncNavigation}
        onUnlock={syncNavigation}
        breakpoints={{
          480: {
            slidesPerView: 1.5,
            spaceBetween: 16,
          },
          640: {
            slidesPerView: 2,
            spaceBetween: 18,
          },
          1024: {
            slidesPerView: 3,
            spaceBetween: 20,
          },
          1280: {
            slidesPerView: 4,
            spaceBetween: 20,
          },
        }}
        className="!p-1 [&_.swiper-wrapper]:!items-stretch"
      >
        {items.map((post) => (
          <SwiperSlide
            key={post._id || post.slug}
            className="!h-auto"
          >
            <ArticleCard post={post} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}