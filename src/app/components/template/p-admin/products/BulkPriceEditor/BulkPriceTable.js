
"use client";

import BulkPriceTableHeader from "./BulkPriceTableHeader";
import BulkPriceProductRow from "./BulkPriceProductRow";

export default function BulkPriceTable({
  items,
  onProductFieldChange,
  onVariantFieldChange,
}) {
  return (
    <div
      dir="rtl"
      className="w-full min-w-0 overflow-x-auto"
    >
      <table className="w-full min-w-[1820px] border-separate border-spacing-0 text-right">
        <BulkPriceTableHeader />

        <tbody>
          {(items || []).map((product, index) => {
            const productId = String(
              product?._id || product?.id || index
            );

            return (
              <BulkPriceProductRow
                key={productId}
                product={product}
                onProductFieldChange={
                  onProductFieldChange
                }
                onVariantFieldChange={
                  onVariantFieldChange
                }
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
