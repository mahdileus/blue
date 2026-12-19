"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";

const icons = ["1686555519", "16865555129", "16865555139", "16865555149"];
const cover = i => "/bluenial/Ellipse " + (i === 1 ? 1606 : 1605) + ".png";

export function StoryStrip({ stories, highlights }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(0);
  const items = stories.length ? stories : highlights;
  if (!items.length) return null;
  const item = items[index] || items[0];
  const move = step => setIndex(current => (current + step + items.length) % items.length);
  const href = /^(?:\/(?![\/\\])|https?:\/\/)/i.test(item.href || "") ? item.href : null;
  return (
    <section className="container" aria-label="استوری‌های بلو نیل">
      <div className="bn-stories">
        {items.map((story,i) => (
          <button type="button" aria-haspopup="dialog" key={story.id} onClick={() => {
            setIndex(i);
            dialog.current.showModal();
          }}>
            <span><img src={stories.length ? story.image : cover(i)} alt="" /></span>
            <strong className="line-clamp-1" title={story.title}>{story.title}</strong>
          </button>
        ))}
      </div>
      <dialog className="bn-viewer" ref={dialog} aria-label="نمایش استوری"
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onKeyDown={e => {
          if (e.key === "ArrowLeft") move(1);
          if (e.key === "ArrowRight") move(-1);
        }}>
        <div>
          <div className="flex items-center justify-between p-3">
            <button type="button" aria-label="بستن" onClick={() => dialog.current.close()}><FiX /></button>
            <span dir="ltr">{index + 1} / {items.length}</span>
          </div>
          <picture>
            {item.mobileImage && <source media="(max-width:767px)" srcSet={item.mobileImage} />}
            <img className="w-full h-[51dvh] object-contain" src={item.image && item.image !== "/images/default-product.png" ? item.image : cover(index)} alt={item.title} />
          </picture>
          <div aria-live="polite" className="p-4 text-center">
            <strong>{item.title}</strong>
            {item.subtitle && <p>{item.subtitle}</p>}
          </div>
          <div className="flex justify-around items-center p-3">
            {items.length > 1 && <button type="button" aria-label="استوری قبلی" onClick={() => move(-1)}><FiChevronRight /></button>}
            {href && <a className="rounded-full bg-primary text-white px-6 py-3" href={href} target={item.linkTarget === "_blank" ? "_blank" : "_self"} rel="noopener noreferrer">{item.buttonText || "مشاهده"}</a>}
            {items.length > 1 && <button type="button" aria-label="استوری بعدی" onClick={() => move(1)}><FiChevronLeft /></button>}
          </div>
        </div>
      </dialog>
    </section>
  );
}

export function CategoryRail({ items, detailed = false }) {
  if (!items.length) return null;
  return (
    <nav className="container" aria-label={detailed ? "تعداد محصولات دسته‌ها" : "دسته‌بندی محصولات"}>
      <div className="bn-categories">
        {items.map((item,i) => (
          <Link key={item.id} href={item.href}>
            <img alt="" src={detailed ? "/bluenial/Group " + icons[i % 4] + ".png" : "/bluenial/Ellipse-1605.png"} />
            <strong>{item.title}</strong>
            {detailed && <small>{item.count.toLocaleString("fa-IR")} محصول</small>}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function CategoryPosters() {
  return (
    <div className="container bn-posters">
      {[97,96,95,94].map(n => (
        <Link key={n} href={n === 96 ? "/products?hasDiscount=true" : "/products"}>
          <img alt={n === 96 ? "محصولات تخفیف‌دار" : "مشاهده فروشگاه"} src={"/bluenial/Rectangle " + n + ".png"} loading="lazy" />
        </Link>
      ))}
    </div>
  );
}

export function BrandRail({ brands }) {
  if (!brands.length) return null;
  return (
    <section className="container">
      <h2 className="flex items-center gap-2 font-black text-xl mb-6"><img src="/bluenial/heading.svg" alt="" />برندهای بلو نیل</h2>
      <div className="bn-categories">
        {brands.map(brand => (
          <Link key={brand.slug} href={"/products?manufacturers=" + encodeURIComponent(brand.slug)}>
            {brand.logo && <img alt="" src={brand.logo} loading="lazy" />}
            <strong>{brand.title}</strong>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CollectionGrid({ groups }) {
  if (!groups.length) return null;
  return (
    <section className="container grid gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-label="منتخب دسته‌ها">
      {groups.map(group => (
        <div key={group.href} className="rounded-3xl border border-border p-3">
          <Link className="flex items-center justify-between mb-3 font-bold text-lg" href={group.href}>
            {group.title}<FiChevronLeft />
          </Link>
          <div className="grid grid-cols-2 gap-3">
            {group.items.map(item => (
              <Link key={item.href} href={item.href} className="min-w-0">
                <img alt="" loading="lazy" src={item.image && item.image !== "/images/default-product.png" ? item.image : "/bluenial/Rectangle 92.png"} className="rounded-2xl w-full aspect-[4/3] bg-light-gray object-contain"/>
                <span className="block truncate mt-1 text-xs text-text-muted">{item.title}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
