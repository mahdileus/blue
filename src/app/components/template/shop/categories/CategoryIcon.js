import {
  FiBriefcase,
  FiDroplet,
  FiEdit2,
  FiFeather,
  FiGrid,
  FiHome,
  FiLayers,
  FiPenTool,
  FiScissors,
  FiShield,
  FiWind,
  FiZap,
} from "react-icons/fi";

const icons = new Map([
  // دسته‌بندی‌های دیجی باربر
  ["hair", FiScissors],
  ["makeup", FiEdit2],
  ["fragrance", FiWind],
  ["electric", FiZap],
  ["bath", FiDroplet],
  ["skincare", FiShield],
  ["household", FiHome],
  ["nails", FiPenTool],

  // نام‌های مورد استفاده در بخش‌های قبلی
  ["extension", FiLayers],
  ["gelPolish", FiDroplet],
  ["drillBit", FiPenTool],
  ["design", FiEdit2],
  ["primer", FiShield],
  ["accessory", FiBriefcase],
  ["manicure", FiScissors],
  ["brush", FiFeather],
]);

export default function CategoryIcon({
  name,
  className = "h-8 w-8",
}) {
  const Icon = icons.get(name) ?? FiGrid;

  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      strokeWidth={1.65}
      className={className}
    />
  );
}