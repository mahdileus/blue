import { FiPackage } from "react-icons/fi";
import { getItem, formatNumber, money } from "./orderDetailsUtils";

export default function OrderItemRow({ item }) {
  const product = getItem(item);

  return (
    <article className="min-w-0 rounded-md border border-border p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-md bg-light-gray">
          {product.thumbnail ? (
            <img
              src={product.thumbnail}
              alt={product.title}
              loading="lazy"
              width={64}
              height={64}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <FiPackage aria-hidden="true" className="h-6 w-6 text-text-muted" />
          )}
        </div>

        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold leading-7 text-text-dark">
            {product.title}
          </h3>

          {product.variant && (
            <p className="mt-1 text-xs leading-6 text-text-muted">
              تنوع: {product.variant}
            </p>
          )}

          {product.sku && (
            <p className="mt-1 break-words text-[11px] leading-6 text-text-muted">
              کد کالا: <bdi dir="ltr">{product.sku}</bdi>
            </p>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-3 sm:grid-cols-4">
        <Cell label="تعداد" value={formatNumber(product.quantity)} />
        <Cell label="قیمت واحد" value={money(product.unitPrice)} />
        <Cell label="تخفیف" value={`${formatNumber(product.discountPercent)}٪`} />
        <Cell label="جمع" value={money(product.total)} strong />
      </dl>
    </article>
  );
}

function Cell({ label, value, strong }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] leading-6 text-text-muted">{label}</dt>
      <dd className={`mt-1 break-words text-xs leading-6 ${
        strong ? "font-bold text-action" : "font-medium text-text-dark"
      }`}>
        {value}
      </dd>
    </div>
  );
}