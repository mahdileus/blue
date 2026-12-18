
"use client";

import useBulkPriceEditor from "@/hooks/useBulkPriceEditor";

import BulkPriceToolbar from "./BulkPriceToolbar";
import BulkPriceFilters from "./BulkPriceFilters";
import BulkPriceTable from "./BulkPriceTable";
import BulkPricePagination from "./BulkPricePagination";
import BulkPriceSaveBar from "./BulkPriceSaveBar";
import BulkPriceSkeleton from "./BulkPriceSkeleton";
import BulkPriceEmptyState from "./BulkPriceEmptyState";
import BulkPriceErrorState from "./BulkPriceErrorState";

export default function BulkPriceEditor() {
  const editor = useBulkPriceEditor();

  const {
    items,
    options,
    filters,
    pagination,
    loading,
    optionsLoading,
    saving,
    error,
    hasChanges,
    changedCount,
    saveMessage,
    saveErrors,
    loadProducts,
    updateFilter,
    resetFilters,
    setPage,
    setLimit,
    updateProductField,
    updateVariantField,
    saveChanges,
    discardChanges,
  } = editor;

  return (
    <section
      dir="rtl"
      className="min-h-screen bg-[#f8f9fb] text-[#141414]"
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5 px-3 py-5 sm:px-5 lg:px-7">
        <BulkPriceToolbar
          loading={loading}
          saving={saving}
          total={pagination?.total || 0}
          changedCount={changedCount}
          hasChanges={hasChanges}
          onRefresh={loadProducts}
        />

        <BulkPriceFilters
          filters={filters}
          options={options}
          loading={optionsLoading}
          onChange={updateFilter}
          onReset={resetFilters}
        />

        <div className="min-w-0">
          {error ? (
            <BulkPriceErrorState
              message={error}
              onRetry={loadProducts}
            />
          ) : loading ? (
            <BulkPriceSkeleton />
          ) : items.length === 0 ? (
            <BulkPriceEmptyState
              onReset={resetFilters}
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white">
                <div className="border-b border-[#eceff5] px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xs font-bold text-[#141414]">
                        لیست قیمت محصولات
                      </h2>

                      <p className="mt-1 text-[11px] text-[#5b6e94]">
                        قیمت‌ها و تخفیف‌ها را مستقیماً در جدول ویرایش کنید.
                      </p>
                    </div>

                    <span className="rounded-lg bg-[#eceff5] px-3 py-1.5 text-[11px] font-semibold text-[#003CFF]">
                      {items.length.toLocaleString("fa-IR")} محصول در این صفحه
                    </span>
                  </div>
                </div>

                <div className="min-w-0 overflow-x-auto">
                  <BulkPriceTable
                    items={items}
                    onProductFieldChange={updateProductField}
                    onVariantFieldChange={updateVariantField}
                  />
                </div>
              </div>

              <BulkPricePagination
                pagination={pagination}
                onPageChange={setPage}
                onLimitChange={setLimit}
                loading={loading}
              />
            </div>
          )}
        </div>

        <BulkPriceSaveBar
          show={hasChanges}
          saving={saving}
          changedCount={changedCount}
          message={saveMessage}
          errors={saveErrors}
          onSave={saveChanges}
          onDiscard={discardChanges}
        />
      </div>
    </section>
  );
}
