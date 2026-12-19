
export default function PosterTypeBadge({ type }) {
  const map = {
    main: {
      label: "اصلی",
      className: "border-[#becbe1] bg-[#dde4f0] text-[#003CFF]",
    },
    story: { label: "استوری", className: "bg-fourth border-third text-primary" },
    middle: {
      label: "میانی",
      className: "border-[#d6c5e9] bg-[#eee5f7] text-[#75459c]",
    },
    last: {
      label: "آخری",
      className: "border-[#e8cfb8] bg-[#fbf1e7] text-[#9a5a27]",
    },
  };

  const current = map[type] || {
    label: type || "نامشخص",
    className: "border-[#ebe9f3] bg-[#eceff5] text-[#5b6e94]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${current.className}`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" />
      {current.label}
    </span>
  );
}
