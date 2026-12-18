"use client";
import { useState } from "react";

export default function FlipServices({ techs }) {
  const [openId, setOpenId] = useState(null);

  return (
    <section className="py-12 relative">
      <div className="container mx-auto px-4">

        {/* Title */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="text-xl md:text-2xl font-semibold text-[var(--color-text)]">
              سرویس‌های اپل‌سیتی
            </h3>
            <p className="mt-2 text-[var(--color-text)]/70">
              روی هر کارت کلیک کنید تا توضیحات کامل‌تر نمایش داده شوند.
            </p>
          </div>
        </div>

        {/* Cards */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {techs.map((t, idx) => {
            const isOpen = openId === idx;

            return (
              <button
                key={t.name}
                type="button"
                onClick={() => setOpenId(isOpen ? null : idx)}
                className="group text-right"
              >
                <div
                  className="
                    relative h-full min-h-[240px]
                    rounded-3xl p-5 overflow-hidden
                    transition-all duration-500
                    border border-[var(--color-text)]/10
                    bg-[var(--background)]/55 backdrop-blur-2xl
                    shadow-[0_6px_25px_rgba(0,0,0,0.15)]
                    hover:shadow-[0_10px_35px_rgba(0,0,0,0.25)]
                  "
                >

                  {/* Dual Glow — Blue & Pink */}
                  <div className="
                    pointer-events-none absolute -top-20 -right-20 h-48 w-48
                    rounded-full bg-[var(--color-primary)]/25 blur-3xl
                    opacity-0 group-hover:opacity-60 transition-all duration-700
                  " />
                  <div className="
                    pointer-events-none absolute -bottom-20 -left-20 h-48 w-48
                    rounded-full bg-[var(--color-secondary)]/25 blur-3xl
                    opacity-0 group-hover:opacity-60 transition-all duration-700
                  " />

                  {/* Inner subtle radial shine */}
                  <div className="
                    pointer-events-none absolute inset-0 opacity-0
                    group-hover:opacity-25 transition-all duration-700
                    bg-[radial-gradient(circle_at_top,var(--color-primary)_0%,transparent_70%)]
                  " />

                  {/* Content */}
                  {!isOpen ? (
                    <>
                      <div className="flex items-center justify-between relative z-10">
                        <div className="text-xl text-third">
                          {t.icon}
                        </div>

                        <span className="
                          text-xs px-2 py-1 rounded-full
                          border border-[var(--color-text)]/15
                          bg-[var(--background)]/60 backdrop-blur-xl
                          text-[var(--color-text)]/70
                        ">
                          جزئیات
                        </span>
                      </div>

                      <h4 className="mt-4 font-semibold text-[var(--color-text)] relative z-10">
                        {t.name}
                      </h4>

                      <p className="mt-2 text-sm leading-7 text-[var(--color-text)]/75 relative z-10">
                        {t.description}
                      </p>

                      {/* Accent Footer */}
                      <div className="
                        mt-5 inline-flex items-center gap-2 text-sm relative z-10
                        
                        bg-clip-text text-third
                      ">
                        بیشتر بخوانید
                        <span className="
                          h-1.5 w-1.5 rounded-full
                          bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)]
                          shadow-[0_0_8px_var(--color-secondary)]
                        " />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between relative z-10">
                        <h4 className="font-semibold text-[var(--color-text)]">{t.name}</h4>
                        <span className="
                          text-xs px-2 py-1 rounded-full
                          border border-[var(--color-text)]/15
                          bg-[var(--background)]/60 backdrop-blur-xl
                          text-[var(--color-text)]/70
                        ">
                          بستن
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-7 text-[var(--color-text)]/75 relative z-10">
                        {t.backDesc}
                      </p>

                      <div className="mt-5 flex flex-wrap gap-2 relative z-10">
                        {t.tags?.map((tag) => (
                          <span
                            key={tag}
                            className="
                              text-xs px-2.5 py-1 rounded-full
                              border border-[var(--color-primary)]/20
                              bg-gradient-to-r from-[var(--color-primary)]/10 to-[var(--color-secondary)]/10
                              text-[var(--color-primary)]
                              backdrop-blur-md
                              hover:text-[var(--color-secondary)]
                              transition-colors duration-300
                            "
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Bottom Gradient Line */}
                      <div className="
                        mt-6 h-[3px] w-24 rounded-full
                        bg-gradient-to-r
                        from-[var(--color-primary)]
                        via-[var(--color-secondary)]
                        to-transparent
                        shadow-[0_0_12px_var(--color-primary)]
                        group-hover:shadow-[0_0_16px_var(--color-secondary)]
                        transition-all duration-500
                      " />
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
