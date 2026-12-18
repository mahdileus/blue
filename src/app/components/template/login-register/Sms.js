"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowRight, FiMessageSquare } from "react-icons/fi";

import { authRequest, retrySeconds, toEnglishDigits } from "./authRequest";
import { OtpInput } from "./AuthInputs";

import {
  primaryClass,
  textClass,
  notify,
  useAuthAction,
  useCountdown,
  formatTime,
} from "./authUi";

const emptyCode = () => ["", "", "", "", ""];

export default function Sms({
  hideOtpForm,
  phone,
  name = "",
  email = "",
  mode = "register",
  initialRetryAfter = 120,
  onBusyChange,
}) {
  const router = useRouter();

  const [codeArray, setCodeArray] = useState(emptyCode);
  const [resendCount, setResendCount] = useState(0);

  const { busy, run } = useAuthAction(onBusyChange);
  const { remaining, start } = useCountdown();

  const normalizedPhone = toEnglishDigits(phone).trim();

  useEffect(() => {
    start(initialRetryAfter);
  }, [initialRetryAfter, normalizedPhone, start]);

  function validate() {
    if (!["register", "login"].includes(mode)) {
      throw new Error("نوع درخواست معتبر نیست.");
    }

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      throw new Error("شماره موبایل معتبر نیست.");
    }
  }

  function handleResendCode() {
    if (remaining) return;

    run(async (signal) => {
      validate();

      let data;

      try {
        data = await authRequest(
          "/api/auth/sms/resend",
          { phone: normalizedPhone, mode },
          { signal }
        );
      } catch (error) {
        if (error.status === 429) start(error.retryAfter || 60);
        throw error;
      }

      const count = resendCount + 1;

      setResendCount(count);
      start(retrySeconds(data, 120 + count * 60));
      setCodeArray(emptyCode());

      await notify(data.message || "کد جدید ارسال شد.", "success", "تأیید");
    });
  }

  function verifyCode(event) {
    event.preventDefault();

    run(async (signal) => {
      validate();

      const code = codeArray.join("");

      if (!/^\d{5}$/.test(code)) {
        throw new Error("کد تأیید باید یک عدد پنج‌رقمی باشد.");
      }

      if (mode === "register" && !name.trim()) {
        throw new Error("نام کاربر وارد نشده است؛ به مرحله قبل برگردید.");
      }

      const payload = {
        phone: normalizedPhone,
        code,
        ...(mode === "register"
          ? { name: name.trim(), email: email.trim() }
          : {}),
      };

      let data;

      try {
        data = await authRequest(
          mode === "login"
            ? "/api/auth/sms/verify/login"
            : "/api/auth/sms/verify",
          payload,
          { signal }
        );
      } catch (error) {
        if (error.status === 429 && error.retryAfter) {
          start(error.retryAfter);
        }

        throw error;
      }

      if (!data?.data?.role) {
        throw new Error(
          "اطلاعات حساب در پاسخ سرور کامل نیست؛ صفحه را تازه کنید."
        );
      }

      await notify(
        mode === "login"
          ? "ورود با موفقیت انجام شد."
          : "ثبت‌نام شما با موفقیت انجام شد.",
        "success",
        "ورود به پنل کاربری"
      );

      signal.throwIfAborted();

      router.replace(
        String(data.data.role).toUpperCase() === "ADMIN"
          ? "/p-admin"
          : "/p-user"
      );

      router.refresh();
    });
  }

  return (
    <div className="w-full min-w-0">
      <header className="mb-7 text-center">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-sm bg-fourth text-action">
          <FiMessageSquare aria-hidden="true" className="h-5 w-5" />
        </span>

        <h2 className="mt-4 text-base font-bold text-text-dark">
          تأیید شماره موبایل
        </h2>

        <p className="mt-2 text-xs leading-7 text-text-muted">
          کد پنج‌رقمی ارسال‌شده به شماره زیر را وارد کنید.
        </p>

        <p dir="ltr" className="mt-2 text-base font-semibold tabular-nums text-text-dark">
          {normalizedPhone}
        </p>
      </header>

      <form
        noValidate
        onSubmit={verifyCode}
        aria-busy={busy}
        className="space-y-5"
      >
        <OtpInput
          value={codeArray}
          onChange={setCodeArray}
          disabled={busy}
        />

        <button type="submit" disabled={busy} className={primaryClass}>
          {busy ? "در حال بررسی…" : "تأیید و ادامه"}
        </button>

        <button
          type="button"
          onClick={handleResendCode}
          disabled={busy || remaining > 0}
          className={textClass}
        >
          {remaining
            ? `ارسال مجدد کد بعد از ${formatTime(remaining)}`
            : "دریافت دوباره کد تأیید"}
        </button>

        <div className="border-t border-border pt-3">
          <button
            type="button"
            disabled={busy}
            onClick={hideOtpForm}
            className={textClass}
          >
            <FiArrowRight aria-hidden="true" className="h-4 w-4" />
            بازگشت و ویرایش اطلاعات
          </button>
        </div>
      </form>
    </div>
  );
}