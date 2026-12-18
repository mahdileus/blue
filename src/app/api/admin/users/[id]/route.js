import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import { authAdmin } from "@/utils/auth-server";

export async function GET(req, { params }) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { id } = await params;

  await connectToDB();
  const user = await UserModel.findById(id).select("-password");
  if (!user) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(user);
}

export async function PATCH(req, { params }) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { id } = await params;

  await connectToDB();
  const body = await req.json();

  const update = {};

  // تغییر نقش
  if (body.role) {
    const allowed = ["USER", "ADMIN", "MODERATOR"];
    if (!allowed.includes(body.role)) {
      return NextResponse.json({ message: "Invalid role" }, { status: 400 });
    }
    update.role = body.role;
  }

  // بن / آن‌بن
  if (typeof body.isBanned === "boolean") {
    update.isBanned = body.isBanned;
    update.bannedAt = body.isBanned ? new Date() : null;
    update.bannedReason = body.isBanned ? (body.bannedReason || "—") : null;
  }

  const user = await UserModel.findByIdAndUpdate(id, update, { new: true })
    .select("-password");


  if (!user) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(user);
}
