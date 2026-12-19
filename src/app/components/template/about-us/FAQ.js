"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export default function FAQ({ faqs: faqsProp }) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(0);

  const faqs = useMemo(
    () =>
      faqsProp ?? [
        {
          q: "بلو نیل دقیقاً چه کمکی می‌کند؟",
          a: "بلو نیل تجربه خرید تجهیزات و لوازم ناخن را سریع‌تر و شفاف‌تر می‌کند؛ مقایسه محصولات، بررسی مشخصات و خرید آسان در یک محیط حرفه‌ای.",
        },
        {
          q: "چطور می‌توانم محصولات را مقایسه کنم؟",
          a: "در صفحه هر محصول می‌توانید مشخصات، قیمت و ویژگی‌های مدل‌های مختلف را کنار هم مشاهده و بهترین گزینه را انتخاب کنید.",
        },
        {
          q: "ارسال سفارش‌ها چطور انجام می‌شود؟",
          a: "سفارش‌ها از طریق سیستم ارسال یکپارچه مدیریت می‌شوند و امکان پیگیری وضعیت سفارش نیز فراهم است.",
        },
        {
          q: "آیا قیمت‌ها به‌روز هستند؟",
          a: "بله، قیمت‌ها به صورت مداوم به‌روزرسانی می‌شوند تا کاربران بتوانند با اطمینان خرید کنند.",
        },
      ],
    [faqsProp]
  );

  return (
    <section className="py-12 relative">
      <div className="container mx-auto px-4">

        {/* Header */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="
              inline-flex items-center gap-2
              rounded-full px-3 py-1 text-xs
              border border-[var(--color-text)]/10
              bg-[var(--background)]/60
              backdrop-blur-xl
              text-[var(--color-text)]/70
            ">
              <span className="
                h-2 w-2 rounded-full
                bg-gradient-to-r
                from-[var(--color-primary)]
                to-[var(--color-secondary)]
                shadow-[0_0_8px_var(--color-primary)]
              "/>
              سوالات متداول
            </div>

            <h3 className="mt-3 text-xl md:text-2xl font-semibold text-[var(--color-text)]">
              جواب‌های کوتاه، تصمیم‌گیری سریع‌تر
            </h3>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

          {/* FAQ list */}
          <div className="space-y-3">

            {faqs.map((item, idx) => {
              const isOpen = open === idx;

              return (
                <div
                  key={item.q}
                  className="
                    group rounded-2xl
                    border border-[var(--color-text)]/10
                    bg-[var(--background)]/55
                    backdrop-blur-2xl
                    overflow-hidden
                    relative
                  "
                >

                  {/* Glow */}
                  <div className="
                    absolute -top-16 -right-16 w-40 h-40
                    bg-[var(--color-primary)]/20
                    blur-3xl rounded-full
                    opacity-0 group-hover:opacity-40
                    transition-all duration-700
                  "/>

                  <div className="
                    absolute -bottom-16 -left-16 w-40 h-40
                    bg-[var(--color-secondary)]/20
                    blur-3xl rounded-full
                    opacity-0 group-hover:opacity-40
                    transition-all duration-700
                  "/>

                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : idx)}
                    className="w-full text-right px-4 py-4 md:px-5 flex gap-3 items-start relative z-10"
                  >

                    {/* Accent Line */}
                    <div className="mt-1 w-1 shrink-0">
                      <motion.div
                        className="
                          w-1 rounded-full
                          bg-gradient-to-b
                          from-third
                          to-pink-200
                        "
                        initial={false}
                        animate={{
                          height: isOpen ? 26 : 14,
                          opacity: isOpen ? 1 : 0.5,
                        }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.2,
                          ease: "easeOut",
                        }}
                      />
                    </div>

                    <div className="flex-1">

                      <div className="flex items-start justify-between gap-4">

                        <div className="
                          font-medium
                          text-[var(--color-text)]
                          leading-7
                        ">
                          {item.q}
                        </div>

                        <motion.div
                          initial={false}
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ duration: reduceMotion ? 0 : 0.18 }}
                          className="
                            shrink-0 mt-0.5
                            text-[var(--color-primary)]
                          "
                        >
                          <span className="text-xl leading-none">+</span>
                        </motion.div>

                      </div>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{
                              duration: reduceMotion ? 0 : 0.22,
                              ease: "easeOut",
                            }}
                          >
                            <p className="
                              mt-2 text-sm leading-7
                              text-[var(--color-text)]/75
                            ">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>

                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Image */}
          <div className="lg:sticky lg:top-24 self-start">

            <div className="
              relative rounded-3xl
              border border-[var(--color-text)]/10
              bg-[var(--background)]/60
              backdrop-blur-2xl
              p-5 overflow-hidden
            ">

              {/* Glow */}
              <div className="
                absolute -top-24 -right-24 w-56 h-56
                bg-[var(--color-primary)]/20
                blur-3xl rounded-full
              "/>

              <div className="
                absolute -bottom-24 -left-24 w-56 h-56
                bg-[var(--color-secondary)]/20
                blur-3xl rounded-full
              "/>

              <img
                src="/images/FAQ-2 (1).png"
                alt="FAQ"
                className="relative z-10 w-full max-w-md mx-auto h-auto"
              />

            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
