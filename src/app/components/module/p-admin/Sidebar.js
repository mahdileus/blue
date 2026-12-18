
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import swal from "sweetalert";

import {
  LayoutDashboard,
  ShoppingBasket,
  FileText,
  Users,
  ShoppingCart,
  Handshake,
  Headphones,
  Truck,
  Images,
  Wallet,
  LogOut,
  ChevronDown,
  X,
  Menu,
  PanelRight,
} from "lucide-react";

import SidebarItem from "./SidebarItem";

const productSubmenu = [
  { label: "افزودن دسته‌بندی", href: "/p-admin/products/categories" },
  { label: "افزودن برند", href: "/p-admin/products/manufacturer" },
  { label: "ویژگی‌ها", href: "/p-admin/products/category-properties" },
  { label: "ویرایش گروهی", href: "/p-admin/products/bulk-price" },
  { label: "محصولات", href: "/p-admin/products" },
];

const articleSubmenu = [
  { label: "دسته‌بندی مقالات", href: "/p-admin/articles/categories" },
  { label: "افزودن مقاله", href: "/p-admin/articles/create" },
  { label: "مقالات", href: "/p-admin/articles" },
];

function matchesPath(pathname, href) {
  return pathname === href || pathname?.startsWith(`${href}/`);
}

function Submenu({
  title,
  icon: Icon,
  items,
  pathname,
  open,
  onToggle,
  onNavigate,
}) {
  const active = items.some((item) =>
    matchesPath(pathname, item.href)
  );

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-right text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] ${
          active
            ? "bg-[#eceff5] font-semibold text-[#003CFF]"
            : "font-medium text-[#526582] hover:bg-[#f8f9fb]"
        }`}
      >
        <Icon
          className={`h-5 w-5 shrink-0 ${
            active ? "text-[#003CFF]" : "text-[#6a6663]"
          }`}
        />

        <span className="flex-1">{title}</span>

        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="mr-5 mt-1 space-y-1 border-r border-[#ebe9f3] pr-3">
          {items.map((item) => {
            const selected = matchesPath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={selected ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 text-xs transition-colors ${
                  selected
                    ? "bg-[#eceff5] font-semibold text-[#003CFF]"
                    : "text-[#5b6e94] hover:bg-[#f8f9fb] hover:text-[#141414]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarContent({
  pathname,
  router,
  closeMobile,
  isProductsOpen,
  setIsProductsOpen,
  isArticlesOpen,
  setIsArticlesOpen,
}) {
  const [loggingOut, setLoggingOut] = useState(false);

  const logoutHandler = async () => {
    if (loggingOut) return;

    const confirmed = await swal({
      title: "خروج از حساب؟",
      text: "آیا می‌خواهید از پنل مدیریت خارج شوید؟",
      icon: "warning",
      buttons: ["لغو", "بله، خروج"],
    });

    if (!confirmed) return;

    try {
      setLoggingOut(true);

      const response = await fetch("/api/auth/signout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("خروج از حساب انجام نشد");
      }

      closeMobile();
      router.replace("/");
      router.refresh();
    } catch (error) {
      await swal({
        title: "خطا",
        text: error.message || "مشکلی رخ داده است",
        icon: "error",
      });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      {/* Logo */}
      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[#eceff5] px-5">
        <Link
          href="/"
          onClick={closeMobile}
          className="flex min-w-0 items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f8f9fb]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/bluenial/Group.png"
              alt="دیجی باربر"
              className="max-h-9 max-w-9 object-contain"
            />
          </div>

          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#141414]">
              دیجی باربر
            </p>
            <p className="mt-0.5 text-[10px] text-[#6a6663]">
              پنل مدیریت فروشگاه
            </p>
          </div>
        </Link>

        <PanelRight className="hidden h-4 w-4 text-[#a0aabd] md:block" />

        <button
          type="button"
          onClick={closeMobile}
          aria-label="بستن منو"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#ebe9f3] text-[#526582] md:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav
        aria-label="منوی مدیریت"
        className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4"
      >
        <p className="mb-3 px-3 text-[10px] font-semibold text-[#a0aabd]">
          منوی اصلی
        </p>

        <SidebarItem
          icon={<LayoutDashboard size={19} />}
          label="داشبورد"
          href="/p-admin/dashboard"
          exact={false}
        />

        <Submenu
          title="محصولات"
          icon={ShoppingBasket}
          items={productSubmenu}
          pathname={pathname}
          open={isProductsOpen}
          onToggle={() => setIsProductsOpen((prev) => !prev)}
          onNavigate={closeMobile}
        />

        <Submenu
          title="مقالات"
          icon={FileText}
          items={articleSubmenu}
          pathname={pathname}
          open={isArticlesOpen}
          onToggle={() => setIsArticlesOpen((prev) => !prev)}
          onNavigate={closeMobile}
        />

        <div className="mx-3 my-4 border-t border-[#eceff5]" />

        <p className="mb-3 px-3 text-[10px] font-semibold text-[#a0aabd]">
          مدیریت فروشگاه
        </p>

        {[
          {
            icon: <Users size={19} />,
            label: "لیست کاربران",
            href: "/p-admin/users",
          },
          {
            icon: <ShoppingCart size={19} />,
            label: "سفارشات",
            href: "/p-admin/orders",
          },
          {
            icon: <Handshake size={19} />,
            label: "همکاری",
            href: "/p-admin/partner-request",
          },
          {
            icon: <Headphones size={19} />,
            label: "پشتیبانی",
            href: "/p-admin/tickets",
          },
          {
            icon: <Truck size={19} />,
            label: "حمل و نقل",
            href: "/p-admin/shipping-methods",
          },
          {
            icon: <Images size={19} />,
            label: "پوسترها",
            href: "/p-admin/posters",
          },
          {
            icon: <Wallet size={19} />,
            label: "حسابفا",
            href: "/p-admin/hesabfa",
          },
        ].map((item) => (
          <SidebarItem
            key={item.href}
            {...item}
            exact={false}
          />
        ))}
      </nav>

      {/* Logout */}
      <div className="shrink-0 border-t border-[#eceff5] p-3">
        <SidebarItem
          icon={<LogOut size={19} />}
          label={loggingOut ? "در حال خروج..." : "خروج از حساب"}
          onClick={logoutHandler}
          variant="danger"
        />
      </div>
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [isArticlesOpen, setIsArticlesOpen] = useState(false);

  useEffect(() => {
    setIsMobileOpen(false);

    if (matchesPath(pathname, "/p-admin/products")) {
      setIsProductsOpen(true);
    }

    if (matchesPath(pathname, "/p-admin/articles")) {
      setIsArticlesOpen(true);
    }
  }, [pathname]);

  useEffect(() => {
    if (!isMobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMobileOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isMobileOpen]);

  const closeMobile = () => setIsMobileOpen(false);

  const sharedProps = {
    pathname,
    router,
    closeMobile,
    isProductsOpen,
    setIsProductsOpen,
    isArticlesOpen,
    setIsArticlesOpen,
  };

  return (
    <>
      {/* Desktop */}
      <aside
        dir="rtl"
        className="fixed inset-y-0 right-0 z-40 hidden w-64 p-3 md:block lg:w-72"
      >
        <SidebarContent {...sharedProps} />
      </aside>

      {/* Mobile open button */}
      <button
        type="button"
        onClick={() => setIsMobileOpen(true)}
        aria-label="باز کردن منو"
        aria-expanded={isMobileOpen}
        aria-controls="admin-mobile-sidebar"
        className="fixed right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-[#ebe9f3] bg-white text-[#4263ce] shadow-sm transition-colors hover:bg-[#f8f9fb] md:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="بستن منوی مدیریت"
            onClick={closeMobile}
            className="absolute inset-0 bg-[#141414]/35 backdrop-blur-[2px]"
          />

          <aside
            id="admin-mobile-sidebar"
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="منوی مدیریت"
            className="absolute inset-y-0 right-0 w-[min(290px,85vw)] p-2"
          >
            <SidebarContent {...sharedProps} />
          </aside>
        </div>
      )}
    </>
  );
}
