import Link from "next/link";
import FooterIcon from "./FooterIcons";

export default function FooterAppDownload() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-linear-to-l from-primary/20 via-primary/5 to-transparent px-5 py-5">
      <div className="flex items-center gap-3">
        <FooterIcon name="mobile" className="size-6 text-action" />
        <h3 className="text-sm font-bold">دیجی باربر همیشه همراه شما</h3>
      </div>
      <Link href="/products" className="inline-flex min-h-11 items-center gap-3 rounded-full bg-action px-4 text-sm font-semibold text-white hover:underline">
        مشاهده محصولات <FooterIcon name="arrow" className="size-4" />
      </Link>
    </section>
  );
}
