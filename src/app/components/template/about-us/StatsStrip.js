export default function StatsStrip() {
  const items = [
    {
      k: "شفافیت",
      v: "نمایش قیمت واقعی و شرایط خرید به‌صورت شفاف",
    },
    {
      k: "سرعت",
      v: "بهینه‌سازی فرآیند خرید برای تجربه‌ای سریع و بدون پیچیدگی",
    },
    {
      k: "اعتماد",
      v: "ارتباط حرفه‌ای، معتبر و دقیق با فروشندگان و مشتریان",
    },
    {
      k: "ارسال هوشمند",
      v: "مدیریت یکپارچه ارسال، رهگیری و تحویل سریع",
    },
  ];

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

          {items.map((x, i) => (
            <div
              key={i}
              className="
                group relative overflow-hidden
                rounded-3xl p-6
                bg-[var(--background)]/55
                border border-[var(--color-text)]/10
                backdrop-blur-2xl
                shadow-[0_8px_35px_rgba(0,0,0,0.18)]
                transition-all duration-500
                hover:shadow-[0_12px_45px_rgba(0,0,0,0.25)]
              "
            >

              {/* Glow Blue (top-right) */}
              <div className="
                pointer-events-none absolute -top-20 -right-20
                h-40 w-40 rounded-full
                bg-[var(--color-primary)]/20
                blur-3xl
                opacity-0 group-hover:opacity-40
                transition-all duration-700
              " />

              {/* Glow Pink (bottom-left) */}
              <div className="
                pointer-events-none absolute -bottom-20 -left-20
                h-40 w-40 rounded-full
                bg-[var(--color-secondary)]/20
                blur-3xl
                opacity-0 group-hover:opacity-40
                transition-all duration-700
              " />

              {/* Main Blue Soft Glow */}
              <div className="
                pointer-events-none absolute inset-0
                opacity-0 group-hover:opacity-30
                transition-all duration-700
                bg-[radial-gradient(circle_at_top,var(--color-primary)_0%,transparent_70%)]
              " />

              {/* Title */}
              <div
                className="
                  relative z-10
                  text-sm font-bold
                  text-pink-500
                "
              >
                {x.k}
              </div>

              {/* Description */}
              <div
                className="
                  relative z-10 mt-3 text-sm leading-7
                  text-[var(--color-text)]/80
                "
              >
                {x.v}
              </div>

              {/* Bottom Accent Line – Pink + Blue Gradient */}
              <div
                className="
                  relative z-10 mt-5 h-0.5 w-20 rounded-full
                  bg-gradient-to-r
                  from-[var(--color-primary)]
                  via-[var(--color-secondary)]
                  to-transparent
                  transition-all duration-500
                  shadow-[0_0_12px_var(--color-primary)]
                  group-hover:shadow-[0_0_16px_var(--color-secondary)]
                "
              />

            </div>
          ))}

        </div>
      </div>
    </section>
  );
}
