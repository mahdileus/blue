import RichTextContent from "@/app/components/module/ckeditor/RichTextContent";

const dateFormat = new Intl.DateTimeFormat("fa-IR", { timeZone: "Asia/Tehran" });
function Panel({ id, title, children }) {
  return <section id={id} aria-labelledby={id+"-title"} className="scroll-mt-28 min-w-0 border-b border-border bg-white py-6 md:py-8">
    <h2 id={id+"-title"} className="mb-4 text-base font-semibold">{title}</h2>{children}
  </section>;
}
export default function ProductDetailsSections({ sections }) {
  const { specifications = [], review, comments = [] } = sections || {};
  return <div className="mt-4 space-y-4 text-sm leading-7 text-text">
    <Panel id="technical-specifications" title="مشخصات فنی">
      {specifications?.length ? <dl className="divide-y divide-border">{specifications.map((item,i) =>
        <div key={i} className="grid gap-1 px-3 py-3 odd:bg-light-gray sm:grid-cols-[11rem_minmax(0,1fr)]"><dt className="text-text-muted">{item.label}</dt><dd className="break-words">{item.value}</dd></div>
      )}</dl> : <p className="text-text-muted">مشخصات فنی برای این محصول ثبت نشده است.</p>}
    </Panel>
    <Panel id="review" title="نقد و بررسی">
      {review ? <RichTextContent html={review} className="rich-text min-w-0 overflow-x-auto break-words text-sm leading-8 [&_img]:h-auto [&_img]:max-w-full [&_h2]:my-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:my-3 [&_h3]:font-semibold [&_p]:mb-3 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:list-decimal [&_ol]:ps-5 [&_a]:text-action [&_a]:underline" /> : <p className="text-text-muted">محتوای نقد و بررسی برای این محصول ثبت نشده است.</p>}
    </Panel>
    <Panel id="comments" title="نظرات کاربران">
      {comments?.length ? <div className="divide-y divide-border">{comments.map((comment,i) => {
        const date = comment.createdAt ? new Date(comment.createdAt) : null;
        return <article key={comment._id || i} className="py-3">
          <div className="flex flex-wrap items-center gap-3"><strong>{comment.user?.name || "کاربر"}</strong>
            {date && Number.isFinite(date.getTime()) && <time dateTime={date.toISOString()} className="text-xs text-text-muted">{dateFormat.format(date)}</time>}
          </div><p className="mt-2 whitespace-pre-wrap break-words text-text-muted">{comment.body || comment.text}</p>
        </article>;
      })}</div> : <p className="text-text-muted">هنوز نظری برای این محصول ثبت نشده است.</p>}
    </Panel>
  </div>;
}
