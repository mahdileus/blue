
"use client";

import { ChevronDown } from "lucide-react";

export default function PosterTypeSelect({ value, onChange }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-[#4263ce]">
        نوع پوستر
      </label>

      <div className="relative">
        <select
          value={value}
          onChange={onChange}
          className="h-11 w-full appearance-none rounded-lg border border-[#d5deed] bg-[#f8f9fb] py-2.5 pl-9 pr-3 text-xs font-medium text-[#141414] outline-none transition-colors hover:border-[#b8c7e0] focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2"
        >
          <option value="main">اصلی (Hero)</option>
          <option value="middle">میانی (Middle)</option>
          <option value="story">استوری صفحه اصلی</option>
          <option value="last">آخری (Last)</option>
        </select>

        <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b6e94]" />
      </div>
    </div>
  );
}
