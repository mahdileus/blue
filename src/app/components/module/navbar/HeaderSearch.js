"use client";

import CatalogImage from "@/app/components/module/products/CatalogImage";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiSearch, FiX } from "react-icons/fi";

function highlight(text, query) {
  const value = String(text ?? "");
  if (!query) return value;
  const parts = [];
  const lower = value.toLowerCase();
  const needle = query.toLowerCase();
  let start = 0;
  let match = lower.indexOf(needle);
  while (match !== -1) {
    parts.push(value.slice(start, match));
    start = match + needle.length;
    parts.push(<mark key={match} className="rounded bg-fourth text-text">{value.slice(match, start)}</mark>);
    match = lower.indexOf(needle, start);
  }
  parts.push(value.slice(start));
  return parts;
}

export default function HeaderSearch({ mobile = false }) {
  const router = useRouter();
  const wrapper = useRef(null);
  const input = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [response, setResponse] = useState(null);
  const term = query.trim();
  const valid = term.length >= 2;
  const archive = "/products?search=" + encodeURIComponent(term);

  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/search?q=" + encodeURIComponent(term), { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (!controller.signal.aborted) setResponse({ term, items: Array.isArray(data.products) ? data.products.filter(p => p?.slug) : [] });
      } catch {
        if (!controller.signal.aborted) setResponse({ term, error: true });
      }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [term, valid]);

  useEffect(() => {
    function outside(e) { if (!wrapper.current?.contains(e.target)) setOpen(false); }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  const ready = response?.term === term;
  const items = ready ? response.items || [] : [];
  let message = "";
  if (!term) message = "نام محصول را وارد کنید.";
  else if (!valid) message = "حداقل دو حرف وارد کنید.";
  else if (!ready) message = "در حال جست‌وجو…";
  else if (response.error) message = "دریافت نتایج ممکن نشد.";
  else if (!items.length) message = "محصولی پیدا نشد.";

  return (
    <div ref={wrapper} className="relative w-full" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={e => { if (e.key === "Escape") { input.current?.focus(); setOpen(false); } }}>
      <form role="search" aria-label="جست‌وجوی محصولات" onSubmit={e => {
        e.preventDefault(); if (valid) { setOpen(false); router.push(archive); } else input.current?.focus();
      }} className="flex h-11 items-center rounded-full border border-border bg-light-gray focus-within:border-primary">
        <button aria-label="جست‌وجو" className="grid size-11 shrink-0 place-items-center text-primary"><FiSearch size={18} /></button>
        <input ref={input} type="search" value={query} aria-label="نام محصول" placeholder="جست‌وجو در محصولات…" autoComplete="off" enterKeyHint="search"
          onFocus={() => setOpen(true)} onChange={e => { setQuery(e.target.value); setOpen(true); }}
          className="h-full min-w-0 flex-1 rounded-full bg-transparent pe-3 text-base outline-none focus-visible:outline-none lg:text-sm [&::-webkit-search-cancel-button]:appearance-none" />
        {query && <button type="button" aria-label="پاک کردن" onClick={() => { setQuery(""); input.current?.focus(); }} className="grid size-11 place-items-center text-text-muted"><FiX /></button>}
      </form>
      {open && (!mobile || valid) && <section aria-label="نتایج جست‌وجو" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[60dvh] overflow-auto rounded-xl border border-border bg-white p-3 shadow-md">
        {message ? <p role="status" className="p-3 text-center text-xs text-text-muted">{message}</p> : <>
          {items.map(item => {
            const price = item.finalPrice ?? item.price;
            return <Link key={item.slug} href={"/products/" + item.slug} onClick={() => { setOpen(false); if (!mobile) setQuery(""); }}
              className="flex items-center gap-3 rounded-lg p-2 hover:bg-fifth">
              <CatalogImage src={item.thumbnail} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg object-contain" />
              <div className="min-w-0">
                <p className="truncate text-sm">{highlight(item.title, term)}</p>
                {!mobile && item.shortDescription && <p className="truncate text-xs text-text-muted">{highlight(item.shortDescription, term)}</p>}
                {price != null && price !== "" && Number.isFinite(Number(price)) && <p className="mt-1 text-xs text-primary">{Number(price).toLocaleString("fa-IR")} تومان</p>}
              </div>
            </Link>;
          })}
          <Link href={archive} onClick={() => setOpen(false)} className="mt-2 block border-t border-border pt-3 text-center text-xs text-primary">مشاهده همه نتایج</Link>
        </>}
      </section>}
    </div>
  );
}
