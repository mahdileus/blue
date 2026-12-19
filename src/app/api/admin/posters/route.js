import { NextResponse } from "next/server";
import Poster from "@/models/Poster";
import { uploadImage } from "@/lib/uploadImage";
import connectToDB from "@/configs/db";

export async function POST(req) {
  try {
    await connectToDB();

    const formData = await req.formData();

    const title = formData.get("title")?.toString().trim() || "";
    const subtitle = formData.get("subtitle")?.toString().trim() || "";
    const href = formData.get("href")?.toString().trim() || "";
    const linkTarget = formData.get("linkTarget")?.toString() || "_self";
    const buttonText = formData.get("buttonText")?.toString().trim() || "";
    const type = formData.get("type")?.toString().trim() || "main";
    const isActive = formData.get("isActive") === "true";
    const sortOrder = Number(formData.get("sortOrder") || 0);
    const startsAtRaw = formData.get("startsAt")?.toString() || "";
    const endsAtRaw = formData.get("endsAt")?.toString() || "";

    const imageFile = formData.get("image");
    const mobileImageFile = formData.get("mobileImage");

    if (!title) {
      return NextResponse.json(
        { success: false, message: "عنوان پوستر الزامی است" },
        { status: 400 }
      );
    }

    if (!["main", "middle", "last", "story"].includes(type)) {
      return NextResponse.json(
        { success: false, message: "نوع پوستر نامعتبر است" },
        { status: 400 }
      );
    }

    if (!imageFile || typeof imageFile === "string" || imageFile.size === 0) {
      return NextResponse.json(
        { success: false, message: "تصویر پوستر الزامی است" },
        { status: 400 }
      );
    }

    const startsAt = startsAtRaw ? new Date(startsAtRaw) : null;
    const endsAt = endsAtRaw ? new Date(endsAtRaw) : null;

    if (startsAtRaw && isNaN(startsAt.getTime())) {
      return NextResponse.json(
        { success: false, message: "تاریخ شروع نامعتبر است" },
        { status: 400 }
      );
    }

    if (endsAtRaw && isNaN(endsAt.getTime())) {
      return NextResponse.json(
        { success: false, message: "تاریخ پایان نامعتبر است" },
        { status: 400 }
      );
    }

    if (startsAt && endsAt && startsAt > endsAt) {
      return NextResponse.json(
        { success: false, message: "تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد" },
        { status: 400 }
      );
    }

    const image = await uploadImage(imageFile, "poster");
    const mobileImage =
      mobileImageFile &&
      typeof mobileImageFile !== "string" &&
      mobileImageFile.size > 0
        ? await uploadImage(mobileImageFile, "poster-mobile")
        : "";

    const poster = await Poster.create({
      title,
      subtitle,
      href,
      linkTarget,
      buttonText,
      type,
      isActive,
      sortOrder,
      startsAt,
      endsAt,
      image,
      mobileImage,
    });

    return NextResponse.json(
      {
        success: true,
        message: "پوستر با موفقیت ایجاد شد",
        data: poster,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating poster:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در ایجاد پوستر",
      },
      { status: 500 }
    );
  }
}
export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);

    const type = searchParams.get("type");
    const isActiveParam = searchParams.get("isActive");

    const filter = {};

    if (type) {
      if (!["main", "middle", "last", "story"].includes(type)) {
        return NextResponse.json(
          { success: false, message: "نوع پوستر نامعتبر است" },
          { status: 400 }
        );
      }

      filter.type = type;
    }

    if (isActiveParam !== null) {
      if (!["true", "false"].includes(isActiveParam)) {
        return NextResponse.json(
          { success: false, message: "مقدار isActive نامعتبر است" },
          { status: 400 }
        );
      }

      filter.isActive = isActiveParam === "true";
    }

    const posters = await Poster.find(filter).sort({
      type: 1,
      sortOrder: 1,
      createdAt: -1,
    });

    return NextResponse.json(
      {
        success: true,
        data: posters,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching admin posters:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در دریافت لیست پوسترها",
      },
      { status: 500 }
    );
  }
}