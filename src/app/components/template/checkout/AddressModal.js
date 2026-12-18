"use client";

import { useEffect, useId, useRef, useState } from "react";

import { api } from "@/lib/api";
import CheckoutIcon from "./CheckoutIcons";

import {
  inputClass,
  primaryClass,
  secondaryClass,
  toEnglishDigits,
} from "./checkoutUi";

const initialFormData = {
  fullName: "",
  phone: "",
  province: "",
  city: "",
  addressLine: "",
  plaque: "",
  unit: "",
  postalCode: "",
  label: "home",
  isDefault: false,
};

export default function AddressModal({ isOpen, onClose, onSuccess }) {
  const dialogRef = useRef(null);
  const lock = useRef(false);
  const active = useRef(false);
  const savedAddress = useRef(null);
  const titleId = useId();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!isOpen) {
      dialog.close();
      setError("");
      setSaved(false);
      savedAddress.current = null;
      setFormData({ ...initialFormData });
      return;
    }

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    if (!dialog.open) dialog.showModal();

    document.body.style.overflow = "hidden";
    dialog.querySelector('input[name="fullName"]')?.focus();

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;

      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [isOpen]);

  function close() {
    if (!lock.current) onClose?.();
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function getPayload() {
    return {
      fullName: formData.fullName.trim(),
      phone: toEnglishDigits(formData.phone).trim(),
      province: formData.province.trim(),
      city: formData.city.trim(),
      addressLine: formData.addressLine.trim(),
      plaque: toEnglishDigits(formData.plaque).trim(),
      unit: toEnglishDigits(formData.unit).trim(),
      postalCode: toEnglishDigits(formData.postalCode).trim(),
      label: formData.label,
      isDefault: Boolean(formData.isDefault),
    };
  }

  function validate(payload) {
    if (!payload.fullName) return "نام و نام خانوادگی گیرنده را وارد کنید.";
    if (!/^09\d{9}$/.test(payload.phone)) return "شماره موبایل معتبر نیست.";
    if (!payload.province) return "استان را وارد کنید.";
    if (!payload.city) return "شهر را وارد کنید.";
    if (!payload.addressLine) return "آدرس کامل را وارد کنید.";
    if (!/^\d{10}$/.test(payload.postalCode)) return "کد پستی باید ۱۰ رقم باشد.";
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (lock.current) return;

    const payload = getPayload();
    const validationError = saved ? "" : validate(payload);

    setError(validationError);
    if (validationError) return;

    lock.current = true;
    setLoading(true);

    let persisted = saved;

    try {
      // اگر ثبت موفق بوده و فقط تازه‌سازی شکست خورده، آدرس دوباره ساخته نشود.
      if (!persisted) {
        const response = await api.post("/api/address", payload);

        savedAddress.current =
          response?.data?.address ?? response?.address;

        persisted = true;

        if (active.current) setSaved(true);
      }

      if (!active.current) return;

      await onSuccess?.(savedAddress.current);

      if (active.current) onClose?.();
    } catch (err) {
      if (active.current) {
        setError(
          persisted
            ? "آدرس ثبت شد، اما تازه‌سازی فهرست انجام نشد. دوباره تلاش کنید."
            : err?.message || "ثبت آدرس انجام نشد."
        );
      }
    } finally {
      lock.current = false;

      if (active.current) setLoading(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      dir="rtl"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="
        fixed inset-0 m-auto max-h-[90dvh]
        w-[calc(100%-2rem)] max-w-2xl
        overflow-y-auto rounded-md border border-border
        bg-white p-0 font-yekan-bakh text-text
        backdrop:bg-black/40
      "
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-white px-5 py-4 sm:px-6">
        <h2 id={titleId} className="text-base font-bold text-text-dark">
          افزودن آدرس جدید
        </h2>

        <button
          type="button"
          disabled={loading}
          onClick={close}
          aria-label="بستن پنجره"
          className="
            grid h-10 w-10 place-items-center rounded-sm
            text-text-muted hover:bg-light-gray hover:text-action
            focus-visible:outline-2 focus-visible:outline-action
            disabled:opacity-50
          "
        >
          <CheckoutIcon name="x" />
        </button>
      </div>

      <form noValidate onSubmit={handleSubmit} aria-busy={loading} className="p-5 sm:p-6">
        {error && (
          <p role="alert" className="mb-5 rounded-sm border border-rose-200 bg-rose-50 p-3 text-xs leading-7 text-rose-700">
            {error}
          </p>
        )}

        <fieldset disabled={loading || saved} className="space-y-4">
          <legend className="sr-only">اطلاعات آدرس و گیرنده</legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="نام و نام خانوادگی گیرنده"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              autoComplete="name"
              required
            />

            <FormField
              label="شماره موبایل"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="استان"
              name="province"
              autoComplete="address-level1"
              value={formData.province}
              onChange={handleChange}
              required
            />

            <FormField
              label="شهر"
              name="city"
              autoComplete="address-level2"
              value={formData.city}
              onChange={handleChange}
              required
            />
          </div>

          <FormField
            label="آدرس کامل"
            name="addressLine"
            autoComplete="street-address"
            value={formData.addressLine}
            onChange={handleChange}
            textarea
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="پلاک"
              name="plaque"
              value={formData.plaque}
              onChange={handleChange}
            />

            <FormField
              label="واحد"
              name="unit"
              value={formData.unit}
              onChange={handleChange}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="کد پستی"
              name="postalCode"
              dir="ltr"
              inputMode="numeric"
              autoComplete="postal-code"
              value={formData.postalCode}
              onChange={handleChange}
              required
            />

            <FormField
              label="نوع آدرس"
              name="label"
              value={formData.label}
              onChange={handleChange}
              select
            />
          </div>

          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs text-text-dark">
            <input
              type="checkbox"
              name="isDefault"
              checked={formData.isDefault}
              onChange={handleChange}
              className="h-4 w-4 accent-action"
            />
            انتخاب به‌عنوان آدرس پیش‌فرض
          </label>
        </fieldset>

        <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <button
            type="button"
            disabled={loading}
            onClick={close}
            className={secondaryClass}
          >
            انصراف
          </button>

          <button type="submit" disabled={loading} className={primaryClass}>
            {loading && (
              <CheckoutIcon name="loader" className="h-4 w-4 animate-spin" />
            )}

            {loading
              ? "لطفاً صبر کنید…"
              : saved
                ? "تازه‌سازی فهرست آدرس‌ها"
                : "ثبت آدرس"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  textarea = false,
  select = false,
  required = false,
  ...props
}) {
  const id = useId();

  const shared = {
    id,
    name,
    value,
    onChange,
    required,
    className: inputClass,
    ...props,
  };

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-xs font-medium text-text-dark">
        {label}
        {required && <span aria-hidden="true" className="mr-1 text-action">*</span>}
      </label>

      {textarea ? (
        <textarea {...shared} rows={3} className={`${inputClass} resize-y leading-7`} />
      ) : select ? (
        <select {...shared}>
          <option value="home">خانه</option>
          <option value="work">محل کار</option>
          <option value="other">سایر</option>
        </select>
      ) : (
        <input type="text" {...shared} />
      )}
    </div>
  );
}