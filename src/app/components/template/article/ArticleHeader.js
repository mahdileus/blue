import Link from "next/link";

import {
  FiArrowRight,
  FiCalendar,
  FiClock,
  FiUser,
  FiTag,
} from "react-icons/fi";

import RichTextContent from "@/app/components/module/ckeditor/RichTextContent";
import {
  getArticleDate,
  getArticleCover,
  buildArticlesUrl,
} from "./articleUtils";

export default function ArticleHeader({ article }) {
  if (!article) return null;

  const date = getArticleDate(
    article.publishedAt || article.createdAt
  );

  const cover = getArticleCover(article.cover);
  const readingTime = Number(article.readingTime);

  const tags = Array.isArray(article.tags)
    ? [...new Set(article.tags.filter(
        (tag) => typeof tag === "string" && tag.trim()
      ))]
    : [];

  return (
    <article
      dir="rtl"
      className="bg-white py-6 font-yekan-bakh text-text md:py-10"
    >
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <Link
          href="/articles"
          className="
            inline-flex min-h-10 items-center gap-2
            rounded-sm text-xs text-text-muted hover:text-action
            focus-visible:outline-2 focus-visible:outline-action
          "
        >
          <FiArrowRight aria-hidden="true" className="h-4 w-4" />
          بازگشت به مقالات
        </Link>

        <header className="mx-auto mt-6 max-w-3xl">
          {article.category?.title && (
            article.category.slug ? (
              <Link
                href={buildArticlesUrl({
                  category: article.category.slug,
                })}
                className="text-xs font-medium text-action hover:underline"
              >
                {article.category.title}
              </Link>
            ) : (
              <p className="text-xs font-medium text-action">
                {article.category.title}
              </p>
            )
          )}

          <h1 className="mt-4 break-words text-2xl font-bold leading-10 text-text-dark md:text-4xl md:leading-[1.8]">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="mt-5 text-sm leading-8 text-text-muted md:text-base md:leading-9">
              {article.excerpt}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-border py-4 text-[11px] text-text-muted">
            {article.authorName && (
              <span className="inline-flex items-center gap-1.5">
                <FiUser aria-hidden="true" className="h-4 w-4 text-action" />
                {article.authorName}
              </span>
            )}

            {date && (
              <span className="inline-flex items-center gap-1.5">
                <FiCalendar aria-hidden="true" className="h-4 w-4 text-action" />
                <time dateTime={date.iso}>{date.label}</time>
              </span>
            )}

            {Number.isFinite(readingTime) && readingTime > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <FiClock aria-hidden="true" className="h-4 w-4 text-action" />
                {readingTime.toLocaleString("fa-IR")} دقیقه مطالعه
              </span>
            )}
          </div>
        </header>

        {cover && (
          <figure className="mt-7 overflow-hidden rounded-md border border-border bg-light-gray">
            <img
              src={cover}
              alt={article.title || "تصویر مقاله"}
              className="h-auto max-h-[620px] w-full object-contain"
            />
          </figure>
        )}

        <div className="mx-auto mt-8 min-w-0 max-w-3xl md:mt-10">
          <RichTextContent
            html={article.content || ""}
            className="
              article-content min-w-0 break-words
              text-right text-[15px] leading-9 text-text
              [&_p]:mb-5
              [&_h2]:mb-4 [&_h2]:mt-9
              [&_h2]:text-xl [&_h2]:font-bold
              [&_h2]:leading-9 [&_h2]:text-text-dark
              [&_h3]:mb-3 [&_h3]:mt-7
              [&_h3]:text-lg [&_h3]:font-semibold
              [&_h3]:text-text-dark
              [&_ul]:my-5 [&_ul]:list-disc [&_ul]:pr-6
              [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pr-6
              [&_li]:mb-2
              [&_a]:text-action [&_a]:underline
              [&_a]:underline-offset-4
              [&_strong]:font-bold [&_strong]:text-text-dark
              [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-sm
              [&_figure]:max-w-full [&_figure]:overflow-x-auto
              [&_table]:my-5 [&_table]:block
              [&_table]:max-w-full [&_table]:overflow-x-auto
              [&_th]:border [&_th]:border-border
              [&_th]:bg-light-gray [&_th]:p-3
              [&_td]:border [&_td]:border-border [&_td]:p-3
              [&_blockquote]:my-6
              [&_blockquote]:border-r-2 [&_blockquote]:border-action
              [&_blockquote]:bg-light-gray [&_blockquote]:p-4
              [&_pre]:max-w-full [&_pre]:overflow-x-auto
            "
          />
        </div>

        {tags.length > 0 && (
          <footer className="mx-auto mt-10 max-w-3xl border-t border-border pt-5">
            <div className="mb-3 flex items-center gap-2 text-xs text-text-muted">
              <FiTag aria-hidden="true" className="h-4 w-4 text-action" />
              موضوعات این مقاله
            </div>

            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Link
                  key={tag}
                  href={buildArticlesUrl({ tag })}
                  className="
                    rounded-sm border border-border
                    px-3 py-2 text-xs text-text-muted
                    transition-colors hover:border-action hover:text-action
                    focus-visible:outline-2 focus-visible:outline-action
                  "
                >
                  #{tag}
                </Link>
              ))}
            </div>
          </footer>
        )}
      </div>
    </article>
  );
}