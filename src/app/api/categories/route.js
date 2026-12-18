import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Category from "@/models/Category";

function toPlain(doc) {
  return JSON.parse(JSON.stringify(doc));
}

function buildTree(items) {
  const map = new Map();
  const roots = [];

  for (const item of items) {
    map.set(String(item._id), { ...item, children: [] });
  }

  for (const item of items) {
    const parentId = item.parent ? String(item.parent) : null;

    if (parentId && map.has(parentId)) {
      map.get(parentId).children.push(map.get(String(item._id)));
    } else {
      roots.push(map.get(String(item._id)));
    }
  }

  return roots;
}

export async function GET(req) {
  try {
    await connectToDB();

    const { searchParams } = new URL(req.url);
    const tree = searchParams.get("tree") === "1";
    const parent = searchParams.get("parent");

    const query = { isActive: true };

    if (parent !== null) {
      if (parent === "" || parent === "null" || parent === "root") {
        query.parent = null;
      } else {
        query.parent = parent;
      }
    }

    const categories = await Category.find(query)
      .sort({ sortOrder: 1, title: 1 })
      .lean();

    const plain = toPlain(categories);

    return NextResponse.json({
      success: true,
      data: tree ? buildTree(plain) : plain,
    });
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
