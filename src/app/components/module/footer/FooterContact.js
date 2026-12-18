import FooterIcon from "./FooterIcons";

export default function FooterContact() {
  return (
    <section>
      <h3 className="mb-4 text-sm font-bold">ارتباط با ما</h3>
      <address className="flex flex-wrap items-center justify-between gap-5 text-sm not-italic">
        <div className="flex items-center gap-3">
          <FooterIcon name="phone" className="size-5 text-action" />
          <div><p className="text-xs text-text-muted">تلفن پشتیبانی</p>
            <a href="tel: 09399999576" dir="ltr" className="inline-block py-1 font-semibold hover:text-action"> 09399999576</a>
          </div>
        </div>
        <div className="flex items-center gap-3"><FooterIcon name="location" className="size-5 text-action" />ایران، تهران</div>
      </address>
    </section>
  );
}
