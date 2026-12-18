"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { useServerCart, useUpdateCartItem, useRemoveFromCart, useClearCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import CartHeader from "../components/template/cart/CartHeader";
import CartItem from "../components/template/cart/CartItem";
import CartSummary from "../components/template/cart/CartSummary";
import CartEmpty from "../components/template/cart/CartEmpty";
import CartError from "../components/template/cart/CartError";
import CartLoading from "../components/template/cart/CartLoading";

export default function CartPageClient() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { data: cart, isLoading, error } = useServerCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveFromCart();
  const clearCart = useClearCart();
  const lock = useRef(false);
  const [action, setAction] = useState(null);
  const items = Array.isArray(cart?.items) ? cart.items : [];

  async function run(type, id, task, message) {
    if (lock.current) return;
    lock.current = true;
    setAction({ type, id });
    try {
      await task();
      if (message) toast.success(message);
    } catch (err) {
      toast.error(err?.message || "تغییر سبد خرید انجام نشد.");
    } finally {
      lock.current = false;
      setAction(null);
    }
  }

  function change(itemId, quantity, maxStock) {
    if (!itemId) return toast.error("شناسه کالا نامعتبر است.");
    if (!Number.isInteger(quantity) || quantity < 1) return;
    if (Number.isFinite(Number(maxStock)) && maxStock != null && quantity > Number(maxStock)) return toast.error("تعداد درخواستی بیشتر از موجودی است.");
    return run("update", itemId, () => updateItem.mutateAsync({ itemId, quantity }));
  }

  function remove(itemId) {
    if (!itemId) return toast.error("شناسه کالا نامعتبر است.");
    return run("remove", itemId, () => removeItem.mutateAsync({ itemId }), "محصول از سبد حذف شد.");
  }

  if (isLoading) return <CartLoading />;
  if (error) return <CartError />;
  if (!items.length) return <CartEmpty />;

  const count = cart.totalItems ?? items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return <main dir="rtl" className="min-h-[65svh] bg-light-gray py-6 font-yekan-bakh text-text sm:py-9">
    <div className="container">
      <CartHeader itemCount={count} isClearing={action?.type === "clear"} busy={Boolean(action)}
        onClear={() => run("clear", null, () => clearCart.mutateAsync(), "سبد خرید خالی شد.")} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:gap-6">
        <section aria-label="کالاهای سبد خرید" className="min-w-0 space-y-3">
          {items.map(item => <CartItem key={item._id} item={item} onQuantityChange={change} onRemove={remove}
            busy={Boolean(action)} isUpdating={action?.type === "update" && action.id === item._id}
            isRemoving={action?.type === "remove" && action.id === item._id} />)}
        </section>
        <CartSummary cart={cart} user={user} isAuthenticated={Boolean(user)} authLoading={authLoading}
          busy={Boolean(action)} onCheckout={() => { if (!lock.current) router.push("/checkout"); }} />
      </div>
    </div>
  </main>;
}
