import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectToDB from "@/configs/db";
import Manufacturer from "@/models/Manufacturer";
import { authAdmin } from "@/utils/auth-server";
import Category from "@/models/Category";


export async function GET(req, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "شناسه نامعتبر" }, { status: 400 });
    }

    const item = await Manufacturer.findById(id).lean();
    if (!item) return NextResponse.json({ success: false, message: "برند پیدا نشد" }, { status: 404 });

    return NextResponse.json({ success: true, data: item });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "شناسه نامعتبر" }, { status: 400 });
    }

    const contentType = req.headers.get("content-type") || "";
    let body = {};
    let logoFile = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      body = Object.fromEntries(formData.entries());
      if (body.isActive) body.isActive = body.isActive === "true";
      logoFile = formData.get("logo");
    } else {
      body = await req.json();
    }

    const update = {};
    if (body.title !== undefined) update.title = String(body.title).trim();
    if (body.slug !== undefined) update.slug = String(body.slug).trim().toLowerCase();
    if (body.website !== undefined) update.website = String(body.website).trim();
    if (body.categories !== undefined) {
       update.categories = typeof body.categories === "string" ? JSON.parse(body.categories) : body.categories;
    }
    if (body.isActive !== undefined) update.isActive = Boolean(body.isActive);

    // اگر لوگوی جدید آپلود شده بود، آدرس را در update.logo قرار دهید

    const updated = await Manufacturer.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    
    if (!updated) return NextResponse.json({ success: false, message: "برند پیدا نشد" }, { status: 404 });

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}


export async function DELETE(req, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "شناسه نامعتبر" }, { status: 400 });
    }

    // نکته: اینجا می‌توان چک کرد اگر محصولی با این برند هست، اجازه حذف ندهد.
    await Manufacturer.findByIdAndDelete(id);

    return NextResponse.json({ success: true, message: "برند با موفقیت حذف شد" });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}