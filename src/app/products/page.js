import { Suspense } from "react";
import Footer from "../components/module/footer/Footer";
import Navbar from "../components/module/navbar/Navbar";
import ShopArchive from "../components/module/shop/ShopArchive";
import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";




export default async function Products() {
  await connectToDB();
  const user = await authUser();
  let userName = null;

  if (user && user.name) {
    userName = user.name;
  }

  return (
    <div className="font-yekan-bakh relative overflow-hidden">
      <Navbar
        isLogin={!!user}
        userName={userName}
        partnerStatus={user?.partnerStatus}
        role={user?.role}

      />
      <Suspense>
        <ShopArchive />
      </Suspense>
      <Footer />

    </div>
  );
}