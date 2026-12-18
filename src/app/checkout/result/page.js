import { Suspense } from "react";
import CheckoutResultContent from "./CheckoutResultContent";

export default function CheckoutResultPage() {
  return (
    <Suspense fallback={<ResultLoading />}>
      <CheckoutResultContent />
    </Suspense>
  );
}

function ResultLoading() {
  return (
    <main
      dir="rtl"
      className="
        flex min-h-[70vh] items-center justify-center
        bg-light-gray px-4 py-10 font-yekan-bakh
      "
    >
      <div
        role="status"
        aria-label="در حال بارگذاری نتیجه پرداخت"
        className="
          w-full max-w-xl rounded-md
          border border-border bg-white p-6 sm:p-8
        "
      >
        <span className="sr-only">
          در حال بارگذاری نتیجه پرداخت…
        </span>

        <div
          aria-hidden="true"
          className="animate-pulse space-y-6 motion-reduce:animate-none"
        >
          <div className="mx-auto h-14 w-14 rounded-full bg-fourth" />

          <div className="space-y-3">
            <div className="mx-auto h-5 w-2/3 rounded-sm bg-light-gray" />
            <div className="mx-auto h-3 w-4/5 rounded-sm bg-light-gray" />
          </div>

          <div className="space-y-4 border-y border-border py-5">
            <div className="h-4 rounded-sm bg-light-gray" />
            <div className="h-4 rounded-sm bg-light-gray" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-12 rounded-sm bg-fourth" />
            <div className="h-12 rounded-sm bg-light-gray" />
          </div>
        </div>
      </div>
    </main>
  );
}