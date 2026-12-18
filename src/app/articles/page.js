import connectToDB from "@/configs/db";
import ArticleModel from "@/models/Article";
import ArticleCategoryModel from "@/models/ArticleCategory";

import ArticlesArchivePage from "../components/template/article/ArticlesArchivePage";
import Navbar from "../components/module/navbar/Navbar";
import { authUser } from "@/utils/auth-server";

export const metadata = {
  title: "مقالات و آموزش‌ها | دیجی باربر",
  description:
    "مقالات و راهنمای انتخاب محصولات آرایشی، بهداشتی و مراقبت از پوست، مو و ناخن در دیجی باربر.",
};

const ARTICLES_PER_PAGE = 9;

function getText(value) {
  const text = Array.isArray(value) ? value[0] : value;
  return typeof text === "string" ? text.trim() : "";
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default async function ArticlesPage({ searchParams }) {
  await connectToDB();

  const params = (await searchParams) || {};

  const requestedPage = Number(getText(params.page));

  const normalizedPage =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const search = getText(params.search).slice(0, 200);
  const category = getText(params.category);
  const tag = getText(params.tag);

  const sortOptions = {
    newest: { publishedAt: -1, createdAt: -1, _id: -1 },
    oldest: { publishedAt: 1, createdAt: 1, _id: 1 },
    "reading-asc": { readingTime: 1, publishedAt: -1, _id: -1 },
    "reading-desc": { readingTime: -1, publishedAt: -1, _id: -1 },
  };

  const requestedSort = getText(params.sort);

  const sort = Object.prototype.hasOwnProperty.call(
    sortOptions,
    requestedSort
  )
    ? requestedSort
    : "newest";

  const filter = {
    status: "published",
  };

  if (search) {
    const expression = {
      $regex: escapeRegex(search),
      $options: "i",
    };

    filter.$or = [
      { title: expression },
      { excerpt: expression },
      { tags: expression },
    ];
  }

  if (tag) {
    filter.tags = { $in: [tag] };
  }

  if (category) {
    const categoryDoc = await ArticleCategoryModel.findOne({
      slug: category,
      isActive: true,
    })
      .select("_id")
      .lean();

    if (categoryDoc) {
      filter.category = categoryDoc._id;
    } else {
      // دسته نامعتبر باید نتیجه خالی داشته باشد.
      filter._id = { $in: [] };
    }
  }

  const [total, categories, user] = await Promise.all([
    ArticleModel.countDocuments(filter),

    ArticleCategoryModel.find({ isActive: true })
      .select("title slug parent")
      .sort({ title: 1, _id: 1 })
      .lean(),

    authUser(),
  ]);

  const pages = Math.max(
    1,
    Math.ceil(total / ARTICLES_PER_PAGE)
  );

  const page = Math.min(normalizedPage, pages);

  const articles = await ArticleModel.find(filter)
    .select(
      "title slug excerpt cover authorName readingTime publishedAt createdAt tags category"
    )
    .populate({
      path: "category",
      select: "title slug",
    })
    .sort(sortOptions[sort])
    .skip((page - 1) * ARTICLES_PER_PAGE)
    .limit(ARTICLES_PER_PAGE)
    .lean();

  return (
    <>
      <Navbar
        isLogin={Boolean(user)}
        userName={user?.name || null}
        partnerStatus={user?.partnerStatus}
        role={user?.role}
      />

      <ArticlesArchivePage
        articles={JSON.parse(JSON.stringify(articles))}
        categories={JSON.parse(JSON.stringify(categories))}
        total={total}
        page={page}
        pages={pages}
        activeFilters={{
          search,
          category,
          tag,
          sort,
        }}
      />
    </>
  );
}