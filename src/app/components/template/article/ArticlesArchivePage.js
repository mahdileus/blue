import Link from "next/link";
import { FiBookOpen, FiChevronLeft } from "react-icons/fi";

import Footer from "@/app/components/module/footer/Footer";
import ArticlesArchiveFilters from "./ArticlesArchiveFilters";
import ArticlesArchiveGrid from "./ArticlesArchiveGrid";
import ArticlesArchivePagination from "./ArticlesArchivePagination";

export default function ArticlesArchivePage({
  articles = [],
  categories = [],
  total = 0,
  page = 1,
  pages = 1,
  activeFilters = {},
}) {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-light-gray font-yekan-bakh text-text"
    >
      <main className="pb-12 md:pb-16">
        <section className="border-b border-border bg-white">
          <div className="container py-5">
            <nav aria-label="مسیر صفحه">
              <ol className="flex items-center gap-2 text-xs text-text-muted">
                <li>
                  <Link href="/" className="hover:text-action">
                    صفحه اصلی
                  </Link>
                </li>

                <li aria-hidden="true">
                  <FiChevronLeft className="h-3.5 w-3.5" />
                </li>

                <li aria-current="page" className="text-text-dark">
                  مقالات
                </li>
              </ol>
            </nav>

            <div className="py-7 md:py-10">
              <div className="flex items-center gap-3">
                <FiBookOpen aria-hidden="true" className="h-6 w-6 text-action" />

                <h1 className="text-2xl font-bold text-text-dark md:text-3xl">
                  مجله دیجی باربر
                </h1>
              </div>

              <p className="mt-4 max-w-2xl text-sm leading-8 text-text-muted">
                آموزش‌ها و راهنمای انتخاب محصولات آرایشی، بهداشتی و
                مراقبت شخصی را اینجا بخوانید.
              </p>
            </div>
          </div>
        </section>

        <section aria-label="آرشیو مقالات" className="container mt-7 md:mt-9">
          <ArticlesArchiveFilters
            categories={categories}
            activeFilters={activeFilters}
          />

          <div className="mb-6 mt-7 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-muted">
              <span className="font-semibold text-text-dark">
                {Number(total).toLocaleString("fa-IR")}
              </span>{" "}
              مقاله
            </p>

            {total > 0 && (
              <p className="text-[11px] text-text-muted">
                صفحه {page.toLocaleString("fa-IR")} از{" "}
                {pages.toLocaleString("fa-IR")}
              </p>
            )}
          </div>

          <ArticlesArchiveGrid articles={articles} />

          {pages > 1 && (
            <div className="mt-9">
              <ArticlesArchivePagination
                currentPage={page}
                totalPages={pages}
                activeFilters={activeFilters}
              />
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}