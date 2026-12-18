import Navbar from "../components/module/navbar/Navbar";
import Footer from "../components/module/footer/Footer";
import CartPageClient from "./CartPageClient";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

export default async function CartPage() {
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

      <CartPageClient />

      <Footer />
    </>
  );
}
