import Link from "next/link";
import {
  FiArrowLeft,
  FiBookOpen,
  FiCalendar,
  FiClock,
} from "react-icons/fi";

import {
  getArticleDate,
  getArticleCover,
} from "../../template/article/articleUtils";

export default function ArticleCard({ post, headingLevel = "h3" }) {
  if (!post?.slug) return null;

  const href = `/articles/${post.slug}`;
  const cover = getArticleCover(post.cover);
  const date = getArticleDate(post.publishedAt || post.createdAt);
  const readingTime = Number(post.readingTime);
  const Heading = headingLevel === "h2" ? "h2" : "h3";

  return (
    <article
      dir="rtl"
      className="
        group flex h-full min-w-0 flex-col
        overflow-hidden rounded-3xl
        border border-border bg-white
        font-yekan-bakh
        transition-shadow hover:shadow-lg hover:border-third
      "
    >
      <Link
        href={href}
        aria-label={post.title || "مشاهده مقاله"}
        className="
          block aspect-[16/10] overflow-hidden
          border-b border-border bg-light-gray
          focus-visible:outline-2
          focus-visible:outline-offset-[-2px]
          focus-visible:outline-action
        "
      >
        {cover ? (
          <img
            src={cover}
            alt={post.title || "تصویر مقاله"}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-text-muted">
            <FiBookOpen aria-hidden="true" className="h-8 w-8" />
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {post.category?.title && (
          <p className="mb-3 text-[11px] font-medium text-action">
            {post.category.title}
          </p>
        )}

        <Heading className="text-base font-bold leading-8 text-text-dark">
          <Link
            href={href}
            className="
              line-clamp-2 rounded-sm transition-colors
              hover:text-action
              focus-visible:outline-2
              focus-visible:outline-action
            "
          >
            {post.title}
          </Link>
        </Heading>

        {post.excerpt && (
          <p className="mt-2 line-clamp-2 text-xs leading-7 text-text-muted">
            {post.excerpt}
          </p>
        )}

        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-[10px] text-text-muted sm:text-[11px]">
            {date && (
              <span className="inline-flex items-center gap-1.5">
                <FiCalendar aria-hidden="true" className="h-3.5 w-3.5" />
                <time dateTime={date.iso}>{date.label}</time>
              </span>
            )}

            {Number.isFinite(readingTime) && readingTime > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <FiClock aria-hidden="true" className="h-3.5 w-3.5" />
                {readingTime.toLocaleString("fa-IR")} دقیقه
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Link
              href={href}
              className="
                inline-flex min-h-9 items-center gap-2
                rounded-sm text-xs font-medium text-action
                hover:text-text-dark
                focus-visible:outline-2
                focus-visible:outline-action
              "
            >
              مطالعه مقاله
              <FiArrowLeft aria-hidden="true" className="h-4 w-4" />
            </Link>

            {post.authorName && (
              <span className="max-w-[140px] truncate text-[10px] text-text-muted">
                {post.authorName}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}