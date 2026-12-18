import {
  FiMenu, FiX, FiInstagram, FiSend, FiYoutube, FiChevronDown,
  FiHome, FiShoppingBag, FiDroplet, FiSun, FiTool, FiLayers,
  FiPackage, FiShoppingCart, FiInfo, FiPhone, FiUser,
} from "react-icons/fi";

const icons = {
  menu: FiMenu, close: FiX, instagram: FiInstagram, telegram: FiSend,
  youtube: FiYoutube, "arrow-down": FiChevronDown, chevron: FiChevronDown,
  home: FiHome, products: FiShoppingBag, store: FiShoppingBag,
  "gel-polish": FiDroplet, "uv-lamp": FiSun, "nail-drill": FiTool,
  "nail-materials": FiLayers, wholesale: FiPackage, cart: FiShoppingCart,
  about: FiInfo, phone: FiPhone, user: FiUser,
};

export default function HeaderIcon({ name, className = "" }) {
  const Icon = icons[name];
  return Icon ? <Icon size={20} strokeWidth={1.65} className={className} aria-hidden="true" /> : null;
}
