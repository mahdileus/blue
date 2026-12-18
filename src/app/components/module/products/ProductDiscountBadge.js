export default function ProductDiscountBadge({ percent, isVariable = false }) {
  return (
    <span className="inline-flex min-h-6 items-center rounded-b-lg bg-red px-3 text-xs font-bold text-white shadow-md">
      {isVariable && "تا "}{Number(percent).toLocaleString("fa-IR")}٪
    </span>
  );
}
