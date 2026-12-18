"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { FiMenu } from "react-icons/fi";

import Sidebar from "./Sidebar";

export default function UserDashboardShell({
  children,
  topbar,
  fullName,
}) {
  const pathname = usePathname();
  const dialogId = useId();

  const dialogRef = useRef(null);
  const triggerRef = useRef(null);

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const dialog = dialogRef.current;

    if (!dialog) return;

    const media = window.matchMedia("(min-width: 768px)");

    if (media.matches) {
      setMobileOpen(false);
      return;
    }

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    const handleScreenChange = (event) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    media.addEventListener("change", handleScreenChange);

    return () => {
      media.removeEventListener("change", handleScreenChange);

      document.body.style.overflow = previousOverflow;

      if (dialog.open) {
        dialog.close();
      }

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      } else {
        triggerRef.current?.focus();
      }
    };
  }, [mobileOpen]);

  return (
    <div
      dir="rtl"
      className="
        min-h-screen min-w-0
        bg-light-gray font-yekan-bakh text-text
      "
    >
      <a
        href="#user-dashboard-content"
        className="
          sr-only z-[60] rounded-md bg-action
          px-4 py-3 text-sm text-white
          focus:not-sr-only focus:fixed focus:right-4 focus:top-4
        "
      >
        رفتن به محتوای صفحه
      </a>

      {/* منوی دسکتاپ */}
      <aside
        aria-label="منوی حساب کاربری"
        className="
          fixed inset-y-0 right-0 z-40
          hidden w-64 border-l border-border
          bg-white md:block
        "
      >
        <Sidebar fullName={fullName} />
      </aside>

      <div className="min-h-screen min-w-0 md:pr-64">
        <header className="sticky top-0 z-30 border-b border-border bg-white">
          <div className="flex min-h-16 items-center gap-3 px-4 sm:px-6">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="باز کردن منوی حساب کاربری"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              aria-controls={mobileOpen ? dialogId : undefined}
              className="
                grid h-10 w-10 shrink-0 place-items-center
                rounded-md border border-border text-text-dark
                transition-colors hover:border-primary hover:text-action
                focus-visible:outline-2 focus-visible:outline-offset-2
                focus-visible:outline-action md:hidden
              "
            >
              <FiMenu
                aria-hidden="true"
                className="h-5 w-5"
                strokeWidth={1.8}
              />
            </button>

            <div className="min-w-0 flex-1">
              {topbar}
            </div>
          </div>
        </header>

        <main
          id="user-dashboard-content"
          tabIndex={-1}
          className="
            mx-auto w-full min-w-0 max-w-[1440px]
            p-4 outline-none sm:p-6 lg:p-8
          "
        >
          {children}
        </main>
      </div>

      {/* منوی موبایل */}
      {mobileOpen && (
        <dialog
          ref={dialogRef}
          id={dialogId}
          dir="rtl"
          aria-label="منوی حساب کاربری"
          onCancel={(event) => {
            event.preventDefault();
            setMobileOpen(false);
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;

            const rect = event.currentTarget.getBoundingClientRect();

            const outside =
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom;

            if (outside) {
              setMobileOpen(false);
            }
          }}
          className="
            fixed inset-y-0 left-auto right-0 m-0
            h-dvh max-h-none w-72 max-w-[88vw]
            overflow-hidden border-0 border-l border-border
            bg-white p-0 font-yekan-bakh text-text
            backdrop:bg-black/40
          "
        >
          <Sidebar
            fullName={fullName}
            onNavigate={() => setMobileOpen(false)}
            onClose={() => setMobileOpen(false)}
          />
        </dialog>
      )}
    </div>
  );
}