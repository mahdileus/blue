import Link from "next/link";
import { FiBookOpen } from "react-icons/fi";

import ArticlesArchiveCard from "./ArticlesArchiveCard";

export default function ArticlesArchiveGrid({ articles = [] }) {
  const items = Array.isArray(articles)
    ? articles.filter((article) => article?.slug)
    : [];

  if (!items.length) {
    return (
      <div className="rounded-md border border-dashed border-border bg-white px-5 py-14 text-center">
        <FiBookOpen
          aria-hidden="true"
          className="mx-auto h-7 w-7 text-action"
        />

        <h2 className="mt-4 text-base font-bold text-text-dark">
          مقاله‌ای پیدا نشد
        </h2>

        <p className="mt-2 text-xs leading-7 text-text-muted">
          عبارت جستجو یا دسته‌بندی انتخاب‌شده را تغییر دهید.
        </p>

        <Link
          href="/articles"
          className="
            mt-5 inline-flex min-h-11 items-center
            rounded-sm border border-border px-4
            text-xs font-medium text-action
            hover:border-action
            focus-visible:outline-2 focus-visible:outline-action
          "
        >
          مشاهده همه مقالات
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((article) => (
        <ArticlesArchiveCard
          key={article._id || article.slug}
          article={article}
        />
      ))}
    </div>
  );
}