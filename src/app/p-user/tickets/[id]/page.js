import TicketDetailClient from "@/app/components/template/p-user/tickets/[id]/TicketDetailClient";
import { authUser } from "@/utils/auth-server";
import { redirect } from "next/navigation";

export default async function TicketDetailPage({ params }) {
  const user = await authUser();

  if (!user) redirect("/login");

  const { id } = await params;

  return (
    <section
      dir="rtl"
      className="min-w-0 p-3 text-[#102657] sm:p-6"
    >
      <TicketDetailClient key={id} id={id} />
    </section>
  );
}