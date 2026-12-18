import { FiArrowLeft, FiCheckSquare, FiHeadphones, FiInstagram, FiMapPin, FiPackage, FiPhone, FiRotateCcw, FiSearch, FiSend, FiSmartphone, FiTruck } from "react-icons/fi";
import { FaApple, FaGooglePlay, FaWhatsapp } from "react-icons/fa";

const icons = {
  phone: FiPhone, location: FiMapPin, telegram: FiSend, instagram: FiInstagram,
  whatsapp: FaWhatsapp, apple: FaApple, "google-play": FaGooglePlay,
  "fast-delivery": FiTruck, "phone-consulting": FiHeadphones, "original-product": FiCheckSquare,
  "money-back": FiRotateCcw, tracking: FiSearch, wholesale: FiPackage,
  mobile: FiSmartphone, arrow: FiArrowLeft,
};

export default function FooterIcon({ name, className = "" }) {
  const Icon = icons[name];
  return Icon ? <Icon aria-hidden="true" className={className} /> : null;
}
