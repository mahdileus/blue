import Link from "next/link";
import { FiChevronDown } from "react-icons/fi";
import { getNavLinks } from "./navLinks";
import { usePathname } from "next/navigation";

export default function MobileNav({ partnerStatus, productCategories = [], onClick }) {
  const pathname = usePathname();
  function entry(path, title) {
    return <Link key={path} href={path} onClick={onClick} aria-current={pathname === path ? "page" : undefined}
      className="block rounded-lg px-3 py-3 text-sm hover:bg-fourth aria-[current=page]:bg-fourth aria-[current=page]:text-action">{title}</Link>;
  }
  return <nav aria-label="منوی موبایل">
    {getNavLinks(partnerStatus, productCategories).map(link => entry(link.path, link.name))}
    {productCategories.length > 0 && <h3 className="mt-4 border-t border-border px-3 py-4 text-xs font-bold text-action">دسته‌بندی محصولات</h3>}
    {productCategories.map(category => category.sections?.length ? (
      <details key={category.path} className="border-b border-border">
        <summary className="flex cursor-pointer items-center justify-between p-3 text-sm">{category.title}<FiChevronDown aria-hidden="true" /></summary>
        <div className="ms-3 border-s border-third ps-2">
          {entry(category.path, "همه محصولات " + category.title)}
          {category.sections.map(section => <div key={section.path}>
            {entry(section.path, section.title)}
            <div className="ps-3 text-text-muted">{section.items?.map(item => entry(item.path, item.name))}</div>
          </div>)}
        </div>
      </details>
    ) : entry(category.path, category.title))}
  </nav>;
}
