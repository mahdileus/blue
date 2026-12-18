"use client";

import AdminPagination from "@/app/components/module/shared/AdminPagination";


export default function OrdersPagination({
  meta,
  disabled,
  onPage,
  onLimit,
}) {
  return (
    <AdminPagination
      page={meta.page}
      pages={meta.pages}
      total={meta.total}
      limit={meta.limit}
      disabled={disabled}
      onPage={onPage}
      onLimit={onLimit}
      totalLabel="نتیجه"
    />
  );
}