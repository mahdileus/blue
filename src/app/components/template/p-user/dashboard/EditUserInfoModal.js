"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FiX } from "react-icons/fi";

import {
  dashboardButtonClass,
  normalizeDigits,
} from "./dashboardUtils";

function createForm(user) {
  return {
    name: String(user?.name || ""),
    phone: String(user?.phone || ""),
    idCard: String(user?.idCard || ""),
    email: String(user?.email || ""),
  };
}

function validateForm(form) {
  const errors = {};

  const name = form.name.trim();
  const email = form.email.trim();
  const idCard = normalizeDigits(form.idCard).trim();

  if (name.length < 3) {
    errors.name = "نام و نام خانوادگی باید حداقل ۳ کاراکتر باشد.";
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "ایمیل معتبر وارد کنید.";
  }

  if (idCard && !/^\d{10}$/.test(idCard)) {
    errors.idCard = "کد ملی باید دقیقاً ۱۰ رقم باشد.";
  }

  return errors;
}

export default function EditUserInfoModal({
  open,
  user,
  onClose,
  onUpdated,
}) {
  const id = useId();

  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const lockRef = useRef(false);
  const mountedRef = useRef(false);
  const closeRef = useRef(onClose);

  const [form, setForm] = useState(() => createForm(user));
  const [errors, setErrors] = useState({});
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;

      if (dialog.open) dialog.close();

      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected
      ) {
        previousFocus.focus();
      }
    };
  }, [open]);

  function handleClose() {
    if (lockRef.current) return;
    closeRef.current?.();
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      submit: "",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (lockRef.current) return;

    const nextErrors = validateForm(form);
    setErrors(nextErrors);

    const firstInvalidField = Object.keys(nextErrors)[0];

    if (firstInvalidField) {
      formRef.current?.elements
        .namedItem(firstInvalidField)
        ?.focus();

      return;
    }

    lockRef.current = true;
    setIsPending(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      idCard: normalizeDigits(form.idCard).trim(),
    };

    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || data?.success !== true) {
        throw new Error(
          typeof data?.message === "string"
            ? data.message
            : "ذخیره اطلاعات انجام نشد. دوباره تلاش کنید."
        );
      }

      if (
        !data.data ||
        typeof data.data !== "object" ||
        Array.isArray(data.data)
      ) {
        throw new Error(
          "پاسخ سرور کامل نیست؛ برای بررسی اطلاعات، صفحه را تازه کنید."
        );
      }

      if (!mountedRef.current) return;

      // فقط فیلدهای پروفایل به وضعیت داشبورد منتقل می‌شوند.
      onUpdated?.({
        name: String(data.data.name ?? payload.name),
        email: String(data.data.email ?? payload.email),
        idCard: String(data.data.idCard ?? payload.idCard),
      });

      closeRef.current?.();
    } catch (error) {
      if (!mountedRef.current) return;

      setErrors((previous) => ({
        ...previous,
        submit:
          error?.message ||
          "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.",
      }));
    } finally {
      lockRef.current = false;

      if (mountedRef.current) {
        setIsPending(false);
      }
    }
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      dir="rtl"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const rect = event.currentTarget.getBoundingClientRect();

        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          handleClose();
        }
      }}
      className="
        fixed inset-0 m-auto max-h-[90dvh]
        w-[calc(100%_-_2rem)] max-w-xl
        overflow-y-auto rounded-lg border border-border
        bg-white p-0 font-yekan-bakh text-text
        backdrop:bg-black/40
      "
    >
      <header className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div>
          <h2
            id={`${id}-title`}
            className="text-base font-bold text-text-dark"
          >
            ویرایش اطلاعات حساب
          </h2>

          <p
            id={`${id}-description`}
            className="mt-1 text-xs leading-6 text-text-muted"
          >
            نام، کد ملی و ایمیل خود را به‌روز کنید.
          </p>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={handleClose}
          aria-label="بستن پنجره ویرایش"
          className="
            grid h-9 w-9 shrink-0 place-items-center rounded-md
            text-text-muted hover:bg-light-gray hover:text-action
            focus-visible:outline-2 focus-visible:outline-action
            disabled:opacity-50
          "
        >
          <FiX aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isPending}
        className="p-4 sm:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id={`${id}-name`}
            label="نام و نام خانوادگی"
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            disabled={isPending}
            required
            autoFocus
          />

          <Input
            id={`${id}-phone`}
            label="شماره موبایل"
            name="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            value={form.phone}
            disabled
            description="شماره موبایل در این بخش قابل تغییر نیست."
          />

          <Input
            id={`${id}-id-card`}
            label="کد ملی"
            name="idCard"
            dir="ltr"
            inputMode="numeric"
            value={form.idCard}
            onChange={handleChange}
            error={errors.idCard}
            disabled={isPending}
            description="اختیاری؛ ۱۰ رقم"
          />

          <Input
            id={`${id}-email`}
            label="ایمیل"
            name="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            error={errors.email}
            disabled={isPending}
            placeholder="example@gmail.com"
            description="اختیاری"
          />
        </div>

        {errors.submit && (
          <p
            role="alert"
            className="
              mt-4 rounded-md border border-rose-200
              bg-rose-50 px-3 py-2 text-xs leading-7 text-rose-700
            "
          >
            {errors.submit}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className={dashboardButtonClass}
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="
              inline-flex min-h-10 items-center justify-center
              rounded-full bg-action px-5 py-2
              text-xs font-semibold text-white
              transition-opacity hover:opacity-90
              focus-visible:outline-2 focus-visible:outline-offset-2
              focus-visible:outline-action
              disabled:cursor-wait disabled:opacity-60
            "
          >
            {isPending ? "در حال ذخیره…" : "ذخیره تغییرات"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Input({
  id,
  label,
  error,
  description,
  disabled = false,
  required = false,
  ...props
}) {
  const helpId = `${id}-help`;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-medium text-text-dark"
      >
        {label}
        {required && <span className="mr-1 text-action">*</span>}
      </label>

      <input
        {...props}
        id={id}
        disabled={disabled}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error || description ? helpId : undefined}
        className={`
          min-h-11 w-full min-w-0 rounded-md border
          px-3 py-2 text-sm text-text-dark
          outline-none transition-colors
          placeholder:text-text-muted
          focus:border-action focus:ring-2 focus:ring-action/10
          disabled:cursor-not-allowed
          disabled:bg-light-gray disabled:text-text-muted
          ${
            error
              ? "border-rose-300 bg-rose-50"
              : "border-border bg-white"
          }
        `}
      />

      {(error || description) && (
        <p
          id={helpId}
          className={`mt-1.5 text-[11px] leading-6 ${
            error ? "text-rose-700" : "text-text-muted"
          }`}
        >
          {error || description}
        </p>
      )}
    </div>
  );
}