import CartIcon from "./CartIcons";

export default function CartHeader({ onClear, itemCount = 0, isClearing = false, busy = false }) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-white px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-sm bg-light-gray text-action"><CartIcon name="cart" /></span>
        <div>
          <h1 className="text-lg font-semibold text-text">سبد خرید</h1>
          <p className="text-xs leading-6 text-text-muted">{Number(itemCount).toLocaleString("fa-IR")} کالا</p>
        </div>
      </div>
      {itemCount > 0 && <button type="button" onClick={onClear} disabled={busy || isClearing}
        className="inline-flex min-h-11 items-center gap-2 rounded-sm px-2 text-xs text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action hover:bg-fourth/40 hover:text-rose-700 disabled:opacity-50">
        <CartIcon name="trash" className="size-4" />{isClearing ? "در حال حذف…" : "خالی کردن سبد"}
      </button>}
    </header>
  );
}
