import CheckoutIcon from "./CheckoutIcons";

export default function AddressCard({
  address,
  selected,
  onSelect,
  disabled = false,
}) {
  const labels = {
    home: "خانه",
    work: "محل کار",
    other: "سایر",
  };

  return (
    <label
      className={`
        block rounded-sm border p-4 transition-colors
        focus-within:outline-2 focus-within:outline-offset-2
        focus-within:outline-action
        ${
          selected
            ? "border-action bg-fourth/40"
            : "border-border bg-white hover:border-primary"
        }
        ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
      `}
    >
      <div className="flex items-start gap-3">
        <input
          type="radio"
          name="selected-address"
          value={String(address?._id || "")}
          checked={selected}
          disabled={disabled}
          onChange={onSelect}
          className="mt-1 h-4 w-4 shrink-0 accent-action"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-text-dark">
              {address?.fullName || "گیرنده"}
            </span>

            {labels[address?.label] && (
              <span className="rounded-sm border border-border bg-white px-2 py-1 text-[10px] text-text-muted">
                {labels[address.label]}
              </span>
            )}
          </div>

          <p className="mt-2 text-xs text-text-muted">
            {[address?.province, address?.city].filter(Boolean).join("، ")}
          </p>

          <p className="mt-2 break-words text-sm leading-7 text-text-dark">
            {address?.addressLine || "آدرس ثبت نشده"}
          </p>

          {(address?.plaque || address?.unit) && (
            <p className="mt-1 text-xs leading-6 text-text-muted">
              {[
                address.plaque ? `پلاک ${address.plaque}` : "",
                address.unit ? `واحد ${address.unit}` : "",
              ]
                .filter(Boolean)
                .join("، ")}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckoutIcon name="phone" className="h-3.5 w-3.5" />
              <bdi>{address?.phone || "شماره ثبت نشده"}</bdi>
            </span>

            {address?.postalCode && (
              <span>
                کد پستی: <bdi>{address.postalCode}</bdi>
              </span>
            )}
          </div>
        </div>
      </div>
    </label>
  );
}