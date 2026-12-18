"use client";
import { Search } from "lucide-react";

export default function UsersToolbar({ query, onSearch, onFilter }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[280px]">
        <input
          type="text"
          placeholder="جستجوی نام، ایمیل یا موبایل..."
          defaultValue={query.q}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full h-12 pr-12 pl-4 rounded-2xl bg-white/50  border border-black/5  focus:border-[var(--primary)] outline-none transition-all text-gray-900  placeholder:text-gray-400"
        />
        <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
      </div>

      {/* Selects */}
      <div className="flex flex-wrap gap-3">
        <select 
          onChange={(e) => onFilter("role", e.target.value)}
          className="h-12 px-4 rounded-2xl bg-white/50  border border-black/5  outline-none text-gray-700 "
        >
          <option value="">همه نقش‌ها</option>
          <option value="USER">کاربر</option>
          <option value="ADMIN">مدیر</option>
        </select>

        <select 
          onChange={(e) => onFilter("status", e.target.value)}
          className="h-12 px-4 rounded-2xl bg-white/50  border border-black/5  outline-none text-gray-700 "
        >
          <option value="">همه وضعیت‌ها</option>
          <option value="active">فعال</option>
          <option value="banned">مسدود</option>
        </select>
      </div>
    </div>
  );
}
