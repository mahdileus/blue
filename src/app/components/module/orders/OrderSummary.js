import { FiCreditCard } from "react-icons/fi";

import {
  orderCardClass,
  getFinancialRows,
  money,
  numberValue,
} from "./orderDetailsUtils";

export default function OrderSummary({ pricing, shippingMethod }) {
  const rows = getFinancialRows(pricing || {}, shippingMethod || {});

  return (
    <section className={orderCardClass}>
      <h2 className="flex items-center gap-2 text-sm font-bold text-text-dark">
        <FiCreditCard aria-hidden="true" className="h-4 w-4 text-action" />
        خلاصه مالی سفارش
      </h2>

      <dl className="mt-4 space-y-4">
        {rows.map((row) => (
          <div
            key={row.label}
            className={`flex items-start justify-between gap-3 ${
              row.strong ? "border-t border-border pt-4" : ""
            }`}
          >
            <dt className={`text-xs leading-7 ${
              row.strong ? "font-semibold text-text-dark" : "text-text-muted"
            }`}>
              {row.label}
            </dt>

            <dd className={`text-left text-xs leading-7 ${
              row.strong
                ? "font-bold text-action"
                : "font-medium text-text-dark"
            }`}>
              {row.discount && numberValue(row.value) > 0 ? "− " : ""}
              {money(row.value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}