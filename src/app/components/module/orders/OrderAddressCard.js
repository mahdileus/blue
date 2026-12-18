import { FiMapPin, FiExternalLink } from "react-icons/fi";

import {
  orderCardClass,
  getAddress,
  money,
  safeTrackingUrl,
} from "./orderDetailsUtils";

export default function OrderAddressCard({ address, shippingMethod }) {
  const recipient = getAddress(address || {});
  const shipping = shippingMethod || {};
  const trackingUrl = safeTrackingUrl(shipping.trackingUrl);

  const rows = [
    ["گیرنده", recipient.name],
    ["شماره تماس", recipient.phone, true],
    ["استان و شهر", [recipient.province, recipient.city].filter(Boolean).join("، ")],
    ["نشانی", recipient.text],
    [
      "پلاک و واحد",
      [
        recipient.plaque !== "" ? `پلاک ${recipient.plaque}` : "",
        recipient.unit !== "" ? `واحد ${recipient.unit}` : "",
      ].filter(Boolean).join("، "),
    ],
    ["کد پستی", recipient.postalCode, true],
  ];

  return (
    <section className={orderCardClass}>
      <h2 className="flex items-center gap-2 text-sm font-bold text-text-dark">
        <FiMapPin aria-hidden="true" className="h-4 w-4 text-action" />
        اطلاعات ارسال
      </h2>

      <dl className="mt-4 space-y-4">
        {rows.map(([label, value, ltr]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[11px] text-text-muted">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-xs leading-7 text-text-dark">
              <bdi dir={ltr ? "ltr" : "auto"}>{value || "ثبت نشده"}</bdi>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 space-y-3 border-t border-border pt-4 text-xs leading-7">
        <p className="text-text-muted">
          روش ارسال:{" "}
          <span className="text-text-dark">
            {shipping.methodName || shipping.name || shipping.title || "ثبت نشده"}
          </span>
        </p>

        <p className="text-text-muted">
          کد رهگیری:{" "}
          <bdi dir="ltr" className="break-all text-text-dark">
            {shipping.trackingNumber || "ثبت نشده"}
          </bdi>
        </p>

        <p className="text-text-muted">
          هزینه ارسال:{" "}
          <span className="text-text-dark">{money(shipping.cost)}</span>
        </p>

        {trackingUrl && (
          <a
            href={trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-2 rounded-sm text-action hover:underline focus-visible:outline-2 focus-visible:outline-action"
          >
            پیگیری مرسوله
            <FiExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </section>
  );
}