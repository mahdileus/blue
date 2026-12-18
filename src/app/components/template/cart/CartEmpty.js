import Link from "next/link";
import CartState from "./CartState";

export default function CartEmpty() {
  return <CartState icon="bag" title="سبد خرید شما خالی است">
    <p className="mt-2 text-sm leading-7 text-text-muted">برای شروع، محصول موردنظرتان را از فروشگاه انتخاب کنید.</p>
    <Link href="/products" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-action px-5 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-text-dark">مشاهده محصولات</Link>
  </CartState>;
}
