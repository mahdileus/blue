"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import UserInfoBox from "./UserInfoBox";
import UserWelcomeCard from "./UserWelcomeCard";
import UserQuickActions from "./UserQuickActions";
import UserAccountProgress from "./UserAccountProgress";
import UserMiniStats from "./UserMiniStats";

export default function UserDashboard({ user, stats }) {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState(user || {});
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setCurrentUser(user || {});
  }, [user]);

  function handleUpdated(updatedUser) {
    setCurrentUser((previous) => ({
      ...previous,
      ...updatedUser,
    }));

    setSuccessMessage("اطلاعات حساب با موفقیت به‌روز شد.");

    // نام کاربر در نوار بالا و سایدبار نیز تازه می‌شود.
    router.refresh();
  }

  return (
    <div dir="rtl" className="min-w-0 space-y-5 font-yekan-bakh">
      <UserWelcomeCard user={currentUser} />

      {successMessage && (
        <div
          role="status"
          className="
            flex items-start justify-between gap-3
            rounded-md border border-emerald-200
            bg-emerald-50 px-4 py-3
            text-xs leading-6 text-emerald-800
          "
        >
          <p>{successMessage}</p>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="
              shrink-0 rounded-sm px-1 underline
              focus-visible:outline-2
              focus-visible:outline-emerald-700
            "
          >
            بستن
          </button>
        </div>
      )}

      <UserMiniStats stats={stats} />

      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <UserInfoBox
          user={currentUser}
          onUserUpdated={handleUpdated}
        />

        <div className="min-w-0 space-y-5">
          <UserAccountProgress user={currentUser} />
          <UserQuickActions />
        </div>
      </div>
    </div>
  );
}