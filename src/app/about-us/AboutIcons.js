import {
  FiArrowLeft,
  FiChevronLeft,
  FiGrid,
  FiHeart,
  FiPhone,
  FiSearch,
  FiShoppingBag,
} from "react-icons/fi";

const icons = {
  arrow: FiArrowLeft,
  chevron: FiChevronLeft,
  grid: FiGrid,
  heart: FiHeart,
  phone: FiPhone,
  search: FiSearch,
  shop: FiShoppingBag,
};

export default function AboutIcon({
  name,
  className = "h-5 w-5",
}) {
  const Icon = icons[name] || FiShoppingBag;

  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      strokeWidth={1.65}
      className={className}
    />
  );
}