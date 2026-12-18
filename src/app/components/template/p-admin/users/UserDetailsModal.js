"use client";
import { X } from "lucide-react";

export default function UserDetailsModal({ user, onClose }) {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-md"
        onClick={onClose}
      />
      
      {/* Modal Card */}
      <div className="relative w-full max-w-lg bg-white  rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 border border-black/5 ">
        <div className="flex items-center justify-between p-6 border-b border-black/5 ">
          <h3 className="text-lg font-bold text-gray-900 ">مشخصات کامل کاربر</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-all">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-8 grid grid-cols-2 gap-6 text-right">
          <Item label="نام و نام خانوادگی" value={user.name} />
          <Item label="شماره موبایل" value={user.phone} />
          <Item label="ایمیل" value={user.email} />
          <Item label="کد ملی" value={user.idCard} />
          <Item label="نقش سیستمی" value={user.role} />
          <Item label="تاریخ عضویت" value={new Date(user.createdAt).toLocaleDateString('fa-IR')} />
          
          <div className="col-span-2 p-4 rounded-2xl bg-gray-50  border border-black/5 ">
            <span className="text-[10px] text-gray-400 block mb-1">وضعیت حساب</span>
            <span className={`text-sm font-bold ${user.isBanned ? 'text-rose-500' : 'text-emerald-500'}`}>
              {user.isBanned ? `مسدود شده (علت: ${user.bannedReason || 'ذکر نشده'})` : 'حساب فعال و تایید شده'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Item({ label, value }) {
  return (
    <div>
      <span className="text-[10px] text-gray-400 block mb-1">{label}</span>
      <span className="text-sm font-semibold text-gray-800 ">{value || "---"}</span>
    </div>
  );
}
