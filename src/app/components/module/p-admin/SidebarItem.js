
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SidebarItem({
  icon,
  label,
  href,
  onClick,
  className = "",
  exact = true,
  variant = "default",
}) {
  const pathname = usePathname();

  const isActive = Boolean(
    href &&
      (pathname === href ||
        (!exact && pathname?.startsWith(`${href}/`)))
  );

  const isDanger = variant === "danger";

  const base =
    "group relative flex min-h-11 w-full items-center gap-3 " +
    "rounded-xl px-3.5 py-2.5 text-right text-[13px] " +
    "font-medium outline-none transition-colors duration-200 " +
    "focus-visible:ring-2 focus-visible:ring-[#003cff]";

  const colors = isDanger
    ? "text-[#a52332] hover:bg-[#fbf0f1]"
    : isActive
      ? "bg-[#eceff5] font-semibold text-[#003CFF]"
      : "text-[#526582] hover:bg-[#f8f9fb] hover:text-[#141414]";

  const content = (
    <>
      <span
        className={`absolute right-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-l-full transition-opacity ${
          isActive || isDanger ? "opacity-100" : "opacity-0"
        } ${isDanger ? "bg-[#c74755]" : "bg-[#003CFF]"}`}
      />

      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center text-[19px] ${
          isDanger
            ? "text-[#a52332]"
            : isActive
              ? "text-[#003CFF]"
              : "text-[#6a6663] group-hover:text-[#4263ce]"
        }`}
      >
        {icon}
      </span>

      <span className="min-w-0 flex-1 truncate">{label}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${base} ${colors} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      href={href || "#"}
      aria-current={isActive ? "page" : undefined}
      className={`${base} ${colors} ${className}`}
    >
      {content}
    </Link>
  );
}
