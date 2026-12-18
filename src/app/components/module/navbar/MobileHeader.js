"use client";

import { useEffect, useId, useRef } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import Link from "next/link";
import MobileNav from "./MobileNav";

export default function MobileHeader({ partnerStatus, productCategories, account, accountHref }) {
  const dialog = useRef(null);
  const titleId = useId();
  const previousOverflow = useRef(null);

  function unlock() {
    if (previousOverflow.current === null) return;
    document.body.style.overflow = previousOverflow.current;
    previousOverflow.current = null;
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    function closeOnDesktop() {
      if (desktop.matches && dialog.current?.open) dialog.current.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      unlock();
    };
  }, []);

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label="باز کردن منو" className="grid size-11 place-items-center rounded-lg text-primary hover:bg-fifth"
        onClick={() => {
          if (dialog.current.open) return;
          dialog.current.showModal();
          previousOverflow.current = document.body.style.overflow;
          document.body.style.overflow = "hidden";
        }}><FiMenu size={22} /></button>
      <dialog ref={dialog} aria-labelledby={titleId} onClose={unlock}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return;
          const rect = e.currentTarget.getBoundingClientRect();
          if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) e.currentTarget.close();
        }}
        className="fixed inset-y-0 start-0 end-auto m-0 h-dvh max-h-none w-[min(85vw,22rem)] max-w-none bg-white p-0 text-text backdrop:bg-black/30">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border bg-fifth px-4 py-3">
            <h2 id={titleId} className="text-base font-semibold">دیجی باربر</h2>
            <button type="button" aria-label="بستن منو" onClick={() => dialog.current.close()} className="grid size-11 place-items-center rounded-lg hover:bg-white"><FiX size={20}/></button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-3"><MobileNav productCategories={productCategories} partnerStatus={partnerStatus} onClick={() => dialog.current.close()} /></div>
          <Link href={accountHref} onClick={() => dialog.current.close()} className="m-3 rounded-lg bg-action p-3 text-center text-sm text-white">{account}</Link>
        </div>
      </dialog>
    </>
  );
}
