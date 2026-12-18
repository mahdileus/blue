import ArticleCategoriesPage from "@/app/components/template/p-admin/article/categories/ArticleCategories";

export const dynamic = "force-dynamic";

export default function CategoriesPage() {
  return (
    <div className="min-w-0 space-y-5 p-4 md:p-6">
      <ArticleCategoriesPage />
    </div>
  )
}