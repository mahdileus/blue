import CartIcon from "./CartIcons";

export default function CartState({ icon, title, children, loading = false }) {
  return (
    <main dir="rtl" className="grid min-h-[60svh] place-items-center bg-light-gray px-4 py-8 font-yekan-bakh">
      <div role={loading ? "status" : undefined} className="w-full max-w-md rounded-2xl border border-border bg-white p-6 text-center sm:p-8">
        <span className="mx-auto grid size-12 place-items-center rounded-sm bg-light-gray text-action"><CartIcon name={icon} className={`size-6 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`} /></span>
        <h1 className="mt-4 text-lg font-semibold text-text">{title}</h1>
        {children}
      </div>
    </main>
  );
}
