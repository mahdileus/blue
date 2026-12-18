import Link from "next/link";
import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";
import Navbar from "../components/module/navbar/Navbar";
import Footer from "../components/module/footer/Footer";

import {
  CiShop,
  CiLogin,
  CiUser,
  CiDeliveryTruck,
  CiDiscount1,
  CiBoxes,
} from "react-icons/ci";
import WholesalePartnerRequest from "../components/template/wholesale/WholesalePartnerRequest";

export const metadata = {
  title: "خرید عمده",
  description: "ورود یا ثبت نام برای خرید عمده از دیجی باربر",
};

export default async function WholesalePage() {
  await connectToDB();

  const user = await authUser();

  const userName = user?.name || null;
  const isLogin = !!user;

  return (
    <div className="font-yekan-bakh min-h-screen bg-gray-50">
      <Navbar
        isLogin={!!user}
        userName={userName}
        partnerStatus={user?.partnerStatus}
        role={user?.role}

      />
      <main>
        <section className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6 md:py-14">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#ff9436]/20 bg-[#ff9436]/10 px-4 py-1.5 text-sm text-[#ff9436]">
              <CiShop size={18} />
              خرید عمده
            </div>

            <h1 className="text-2xl font-bold text-gray-800 md:text-4xl">
              خرید عمده از دیجی باربر
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-500 md:text-base">
              برای مشاهده قیمت همکاری و ثبت سفارش عمده، ابتدا وارد حساب کاربری
              خود شوید و درخواست همکاری ثبت کنید.
            </p>
          </div>

          {isLogin ? <WholesalePartnerRequest /> : <WholesaleAuthBox />}

          <WholesaleBenefits />
        </section>
      </main>

      <Footer />
    </div>
  );
}

function WholesaleAuthBox() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2 text-[#ff9436]">
          <CiLogin size={22} />
          <h2 className="text-lg font-bold text-gray-800">ورود</h2>
        </div>

        <p className="mb-5 text-sm leading-7 text-gray-500">
          اگر قبلاً حساب کاربری دارید، وارد شوید و سپس درخواست خرید عمده خود را
          ثبت کنید.
        </p>

        <Link
          href="/login-register"
          className="block w-full rounded-xl bg-[#ff9436] py-3 text-center text-sm font-bold text-white transition hover:bg-[#f58624]"
        >
          ورود به حساب
        </Link>
      </div>

      <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2 text-[#ff9436]">
          <CiUser size={22} />
          <h2 className="text-lg font-bold text-gray-800">ثبت نام</h2>
        </div>

        <p className="mb-5 text-sm leading-7 text-gray-500">
          اگر هنوز حساب کاربری ندارید، ابتدا ثبت‌نام کنید و بعد فرم درخواست
          همکاری را ارسال کنید.
        </p>

        <Link
          href="/login-register"
          className="block w-full rounded-xl border border-[#ff9436] bg-white py-3 text-center text-sm font-bold text-[#ff9436] transition hover:bg-[#ff9436]/10"
        >
          ایجاد حساب
        </Link>
      </div>
    </div>
  );
}

function WholesaleBenefits() {
  return (
    <div className="mt-12 rounded-[2rem] border border-gray-100 bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-center text-xl font-bold text-gray-800 md:text-2xl">
        مزایای خرید عمده از دیجی باربر
      </h2>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-start gap-3">
          <CiDiscount1 size={26} className="text-[#ff9436]" />
          <p className="text-sm leading-7 text-gray-600">
            مشاهده قیمت‌های همکاری و خرید با بهترین قیمت بازار
          </p>
        </div>

        <div className="flex items-start gap-3">
          <CiBoxes size={26} className="text-[#ff9436]" />
          <p className="text-sm leading-7 text-gray-600">
            دسترسی به هزاران کالای متنوع در دسته‌بندی‌های مختلف
          </p>
        </div>

        <div className="flex items-start gap-3">
          <CiDeliveryTruck size={26} className="text-[#ff9436]" />
          <p className="text-sm leading-7 text-gray-600">
            ارسال سریع سفارش‌ها به سراسر کشور
          </p>
        </div>
      </div>
    </div>
  );
}
