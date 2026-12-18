import { FiPercent } from "react-icons/fi";

export default function SpecialOfferIntro() {
  return (
    <div className="bn-intro flex w-full shrink-0 items-center gap-3 border-b border-border px-1 pb-4 lg:w-40 lg:flex-col lg:justify-center lg:border-b-0 lg:border-e lg:px-4 lg:pb-0 lg:pe-6 lg:text-center xl:w-44">
      <span
        aria-hidden="true"
        className="grid size-14 shrink-0 place-items-center bg-[url(/bluenial/Star.png)] bg-contain bg-center bg-no-repeat lg:size-20"
      >
        <FiPercent
          className="sr-only"
          strokeWidth={1.4}
        />
      </span>

      <div className="min-w-0 lg:mt-2">
        <p className="text-[10px] leading-6 text-white">
          انتخاب‌های ویژه دیجی باربر
        </p>

        <h2 className="mt-1 text-lg font-black leading-8 text-white lg:text-2xl">
          پیشنهادهای
          <span className="ms-1 text-white lg:ms-0 lg:block">
            شگفت‌انگیز
          </span>
        </h2>

        <p className="mt-1 text-[11px] leading-6 text-white lg:mt-3">
          محصولات منتخب با قیمت ویژه
        </p>
      </div>
    </div>
  );
}