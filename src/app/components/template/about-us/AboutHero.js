export default function AboutHero() {
  return (
    <section className="relative py-20">
      <div className="container mx-auto px-4">

        <div
          className="
            relative overflow-hidden rounded-3xl p-8 md:p-14
            bg-[var(--background)]/60
            backdrop-blur-2xl
            border border-[var(--color-text)]/10
            shadow-[0_18px_60px_rgba(0,0,0,0.28)]
          "
        >

          {/* Blue Glow */}
          <div className="pointer-events-none absolute -top-32 -right-32 h-80 w-80 rounded-full bg-[var(--color-primary)]/20 blur-3xl" />

          {/* Pink Glow Accent */}
          <div className="pointer-events-none absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-[var(--color-secondary)]/20 blur-3xl" />

          {/* Soft center gradient light */}
          <div className="
            pointer-events-none absolute inset-0
            bg-gradient-to-br
            from-[var(--color-primary)]/5
            via-transparent
            to-[var(--color-secondary)]/5
          " />

          <div className="relative z-10 max-w-3xl">

            {/* Badge */}
            <div
              className="
                inline-flex items-center gap-2 rounded-full
                border border-[var(--color-text)]/20
                bg-[var(--background)]/50
                backdrop-blur-xl
                px-4 py-1.5 text-xs
                text-[var(--color-text)]/80
              "
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--color-secondary)] opacity-75 blur-[2px]" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-primary)]" />
              </span>

              درباره اپل‌سیتی
            </div>

            {/* Title */}
            <h2
              className="
                mt-6 text-2xl md:text-4xl font-bold
                text-[var(--color-text)]
                leading-snug
              "
            >
              تجربه‌ای شفاف، سریع و مدرن در دنیای تکنولوژی و خرید محصولات دیجیتال
            </h2>

            {/* Decorative gradient line */}
            <div className="
              mt-4 h-0.5 w-40
              bg-gradient-to-r
              from-[var(--color-primary)]
              via-[var(--color-secondary)]
              to-transparent
              rounded-full
              shadow-[0_0_12px_var(--color-primary)]
            " />

            {/* Description */}
            <p
              className="
                mt-6 text-justify
                text-[var(--color-text)]/80
                leading-8
              "
            >
              اپل‌سیتی یک بازارگاه تخصصی و شفاف برای خرید محصولات اپل و دیجیتال است.
              ما تلاش می‌کنیم با ارائه تجربه‌ای ساده، سریع و دقیق،
              انتخاب و خرید را برای شما هوشمندانه‌تر و آگاهانه‌تر کنیم.
              از مقایسه فروشندگان تا بررسی مشخصات و قیمت‌ها،
              همه چیز برای یک تجربه خرید مدرن و بدون پیچیدگی طراحی شده است.
            </p>

            {/* Features */}
            <div className="mt-8 flex flex-wrap gap-3">
              {[
                "شفافیت کامل قیمت",
                "مقایسه بهترین فروشندگان",
                "ارسال سریع و امن",
                "پشتیبانی ۲۴/۷",
              ].map((item) => (
                <span
                  key={item}
                  className="
                    text-sm px-4 py-1.5 rounded-full
                    backdrop-blur-md
                    transition-all
                    text-pink-400
                    btn-glass btn-pink
                  "
                >
                  {item}
                </span>
              ))}
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
