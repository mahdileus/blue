
"use client";

export default function BulkPriceTableHeader() {
  const columns = [
    { label: "محصول", width: "min-w-[290px] w-[310px]" },
    { label: "نوع", width: "min-w-[120px]" },
    { label: "موجودی", width: "min-w-[145px]" },
    { label: "قیمت", width: "min-w-[145px]" },
    { label: "تخفیف", width: "min-w-[145px]" },
    { label: "قیمت نهایی", width: "min-w-[150px]" },
    { label: "قیمت همکار", width: "min-w-[145px]" },
    { label: "تخفیف همکار", width: "min-w-[145px]" },
    { label: "قیمت نهایی همکار", width: "min-w-[150px]" },
    { label: "دسته / برند", width: "min-w-[190px]" },
    { label: "وضعیت", width: "min-w-[155px]" },
  ];

  return (
    <thead className="bg-[#f8f9fb]">
      <tr>
        {columns.map((column, index) => (
          <th
            key={column.label}
            scope="col"
            className={[
              "border-b border-[#ebe9f3] px-3 py-4",
              "whitespace-nowrap text-[11px] font-bold",
              "text-[#526582]",
              column.width,
              index === 0
                ? "sticky right-0 z-20 bg-[#f8f9fb] px-4 shadow-[-8px_0_14px_-12px_rgba(16,38,87,0.25)]"
                : "",
            ].join(" ")}
          >
            {column.label}
          </th>
        ))}
      </tr>
    </thead>
  );
}
