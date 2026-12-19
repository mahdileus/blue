import { NextResponse } from "next/server";
import Poster from "@/models/Poster";
import connectToDB from "@/configs/db";

export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type")?.trim() || "main";

    if (!["main", "middle", "last", "story"].includes(type)) {
      return NextResponse.json(
        { success: false, message: "نوع پوستر نامعتبر است" },
        { status: 400 }
      );
    }

    const now = new Date();

    const posters = await Poster.find({
      isActive: true,
      type,
      $and: [
        {
          $or: [
            { startsAt: null },
            { startsAt: { $exists: false } },
            { startsAt: { $lte: now } },
          ],
        },
        {
          $or: [
            { endsAt: null },
            { endsAt: { $exists: false } },
            { endsAt: { $gte: now } },
          ],
        },
      ],
    })
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        data: posters,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching public posters:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در دریافت پوسترها",
      },
      { status: 500 }
    );
  }
}
