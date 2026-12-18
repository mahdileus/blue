import {
  FiMapPin,
  FiTruck,
  FiTag,
  FiPlus,
  FiX,
  FiCheck,
  FiShoppingBag,
  FiCreditCard,
  FiPhone,
  FiArrowRight,
  FiLoader,
} from "react-icons/fi";

const icons = {
  location: FiMapPin,
  truck: FiTruck,
  tag: FiTag,
  plus: FiPlus,
  x: FiX,
  check: FiCheck,
  bag: FiShoppingBag,
  card: FiCreditCard,
  phone: FiPhone,
  arrow: FiArrowRight,
  loader: FiLoader,
};

export default function CheckoutIcon({
  name,
  className = "h-5 w-5",
}) {
  const Icon = icons[name];

  if (!Icon) return null;

  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      strokeWidth={1.65}
      className={className}
    />
  );
}