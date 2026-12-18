"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FiArrowLeft,
  FiHeart,
  FiLogIn,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

import ProductCard from "@/app/components/module/products/ProductCard";

const primaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md " +
  "bg-action px-4 py-2.5 text-sm font-medium text-white transition-colors " +
  "hover:bg-primary focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md " +
  "border border-border bg-white px-4 py-2.5 text-sm font-medium " +
  "text-text transition-colors hover:bg-light-gray " +
  "focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const productGridClass =
  "grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 " +
  "xl:grid-cols-3 2xl:grid-cols-4";

function extractWishlistProducts(data) {
  const candidates = [
    data,
    data?.data,
    data?.wishlist,
    data?.items,
    data?.data?.wishlist,
    data?.data?.items,
  ];

  const items = candidates.find(Array.isArray);

  // پاسخ نامعتبر نباید به‌عنوان فهرست خالی نمایش داده شود.
  if (!items) {
    throw new Error("پاسخ دریافتی معتبر نیست. دوباره تلاش کنید.");
  }

  const uniqueProducts = new Map();

  items.forEach((item) => {
    if (!item || typeof item !== "object") return;

    // محصول حذف‌شده یا رابطه‌ای که populate نشده، قابل نمایش نیست.
    const product = Object.prototype.hasOwnProperty.call(item, "product")
      ? item.product
      : item;

    if (
      !product ||
      typeof product !== "object" ||
      Array.isArray(product) ||
      !product._id
    ) {
      return;
    }

    const id = String(product._id);

    if (!uniqueProducts.has(id)) {
      uniqueProducts.set(id, product);
    }
  });

  return [...uniqueProducts.values()];
}

export default function WishlistPage() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchWishlist() {
      setStatus("loading");
      setError("");

      try {
        const response = await fetch("/api/wishlist", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        });

        const data = await response.json().catch(() => null);

        if (!active) return;

        if (response.status === 401 || data?.authenticated === false) {
          setProducts([]);
          setStatus("unauthenticated");
          return;
        }

        if (!response.ok || data?.success === false) {
          throw new Error(
            typeof data?.message === "string" && data.message.trim()
              ? data.message
              : "دریافت علاقه‌مندی‌ها انجام نشد."
          );
        }

        const nextProducts = extractWishlistProducts(data);

        if (!active) return;

        setProducts(nextProducts);
        setStatus("success");
      } catch (requestError) {
        if (!active || controller.signal.aborted) return;

        setError(
          requestError?.message || "ارتباط با سرور برقرار نشد."
        );
        setStatus("error");
      }
    }

    fetchWishlist();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const loading = status === "loading";
  const succeeded = status === "success";

  function handleRefresh() {
    if (loading) return;

    setStatus("loading");
    setReloadKey((previous) => previous + 1);
  }

  return (
    <section
      dir="rtl"
      aria-labelledby="wishlist-title"
      aria-busy={loading}
      className="min-w-0 space-y-5 font-yekan-bakh text-text"
    >
      <header className="rounded-md border border-border bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <FiHeart
                size={20}
                aria-hidden="true"
                className="shrink-0 text-action"
              />

              <h1
                id="wishlist-title"
                className="text-lg font-bold text-text-dark sm:text-xl"
              >
                علاقه‌مندی‌های من
              </h1>

              {succeeded && (
                <span className="rounded-md border border-border bg-light-gray px-2 py-1 text-xs text-text-muted">
                  {products.length.toLocaleString("fa-IR")} محصول
                </span>
              )}
            </div>

            <p className="mt-2 text-sm leading-7 text-text-muted">
              محصولات مورد علاقه خود را برای بررسی و خرید بعدی نگه دارید.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className={`${secondaryButtonClass} shrink-0 self-start`}
          >
            <FiRefreshCw
              size={16}
              aria-hidden="true"
              className={loading ? "motion-safe:animate-spin" : ""}
            />

            {loading ? "در حال دریافت…" : "به‌روزرسانی"}
          </button>
        </div>
      </header>

      {loading ? (
        <WishlistSkeleton />
      ) : status === "unauthenticated" ? (
        <div className="rounded-md border border-border bg-white px-5 py-12 text-center">
          <FiLogIn
            size={28}
            aria-hidden="true"
            className="mx-auto text-action"
          />

          <h2 className="mt-4 text-base font-bold text-text-dark">
            وارد حساب کاربری شوید
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-text-muted">
            برای مشاهده محصولات ذخیره‌شده، ابتدا وارد حساب خود شوید.
          </p>

          <Link
            href="/login-register"
            className={`${primaryButtonClass} mt-5`}
          >
            ورود به حساب
            <FiArrowLeft size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : status === "error" ? (
        <div className="rounded-md border border-border bg-white px-5 py-10 text-center">
          <FiAlertCircle
            size={28}
            aria-hidden="true"
            className="mx-auto text-rose-600"
          />

          <h2 className="mt-4 text-base font-bold text-text-dark">
            دریافت علاقه‌مندی‌ها انجام نشد
          </h2>

          <p
            role="alert"
            className="mx-auto mt-2 max-w-md text-sm leading-7 text-text-muted"
          >
            {error}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            className={`${secondaryButtonClass} mt-5`}
          >
            <FiRefreshCw size={16} aria-hidden="true" />
            تلاش مجدد
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-white px-5 py-12 text-center sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-md bg-light-gray text-action">
            <FiHeart size={26} aria-hidden="true" />
          </div>

          <h2 className="mt-5 text-base font-bold text-text-dark">
            فهرست علاقه‌مندی‌های شما خالی است
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-text-muted">
            با انتخاب نشان قلب روی محصولات، آن‌ها را به این فهرست اضافه کنید.
          </p>

          <Link
            href="/"
            className={`${primaryButtonClass} mt-6`}
          >
            بازگشت به فروشگاه
            <FiArrowLeft size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className={productGridClass}>
          {products.map((product) => (
            <div key={String(product._id)} className="min-w-0">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function WishlistSkeleton() {
  return (
    <div role="status" aria-label="در حال دریافت علاقه‌مندی‌ها">
      <span className="sr-only">
        در حال دریافت محصولات مورد علاقه…
      </span>

      <div className={productGridClass} aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="min-w-0 rounded-md border border-border bg-white p-3"
          >
            <div className="motion-safe:animate-pulse">
              <div className="aspect-square rounded-md bg-light-gray" />

              <div className="mt-4 h-3 w-2/3 rounded bg-light-gray" />
              <div className="mt-3 h-3 w-full rounded bg-light-gray" />
              <div className="mt-2 h-3 w-4/5 rounded bg-light-gray" />

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <div className="h-4 w-20 rounded bg-light-gray" />
                <div className="h-8 w-8 rounded-md bg-light-gray" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}