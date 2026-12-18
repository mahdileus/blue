import { Card, Empty, number, money, label } from "./Display";
export default function BreakdownCard({
  title,
  items,
  metric = "count",
  subtitle,
}) {
  const total = items.reduce((sum, item) => sum + (item[metric] || 0), 0);
  return (
    <Card title={title} subtitle={subtitle}>
      {items.length ? (
        <ul className="space-y-5">
          {items.map((item) => {
            const value = item[metric] || 0,
              share = total ? (value / total) * 100 : 0;
            return (
              <li key={item._id || "unknown"}>
                <div className="mb-2 flex justify-between gap-3 text-xs">
                  <span className="text-slate-600">{label(item._id)}</span>
                  <span className="text-slate-800">
                    {metric === "sales" ? money(value) : number(value)}{" "}
                    <span className="text-slate-400">· {number(share)}٪</span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-400"
                    style={{ width: `${share}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty />
      )}
    </Card>
  );
}
