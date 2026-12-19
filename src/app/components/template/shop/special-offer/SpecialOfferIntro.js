import Link from "next/link";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";

export default function SpecialOfferIntro({ slider }) {
  return (
    <div className="bn-intro flex flex-col items-center justify-center gap-4 lg:w-1/5">
      <img alt="" className="hidden sm:block" src="/bluenial/Star.png" width="82" height="101" />
      <h2 className="text-center text-white text-2xl">پیشنهادهای <strong className="block">شگفت‌انگیز</strong></h2>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="محصولات قبلی" onClick={() => slider.current?.slidePrev()}><FiArrowRight /></button>
        <button type="button" aria-label="محصولات بعدی" onClick={() => slider.current?.slideNext()}><FiArrowLeft /></button>
        <Link className="bg-black text-white rounded-full text-xs whitespace-nowrap px-4 py-2" href="/products?hasDiscount=true">مشاهده همه</Link>
      </div>
    </div>
  );
}
