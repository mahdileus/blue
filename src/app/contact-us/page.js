import Link from "next/link";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

import Navbar from "../components/module/navbar/Navbar";
import Footer from "../components/module/footer/Footer";
import ContactIcon from "./ContactIcons";

export const metadata = {
  title: "تماس با ما | فروشگاه دیجی باربر",
  description:
    "راه‌های ارتباط با فروشگاه دیجی باربر برای پرسش درباره محصولات، سفارش‌ها و همکاری.",
};

const contact = {
  phone: " 09399999576",
  phoneLabel: "۰۲۱–۲۸۴۲۸۳۰۳",
  address:
    " 09399999576",
};

const inputClass = `
  min-h-11 w-full rounded-sm
  border border-border bg-white px-3 py-2.5
  text-sm text-text-dark
  placeholder:text-text-muted/70
  transition-colors
  focus:border-action focus:outline-none
  focus:ring-2 focus:ring-action/10
`;

const labelClass = "block text-xs font-medium text-text-dark";

export default async function ContactUsPage() {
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
              <ContactIcon
                name="chevron"
                className="h-3.5 w-3.5"
              />
            </li>

            <li aria-current="page" className="text-text-dark">
              تماس با ما
            </li>
          </ol>
        </nav>

        {/* معرفی */}
        <section
          aria-labelledby="contact-title"
          className="border-y border-border bg-light-gray"
        >
          <div className="container py-10 md:py-14">
            <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-16">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-action">
                  <ContactIcon name="chat" className="h-4 w-4" />
                  ارتباط با دیجی باربر
                </span>

                <h1
                  id="contact-title"
                  className="mt-4 text-2xl font-bold leading-relaxed text-text-dark md:text-3xl"
                >
                  خوشحال می‌شویم
                  <span className="mt-1 block text-action">
                    صدای شما را بشنویم.
                  </span>
                </h1>
              </div>

              <p className="max-w-xl text-sm leading-8 text-text-muted lg:pt-8">
                برای پرسش درباره محصولات، پیگیری سفارش یا آشنایی با
                شرایط همکاری، با ما در ارتباط باشید. پیشنهادها و
                تجربه‌های شما به بهترشدن خدمات دیجی باربر کمک می‌کند.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="اطلاعات تماس و فرم پیام"
          className="container mt-8 md:mt-12"
        >
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
            {/* اطلاعات تماس */}
            <aside className="min-w-0">
              <h2 className="text-lg font-bold text-text-dark">
                راه‌های ارتباطی
              </h2>

              <p className="mt-2 text-xs leading-7 text-text-muted">
                برای ارتباط مستقیم، با شماره فروشگاه تماس بگیرید.
              </p>

              <div className="mt-6 divide-y divide-border border-y border-border">
                <div className="flex items-start gap-3 py-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-fourth text-action">
                    <ContactIcon name="phone" />
                  </span>

                  <div className="min-w-0">
                    <h3 className="text-xs font-medium text-text-muted">
                      تلفن فروشگاه
                    </h3>

                    <a
                      href={`tel:${contact.phone}`}
                      dir="ltr"
                      className="mt-1 inline-flex min-h-8 items-center text-base font-semibold tabular-nums text-text-dark transition-colors hover:text-action focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action"
                    >
                      {contact.phoneLabel}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-fourth text-action">
                    <ContactIcon name="location" />
                  </span>

                  <div className="min-w-0">
                    <h3 className="text-xs font-medium text-text-muted">
                      آدرس
                    </h3>

                    <address className="mt-2 text-sm not-italic leading-8 text-text-dark">
                      {contact.address}
                    </address>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2.5">
                <ContactIcon
                  name="info"
                  className="mt-1 h-4 w-4 shrink-0 text-action"
                />

                <p className="text-xs leading-7 text-text-muted">
                  برای پیگیری سریع‌تر سفارش، شماره سفارش خود را هنگام
                  تماس آماده داشته باشید.
                </p>
              </div>
            </aside>

            {/* فرم */}
            <section
              aria-labelledby="contact-form-title"
              className="min-w-0 rounded-md border border-border bg-white p-5 sm:p-7"
            >
              <div className="mb-6 border-b border-border pb-5">
                <h2
                  id="contact-form-title"
                  className="text-lg font-bold text-text-dark"
                >
                  برای ما پیام بگذارید
                </h2>

                <p className="mt-2 text-xs leading-7 text-text-muted">
                  موضوع درخواست و توضیحات خود را در فرم زیر بنویسید.
                </p>
              </div>

              {/* پس از اتصال به API، فرم را به کامپوننت کلاینت منتقل کنید. */}
              <form aria-describedby="contact-form-status">
                <fieldset disabled className="min-w-0 space-y-5">
                  <legend className="sr-only">
                    مشخصات فرستنده و متن پیام
                  </legend>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor="contact-name" className={labelClass}>
                        نام و نام خانوادگی
                      </label>

                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="نام و نام خانوادگی"
                        maxLength={100}
                        required
                        className={inputClass}
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="contact-phone" className={labelClass}>
                        شماره تماس
                      </label>

                      <input
                        id="contact-phone"
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        dir="ltr"
                        placeholder="09xxxxxxxxx"
                        maxLength={20}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-email" className={labelClass}>
                      ایمیل
                      <span className="mr-1 font-normal text-text-muted">
                        (اختیاری)
                      </span>
                    </label>

                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      placeholder="name@example.com"
                      maxLength={254}
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-message" className={labelClass}>
                      متن پیام
                    </label>

                    <textarea
                      id="contact-message"
                      name="message"
                      rows={6}
                      required
                      maxLength={5000}
                      placeholder="درباره چه موضوعی می‌توانیم کمکتان کنیم؟"
                      className={`${inputClass} resize-y leading-7`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled
                    className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-sm bg-action px-6 py-3 text-xs font-semibold text-white opacity-50 sm:w-auto"
                  >
                    ارسال پیام
                    <ContactIcon name="arrow" className="h-4 w-4" />
                  </button>
                </fieldset>

                <p
                  id="contact-form-status"
                  className="mt-4 text-xs leading-7 text-text-muted"
                >
                  فرم ارسال پیام فعلاً فعال نیست. لطفاً از طریق تلفن
                  فروشگاه با ما در ارتباط باشید.
                </p>
              </form>
            </section>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}