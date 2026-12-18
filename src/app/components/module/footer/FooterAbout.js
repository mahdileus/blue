import { licenseImages } from "./footerData";

export default function FooterAbout() {
  return (
    <section className="grid items-start gap-6">
      <div className="max-w-3xl rounded-[26px] bg-linear-to-l from-primary/10 to-transparent p-5">
        <img src="/bluenial/Group.png" loading="lazy" width="35" height="42" alt="" className="mb-3" />
        <h3 className="mb-2 text-base font-bold">درباره دیجی باربر</h3>
        <p className="text-sm leading-8 text-text-muted">در فروشگاه اینترنتی دیجی باربر می‌توانید مشخصات محصولات را بررسی کنید، کالاها را مقایسه کنید و برای انتخاب محصول با پشتیبانی فروشگاه تماس بگیرید.</p>
      </div>
      <div>
        <h3 className="mb-3 text-xs font-semibold">مجوزها و نمادها</h3>
        <ul className="flex flex-wrap gap-2">{licenseImages.map(item => (
          <li key={item.image} className="grid size-20 place-items-center rounded-lg border border-border p-2">
            <img src={item.image} alt={item.alt} loading="lazy" className="size-full object-contain" />
          </li>
        ))}</ul>
      </div>
    </section>
  );
}
