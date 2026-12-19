"use client";

import { useRef, useState } from "react";
import CategoryIcon from "../../template/shop/categories/CategoryIcon";
import CatalogImage from "../products/CatalogImage";
import Link from "next/link";
import { FiArrowLeft, FiChevronLeft } from "react-icons/fi";

function isActivePath(pathname, path) {
  if (!path || path === "#") return false;

  return (
    pathname === path ||
    (path !== "/" && pathname?.startsWith(`${path}/`))
  );
}

function containsPath(category, pathname) {
  if (isActivePath(pathname, category.path)) return true;

  return (category.sections || []).some(
    (section) =>
      isActivePath(pathname, section.path) ||
      (section.items || []).some((item) =>
        isActivePath(pathname, item.path)
      )
  );
}

export default function NavMegaMenu({
  id,
  link,
  pathName,
  onNavigate,
  onPointerEnter,
}) {
  const contentRef = useRef(null);

  const tabs = Array.isArray(link?.megaTabs)
    ? link.megaTabs.filter(Boolean)
    : [];

  const [selectedKey, setSelectedKey] = useState(null);

  const selectedIndex = tabs.findIndex(
    (tab) => (tab.path || tab.title) === selectedKey
  );

  const routeIndex = tabs.findIndex((tab) =>
    containsPath(tab, pathName)
  );

  const activeIndex =
    selectedIndex >= 0
      ? selectedIndex
      : routeIndex >= 0
        ? routeIndex
        : 0;

  const activeTab = tabs[activeIndex];
  const sections = activeTab?.sections || [];

  function selectCategory(tab) {
    const key = tab.path || tab.title;

    if (key === (activeTab?.path || activeTab?.title)) return;

    setSelectedKey(key);

    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }

  if (!activeTab) return null;

  return (
    <div id={id} data-mega-panel dir="rtl" onMouseEnter={onPointerEnter} className="bn-mega">
      <div className="bn-menu-surface">
        <aside aria-label="دسته‌بندی‌های اصلی">
          <h3>دسته‌بندی محصولات</h3>
          <ul>
            {tabs.map((tab, index) => (
              <li key={tab.path || tab.title} onMouseEnter={() => {
                if (!contentRef.current?.contains(document.activeElement)) selectCategory(tab);
              }}>
                <Link href={tab.path || link.path} onFocus={() => selectCategory(tab)}
                  onClick={onNavigate} data-selected={index === activeIndex}
                  aria-current={pathName === tab.path ? "page" : undefined}>
                  <CategoryIcon name={tab.title} />
                  {tab.title}
                  <FiChevronLeft aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href={link.path} onClick={onNavigate}>همه محصولات <FiArrowLeft /></Link>
        </aside>
        <section aria-label={activeTab.title} ref={contentRef}>
          <header>
            <CategoryIcon name={activeTab.title} />
            <h3>{activeTab.title}</h3>
            <Link href={activeTab.path} onClick={onNavigate}>مشاهده همه <FiArrowLeft /></Link>
          </header>
          {sections.length > 0 && (
            <div className="bn-subcategories">
              {sections.map(section => (
                <div key={section.path}>
                  <Link href={section.path} onClick={onNavigate}>
                    <CategoryIcon name={section.title} />{section.title}
                  </Link>
                  {section.items?.map(item => (
                    <Link key={item.path} href={item.path} onClick={onNavigate}
                      aria-current={isActivePath(pathName, item.path) ? "page" : undefined}>
                      {item.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          )}
          {activeTab.products?.length ? (
            <div className="bn-preview-grid">
              {activeTab.products.map(product => (
                <Link key={product.href} href={product.href} onClick={onNavigate}>
                  <CatalogImage src={product.image} name={activeTab.title} />
                  <span className="line-clamp-2">{product.title}</span>
                </Link>
              ))}
            </div>
          ) : !sections.length && (
            <Link className="bn-leaf" href={activeTab.path} onClick={onNavigate}>
              <CategoryIcon name={activeTab.title} />
              مشاهده محصولات {activeTab.title} <FiArrowLeft />
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
