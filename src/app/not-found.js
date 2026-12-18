import Link from "next/link";
import { PiHouseLineLight, PiWarningCircleLight } from "react-icons/pi";
import { HiArrowRight } from "react-icons/hi";

export default function NotFound() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#f7f7f7] px-4 font-yekan-bakh">
      <div className="w-full max-w-xl rounded-3xl bg-white px-6 py-10 text-center shadow-sm ring-1 ring-gray-100 md:px-10 md:py-14">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-fifth text-third">
          <PiWarningCircleLight size={38} />
        </div>

        <h1 className="mb-3 font-kalameh text-7xl font-black leading-none text-primary md:text-8xl">
          404
        </h1>

        <h2 className="mb-4 font-kalameh text-2xl font-bold text-gray-800 md:text-3xl">
          صفحه مورد نظر پیدا نشد
        </h2>

        <p className="mx-auto max-w-md text-base leading-8 text-gray-500 md:text-lg">
          صفحه‌ای که دنبالش می‌گردی وجود نداره، حذف شده یا آدرسش تغییر کرده.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-third px-7 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-300 hover:bg-fourth hover:shadow-md"
          >
            <PiHouseLineLight size={22} />
            <span>بازگشت به خانه</span>
            <HiArrowRight className="rotate-180 text-lg" />
          </Link>

          <Link
            href="/contact-us"
            className="text-sm font-medium text-gray-500 transition-colors duration-300 hover:text-[#ff9436]"
          >
            گزارش مشکل
          </Link>
        </div>
      </div>
    </div>
  );
}
