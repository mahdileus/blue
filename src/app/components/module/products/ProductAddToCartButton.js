import Link from "next/link";
import { FiShoppingBag } from "react-icons/fi";

export default function ProductAddToCartButton({ href }) {
  return (
    <Link
      href={href}
      aria-label="مشاهده و خرید محصول"
      title="مشاهده و خرید محصول"
      className="bn-bag grid size-11 sm:size-13 shrink-0 place-items-center rounded-[14px] text-white transition-colors hover:bg-text-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
    >
      <FiShoppingBag aria-hidden="true" strokeWidth={1.65} className="size-6" />
    </Link>
  );
}
