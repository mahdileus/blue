"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  AlertTriangle,
  Building2,
  User,
  Phone,
  FileText,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

const PartnerDetailModal = ({ user, onClose, refreshData }) => {
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const userId = useMemo(() => {
    return user?.id || user?._id || null;
  }, [user]);

  const handleClose = () => {
    if (submitting) return;
    onClose?.();
  };

  const handleApprove = async () => {
    if (!userId) {
      toast.error("شناسه کاربر یافت نشد");
      console.log("Approve failed. User object:", user);
      return;
    }

    if (
      !confirm(
        `آیا از تایید درخواست همکاری "${user?.name || "کاربر"}" اطمینان دارید؟`
      )
    ) {
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/admin/partner-requests/${encodeURIComponent(userId)}/approve`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await res.json();

      if (!res.ok) {
        toast.error(data?.message || "خطا در تایید درخواست");
        return;
      }

      toast.success(data?.message || "درخواست همکاری تایید شد");

      await refreshData?.();
      onClose?.();
    } catch (error) {
      console.log("Approve partner request error:", error);
      toast.error("خطا در برقراری ارتباط");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!userId) {
      toast.error("شناسه کاربر یافت نشد");
      console.log("Reject failed. User object:", user);
      return;
    }

    if (!rejectReason.trim()) {
      toast.error("لطفا دلیل رد درخواست را بنویسید.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/admin/partner-requests/${encodeURIComponent(userId)}/reject`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reason: rejectReason.trim(),
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        toast.error(data?.message || "خطا در رد درخواست");
        return;
      }

      toast.success(data?.message || "درخواست همکاری رد شد");

      await refreshData?.();
      onClose?.();
    } catch (error) {
      console.log("Reject partner request error:", error);
      toast.error("خطا در برقراری ارتباط");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 px-4 backdrop-blur-[2px]"
      onMouseDown={handleClose}
    >
      <div
        className="
          w-full max-w-2xl
          rounded-[1.75rem]
          border border-gray-100
          bg-white
          p-5 md:p-6
          shadow-[0_20px_60px_rgba(0,0,0,0.16)]
        "
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800 md:text-xl">
              جزئیات درخواست همکاری
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              اطلاعات متقاضی را بررسی و وضعیت درخواست را مشخص کنید.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="
              rounded-xl px-3 py-2 text-sm text-gray-500
              transition hover:bg-gray-100
              disabled:cursor-not-allowed disabled:opacity-60
            "
          >
            بستن
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[68vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <InfoBox
              icon={<User className="h-5 w-5" />}
              label="نام متقاضی"
              value={user?.name}
            />

            <InfoBox
              icon={<Phone className="h-5 w-5" />}
              label="شماره تماس کاربر"
              value={user?.phone}
            />

            <InfoBox
              icon={<Building2 className="h-5 w-5" />}
              label="نام شرکت / فروشگاه"
              value={user?.partnerInfo?.companyName}
            />

            <InfoBox
              icon={<FileText className="h-5 w-5" />}
              label="کد ملی / شناسه ملی"
              value={user?.partnerInfo?.nationalId}
            />
          </div>

          <div className="mt-4">
            <InfoBox
              icon={<Phone className="h-5 w-5" />}
              label="شماره تماس همکاری"
              value={user?.partnerInfo?.phone}
              full
            />
          </div>
          <div className="mt-4">
            <DocumentBox documentUrl={user?.partnerInfo?.storeDocument} />
          </div>


          <div
            className="
              mt-4 rounded-xl
              border border-orange-100
              bg-[#ff9b3d]/5
              px-4 py-3
            "
          >
            <div className="mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#ff9b3d]" />
              <h4 className="text-sm font-bold text-gray-800">
                توضیحات متقاضی
              </h4>
            </div>

            <p className="text-sm leading-7 text-gray-600">
              {user?.partnerInfo?.description || "توضیحاتی ثبت نشده است."}
            </p>
          </div>

          {isRejecting ? (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                دلیل رد درخواست
              </label>

              <textarea
                className="
                  w-full rounded-xl
                  border border-gray-200
                  bg-white
                  px-4 py-3
                  text-sm text-gray-800
                  outline-none
                  transition-all duration-300
                  focus:border-[#ff9b3d]
                  focus:ring-4 focus:ring-[#ff9b3d]/10
                  disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-60
                "
                rows="4"
                placeholder="مثلاً نقص در اطلاعات یا مدارک ارسال‌شده..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                disabled={submitting}
              />

              <p className="mt-1 text-xs text-gray-500">
                این دلیل می‌تواند برای ثبت داخلی یا اطلاع‌رسانی به کاربر استفاده شود.
              </p>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
          {user?.partnerStatus === "PENDING" && !isRejecting ? (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsRejecting(true)}
                className="
                  rounded-xl border border-gray-300 bg-white
                  px-5 py-2.5 text-sm font-medium text-gray-700
                  transition hover:bg-gray-50
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >
                رد درخواست
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleApprove}
                className="
                  inline-flex items-center gap-2
                  rounded-xl bg-[#ff9b3d]
                  px-5 py-2.5 text-sm font-bold text-white
                  shadow-sm transition-all duration-300
                  hover:bg-[#f58624] hover:shadow-md
                  active:scale-[0.98]
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >
                <Check className="h-4 w-4" />
                {submitting ? "در حال تایید..." : "تایید همکاری"}
              </button>
            </>
          ) : null}

          {isRejecting ? (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setIsRejecting(false);
                  setRejectReason("");
                }}
                className="
                  rounded-xl border border-gray-300 bg-white
                  px-5 py-2.5 text-sm font-medium text-gray-700
                  transition hover:bg-gray-50
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >
                انصراف
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleReject}
                className="
                  inline-flex items-center gap-2
                  rounded-xl bg-red-600
                  px-5 py-2.5 text-sm font-bold text-white
                  shadow-sm transition-all duration-300
                  hover:bg-red-700 hover:shadow-md
                  active:scale-[0.98]
                  disabled:cursor-not-allowed disabled:opacity-60
                "
              >
                <XCircle className="h-4 w-4" />
                {submitting ? "در حال ثبت..." : "ثبت رد درخواست"}
              </button>
            </>
          ) : null}

          {user?.partnerStatus !== "PENDING" ? (
            <StatusBadge status={user?.partnerStatus} />
          ) : null}
        </div>
      </div>
    </div>
  );
};
function DocumentBox({ documentUrl }) {
  return (
    <div
      className="
        rounded-xl border border-gray-200 bg-white
        px-4 py-3
      "
    >
      <div className="mb-3 flex items-center gap-2">
        <div
          className="
            flex h-10 w-10 shrink-0 items-center justify-center
            rounded-xl bg-[#ff9b3d]/10 text-[#ff9b3d]
          "
        >
          <FileText className="h-5 w-5" />
        </div>

        <div>
          <p className="text-xs text-gray-500">مدرک مغازه</p>
          <p className="text-sm font-bold text-gray-800">
            تصویر مدرک ارسال‌شده توسط متقاضی
          </p>
        </div>
      </div>

      {documentUrl ? (
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
          <img
            src={documentUrl}
            alt="مدرک مغازه"
            className="max-h-72 w-full object-contain"
          />

          <div className="border-t border-gray-100 bg-white px-4 py-3">
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-[#ff9b3d] hover:text-[#f58624]"
            >
              مشاهده تصویر در اندازه کامل
            </a>
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
          مدرکی آپلود نشده است.
        </p>
      )}
    </div>
  );
}

function InfoBox({ icon, label, value, full = false }) {
  return (
    <div
      className={`
        rounded-xl border border-gray-200 bg-white
        px-4 py-3
        ${full ? "w-full" : ""}
      `}
    >
      <div className="flex items-start gap-3">
        <div
          className="
            flex h-10 w-10 shrink-0 items-center justify-center
            rounded-xl bg-[#ff9b3d]/10 text-[#ff9b3d]
          "
        >
          {icon}
        </div>

        <div className="min-w-0">
          <p className="mb-1 text-xs text-gray-500">{label}</p>
          <p className="break-words text-sm font-bold text-gray-800">
            {value || "ثبت نشده"}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const isApproved = status === "APPROVED";
  const isRejected = status === "REJECTED";

  return (
    <div
      className={`
        rounded-xl px-5 py-2.5 text-sm font-bold
        ${isApproved
          ? "border border-green-200 bg-green-50 text-green-700"
          : isRejected
            ? "border border-red-200 bg-red-50 text-red-700"
            : "border border-gray-200 bg-gray-50 text-gray-600"
        }
      `}
    >
      وضعیت:{" "}
      {isApproved ? "تایید شده" : isRejected ? "رد شده" : "نامشخص"}
    </div>
  );
}

export default PartnerDetailModal;
