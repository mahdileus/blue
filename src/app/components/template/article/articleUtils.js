export function getArticleDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return null;

  return {
    iso: date.toISOString(),
    label: date.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "Asia/Tehran",
    }),
  };
}

export function getArticleCover(cover) {
  if (typeof cover === "string") return cover;
  if (typeof cover?.url === "string") return cover.url;
  return "";
}

export function buildArticlesUrl(filters = {}, page = 1) {
  const params = new URLSearchParams();

  for (const key of ["search", "category", "tag", "sort"]) {
    const value = filters[key];

    if (!value || (key === "sort" && value === "newest")) {
      continue;
    }

    params.set(key, String(value));
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query ? `/articles?${query}` : "/articles";
}