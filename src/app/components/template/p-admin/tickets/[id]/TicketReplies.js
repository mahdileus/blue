import { MessageSquare, ShieldCheck, UserRound } from "lucide-react";

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TicketReplies({ replies = [] }) {
  return (
    <section aria-label="گفت‌وگوی تیکت" className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-xs font-semibold text-[#4263ce]">
          گفت‌وگو
        </h2>

        <span className="rounded-md bg-[#eceff5] px-1.5 py-0.5 text-[10px] tabular-nums text-[#647793]">
          {replies.length.toLocaleString("fa-IR")}
        </span>
      </div>

      {replies.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#d8e0ee] px-4 py-8 text-xs text-[#6a6663]">
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          هنوز پاسخی ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-4">
          {replies.map((reply) => {
            const user = reply.user || {};
            const role = String(user.role || "").toLowerCase();
            const isAdmin = role === "admin" || role === "support";
            const Icon = isAdmin ? ShieldCheck : UserRound;
            const dateLabel = formatDate(reply.createdAt);

            return (
              <article
                key={reply._id}
                className={`w-full rounded-xl border p-4 sm:max-w-[88%] ${
                  isAdmin
                    ? "me-auto border-[#cbd7e9] bg-[#eef3fa]"
                    : "ms-auto border-[#e1e7f0] bg-[#fafbfd]"
                }`}
              >
                <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isAdmin ? "text-[#003CFF]" : "text-[#5b6e94]"
                      }`}
                      aria-hidden="true"
                    />

                    <span className="break-words text-xs font-semibold text-[#4263ce]">
                      {user.name ||
                        user.email ||
                        (isAdmin ? "پشتیبانی" : "کاربر")}
                    </span>

                    {isAdmin && (
                      <span className="shrink-0 rounded-md border border-[#becbe1] bg-[#dde4f0] px-1.5 py-0.5 text-[10px] font-medium text-[#003CFF]">
                        پشتیبانی
                      </span>
                    )}
                  </div>

                  {dateLabel && (
                    <time
                      dateTime={new Date(reply.createdAt).toISOString()}
                      className="text-[10px] tabular-nums text-[#6a6663]"
                    >
                      {dateLabel}
                    </time>
                  )}
                </header>

                <p
                  dir="auto"
                  className="whitespace-pre-wrap break-words text-sm leading-8 text-[#40516d]"
                >
                  {reply.message}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}