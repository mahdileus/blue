import Link from "next/link";
import { popularLinks, serviceLinks } from "./footerData";

function Column({ title, links }) {
  return (
    <nav aria-label={title}>
      <h3 className="mb-3 text-sm font-bold">{title}</h3>
      <ul>{links.map(link => (
        <li key={link.href}><Link href={link.href} className="inline-block py-1.5 text-sm text-text-muted hover:text-action hover:underline">{link.title}</Link></li>
      ))}</ul>
    </nav>
  );
}

export default function FooterLinks() {
  return <><Column title="دسترسی سریع" links={serviceLinks} /><Column title="محصولات فروشگاه" links={popularLinks} /></>;
}
