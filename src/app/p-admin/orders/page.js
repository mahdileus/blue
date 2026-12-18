import { Suspense } from "react";
import OrdersManager from "@/app/components/template/p-admin/orders/manager/OrdersManager";
export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <p dir="rtl" className="p-6 text-sm text-slate-500">
          در حال آماده‌سازی سفارش‌ها…
        </p>
      }
    >
      <div
        className="min-w-0 space-y-5 p-4 md:p-6"
      >
        <OrdersManager />
      </div>
    </Suspense>
  );
}
