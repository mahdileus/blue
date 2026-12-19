import { NextResponse } from "next/server";
import Poster from "@/models/Poster";
import { uploadImage } from "@/lib/uploadImage";
import connectToDB from "@/configs/db";

function isValidObjectId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export async function GET(req, { params }) {
  try {
    await connectToDB();

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه پوستر نامعتبر است" },
        { status: 400 }
      );
    }

    const poster = await Poster.findById(id);

    if (!poster) {
      return NextResponse.json(
        { success: false, message: "پوستر موردنظر پیدا نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: poster,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching poster:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در دریافت پوستر",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req, { params }) {
  try {
    await connectToDB();

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه پوستر نامعتبر است" },
        { status: 400 }
      );
    }

    const poster = await Poster.findById(id);

    if (!poster) {
      return NextResponse.json(
        { success: false, message: "پوستر موردنظر پیدا نشد" },
        { status: 404 }
      );
    }

    const formData = await req.formData();

    const title = formData.get("title");
    const subtitle = formData.get("subtitle");
    const href = formData.get("href");
    const linkTarget = formData.get("linkTarget");
    const buttonText = formData.get("buttonText");
    const type = formData.get("type");
    const isActive = formData.get("isActive");
    const sortOrder = formData.get("sortOrder");
    const startsAtRaw = formData.get("startsAt");
    const endsAtRaw = formData.get("endsAt");

    const imageFile = formData.get("image");
    const mobileImageFile = formData.get("mobileImage");

    if (title !== null) {
      const parsedTitle = title.toString().trim();

      if (!parsedTitle) {
        return NextResponse.json(
          { success: false, message: "عنوان پوستر الزامی است" },
          { status: 400 }
        );
      }

      poster.title = parsedTitle;
    }

    if (subtitle !== null) {
      poster.subtitle = subtitle.toString().trim();
    }

    if (href !== null) {
      poster.href = href.toString().trim();
    }

    if (linkTarget !== null) {
      const parsedLinkTarget = linkTarget.toString();

      if (!["_self", "_blank"].includes(parsedLinkTarget)) {
        return NextResponse.json(
          { success: false, message: "مقدار linkTarget نامعتبر است" },
          { status: 400 }
        );
      }

      poster.linkTarget = parsedLinkTarget;
    }

    if (buttonText !== null) {
      poster.buttonText = buttonText.toString().trim();
    }

    if (type !== null) {
      const parsedType = type.toString().trim();

      if (!["main", "middle", "last", "story"].includes(parsedType)) {
        return NextResponse.json(
          { success: false, message: "نوع پوستر نامعتبر است" },
          { status: 400 }
        );
      }

      poster.type = parsedType;
    }

    if (isActive !== null) {
      if (!["true", "false"].includes(isActive.toString())) {
        return NextResponse.json(
          { success: false, message: "مقدار isActive نامعتبر است" },
          { status: 400 }
        );
      }

      poster.isActive = isActive.toString() === "true";
    }

    if (sortOrder !== null) {
      const parsedSortOrder = Number(sortOrder);

      if (Number.isNaN(parsedSortOrder)) {
        return NextResponse.json(
          { success: false, message: "sortOrder نامعتبر است" },
          { status: 400 }
        );
      }

      poster.sortOrder = parsedSortOrder;
    }

    if (startsAtRaw !== null) {
      const value = startsAtRaw.toString().trim();
      if (!value) {
        poster.startsAt = null;
      } else {
        const parsedDate = new Date(value);

        if (isNaN(parsedDate.getTime())) {
          return NextResponse.json(
            { success: false, message: "تاریخ شروع نامعتبر است" },
            { status: 400 }
          );
        }

        poster.startsAt = parsedDate;
      }
    }

    if (endsAtRaw !== null) {
      const value = endsAtRaw.toString().trim();
      if (!value) {
        poster.endsAt = null;
      } else {
        const parsedDate = new Date(value);

        if (isNaN(parsedDate.getTime())) {
          return NextResponse.json(
            { success: false, message: "تاریخ پایان نامعتبر است" },
            { status: 400 }
          );
        }

        poster.endsAt = parsedDate;
      }
    }

    if (poster.startsAt && poster.endsAt && poster.startsAt > poster.endsAt) {
      return NextResponse.json(
        { success: false, message: "تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد" },
        { status: 400 }
      );
    }

    if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
      poster.image = await uploadImage(imageFile, "poster");
    }

    if (mobileImageFile !== null) {
      if (
        mobileImageFile &&
        typeof mobileImageFile !== "string" &&
        mobileImageFile.size > 0
      ) {
        poster.mobileImage = await uploadImage(mobileImageFile, "poster-mobile");
      } else if (mobileImageFile.toString() === "") {
        poster.mobileImage = "";
      }
    }

    await poster.save();

    return NextResponse.json(
      {
        success: true,
        message: "پوستر با موفقیت ویرایش شد",
        data: poster,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating poster:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در ویرایش پوستر",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req, { params }) {
  try {
    await connectToDB();

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "شناسه پوستر نامعتبر است" },
        { status: 400 }
      );
    }

    const poster = await Poster.findById(id);

    if (!poster) {
      return NextResponse.json(
        { success: false, message: "پوستر موردنظر پیدا نشد" },
        { status: 404 }
      );
    }

    await Poster.findByIdAndDelete(id);

    return NextResponse.json(
      {
        success: true,
        message: "پوستر با موفقیت حذف شد",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting poster:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "خطا در حذف پوستر",
      },
      { status: 500 }
    );
  }
}
