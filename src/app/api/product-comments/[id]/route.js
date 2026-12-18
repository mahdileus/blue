import connectToDB from "@/configs/db";
import ProductComment from "@/models/ProductComment";
import { authAdmin } from "@/utils/auth-server";
import mongoose from "mongoose";

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET: دریافت کامنت تکی
export async function GET(req, { params }) {
  try {
    await connectToDB();
    const isAdmin = await authAdmin(req);
    if (!isAdmin) return Response.json({ error: "دسترسی ممنوع" }, { status: 403 });

    const { id } = params;
    if (!isObjectId(id)) {
      return Response.json({ error: "شناسه نامعتبر است" }, { status: 422 });
    }

    const comment = await ProductComment.findById(id)
      .populate("user", "name image")
      .populate("product", "title slug")
      .lean();

    if (!comment) {
      return Response.json({ error: "کامنت یافت نشد" }, { status: 404 });
    }

    return Response.json({ success: true, comment });
  } catch (error) {
    return Response.json(
      { error: process.env.NODE_ENV === "development" ? error.message : "خطای سرور" },
      { status: 500 }
    );
  }
}

// DELETE: حذف کامنت
export async function DELETE(req, { params }) {
  try {
    await connectToDB();
    const isAdmin = await authAdmin(req);
    if (!isAdmin) return Response.json({ error: "دسترسی ممنوع" }, { status: 403 });

    const { id } = params;
    if (!isObjectId(id)) {
      return Response.json({ error: "شناسه نامعتبر است" }, { status: 422 });
    }

    const deleted = await ProductComment.findByIdAndDelete(id);
    if (!deleted) {
      return Response.json({ error: "کامنت یافت نشد" }, { status: 404 });
    }

    return Response.json({ success: true, message: "کامنت حذف شد" });
  } catch (error) {
    return Response.json(
      { error: process.env.NODE_ENV === "development" ? error.message : "خطای سرور" },
      { status: 500 }
    );
  }
}

// PATCH: تایید/رد کامنت
export async function PATCH(req, { params }) {
  try {
    await connectToDB();
    const isAdmin = await authAdmin(req);
    if (!isAdmin) return Response.json({ error: "دسترسی ممنوع" }, { status: 403 });

    const { id } = params;
    if (!isObjectId(id)) {
      return Response.json({ error: "شناسه نامعتبر است" }, { status: 422 });
    }

    const body = await req.json();
    if (typeof body.approved !== "boolean") {
      return Response.json({ error: "فیلد approved باید boolean باشد" }, { status: 422 });
    }

    const updated = await ProductComment.findByIdAndUpdate(
      id,
      { approved: body.approved },
      { new: true }
    )
      .populate("user", "name image")
      .populate("product", "title slug")
      .lean();

    if (!updated) {
      return Response.json({ error: "کامنت یافت نشد" }, { status: 404 });
    }

    return Response.json({ success: true, comment: updated });
  } catch (error) {
    return Response.json(
      { error: process.env.NODE_ENV === "development" ? error.message : "خطای سرور" },
      { status: 500 }
    );
  }
}
