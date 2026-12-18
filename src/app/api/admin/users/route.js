import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import { authAdmin } from "@/utils/auth-server";

export async function GET(req) {
  // فقط ادمین
  const admin = await authAdmin();
  if (!admin) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  await connectToDB();

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // active | banned
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const q = searchParams.get("q") || "";
  const role = searchParams.get("role"); // USER | ADMIN | MODERATOR
  const sort = searchParams.get("sort") || "newest"; // newest | oldest | name

  const filter = {}; // ✅ قبل از استفاده

  if (status === "active") filter.isBanned = false;
  if (status === "banned") filter.isBanned = true;

  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { phone: { $regex: q, $options: "i" } },
      { email: { $regex: q, $options: "i" } },
      { idCard: { $regex: q, $options: "i" } },
    ];
  }

  if (role) filter.role = role;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    name: { name: 1 },
  };

  const skip = (page - 1) * limit;

const [users, total] = await Promise.all([
  UserModel.find(filter)
    .sort(sortMap[sort] || sortMap.newest)
    .skip(skip)
    .limit(limit)
    .lean(),

  UserModel.countDocuments(filter),
]);


  return NextResponse.json({
    users,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  });
}
