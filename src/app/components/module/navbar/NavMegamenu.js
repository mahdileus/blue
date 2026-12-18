"use client";

import { useRef, useState } from "react";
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

const focusClass =
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "focus-visible:outline-action";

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
    <div
      id={id}
      data-mega-panel
      dir="rtl"
      onMouseEnter={onPointerEnter}
      className="absolute inset-x-0 top-full z-50 pt-2"
    >
      {/* padding بالای پنل، مسیر پیوسته‌ای برای حرکت موس می‌سازد */}
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_10px_24px_rgb(0_0_0/5%)]">
        <div className="flex h-[420px] max-h-[65dvh] min-h-0">
          {/* دسته‌های مادر */}
          <aside
            aria-label="دسته‌بندی‌های اصلی"
            className="flex w-52 shrink-0 flex-col border-e border-border bg-light-gray/60 xl:w-56"
          >
            <p className="px-4 pb-2 pt-4 text-[11px] text-text-muted">
              دسته‌بندی محصولات
            </p>

            <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
              {tabs.map((tab, index) => {
                const selected = index === activeIndex;

                const className = `
                  flex min-h-11 w-full items-center
                  justify-between gap-2 rounded-sm
                  border-s-2 px-3 py-2
                  text-start text-xs leading-6
                  transition-colors
                  ${focusClass}
                  ${
                    selected
                      ? "border-action bg-white text-action"
                      : "border-transparent text-text-muted hover:bg-white hover:text-text"
                  }
                `;

                const content = (
                  <>
                    <span>{tab.title}</span>

                    <FiChevronLeft
                      size={13}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="shrink-0"
                    />
                  </>
                );

                return (
                  <li
                    key={tab.path || tab.title}
                    onMouseEnter={() => {
                      if (
                        contentRef.current?.contains(
                          document.activeElement
                        )
                      ) {
                        return;
                      }

                      selectCategory(tab);
                    }}
                  >
                    {tab.path && tab.path !== "#" ? (
                      <Link
                        href={tab.path}
                        onFocus={() => selectCategory(tab)}
                        onClick={onNavigate}
                        aria-current={
                          pathName === tab.path
                            ? "page"
                            : undefined
                        }
                        className={className}
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onFocus={() => selectCategory(tab)}
                        onClick={() => selectCategory(tab)}
                        aria-pressed={selected}
                        className={className}
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <Link
              href={link.path || "/products"}
              onClick={onNavigate}
              className={`flex min-h-11 items-center justify-between gap-2 border-t border-border px-4 py-3 text-[11px] text-action transition-colors hover:bg-white ${focusClass}`}
            >
              همه محصولات

              <FiArrowLeft
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </Link>
          </aside>

          {/* محصولات و زیرمجموعه‌ها */}
          <section
            aria-label={`زیرمجموعه‌های ${activeTab.title}`}
            className="flex min-w-0 flex-1 flex-col"
          >
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border/70 px-5 py-3">
              <h3 className="text-[13px] font-medium leading-7 text-text">
                {activeTab.path && activeTab.path !== "#" ? (
                  <Link
                    href={activeTab.path}
                    onClick={onNavigate}
                    className={`rounded-sm hover:text-action ${focusClass}`}
                  >
                    {activeTab.title}
                  </Link>
                ) : (
                  activeTab.title
                )}
              </h3>

              {activeTab.path && activeTab.path !== "#" && (
                <Link
                  href={activeTab.path}
                  onClick={onNavigate}
                  className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-sm text-[11px] text-action ${focusClass}`}
                >
                  مشاهده همه

                  <FiArrowLeft
                    size={13}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </Link>
              )}
            </header>

            <div
              ref={contentRef}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5"
            >
              {sections.length > 0 ? (
                <div className="grid grid-cols-2 items-start gap-x-7 gap-y-6 xl:grid-cols-3">
                  {sections.map((section) => (
                    <div
                      key={section.path || section.title}
                      className="min-w-0"
                    >
                      <h4 className="mb-2 text-xs font-medium leading-6 text-text">
                        {section.path && section.path !== "#" ? (
                          <Link
                            href={section.path}
                            onClick={onNavigate}
                            className={`inline-flex min-h-8 items-center gap-2 rounded-sm hover:text-action ${focusClass}`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-3 w-px shrink-0 bg-primary"
                            />
                            {section.title}
                          </Link>
                        ) : (
                          section.title
                        )}
                      </h4>

                      <ul className="space-y-1">
                        {(section.items || []).map((item) => (
                          <li key={item.path || item.name}>
                            {item.path && item.path !== "#" ? (
                              <Link
                                href={item.path}
                                onClick={onNavigate}
                                aria-current={
                                  pathName === item.path
                                    ? "page"
                                    : undefined
                                }
                                className={`block rounded-sm py-1.5 text-[11px] leading-6 transition-colors ${focusClass} ${
                                  isActivePath(pathName, item.path)
                                    ? "text-action"
                                    : "text-text-muted hover:text-action"
                                }`}
                              >
                                {item.name}
                              </Link>
                            ) : (
                              <span className="block py-1.5 text-[11px] leading-6 text-text-muted">
                                {item.name}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-xs leading-7 text-text-muted">
                  برای مشاهده محصولات، روی نام این دسته کلیک کنید.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}