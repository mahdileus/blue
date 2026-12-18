import connectToDB from "@/configs/db";

import Navbar from "../components/module/navbar/Navbar";
import Footer from "../components/module/footer/Footer";
import CheckoutPageClient from "./CheckoutPageClient";
import { authUser } from "@/utils/auth-server";

export default async function CheckoutPage() {
  await connectToDB();
  const user = await authUser();
  const userName = user?.name || null;

  return (
    <>
      <Navbar
        isLogin={!!user}
        userName={userName}
        partnerStatus={user?.partnerStatus}
        role={user?.role}

      />

      <CheckoutPageClient />

      <Footer />
    </>
  );
}
