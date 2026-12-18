import { FiLoader, FiTrash2, FiShoppingCart, FiAlertCircle, FiPlus, FiMinus, FiShoppingBag, FiShield, FiTruck, FiChevronRight } from "react-icons/fi";

const icons = {
  loader: FiLoader, trash: FiTrash2, cart: FiShoppingCart, warning: FiAlertCircle, plus: FiPlus,
  minus: FiMinus, bag: FiShoppingBag, shield: FiShield, truck: FiTruck, arrow: FiChevronRight,
};

export default function CartIcon({ name, className = "" }) {
  const Icon = icons[name];
  return Icon ? <Icon className={`h-5 w-5 ${className}`} strokeWidth={1.65} aria-hidden="true" /> : null;
}
