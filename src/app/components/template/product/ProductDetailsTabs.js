"use client";

import { useState, useEffect } from "react";
import { FiList, FiFileText, FiMessageCircle } from "react-icons/fi";

const tabs = [
  ["technical-specifications", "مشخصات فنی", FiList],
  ["review", "نقد و بررسی", FiFileText],
  ["comments", "نظرات کاربران", FiMessageCircle],
];
export default function ProductDetailsTabs() {
  const [active, setActive] = useState(tabs[0][0]);
  useEffect(() => {
    function sync() { setActive(window.location.hash.slice(1) || tabs[0][0]); }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return <nav aria-label="بخش‌های جزئیات محصول" className="flex gap-1 overflow-x-auto border-b border-border bg-white">
    {tabs.map(([id,title,Icon]) => <a key={id} href={"#"+id} aria-current={id === active ? "location" : undefined}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-4 text-xs text-text-muted hover:text-action aria-[current]:border-action aria-[current]:text-action">
      <Icon size={16} aria-hidden="true"/>{title}
    </a>)}
  </nav>;
}
