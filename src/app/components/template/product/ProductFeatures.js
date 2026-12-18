export default function ProductFeatures({ features = [] }) {
  if (!Array.isArray(features) || !features.length) return null;
  return <section className="border-t border-border pt-4">
    <h2 className="mb-2 text-sm font-semibold">ویژگی‌های اصلی</h2>
    <dl className="divide-y divide-border">
      {features.slice(0, 5).map(({label, value}, i) => <div key={i} className="grid grid-cols-[minmax(5rem,1fr)_2fr] gap-3 py-2 text-xs leading-6">
        <dt className="text-text-muted">{label}</dt><dd className="break-words text-text">{value}</dd>
      </div>)}
    </dl>
  </section>;
}
