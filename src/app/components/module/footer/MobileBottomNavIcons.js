import { FiBookOpen, FiHome, FiShoppingBag, FiShoppingCart, FiUser } from "react-icons/fi";

const icons = { home: FiHome, user: FiUser, store: FiShoppingBag, cart: FiShoppingCart, book: FiBookOpen };

export default function MobileBottomNavIcon({ name, className = "" }) {
  const Icon = icons[name];
  return Icon ? <Icon aria-hidden="true" strokeWidth={1.65} className={className} /> : null;
}
