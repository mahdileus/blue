"use client";

import { Banknote } from "lucide-react";

const INPUT = `
  h-10 w-full min-w-0 rounded-xl
  border border-[#ebe9f3] bg-[#f8f9fb]
  px-3 text-xs text-[#141414] outline-none
  transition-colors placeholder:text-[#a0aabd]
  focus:border-[#003CFF] focus:bg-white
  focus:ring-2 focus:ring-[#003CFF]/10
`;

const fields = [
  {
    name: "price",
    label: "قیمت مشتری",
    unit: "تومان",
    step: "0.01",
    required: true,
  },
  {
    name: "discountPercent",
    label: "تخفیف مشتری",
    unit: "درصد",
    step: "1",
    max: 99,
  },
  {
    name: "partnerPrice",
    label: "قیمت همکار",
    unit: "تومان",
    step: "0.01",
  },
  {
    name: "partnerDiscountPercent",
    label: "تخفیف همکار",
    unit: "درصد",
    step: "1",
    max: 99,
  },
  {
    name: "stock",
    label: "موجودی",
    unit: "عدد",
    step: "1",
    required: true,
  },
];

export default function ProductSimplePricing({ form, setForm }) {
  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  const price = Number(form.price);
  const discount = Number(form.discountPercent || 0);

  const canPreview =
    String(form.price ?? "").trim() !== "" &&
    Number.isFinite(price) &&
    price >= 0 &&
    Number.isFinite(discount) &&
    Number.isInteger(discount) &&
    discount >= 0 &&
    discount <= 99;

  const finalPrice = canPreview
    ? price * (1 - discount / 100)
    : null;

  return (
    <section
      dir="rtl"
      aria-labelledby="simple-pricing-title"
      className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      <div className="flex items-center gap-3 border-b border-[#eceff5] p-4 sm:p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eceff5] text-[#003CFF]">
          <Banknote aria-hidden="true" className="h-5 w-5" />
        </span>

        <div>
          <h2
            id="simple-pricing-title"
            className="text-sm font-bold text-[#141414]"
          >
            قیمت و موجودی محصول
          </h2>

          <p className="mt-1 text-[11px] leading-6 text-[#5b6e94]">
            این محصول تنوع ندارد؛ قیمت و موجودی مستقیماً برای خود
            محصول ثبت می‌شود.
          </p>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {fields.map((field) => {
            const inputId = `simple-product-${field.name}`;

            return (
              <div key={field.name} className="min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={inputId}
                    className="text-[11px] font-semibold text-[#526582]"
                  >
                    {field.label}
                    {field.required && (
                      <span className="ms-1 text-[#c74755]">*</span>
                    )}
                  </label>

                  <span className="text-[10px] text-[#6a6663]">
                    {field.unit}
                  </span>
                </div>

                <input
                  id={inputId}
                  name={field.name}
                  type="number"
                  dir="ltr"
                  min="0"
                  max={field.max}
                  step={field.step}
                  required={field.required}
                  value={form[field.name] ?? ""}
                  onChange={(event) =>
                    updateField(field.name, event.target.value)
                  }
                  placeholder="0"
                  className={`${INPUT} text-left`}
                />
              </div>
            );
          })}
        </div>

        {finalPrice !== null && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f9fb] px-4 py-3">
            <span className="text-[11px] text-[#5b6e94]">
              پیش‌نمایش قیمت مشتری پس از تخفیف
            </span>

            <p className="text-sm font-bold text-[#141414]">
              {finalPrice.toLocaleString("fa-IR", {
                maximumFractionDigits: 2,
              })}
              <span className="ms-1 text-[10px] font-normal text-[#5b6e94]">
                تومان
              </span>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}