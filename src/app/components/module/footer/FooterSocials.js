import FooterIcon from "./FooterIcons";

const socials = [
  { name: "instagram", label: "اینستاگرام" },
  { name: "telegram", label: "تلگرام" },
  { name: "whatsapp", label: "واتساپ" },
];

export default function FooterSocials() {
  return (
    <section>
      <h3 className="mb-3 text-sm font-bold">شبکه‌های اجتماعی</h3>
      <p className="mb-3 text-xs leading-6 text-text-muted">تازه‌های دیجی باربر را در شبکه‌های اجتماعی دنبال کنید.</p>
      <ul className="flex gap-2">{socials.map(social => (
        <li key={social.name} title={social.label} className="grid size-10 place-items-center rounded-full border border-border text-action">
          <FooterIcon name={social.name} className="size-5" /><span className="sr-only">{social.label}</span>
        </li>
      ))}</ul>
    </section>
  );
}
