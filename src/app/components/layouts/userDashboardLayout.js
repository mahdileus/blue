import { redirect } from "next/navigation";

import { authUser } from "@/utils/auth-server";
import Topbar from "../module/p-user/Topbar";
import UserDashboardShell from "../module/p-user/UserDashboardShell";

export default async function UserDashboardLayout({ children }) {
  const user = await authUser();

  if (!user) {
    redirect("/login-register");
  }

  const fullName =
    String(user.name || "").trim() ||
    [user.firstName, user.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    "کاربر";

  return (
    <UserDashboardShell
      fullName={fullName}
      topbar={<Topbar fullName={fullName} />}
    >
      {children}
    </UserDashboardShell>
  );
}