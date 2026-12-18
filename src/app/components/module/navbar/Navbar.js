import { getNavbarCategories } from "@/lib/navigation/getNavbarCategories";
import NavbarClient from "./NavbarClient";

export default async function Navbar(props) {
  const megaTabs = await getNavbarCategories();
  return <NavbarClient {...props} megaTabs={megaTabs} />;
}
