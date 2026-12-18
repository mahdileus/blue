"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiChevronDown } from "react-icons/fi";

import { getNavLinks } from "./navLinks";
import NavMegaMenu from "./NavMegamenu";

export default function Nav({
  partnerStatus,
  megaTabs = [],
}) {
  const pathname = usePathname();
  const id = useId();

  const navRef = useRef(null);
  const closeTimer = useRef(null);
  const triggers = useRef(new Map());

  const [opened, setOpened] = useState(null);

  const links = getNavLinks(partnerStatus, megaTabs);

  function cancelClose() {
    clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function closeMenu() {
    cancelClose();
    setOpened(null);
  }

  function openMenu(path) {
    cancelClose();
    setOpened({ path, pathname });
  }

  function scheduleClose() {
    cancelClose();

    closeTimer.current = setTimeout(() => {
      // هنگام استفاده از کیبورد، منوی دارای فوکوس باز بماند.
      if (navRef.current?.contains(document.activeElement)) {
        return;
      }

      setOpened(null);
    }, 250);
  }

  useEffect(() => {
    function handleOutside(event) {
      if (!navRef.current?.contains(event.target)) {
        clearTimeout(closeTimer.current);
        setOpened(null);
      }
    }

    document.addEventListener("pointerdown", handleOutside);

    return () => {
      clearTimeout(closeTimer.current);
      document.removeEventListener("pointerdown", handleOutside);
    };
  }, []);

  return (
    <nav
      ref={navRef}
      dir="rtl"
      aria-label="منوی اصلی"
      className="relative flex flex-wrap items-center justify-center gap-x-2 xl:gap-x-4"
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          closeMenu();
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !opened) return;

        event.preventDefault();

        const button = triggers.current.get(opened.path);

        closeMenu();
        button?.focus();
      }}
    >
      {links.map((link, index) => {
        const hasTabs = Boolean(link.megaTabs?.length);

        const open =
          opened?.path === link.path &&
          opened?.pathname === pathname;

        const active =
          pathname === link.path ||
          (link.path !== "/" &&
            pathname?.startsWith(`${link.path}/`));

        const panelId = `${id}-panel-${index}`;

        return (
          <div
            key={link.path}
            onMouseEnter={() => {
              // حرکت موس، پنلی را که کاربر داخلش تایپ/Tab می‌کند عوض نکند.
              const focusedPanel =
                navRef.current?.querySelector(
                  "[data-mega-panel]"
                );

              if (focusedPanel?.contains(document.activeElement)) {
                cancelClose();
                return;
              }

              if (hasTabs) {
                openMenu(link.path);
              } else {
                scheduleClose();
              }
            }}
          >
            <div
              className={`relative flex items-center ${
                active || open
                  ? "text-action"
                  : "text-text-muted"
              }`}
            >
              <Link
                href={link.path}
                onClick={closeMenu}
                aria-current={
                  pathname === link.path ? "page" : undefined
                }
                className="flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-action"
              >
                {link.name}

                {link.badge && (
                  <small className="rounded-sm bg-fourth px-1.5 py-0.5 text-[9px] text-action">
                    {link.badge}
                  </small>
                )}
              </Link>

              {hasTabs && (
                <button
                  ref={(node) => {
                    if (node) {
                      triggers.current.set(link.path, node);
                    } else {
                      triggers.current.delete(link.path);
                    }
                  }}
                  type="button"
                  aria-label={`نمایش زیرمنوی ${link.name}`}
                  aria-expanded={open}
                  aria-controls={open ? panelId : undefined}
                  onClick={() => {
                    if (open) closeMenu();
                    else openMenu(link.path);
                  }}
                  className="grid h-11 w-8 place-items-center rounded-sm transition-colors hover:text-action focus-visible:outline-2 focus-visible:outline-action"
                >
                  <FiChevronDown
                    size={13}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={`transition-transform duration-200 motion-reduce:transition-none ${
                      open ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}

              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-primary transition-opacity ${
                  active || open ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>

            {open && (
              <NavMegaMenu
                id={panelId}
                link={link}
                pathName={pathname}
                onNavigate={closeMenu}
                onPointerEnter={cancelClose}
              />
            )}
          </div>
        );
      })}
    </nav>
  );
}