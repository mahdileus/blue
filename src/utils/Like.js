"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FiHeart, FiLoader } from "react-icons/fi";
import swal from "sweetalert";

export default function LikeButton({ productId }) {
  // تغییر محصول، وضعیت علاقه‌مندی و درخواست‌های قبلی را جدا می‌کند.
  return <ProductLike key={String(productId ?? "")} productId={productId} />;
}

function ProductLike({ productId }) {
  const router = useRouter();
  const [liked, setLiked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);

  const requestPending = useRef(false);
  const mounted = useRef(false);

  const validId =
    Boolean(productId) &&
    productId !== "undefined" &&
    productId !== "null";

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();

    async function checkStatus() {
      if (!validId) {
        setChecking(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/wishlist/check?product=${encodeURIComponent(productId)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (!controller.signal.aborted) {
          setLiked(Boolean(data.authenticated && data.liked));
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Wishlist status error:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setChecking(false);
        }
      }
    }

    checkStatus();

    return () => {
      mounted.current = false;
      controller.abort();
    };
  }, [productId, validId]);

  async function toggleLike(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!validId || checking || requestPending.current) return;

    requestPending.current = true;
    setSaving(true);

    try {
      const response = await fetch("/api/wishlist", {
        method: liked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: productId }),
      });

      const data = await response.json().catch(() => ({}));

      if (!mounted.current) return;

      if (response.status === 401 || data.authenticated === false) {
        const willLogin = await swal({
          title: "وارد حساب خود شوید",
          text: "برای افزودن محصول به علاقه‌مندی‌ها ابتدا وارد حساب شوید.",
          icon: "warning",
          buttons: ["انصراف", "ورود به حساب"],
        });

        if (willLogin && mounted.current) {
          router.push("/login-register");
        }

        return;
      }

      if (!response.ok) {
        await swal("خطا", "عملیات با شکست مواجه شد", "error");
        return;
      }

      setLiked((previous) =>
        typeof data.liked === "boolean" ? data.liked : !previous
      );
    } catch (error) {
      console.error("Wishlist update error:", error);

      if (mounted.current) {
        await swal("خطا", "ارتباط با سرور برقرار نشد", "error");
      }
    } finally {
      requestPending.current = false;

      if (mounted.current) {
        setSaving(false);
      }
    }
  }

   const busy = checking || saving;
  const unavailable = !validId || busy;

  const label = liked
    ? "حذف از علاقه‌مندی‌ها"
    : "افزودن به علاقه‌مندی‌ها";

  return (
    <button
      type="button"
      onClick={(event) => {
        if (unavailable || requestPending.current) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }

        toggleLike(event);
      }}
      aria-disabled={unavailable}
      aria-label={label}
      aria-pressed={liked}
      aria-busy={busy}
      title={label}
      className={`
        flex h-8 w-8 items-center justify-center rounded-sm
        transition-colors duration-200
        focus-visible:outline-2 focus-visible:outline-offset-2
        focus-visible:outline-action
        ${
          unavailable
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer"
        }
        ${
          liked
            ? "text-action"
            : unavailable
              ? "text-text-muted"
              : "text-text-muted hover:text-action"
        }
      `}
    >
      {busy ? (
        <FiLoader
          aria-hidden="true"
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
        />
      ) : (
        <FiHeart
          aria-hidden="true"
          strokeWidth={1.5}
          fill={liked ? "currentColor" : "none"}
          className="h-[18px] w-[18px]"
        />
      )}
    </button>
  );
}