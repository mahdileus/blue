
"use client";

import { useId } from "react";
import {
  useRouter,
  useSearchParams,
} from "next/navigation";
import { ChevronDown } from "lucide-react";

export default function ProductPageSizeSelector({
  value = 10,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectId = useId();

  const handleChange = (event) => {
    const params = new URLSearchParams(
      searchParams.toString()
    );

    params.set("limit", event.target.value);
    params.set("page", "1");

    router.push(`?${params.toString()}`);
  };

  return (
    <div
      dir="rtl"
      className="flex items-center gap-2.5"
    >
      <label
        htmlFor={selectId}
        className="whitespace-nowrap text-[11px] font-medium text-[#5b6e94]"
      >
        تعداد در هر صفحه
      </label>

      <div className="relative">
        <select
          id={selectId}
          value={String(value)}
          onChange={handleChange}
          className="
            h-9 min-w-[76px] cursor-pointer
            appearance-none rounded-lg
            border border-[#ebe9f3]
            bg-white pr-3 pl-8
            text-xs font-semibold text-[#003CFF]
            outline-none transition-colors
            hover:border-[#b9c9e1]
            hover:bg-[#f8f9fb]
            focus-visible:ring-2
            focus-visible:ring-[#003cff]
          "
        >
          <option value="10">۱۰</option>
          <option value="20">۲۰</option>
          <option value="50">۵۰</option>
          <option value="100">۱۰۰</option>
        </select>

        <ChevronDown
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8495b3]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
