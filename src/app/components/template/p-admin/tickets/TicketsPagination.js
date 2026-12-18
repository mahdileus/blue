"use client";

import AdminPagination from "@/app/components/module/shared/AdminPagination";

export default function TicketsPagination({
  page,
  pages,
  total,
  limit,
  disabled,
  onPageChange,
  onLimitChange,
}) {
  return (
    <AdminPagination
      page={page}
      pages={pages}
      total={total}
      limit={limit}
      disabled={disabled}
      onPage={onPageChange}
      onLimit={onLimitChange}
      totalLabel="تیکت"
    />
  );
}