export const navLinks = [
  { name: "صفحه اصلی", path: "/" },
  { name: "فروشگاه", path: "/products", megaTitle: "دسته‌بندی محصولات دیجی باربر", megaDescription: "انتخاب بر اساس دسته‌بندی" },
  { name: "مقالات", path: "/articles" },
  { name: "درباره ما", path: "/about-us" },
  { name: "تماس با ما", path: "/contact-us" },
];

export function getNavLinks(partnerStatus, megaTabs) {
  const links = navLinks.map(link => link.path === "/products" ? { ...link, megaTabs } : link);
  if (partnerStatus === "APPROVED") {
    links.splice(2, 0, { name: "سبد همکاری", path: "/products/category/basket", badge: "ویژه همکاران" });
  }
  return links;
}
