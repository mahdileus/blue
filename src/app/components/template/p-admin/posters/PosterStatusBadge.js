
export default function PosterStatusBadge({ isActive }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
        isActive
          ? "border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]"
          : "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]"
      }`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" />
      {isActive ? "فعال" : "غیرفعال"}
    </span>
  );
}
