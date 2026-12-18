// اگر خواستی مودال را هم با type هماهنگ کنی
"use client";

import { useState } from "react";
import { Bell, Send, X } from "lucide-react";
import { toast } from "react-hot-toast";

export default function SendNotificationModal({ user, onClose }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const userId = user?._id || user?.id;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!userId) {
      toast.error("شناسه کاربر نامعتبر است");
      return;
    }

    if (!title.trim()) {
      toast.error("عنوان نوتیف را وارد کنید");
      return;
    }

    if (!message.trim()) {
      toast.error("متن نوتیف را وارد کنید");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/notifications/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          title: title.trim(),
          message: message.trim(),
          type,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        toast.error(json?.message || "ارسال نوتیف ناموفق بود");
        return;
      }

      toast.success("نوتیف با موفقیت ارسال شد");
      onClose?.();
    } catch {
      toast.error("خطا در ارسال نوتیف");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 px-4 backdrop-blur-[2px]">
      <div className="w-full max-w-xl rounded-[1.75rem] border border-gray-100 bg-white shadow-[0_20px_60px_rgba(0,0,0,0.12)]">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff9b3d]/10 text-[#ff9b3d]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-gray-800">
                ارسال نوتیف
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                برای <span className="font-bold text-gray-700">{user?.name || "کاربر"}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">عنوان</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثلاً اطلاع‌رسانی سفارش"
              className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-sm text-gray-800 outline-none transition-all placeholder:text-gray-400 focus:border-[#ff9b3d] focus:ring-4 focus:ring-[#ff9b3d]/10"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">نوع نوتیف</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-sm text-gray-800 outline-none transition-all focus:border-[#ff9b3d] focus:ring-4 focus:ring-[#ff9b3d]/10"
            >
              <option value="info">info</option>
              <option value="success">success</option>
              <option value="warning">warning</option>
              <option value="error">error</option>
              <option value="order">order</option>
              <option value="ticket">ticket</option>
              <option value="system">system</option>
              <option value="promotion">promotion</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">متن پیام</label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="متن نوتیف را وارد کنید..."
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition-all placeholder:text-gray-400 focus:border-[#ff9b3d] focus:ring-4 focus:ring-[#ff9b3d]/10"
            />
          </div>

          <div className="rounded-2xl border border-gray-100 bg-gray-50/70 px-4 py-3 text-sm text-gray-600">
            <span className="font-bold text-gray-700">گیرنده:</span>{" "}
            {user?.name || "-"} {user?.phone ? `- ${user.phone}` : ""}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-50"
            >
              انصراف
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#ff9b3d] px-5 py-3 text-sm font-bold text-white transition hover:shadow-lg hover:shadow-[#ff9b3d]/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "در حال ارسال..." : "ارسال نوتیف"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
