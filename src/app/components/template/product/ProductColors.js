"use client";

const palette = {
  آبی:"#3b82f6", ارغوانی:"#a855f7", بژ:"#e5d3b3", خاکستری:"#9ca3af",
  رزگلد:"#e0bfb8", سبز:"#22c55e", سفید:"#fff", صورتی:"#ec4899", طلایی:"#f59e0b",
  قرمز:"#ef4444", "قهوه ای":"#92400e", "قهوه‌ای":"#92400e", مشکی:"#111827",
  "مشکی براق":"#1a1a1a", نارنجی:"#f97316", "نقره ای":"#d1d5db", "نقره‌ای":"#d1d5db",
};

function describe(item) {
  const variant = item.variant;
  const option = variant?.options?.color;
  const tone = (Array.isArray(option) ? option[0] : option) || variant?.attributes?.color || variant?.attributes?.["رنگ"] || variant?.color;
  const name = typeof item === "string" ? item : item.name || item.title || variant?.name || tone || "رنگ";
  const stock = item.stock ?? variant?.stock;
  return {
    key: String(item.id || item._id || variant?._id || name),
    name,
    value: item.value || palette[tone || String(name).split("/")[0].trim()] || "#e5e7eb",
    soldOut: stock != null && Number(stock) <= 0,
  };
}

export default function ProductColors({ colors = [], selectedColor = null, onChange }) {
  if (!Array.isArray(colors) || !colors.length) return null;
  const selected = selectedColor && describe(selectedColor);
  return <fieldset className="min-w-0">
    <legend className="mb-2 text-sm font-semibold">انتخاب رنگ {selected && <span className="ms-2 text-xs font-normal text-text-muted">{selected.name}</span>}</legend>
    <div className="flex flex-wrap gap-2">{colors.filter(Boolean).map(item => {
      const color = describe(item);
      const active = selected?.key === color.key;
      return <button type="button" key={color.key} disabled={color.soldOut} aria-pressed={active} onClick={() => onChange?.(item)}
        className={`inline-flex min-h-10 items-center gap-2 rounded-sm border px-3 text-xs focus-visible:outline-2 focus-visible:outline-action disabled:cursor-not-allowed disabled:opacity-55 ${active ? "border-action bg-light-gray text-action" : "border-border bg-white text-text"}`}>
        <span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-black/15" style={{backgroundColor:color.value}} />
        {color.name}{color.soldOut && <small>ناموجود</small>}
      </button>;
    })}</div>
  </fieldset>;
}
