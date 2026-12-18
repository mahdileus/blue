import FooterServices from "./FooterServices";
import FooterLinks from "./FooterLinks";
import FooterContact from "./FooterContact";
import FooterSocials from "./FooterSocials";
import FooterAppDownload from "./FooterAppDownload";
import FooterAbout from "./FooterAbout";
import T1 from "./T1";

export default function Footer() {
  return (
    <footer dir="rtl" className="bn-footer mt-16 bg-white font-yekan-bakh text-text-dark">
      <FooterServices />
      <div className="container">
        <div className="grid items-start gap-8 py-8 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-6">
            <FooterAbout />
            <FooterSocials />
          </div>
          <div className="space-y-8 rounded-[26px] bg-linear-to-bl from-primary/10 via-transparent to-transparent p-5 sm:p-8">
            <FooterContact />
            <div className="grid grid-cols-2 gap-6 border-t border-border pt-6">
              <FooterLinks />
            </div>
            <FooterAppDownload />
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border py-5 text-xs leading-6 text-text-muted lg:flex-row">
          <p>استفاده از مطالب فروشگاه اینترنتی دیجی باربر برای مقاصد غیرتجاری و با ذکر منبع بلامانع است.</p>
          <T1 />
        </div>
      </div>
    </footer>
  );
}
