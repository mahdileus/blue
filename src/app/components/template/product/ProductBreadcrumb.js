import Link from "next/link";
import { FiChevronLeft } from "react-icons/fi";

export default function ProductBreadcrumb({ items = [] }) {
  if (!items?.length) return null;
  return <nav aria-label="مسیر محصول" className="container">
    <ol className="flex flex-wrap items-center gap-1 text-xs leading-7 text-text-muted">
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return <li key={index} className="flex min-w-0 items-center gap-1">
          {item.href && !last ? <Link href={item.href} className="hover:text-action">{item.title}</Link>
            : <span aria-current={last ? "page" : undefined} className="text-text">{item.title}</span>}
          {!last && <FiChevronLeft aria-hidden="true" className="shrink-0 text-secondary" />}
        </li>;
      })}
    </ol>
  </nav>;
}
