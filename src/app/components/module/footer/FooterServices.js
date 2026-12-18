import FooterIcon from "./FooterIcons";
import { footerServices } from "./footerData";

export default function FooterServices() {
  return (
    <div className="mb-6 bg-light-gray">
      <ul aria-label="خدمات دیجی باربر" className="container grid grid-cols-2 gap-4 py-6 sm:grid-cols-3 lg:grid-cols-5">
        {footerServices.map(service => (
          <li key={service.title} className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
            <FooterIcon name={service.icon} className="size-5 shrink-0 text-action" />
            {service.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
