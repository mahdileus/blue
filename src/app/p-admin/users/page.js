
import { UsersRound } from "lucide-react";
import UsersClient from "@/app/components/template/p-admin/users/UsersClient";

export default function UsersPage() {
  return (
    <div
      dir="rtl"
      className="min-w-0 space-y-5 p-4 md:p-6"
    >
      {/* عنوان صفحه */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
              border border-[#dce4ef]
              bg-[#eef2f8]
              text-[#2b4685]
            "
          >
            <UsersRound
              className="h-5 w-5"
              aria-hidden="true"
            />
          </div>

          <div>
            <h1
              className="
                text-lg font-bold
                text-[#102657]
                md:text-xl
              "
            >
              مدیریت کاربران
            </h1>

            <p
              className="
                mt-1 text-xs
                leading-5
                text-[#71809a]
              "
            >
              مشاهده، جستجو، فیلتر و مدیریت کاربران فروشگاه
            </p>
          </div>
        </div>
      </div>

      {/* محتوای مدیریت کاربران */}
      <div className="min-w-0">
        <UsersClient />
      </div>
    </div>
  );
}
