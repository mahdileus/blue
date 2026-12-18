"use client";

import { useId, useRef, useState } from "react";
import { FiX } from "react-icons/fi";

import AddressDialog from "./AddressDialog";

import {
  addressButtonClass,
  addressPrimaryClass,
  normalizeDigits,
  getErrorMessage,
} from "./addressUi";

function createForm(address) {
  return {
    fullName: String(address?.fullName ?? ""),
    phone: String(address?.phone ?? ""),
    province: String(address?.province ?? ""),
    city: String(address?.city ?? ""),
    postalCode: String(address?.postalCode ?? ""),
    addressLine: String(address?.addressLine ?? ""),
    plaque: String(address?.plaque ?? ""),
    unit: String(address?.unit ?? ""),
  };
}

function getPayload(form) {
  return {
    fullName: form.fullName.trim(),

    phone: normalizeDigits(form.phone)
      .trim()
      .replace(/[\s()-]/g, ""),

    province: form.province.trim(),
    city: form.city.trim(),

    postalCode: normalizeDigits(form.postalCode).trim(),
    addressLine: form.addressLine.trim(),

    plaque: normalizeDigits(form.plaque).trim(),
    unit: normalizeDigits(form.unit).trim(),
  };
}

function validate(payload) {
  const errors = {};

  if (!payload.fullName) {
    errors.fullName = "نام و نام خانوادگی گیرنده را وارد کنید.";
  }

  if (!/^\+?\d{10,15}$/.test(payload.phone)) {
    errors.phone = "شماره تماس معتبر وارد کنید.";
  }

  if (!payload.province) {
    errors.province = "استان را وارد کنید.";
  }

  if (!payload.city) {
    errors.city = "شهر را وارد کنید.";
  }

  if (!/^\d{10}$/.test(payload.postalCode)) {
    errors.postalCode = "کد پستی باید دقیقاً ۱۰ رقم باشد.";
  }

  if (!payload.addressLine) {
    errors.addressLine = "نشانی کامل را وارد کنید.";
  }

  return errors;
}

export default function AddressFormModal({
  open,
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
}) {
  const id = useId();
  const formRef = useRef(null);
  const submitLock = useRef(false);

  const [form, setForm] = useState(() => createForm(initialData));
  const [errors, setErrors] = useState({});
  const [pending, setPending] = useState(false);

  const busy = isSubmitting || pending;
  const isEditing = Boolean(initialData?._id);

  function handleClose() {
    if (submitLock.current || busy) return;
    onClose?.();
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

    if (submitLock.current || busy) return;

    const payload = getPayload(form);
    const nextErrors = validate(payload);

    setErrors(nextErrors);

    const firstInvalid = Object.keys(nextErrors)[0];

    if (firstInvalid) {
      formRef.current?.elements
        .namedItem(firstInvalid)
        ?.focus();

      return;
    }

    submitLock.current = true;
    setPending(true);

    try {
      await onSubmit(payload);
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        submit: getErrorMessage(
          error,
          "ذخیره آدرس انجام نشد. دوباره تلاش کنید."
        ),
      }));
    } finally {
      submitLock.current = false;
      setPending(false);
    }
  }

  return (
    <AddressDialog
      open={open}
      onClose={handleClose}
      busy={busy}
      labelledBy={`${id}-title`}
      describedBy={`${id}-description`}
    >
      <header className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div>
          <h2
            id={`${id}-title`}
            className="text-base font-bold text-text-dark"
          >
            {isEditing ? "ویرایش آدرس" : "افزودن آدرس"}
          </h2>

          <p
            id={`${id}-description`}
            className="mt-1 text-xs leading-7 text-text-muted"
          >
            مشخصات گیرنده و نشانی تحویل را وارد کنید.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          disabled={busy}
          aria-label="بستن فرم آدرس"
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
        aria-busy={busy}
        className="p-4 sm:p-5"
      >
        <fieldset disabled={busy} className="min-w-0">
          <legend className="sr-only">
            اطلاعات گیرنده و نشانی
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id={`${id}-fullName`}
              label="نام و نام خانوادگی گیرنده"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              error={errors.fullName}
              autoComplete="shipping name"
              required
              autoFocus
            />

            <InputField
              id={`${id}-phone`}
              label="شماره تماس گیرنده"
              name="phone"
              type="tel"
              dir="ltr"
              inputMode="tel"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              autoComplete="shipping tel"
              required
            />

            <InputField
              id={`${id}-province`}
              label="استان"
              name="province"
              value={form.province}
              onChange={handleChange}
              error={errors.province}
              autoComplete="shipping address-level1"
              required
            />

            <InputField
              id={`${id}-city`}
              label="شهر"
              name="city"
              value={form.city}
              onChange={handleChange}
              error={errors.city}
              autoComplete="shipping address-level2"
              required
            />

            <div className="sm:col-span-2">
              <InputField
                id={`${id}-addressLine`}
                label="نشانی کامل"
                name="addressLine"
                value={form.addressLine}
                onChange={handleChange}
                error={errors.addressLine}
                autoComplete="shipping street-address"
                placeholder="خیابان، کوچه و جزئیات نشانی"
                textarea
                required
              />
            </div>

            <InputField
              id={`${id}-plaque`}
              label="پلاک"
              name="plaque"
              value={form.plaque}
              onChange={handleChange}
              description="اختیاری"
            />

            <InputField
              id={`${id}-unit`}
              label="واحد"
              name="unit"
              value={form.unit}
              onChange={handleChange}
              description="اختیاری"
            />

            <div className="sm:col-span-2">
              <InputField
                id={`${id}-postalCode`}
                label="کد پستی"
                name="postalCode"
                dir="ltr"
                inputMode="numeric"
                value={form.postalCode}
                onChange={handleChange}
                error={errors.postalCode}
                autoComplete="shipping postal-code"
                description="کد پستی ۱۰ رقمی، بدون فاصله"
                required
              />
            </div>
          </div>
        </fieldset>

        {errors.submit && (
          <p
            role="alert"
            className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-7 text-rose-700"
          >
            {errors.submit}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className={addressButtonClass}
          >
            انصراف
          </button>

          <button
            type="submit"
            disabled={busy}
            className={addressPrimaryClass}
          >
            {busy
              ? "در حال ذخیره…"
              : isEditing
                ? "ذخیره تغییرات"
                : "ثبت آدرس"}
          </button>
        </div>
      </form>
    </AddressDialog>
  );
}

function InputField({
  id,
  label,
  error,
  description,
  textarea = false,
  required = false,
  ...props
}) {
  const Component = textarea ? "textarea" : "input";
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

      <Component
        {...props}
        {...(textarea ? { rows: 3 } : {})}
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error || description ? helpId : undefined}
        className={`
          min-h-11 w-full min-w-0 rounded-md border
          bg-white px-3 py-2 text-sm leading-7 text-text-dark
          outline-none transition-colors
          placeholder:text-text-muted
          focus:border-action focus:ring-2 focus:ring-action/10
          disabled:cursor-not-allowed disabled:bg-light-gray
          disabled:opacity-70
          ${textarea ? "resize-y" : ""}
          ${error ? "border-rose-300" : "border-border"}
        `}
      />

      {(error || description) && (
        <p
          id={helpId}
          className={`mt-1 text-[11px] leading-6 ${
            error ? "text-rose-700" : "text-text-muted"
          }`}
        >
          {error || description}
        </p>
      )}
    </div>
  );
}