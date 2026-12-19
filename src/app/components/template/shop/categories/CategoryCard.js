import Link from "next/link";
import { getCategoryHref } from "./categoriesData";
import CategoryIcon from "./CategoryIcon";

export default function CategoryCard({ category }) {
  const href = getCategoryHref(category);
  if (!href) return null;

  return (
    <li className="w-24 min-w-0 shrink-0 snap-start lg:w-28">
      <Link
        href={href}
        aria-label={category.alt || category.title}
        title={category.title}
        className="group flex h-full min-h-32 flex-col items-center gap-3 bg-white px-1 py-2 text-center text-text-dark transition-colors hover:border-primary hover:text-action focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
      >
        <span className="bn-category grid size-20 lg:size-24 shrink-0 place-items-center text-primary motion-safe:transition-transform group-hover:scale-105">
          {category.icon === "nails" ? (
            <img src="/bluenial/Rectangle 94.png" alt="" className="size-full rounded-full object-cover" loading="lazy" />
          ) : <CategoryIcon name={category.icon} className="size-10" />}
        </span>
        <span className="line-clamp-2 text-sm font-extrabold leading-5">{category.title}</span>
      </Link>
    </li>
  );
}
