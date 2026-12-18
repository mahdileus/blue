import { redirect } from "next/navigation";

import UserDashboard from "@/app/components/template/p-user/dashboard/UserDashboard";
import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

import OrderModel from "@/models/Order";
import TicketModel from "@/models/Ticket";
import WishlistModel from "@/models/Wishlist";

export const dynamic = "force-dynamic";

function serializeDate(value) {
  if (!value) return "";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ""
    : date.toISOString();
}

export default async function Dashboard() {
  await connectToDB();

  const user = await authUser();

  if (!user) {
    redirect("/login-register");
  }

  const [ordersCount, ticketsCount, wishlistCount] = await Promise.all([
    OrderModel.countDocuments({ user: user._id }),
    TicketModel.countDocuments({ user: user._id }),
    WishlistModel.countDocuments({ user: user._id }),
  ]);

  const wallet = Number(user.wallet ?? user.walletBalance ?? 0);

  const name =
    String(user.name || "").trim() ||
    [user.firstName, user.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();

  const plainUser = {
    _id: String(user._id),
    name,
    phone: String(user.phone || ""),
    idCard: String(user.idCard || ""),
    email: String(user.email || ""),
    createdAt: serializeDate(user.createdAt),
  };

  const stats = {
    ordersCount,
    ticketsCount,
    wishlistCount,
    walletBalance: Number.isFinite(wallet) ? wallet : 0,
  };

  return <UserDashboard user={plainUser} stats={stats} />;
}