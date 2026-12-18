import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Ticket from "@/models/Ticket";
import { authAdmin } from "@/utils/auth-server";
import { notifyTicketReplied } from "../../../../../../../services/notification.events";


export async function POST(req, { params }) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { message } = await req.json();
  if (!message) return NextResponse.json({ message: "Message required" }, { status: 400 });

  await connectToDB();

  const { id } = await params;

  const ticket = await Ticket.findById(id);
  if (!ticket) return NextResponse.json({ message: "Not found" }, { status: 404 });

  ticket.replies.push({ user: admin._id, message });
  ticket.status = "answered"; // وقتی ادمین پاسخ می‌دهد

  await ticket.save();

  await notifyTicketReplied({
    userId: ticket.user,
    ticketId: ticket._id,
  });

  return NextResponse.json(ticket);

}
