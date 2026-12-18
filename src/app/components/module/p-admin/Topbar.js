
import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";
import TopbarClient from "./TopbarClient";

function getInitials(firstName = "", lastName = "") {
  const first = String(firstName || "").trim();
  const last = String(lastName || "").trim();

  return `${first[0] || ""}${last[0] || ""}`.toUpperCase() || "U";
}

export default async function Topbar() {
  await connectToDB();

  const user = await authAdmin();

  const firstName = user?.firstName || "";
  const lastName = user?.lastName || "";
  const fullName = `${firstName} ${lastName}`.trim() || "کاربر";

  return (
    <TopbarClient
      fullName={fullName}
      initials={getInitials(firstName, lastName)}
    />
  );
}
