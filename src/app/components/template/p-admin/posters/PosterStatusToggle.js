
export default function PosterStatusToggle({ checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-4 py-3">
      <div>
        <p className="text-xs font-semibold text-[#141414]">
          وضعیت نمایش پوستر
        </p>
        <p className="mt-1 text-[11px] text-[#5b6e94]">
          {checked ? "پوستر فعال است" : "پوستر غیرفعال است"}
        </p>
      </div>

      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          aria-label="فعال بودن پوستر"
          className="peer sr-only"
        />
        <span className="h-6 w-11 rounded-full bg-[#cbd6e6] transition-colors peer-checked:bg-[#003CFF] peer-focus-visible:ring-2 peer-focus-visible:ring-[#003cff] peer-focus-visible:ring-offset-2" />
        <span className="absolute right-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform peer-checked:-translate-x-5" />
      </span>
    </label>
  );
}
