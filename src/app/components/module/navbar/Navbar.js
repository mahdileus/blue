import { getNavbarCategories } from "@/lib/navigation/getNavbarCategories";
import NavbarClient from "./NavbarClient";

export default async function Navbar({ previews = [], ...props }) {
  const megaTabs = await getNavbarCategories();
  return <NavbarClient {...props} megaTabs={megaTabs.map(tab => ({
    ...tab, products: previews.find(item => item.path === tab.path)?.products || [],
  }))} />;
}
