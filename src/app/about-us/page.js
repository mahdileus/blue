import Link from "next/link";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

import Navbar from "../components/module/navbar/Navbar";
import Footer from "../components/module/footer/Footer";
import AboutIcon from "./AboutIcons";

export const metadata = {
  title: "درباره ما | فروشگاه دیجی باربر",
  description:
    "آشنایی با دیجی باربر؛ فروشگاه محصولات آرایشی، بهداشتی و مراقبت از پوست، مو و ناخن.",
};

const values = [
  {
    icon: "grid",
    title: "تنوع در انتخاب",
    description:
      "از محصولات آرایشی و عطر تا مراقبت از پوست و مو؛ انتخاب‌های متنوع برای نیازهای روزمره شما.",
  },
  {
    icon: "search",
    title: "انتخاب آگاهانه",
    description:
      "تلاش می‌کنیم با ارائه مشخصات و توضیحات کاربردی، مقایسه و انتخاب محصول را ساده‌تر کنیم.",
  },
  {
    icon: "heart",
    title: "توجه به تجربه شما",
    description:
      "سادگی خرید، دسترسی آسان به محصولات و ارتباط با مشتریان، برای ما اهمیت دارد.",
  },
  {
    icon: "phone",
    title: "ارتباط مستقیم",
    description:
      "برای پرسش درباره محصولات و پیگیری خرید، از طریق راه‌های ارتباطی فروشگاه با ما در تماس باشید.",
  },
];

export default async function AboutPage() {
  await connectToDB();

  const user = await authUser();

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-white font-yekan-bakh text-text"
    >
      <Navbar
        isLogin={Boolean(user)}
        userName={user?.name || null}
        partnerStatus={user?.partnerStatus}
        role={user?.role}
      />

      <main className="pb-12 md:pb-16">
        {/* مسیر صفحه */}
        <nav
          aria-label="مسیر صفحه"
          className="container py-5"
        >
          <ol className="flex items-center gap-2 text-xs text-text-muted">
            <li>
              <Link
                href="/"
                className="transition-colors hover:text-action focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action"
              >
                صفحه اصلی
              </Link>
            </li>

            <li aria-hidden="true">
              <AboutIcon name="chevron" className="h-3.5 w-3.5" />
            </li>

            <li aria-current="page" className="text-text-dark">
              درباره ما
            </li>
          </ol>
        </nav>

        {/* معرفی */}
        <section
          aria-labelledby="about-title"
          className="border-y border-border bg-light-gray"
        >
          <div className="container py-10 md:py-16">
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-action">
                  <AboutIcon name="shop" className="h-4 w-4" />
                  آشنایی با دیجی باربر
                </span>

                <h1
                  id="about-title"
                  className="mt-4 text-2xl font-bold leading-relaxed text-text-dark md:text-4xl md:leading-relaxed"
                >
                  زیبایی، با انتخابی
                  <br />
                  <span className="text-action">آگاهانه‌تر.</span>
                </h1>

                <p
                  lang="en"
                  dir="ltr"
                  className="mt-4 text-left text-[11px] tracking-[0.18em] text-text-muted lg:text-right"
                >
                  ABOUT DIGI BARBER
                </p>
              </div>

              <div className="min-w-0 lg:pt-8">
                <p className="text-sm leading-8 text-text-muted md:text-base md:leading-9">
                  دیجی باربر، فروشگاه محصولات آرایشی، بهداشتی و مراقبت
                  شخصی است. ما تلاش می‌کنیم دسترسی به محصولات موردنیازتان
                  را ساده‌تر کنیم؛ تا بتوانید با آرامش بررسی کنید،
                  مقایسه کنید و متناسب با نیاز خود انتخاب کنید.
                </p>

                <Link
                  href="/products"
                  className="mt-6 inline-flex min-h-11 items-center gap-2 border-b border-action text-sm font-semibold text-action transition-colors hover:text-text-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action"
                >
                  آشنایی با محصولات
                  <AboutIcon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* نگاه ما */}
        <section
          aria-labelledby="about-story-title"
          className="container py-10 md:py-14"
        >
          <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-12">
            <div>
              <span className="text-xs text-action">نگاه ما</span>

              <h2
                id="about-story-title"
                className="mt-2 text-lg font-bold text-text-dark md:text-xl"
              >
                خریدی ساده و مطمئن
              </h2>
            </div>

            <div className="max-w-3xl space-y-4 text-sm leading-8 text-text-muted">
              <p>
                انتخاب محصولات زیبایی و مراقبتی، برای هر فرد متفاوت
                است. نوع پوست و مو، سلیقه و نیازهای روزانه، همگی
                در این انتخاب نقش دارند. به همین دلیل، در دیجی باربر
                به تنوع محصولات و اطلاعاتی که برای انتخاب آن‌ها نیاز
                دارید توجه می‌کنیم.
              </p>

              <p>
                مجموعه محصولات فروشگاه شامل مراقبت و زیبایی مو،
                لوازم آرایشی، اسپری و ادکلن، لوازم برقی، بهداشت شخصی
                و حمام، مراقبت پوست، بهداشت خانگی و محصولات ناخن است.
                هدف ما این است که نیازهای مختلف خود را در یک
                فروشگاه بررسی و انتخاب کنید.
              </p>

              <p>
                ارتباط با شما بخشی از مسیر بهترشدن دیجی باربر است.
                پرسش‌ها، پیشنهادها و تجربه‌های شما کمک می‌کنند
                خدمات و تجربه خرید فروشگاه را بهبود دهیم.
              </p>
            </div>
          </div>
        </section>

        {/* ارزش‌ها */}
        <section
          aria-labelledby="about-values-title"
          className="container"
        >
          <div className="mb-6 flex items-center gap-4">
            <h2
              id="about-values-title"
              className="shrink-0 text-lg font-bold text-text-dark md:text-xl"
            >
              آنچه برای ما مهم است
            </h2>

            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((item) => (
              <li
                key={item.title}
                className="rounded-md border border-border bg-white p-5 md:p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-fourth text-action">
                  <AboutIcon name={item.icon} className="h-5 w-5" />
                </span>

                <h3 className="mt-5 text-sm font-bold text-text-dark">
                  {item.title}
                </h3>

                <p className="mt-2 text-xs leading-7 text-text-muted">
                  {item.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ارتباط */}
        <section
          aria-labelledby="about-contact-title"
          className="container mt-10 md:mt-14"
        >
          <div className="flex flex-col items-start justify-between gap-5 border-y border-border py-6 sm:flex-row sm:items-center">
            <div>
              <h2
                id="about-contact-title"
                className="text-base font-bold text-text-dark"
              >
                با دیجی باربر در ارتباط باشید
              </h2>

              <p className="mt-2 text-xs leading-7 text-text-muted">
                برای پرسش درباره فروشگاه یا ارسال پیشنهاد، همراه شما هستیم.
              </p>
            </div>

            <Link
              href="/contact-us"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-sm bg-action px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-text-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action"
            >
              تماس با ما
              <AboutIcon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}