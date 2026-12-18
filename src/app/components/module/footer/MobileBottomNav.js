"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import MobileBottomNavIcon from "./MobileBottomNavIcons";

const items = [
  { href: "/p-user", label: "پروفایل", icon: "user" },
  { href: "/products", label: "فروشگاه", icon: "store" },
  { href: "/", label: "خانه", icon: "home" },
  { href: "/cart", label: "سبد خرید", icon: "cart" },
  { href: "/articles", label: "دانش‌نامه", icon: "book" },
];

export default function MobileBottomNav({ cartCount = 0 }) {
  const pathname = usePathname();
  return (
    <div className="h-[calc(5.5rem+env(safe-area-inset-bottom))] md:hidden">
      <nav dir="rtl" aria-label="دسترسی سریع موبایل" className="fixed inset-x-0 bottom-[calc(.5rem+env(safe-area-inset-bottom))] mx-auto w-[95%] z-40 grid grid-cols-5 rounded-full border border-border bg-[#ebe9f3]/85 backdrop-blur-md shadow-lg font-yekan-bakh">
        {items.map(({ href, label, icon }) => {
          const active = pathname === href || (href !== "/" && pathname?.startsWith(href + "/"));
          return (
            <Link key={href} href={href} aria-current={active ? "location" : undefined}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] text-text-muted aria-[current=location]:font-bold aria-[current=location]:text-action">
              <span className={`relative grid size-9 place-items-center rounded-full border border-border transition-transform ${active ? "bg-third -translate-y-2 scale-110 text-primary" : "bg-white/80"}`}>
                <MobileBottomNavIcon name={icon} className="size-5" />
                {icon === "cart" && cartCount > 0 && <span className="absolute -end-1 -top-1 rounded-full bg-action px-1 text-[10px] leading-4 text-white">{cartCount > 99 ? "۹۹+" : Number(cartCount).toLocaleString("fa-IR")}</span>}
              </span>
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
