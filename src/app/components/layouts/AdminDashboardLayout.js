
import { authUser } from "@/utils/auth-server";
import { redirect } from "next/navigation";

import Sidebar from "../module/p-admin/Sidebar";
import Topbar from "../module/p-admin/Topbar";

export default async function AdminDashboardLayout({ children }) {
  const user = await authUser();

  if (!user) {
    redirect("/login-register");
  }

  if (user.role !== "ADMIN") {
    redirect("/p-user");
  }

  return (
    <div
      dir="rtl"
      className="
        min-h-screen
        bg-[#f7f9fc]
        font-yekan-bakh
        text-[#102657]
      "
    >
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div
        className="
          min-h-screen
          min-w-0
          md:mr-64
          lg:mr-72
          transition-[margin] duration-200
        "
      >
        {/* Topbar */}
        <Topbar />

        {/* Page Content */}
        <main
          id="admin-main-content"
          className="
            min-w-0
            pb-8
          "
        >
          {children}
        </main>
      </div>
    </div>
  );
}
