import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { getAllItems } from "@/lib/hesabfa/index.js";

export async function GET(req) {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

    const { searchParams } = new URL(req.url);

    const ids =
        searchParams
            .get("ids")
            ?.split(",")
            .map(String) || [];


    const items = await getAllItems({
        batchSize:100,
        delayMs:300,
    });


    const result = items.filter(item =>
        ids.includes(String(item.itemId))
        ||
        ids.includes(String(item.id))
        ||
        ids.includes(String(item.productCode))
    );


    return Response.json({
        success:true,
        count:result.length,
        items:result.map(item=>({
            itemId:item.itemId,
            id:item.id,
            name:item.name,
            type:item.type,

            nodeId:item.nodeId,
            nodeName:item.nodeName,
            nodeFamily:item.nodeFamily,

            parentId:item.parentId,
            parentName:item.parentName,

            code:item.code,
            productCode:item.productCode
        }))
    });

}