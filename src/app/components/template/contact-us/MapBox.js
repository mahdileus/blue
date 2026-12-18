"use client";

import Link from "next/link";
import { FaMapPin } from "react-icons/fa";
import { IoMdCall, IoMdMail } from "react-icons/io";
import { PiInstagramLogo, PiTelegramLogo, PiYoutubeLogo } from "react-icons/pi";

export default function MapBox() {
  return (
    <section className="container py-20 font-yekan-bakh relative">

      {/* soft background glows */}
      <div className="absolute top-0 left-0 w-60 h-60 bg-[var(--color-primary)]/10 blur-[110px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-60 h-60 bg-[var(--color-third)]/10 blur-[110px] rounded-full pointer-events-none" />

      {/* header */}
      <div className="text-center mb-14">
        <h2 className="font-kalameh text-3xl md:text-4xl font-bold text-[var(--color-text)]">
          تماس با اپل‌سیتی
        </h2>

        <p className="text-[var(--color-text)]/60 mt-2">
          مینیمال، شیشه‌ای و همیشه در دسترس
        </p>
      </div>

      {/* layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* --- FORM --- */}
        <div className="
          rounded-3xl p-8
          border border-[var(--color-text)]/10
          bg-[var(--background)]/40
          backdrop-blur-xl
          shadow-[0_0_20px_-10px_rgba(0,0,0,0.25)]
        ">
          <h3 className="font-dana text-lg text-[var(--color-text)] text-center mb-6">
            ارسال پیام
          </h3>

          <form className="space-y-4">
            <input
              type="text"
              placeholder="نام و نام خانوادگی"
              className="
                w-full px-4 py-3 rounded-xl 
                bg-[var(--background)]/50
                border border-[var(--color-text)]/10
                text-[var(--color-text)]
                focus:border-[var(--color-primary)]
                focus:shadow-[0_0_8px_var(--color-primary)]
                transition-all
              "
            />

            <input
              type="email"
              placeholder="ایمیل"
              className="
                w-full px-4 py-3 rounded-xl 
                bg-[var(--background)]/50
                border border-[var(--color-text)]/10
                text-[var(--color-text)]
                focus:border-[var(--color-primary)]
                focus:shadow-[0_0_8px_var(--color-primary)]
                transition-all
              "
            />

            <textarea
              rows={4}
              placeholder="پیام شما"
              className="
                w-full px-4 py-3 rounded-xl 
                bg-[var(--background)]/50
                border border-[var(--color-text)]/10
                text-[var(--color-text)]
                focus:border-[var(--color-primary)]
                focus:shadow-[0_0_8px_var(--color-primary)]
                transition-all
              "
            />

            <button
              className="
                w-full py-3 mt-2 rounded-xl font-medium
                btn-glass btn-blue
              "
            >
              ارسال پیام
            </button>
          </form>

          {/* socials */}
          <div className="flex justify-center gap-5 text-2xl mt-6 text-[var(--color-text)]/70">
            <Link href="#" className="btn-glass btn-icon btn-pink rounded-xl">
              <PiInstagramLogo size={20} />
            </Link>

            <Link href="#" className="btn-glass btn-icon btn-blue rounded-xl">
              <PiTelegramLogo size={20} />
            </Link>

            <Link href="#" className="btn-glass btn-icon btn-pink rounded-xl">
              <PiYoutubeLogo size={20} />
            </Link>
          </div>
        </div>

        {/* --- INFO --- */}
        <div className="
          rounded-3xl p-8
          border border-[var(--color-text)]/10
          bg-[var(--background)]/40
          backdrop-blur-xl
          shadow-[0_0_20px_-10px_rgba(0,0,0,0.25)]
        ">
          <h3 className="font-dana text-lg text-[var(--color-text)] text-center mb-6">
            اطلاعات تماس
          </h3>

          <div className="space-y-10">

            {/* address */}
            <div className="flex items-start gap-3">
              <div className="btn-glass btn-icon btn-blue rounded-xl">
                <FaMapPin size={18} />
              </div>

              <div>
                <p className="font-bold text-[var(--color-text)]">آدرس</p>
                <p className="text-[var(--color-text)]/60 text-sm">
                  تهران، ونک، کوچه هجدهم، پلاک 13
                </p>
              </div>
            </div>

            {/* phone */}
            <div className="flex items-start gap-3">
              <div className="btn-glass btn-icon btn-blue rounded-xl">
                <IoMdCall size={18} />
              </div>

              <div>
                <p className="font-bold text-[var(--color-text)]">شماره تماس</p>
                <p className="text-[var(--color-text)]/60 text-sm">
                  09001887188
                </p>
              </div>
            </div>

            {/* email */}
            <div className="flex items-start gap-3">
              <div className="btn-glass btn-icon btn-blue rounded-xl">
                <IoMdMail size={18} />
              </div>

              <div>
                <p className="font-bold text-[var(--color-text)]">ایمیل</p>
                <p className="text-[var(--color-text)]/60 text-sm">
                  chemaiifno@gmail.com
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* --- MAP --- */}
        <div className="
          rounded-3xl p-4
          border border-[var(--color-text)]/10
          bg-[var(--background)]/40
          backdrop-blur-xl
          shadow-[0_0_20px_-10px_rgba(0,0,0,0.25)]
        ">
          <iframe
            src="https://www.google.com/maps/embed?pb=..."
            className="w-full h-[350px] rounded-2xl"
            loading="lazy"
          />
        </div>

      </div>
    </section>
  );
}
