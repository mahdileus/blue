"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CiCircleCheck,
  CiWarning,
  CiClock2,
  CiShop,
} from "react-icons/ci";

const initialForm = {
  companyName: "",
  nationalId: "",
  phone: "",
  description: "",
};

export default function WholesalePartnerRequest() {
  const [form, setForm] = useState(initialForm);
  const [statusData, setStatusData] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [documentFile, setDocumentFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);


  useEffect(() => {
    fetchPartnerStatus();
  }, []);

  async function fetchPartnerStatus() {
    try {
      setLoadingStatus(true);

      const res = await fetch("/api/partner-request/status", {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "خطا در دریافت وضعیت درخواست همکاری");
        return;
      }

      setStatusData(data);
    } catch (error) {
      toast.error("خطا در ارتباط با سرور");
    } finally {
      setLoadingStatus(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }
  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    setDocumentFile(file);
  }

  function validateForm() {
    if (!form.companyName.trim()) {
      toast.error("نام شرکت یا فروشگاه الزامی است.");
      return false;
    }

    if (!form.nationalId.trim()) {
      toast.error("کد ملی یا شناسه ملی الزامی است.");
      return false;
    }

    if (!form.phone.trim()) {
      toast.error("شماره تماس الزامی است.");
      return false;
    }

    if (!documentFile) {
      toast.error("آپلود تصویر مدرک مغازه الزامی است.");
      return false;
    }

    if (!documentFile.type.startsWith("image/")) {
      toast.error("فایل مدرک باید تصویر باشد.");
      return false;
    }

    const maxSize = 5 * 1024 * 1024;

    if (documentFile.size > maxSize) {
      toast.error("حجم تصویر مدرک نباید بیشتر از 5 مگابایت باشد.");
      return false;
    }

    if (form.description.trim().length > 1000) {
      toast.error("توضیحات نمی‌تواند بیشتر از 1000 کاراکتر باشد.");
      return false;
    }

    return true;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const formData = new FormData();

      formData.append("companyName", form.companyName.trim());
      formData.append("nationalId", form.nationalId.trim());
      formData.append("phone", form.phone.trim());
      formData.append("description", form.description.trim());
      formData.append("storeDocument", documentFile);

      const res = await fetch("/api/partner-request", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "ثبت درخواست همکاری ناموفق بود.");
        return;
      }

      toast.success(data.message || "درخواست همکاری با موفقیت ثبت شد.");

      setForm(initialForm);
      setDocumentFile(null);
      setFileInputKey((prev) => prev + 1);

      await fetchPartnerStatus();
    } catch (error) {
      toast.error("خطا در ثبت درخواست همکاری");
    } finally {
      setSubmitting(false);
    }
  }


  if (loadingStatus) {
    return (
      <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-500">در حال بررسی وضعیت همکاری...</p>
      </div>
    );
  }

  if (statusData?.status === "PENDING") {
    return (
      <StatusBox
        type="pending"
        title="درخواست شما در انتظار بررسی است"
        description="درخواست خرید عمده شما ثبت شده و توسط مدیران دیجی باربر بررسی خواهد شد. نتیجه از طریق اعلان‌ها به شما اطلاع داده می‌شود."
      />
    );
  }

  if (statusData?.status === "APPROVED") {
    return (
      <StatusBox
        type="approved"
        title="درخواست همکاری شما تایید شده است"
        description="حساب شما به‌عنوان همکار تایید شده است. اکنون می‌توانید از امکانات خرید عمده و قیمت همکاری استفاده کنید."
      />
    );
  }

  if (statusData?.status === "REJECTED") {
    return (
      <div className="space-y-6">
        <StatusBox
          type="rejected"
          title="درخواست همکاری شما رد شده است"
          description={
            statusData?.details?.reason
              ? `دلیل رد درخواست: ${statusData.details.reason}`
              : "درخواست شما توسط مدیران رد شده است."
          }
        />

        <PartnerRequestForm
          form={form}
          documentFile={documentFile}
          fileInputKey={fileInputKey}
          submitting={submitting}
          onChange={handleChange}
          onFileChange={handleFileChange}
          onSubmit={handleSubmit}
          submitText="ارسال مجدد درخواست"
        />

      </div>
    );
  }

  return (
    <PartnerRequestForm
      form={form}
      documentFile={documentFile}
      fileInputKey={fileInputKey}
      submitting={submitting}
      onChange={handleChange}
      onFileChange={handleFileChange}
      onSubmit={handleSubmit}
      submitText="ثبت درخواست خرید عمده"
    />

  );
}

function PartnerRequestForm({
  form,
  documentFile,
  fileInputKey,
  submitting,
  onChange,
  onFileChange,
  onSubmit,
  submitText,
}) {

  return (
    <div className="rounded-[2rem] border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#ff9436]/10 px-3 py-1 text-sm text-[#ff9436]">
          <CiShop size={18} />
          فرم درخواست همکاری
        </div>

        <h2 className="text-xl font-bold text-gray-800">
          ثبت درخواست خرید عمده
        </h2>

        <p className="mt-2 text-sm leading-7 text-gray-500">
          اطلاعات زیر را تکمیل کنید تا درخواست شما برای دسترسی به خرید عمده و
          قیمت همکاری بررسی شود.
        </p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm text-gray-700">
            نام شرکت / فروشگاه
          </label>
          <input
            name="companyName"
            value={form.companyName}
            onChange={onChange}
            type="text"
            placeholder="مثلاً فروشگاه حافظه نوین"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#ff9436] focus:ring-4 focus:ring-[#ff9436]/10"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-gray-700">
            کد ملی / شناسه ملی
          </label>
          <input
            name="nationalId"
            value={form.nationalId}
            onChange={onChange}
            type="text"
            placeholder="کد ملی یا شناسه ملی"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#ff9436] focus:ring-4 focus:ring-[#ff9436]/10"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm text-gray-700">
            شماره تماس
          </label>
          <input
            name="phone"
            value={form.phone}
            onChange={onChange}
            type="text"
            placeholder="09xxxxxxxxx"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#ff9436] focus:ring-4 focus:ring-[#ff9436]/10"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm text-gray-700">
            تصویر مدرک مغازه <span className="text-red-500">*</span>
          </label>

          <input
            key={fileInputKey}
            name="storeDocument"
            type="file"
            accept="image/*"
            onChange={onFileChange}
            disabled={submitting}
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition file:ml-4 file:rounded-lg file:border-0 file:bg-[#ff9436] file:px-4 file:py-2 file:text-sm file:font-bold file:text-white focus:border-[#ff9436] focus:ring-4 focus:ring-[#ff9436]/10 disabled:cursor-not-allowed disabled:opacity-60"
          />

          <p className="mt-2 text-xs leading-6 text-gray-500">
            تصویر جواز کسب، مدرک فروشگاه یا سند معتبر فعالیت را آپلود کنید. فرمت مجاز:
            تصویر، حداکثر حجم 5 مگابایت.
          </p>

          {documentFile ? (
            <p className="mt-2 text-xs font-medium text-green-600">
              فایل انتخاب‌شده: {documentFile.name}
            </p>
          ) : null}
        </div>


        <div className="md:col-span-2">
          <label className="mb-1 block text-sm text-gray-700">
            توضیحات تکمیلی
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={onChange}
            rows={5}
            placeholder="درباره نوع همکاری، حوزه فعالیت، حجم خرید یا توضیحات تکمیلی بنویسید..."
            className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm leading-7 outline-none transition focus:border-[#ff9436] focus:ring-4 focus:ring-[#ff9436]/10"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#ff9436] py-3 text-sm font-bold text-white transition hover:bg-[#f58624] disabled:cursor-not-allowed disabled:opacity-60 md:w-auto md:px-8"
          >
            {submitting ? "در حال ارسال..." : submitText}
          </button>
        </div>
      </form>
    </div>
  );
}

function StatusBox({ type, title, description }) {
  const config = {
    pending: {
      icon: <CiClock2 size={26} />,
      wrapper: "border-yellow-200 bg-yellow-50",
      iconBox: "bg-yellow-100 text-yellow-600",
      title: "text-yellow-800",
      text: "text-yellow-700",
    },
    approved: {
      icon: <CiCircleCheck size={26} />,
      wrapper: "border-green-200 bg-green-50",
      iconBox: "bg-green-100 text-green-600",
      title: "text-green-800",
      text: "text-green-700",
    },
    rejected: {
      icon: <CiWarning size={26} />,
      wrapper: "border-red-200 bg-red-50",
      iconBox: "bg-red-100 text-red-600",
      title: "text-red-800",
      text: "text-red-700",
    },
  };

  const selected = config[type];

  return (
    <div
      className={`rounded-[2rem] border p-6 shadow-sm ${selected.wrapper}`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${selected.iconBox}`}
        >
          {selected.icon}
        </div>

        <div>
          <h2 className={`text-lg font-bold ${selected.title}`}>{title}</h2>
          <p className={`mt-2 text-sm leading-7 ${selected.text}`}>
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
