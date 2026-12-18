import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Ticket from "@/models/Ticket";
import { authUser } from "@/utils/auth-server";

export async function GET(req, { params }) {
  const user = await authUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  await connectToDB();

  const { id } = await params;

  const ticket = await Ticket.findOne({ _id: id, user: user._id })
    .populate( "title")
    .populate("replies.user", "name role");

  if (!ticket) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(ticket);
}
