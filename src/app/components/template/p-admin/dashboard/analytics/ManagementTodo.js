"use client";
import { useEffect, useState } from "react";
import { Card } from "./Display";
const KEY = "memory-center.dashboard.todo.v2";
const defaults = [
  { id: "orders", text: "بررسی سفارش‌های جدید", done: false },
  { id: "tickets", text: "پاسخ به تیکت‌های باز", done: false },
  { id: "stock", text: "شارژ محصولات کم‌موجودی", done: false },
];
export default function ManagementTodo() {
  const [items, setItems] = useState(defaults),
    [ready, setReady] = useState(false),
    [text, setText] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved))
          setItems(
            saved
              .filter(
                (x) =>
                  x &&
                  typeof x.id === "string" &&
                  typeof x.text === "string" &&
                  typeof x.done === "boolean",
              )
              .slice(0, 100),
          );
      }
    } catch {
      setError("ذخیره محلی در دسترس نیست؛ تغییرات ممکن است حفظ نشوند.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      setError("ذخیره محلی در دسترس نیست؛ تغییرات ممکن است حفظ نشوند.");
    }
  }, [items, ready]);
  function add(e) {
    e.preventDefault();
    if (!text.trim() || items.length >= 100) return;
    setItems((old) => [
      ...old,
      { id: crypto.randomUUID(), text: text.trim(), done: false },
    ]);
    setText("");
  }
  return (
    <Card
      title="چک‌لیست مدیریت"
      subtitle="ذخیره در همین مرورگر · مشترک میان حساب‌های این مرورگر"
    >
      <form onSubmit={add} className="mb-4 flex gap-2">
        <input
          aria-label="کار جدید"
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="کار جدید…"
          disabled={!ready}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button
          disabled={!ready || !text.trim() || items.length >= 100}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs text-white disabled:opacity-40"
        >
          افزودن
        </button>
      </form>
      {error && (
        <p role="status" className="mb-3 text-xs text-amber-700">
          {error}
        </p>
      )}
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <label className="flex min-w-0 flex-1 items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={item.done}
                disabled={!ready}
                onChange={() =>
                  setItems((old) =>
                    old.map((x) =>
                      x.id === item.id ? { ...x, done: !x.done } : x,
                    ),
                  )
                }
                className="accent-indigo-600"
              />
              <span
                className={`break-words ${item.done ? "text-slate-400 line-through" : "text-slate-600"}`}
              >
                {item.text}
              </span>
            </label>
            <button
              type="button"
              disabled={!ready}
              onClick={() =>
                setItems((old) => old.filter((x) => x.id !== item.id))
              }
              aria-label={`حذف ${item.text}`}
              className="text-xs text-slate-400 hover:text-rose-600"
            >
              حذف
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
