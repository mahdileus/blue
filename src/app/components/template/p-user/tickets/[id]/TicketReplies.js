import { ShieldCheck, UserRound } from "lucide-react";

function parseDate(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function Message({ message, createdAt, user, isSupport, initial }) {
  const date = parseDate(createdAt);
  const Icon = isSupport ? ShieldCheck : UserRound;

  return (
    <article
      className={`w-full rounded-xl border p-4 sm:max-w-[88%] ${
        isSupport
          ? "ms-auto border-[#cbd7e9] bg-[#eef3fa]"
          : "me-auto border-[#e1e7f0] bg-[#fafbfd]"
      }`}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon
            className={`h-3.5 w-3.5 shrink-0 ${
              isSupport ? "text-[#003CFF]" : "text-[#5b6e94]"
            }`}
            aria-hidden="true"
          />

          <span className="text-xs font-semibold text-[#4263ce]">
            {isSupport ? user?.name || "پشتیبانی" : "شما"}
          </span>

          {isSupport && (
            <span className="rounded-md border border-[#becbe1] bg-[#dde4f0] px-1.5 py-0.5 text-[10px] text-[#003CFF]">
              پشتیبانی
            </span>
          )}

          {initial && (
            <span className="text-[10px] text-[#6a6663]">
              درخواست اولیه
            </span>
          )}
        </div>

        {date && (
          <time
            dateTime={date.toISOString()}
            className="text-[10px] tabular-nums text-[#6a6663]"
          >
            {date.toLocaleString("fa-IR", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
        )}
      </header>

      <p
        dir="auto"
        className="whitespace-pre-wrap break-words text-sm leading-8 text-[#40516d]"
      >
        {message}
      </p>
    </article>
  );
}

export default function TicketReplies({ ticket }) {
  if (!ticket) return null;

  const replies = Array.isArray(ticket.replies) ? ticket.replies : [];

  return (
    <section aria-label="گفت‌وگوی تیکت" className="space-y-4">
      <h2 className="text-xs font-semibold text-[#4263ce]">
        گفت‌وگو با پشتیبانی
      </h2>

      {ticket.body && (
        <Message
          message={ticket.body}
          createdAt={ticket.createdAt}
          user={ticket.user}
          isSupport={false}
          initial
        />
      )}

      {replies.map((reply) => {
        const role = String(reply.user?.role || "").toLowerCase();
        const isSupport = role === "admin" || role === "support";

        return (
          <Message
            key={reply._id}
            message={reply.message}
            createdAt={reply.createdAt}
            user={reply.user}
            isSupport={isSupport}
          />
        );
      })}

      {replies.length === 0 && ticket.status !== "closed" && (
        <p className="py-2 text-center text-xs leading-6 text-[#6a6663]">
          هنوز پاسخی ثبت نشده است.
        </p>
      )}
    </section>
  );
}