import {
  FiArrowLeft,
  FiChevronLeft,
  FiClock,
  FiHeadphones,
  FiInfo,
  FiMail,
  FiMapPin,
  FiMessageCircle,
  FiPhone,
} from "react-icons/fi";

const icons = {
  arrow: FiArrowLeft,
  chevron: FiChevronLeft,
  chat: FiMessageCircle,
  location: FiMapPin,
  phone: FiPhone,
  mail: FiMail,
  clock: FiClock,
  headphones: FiHeadphones,
  info: FiInfo,
};

export default function ContactIcon({
  name,
  className = "h-5 w-5",
}) {
  const Icon = icons[name] || FiMessageCircle;

  return (
    <Icon
      aria-hidden="true"
      focusable="false"
      strokeWidth={1.65}
      className={className}
    />
  );
}