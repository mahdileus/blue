"use client";

import { useEffect } from "react";
import Link from "next/link";
import HeaderIcon from "./HeaderIcons";
import Nav from "./Nav";
import MobileHeader from "./MobileHeader";
import HeaderSearch from "./HeaderSearch";
import MobileHeaderSearch from "./MobileHeaderSearch";
import { useCartStore } from "@/stores/useCartStore";
import { useServerCart } from "@/hooks/useCart";

export default function NavbarClient({ isLogin, userName, partnerStatus, role, megaTabs = [] }) {
  const hydrated = useCartStore((state) => state.hydrated);
  const items = useCartStore((state) => state.items);
  const { data: serverCart } = useServerCart();

  useEffect(() => {
    if (hydrated && Array.isArray(serverCart?.items)) {
      useCartStore.setState({ items: serverCart.items });
    }
  }, [hydrated, serverCart]);

  const count = hydrated && Array.isArray(items)
    ? items.reduce((sum, item) => {
        const qty = Number(item?.quantity);
        return sum + (Number.isFinite(qty) ? Math.max(0, Math.trunc(qty)) : 0);
      }, 0)
    : 0;
  const dashboard = String(role ?? "").toLowerCase() === "admin" ? "/p-admin" : "/p-user/dashboard";
  const account = isLogin ? userName || "حساب کاربری" : "ورود / ثبت‌نام";

  return (
    <header dir="rtl" className="bn-head relative z-40 bg-white font-yekan-bakh text-text">
      <div className="container grid min-h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:grid-cols-[auto_1fr_auto] items-center gap-2 lg:min-h-24 lg:gap-8">
        <div className="lg:hidden"><MobileHeader account={account} accountHref={isLogin ? dashboard : "/login-register"} productCategories={megaTabs} partnerStatus={partnerStatus} /></div>
        <div className="hidden min-w-0 w-full max-w-sm justify-self-end lg:block"><HeaderSearch /></div>
        <Link href="/" aria-label="بلو نیل، صفحه اصلی" className="flex items-center gap-1 justify-self-center rounded-md lg:order-first lg:justify-self-start">
          <img src="/bluenial/Group.png" alt="" className="size-8 object-contain lg:size-12" />
          <strong className="whitespace-nowrap text-base font-black sm:text-2xl">بلو نیل</strong>
          <span className="hidden border-s border-border ps-4 ms-3 text-sm text-text-muted xl:block">تجهیزات و لوازم ناخن</span>
        </Link>
        <div className="flex items-center justify-self-end gap-0.5 sm:gap-2">
          <a href="tel: 09399999576" className="sr-only focus:not-sr-only">
            <HeaderIcon name="phone" /><span dir="ltr"> 09399999576</span>
          </a>
          <Link href={isLogin ? dashboard : "/login-register"} aria-label={account} className="bn-account flex min-h-11 items-center gap-2">
            <span className="hidden max-w-28 truncate text-sm font-bold lg:block">{account}</span>
            <span className="grid place-items-center rounded-full bg-primary text-white size-9 lg:h-7 lg:w-10 shadow-md">
              <HeaderIcon name="user" className="lg:hidden" /><HeaderIcon name="chevron" className="hidden lg:block" />
            </span>
          </Link>
          <Link href="/cart" aria-label={count ? `سبد خرید، ${count.toLocaleString("fa-IR")} کالا` : "سبد خرید"} className="relative order-first grid size-11 place-items-center rounded-full hover:bg-fifth hover:text-primary">
            <img src="/bluenial/cart.svg" width="38" height="38" alt="" />
            {count > 0 && <span aria-hidden="true" className="absolute end-0 top-0 rounded-full bg-green px-1.5 text-[10px] leading-4 text-white">{count > 99 ? "۹۹+" : count.toLocaleString("fa-IR")}</span>}
          </Link>
        </div>
      </div>
      <div className="container flex items-center justify-between gap-5 pb-3 lg:hidden">
        <div className="min-w-0 w-3/5"><MobileHeaderSearch /></div>
        <Link href="/cart" aria-label="سبد خرید" className="relative">
          <img src="/bluenial/cart.svg" width="32" height="30" alt="" />
          {count > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-green px-1.5 text-xs text-white">{count.toLocaleString("fa-IR")}</span>}
        </Link>
      </div>
      <div className="hidden pb-4 lg:block"><div className="container"><Nav megaTabs={megaTabs} partnerStatus={partnerStatus} /></div></div>
    </header>
  );
}
