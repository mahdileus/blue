"use client";

import { useId, useRef, useState } from "react";
import { Send, Loader2 } from "lucide-react";

export default function TicketReplyForm({
  onSend,
  disabled = false,
  sending = false,
}) {
  const inputId = useId();
  const submitLock = useRef(false);

  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const busy = disabled || sending || submitting;

  async function submit(event) {
    event.preventDefault();

    const text = message.trim();

    if (!text || busy || submitLock.current) return;

    submitLock.current = true;
    setSubmitting(true);
    setError("");

    try {
      const success = await onSend(text);

      if (success === true) {
        setMessage("");
      }
    } catch {
      setError("ارسال پاسخ انجام نشد؛ متن شما حفظ شده است.");
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 border-t border-[#e5eaf2] pt-5"
    >
      <label
        htmlFor={inputId}
        className="block text-xs font-semibold text-[#4263ce]"
      >
        پاسخ پشتیبانی
      </label>

      <textarea
        id={inputId}
        dir="auto"
        rows={5}
        value={message}
        disabled={busy}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="پاسخ خود را بنویسید…"
        className="block min-h-[140px] w-full resize-y rounded-xl border border-[#d8e0ee] bg-[#fbfcfe] p-4 text-sm leading-8 text-[#40516d] outline-none transition-colors placeholder:text-[#95a0b4] focus:border-[#b8c7e0] focus:bg-white focus-visible:ring-2 focus-visible:ring-[#003CFF]/15 disabled:opacity-60"
      />

      {error && (
        <p role="alert" className="text-xs text-[#a52332]">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={busy || !message.trim()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#003CFF] bg-[#003CFF] px-5 text-xs font-semibold text-white transition-colors enabled:hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending || submitting ? (
            <>
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              در حال ارسال…
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              ارسال پاسخ
            </>
          )}
        </button>
      </div>
    </form>
  );
}