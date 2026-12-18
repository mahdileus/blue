"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowLeft } from "react-icons/fi";

import Sms from "./Sms";
import { PasswordInput } from "./AuthInputs";
import { validateEmail, validatePhone } from "@/utils/auth-client";
import { authRequest, retrySeconds, toEnglishDigits } from "./authRequest";

import {
  inputClass,
  labelClass,
  primaryClass,
  outlineClass,
  inlineLinkClass,
  notify,
  useAuthAction,
  useCountdown,
  formatTime,
} from "./authUi";

export default function Login({
  showRegisterForm,
  showForgotPasswordForm,
  onBusyChange,
}) {
  const router = useRouter();

  const [isLoginWithOtp, setIsLoginWithOtp] = useState(false);
  const [password, setPassword] = useState("");
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [otpDelay, setOtpDelay] = useState(120);

  const { busy, run } = useAuthAction(onBusyChange);
  const cooldown = useCountdown();

  function loginWithPassword(event) {
    event.preventDefault();

    run(async (signal) => {
      const identity = toEnglishDigits(phoneOrEmail).trim();

      if (!identity) {
        return notify("لطفاً شماره موبایل یا ایمیل را وارد کنید.");
      }

      if (!validateEmail(identity) && !validatePhone(identity)) {
        return notify("ایمیل یا شماره موبایل معتبر نیست.");
      }

      if (!password) return notify("رمز عبور را وارد کنید.");

      const data = await authRequest(
        "/api/auth/signin",
        { phoneOrEmail: identity, password },
        { signal }
      );

      if (!data?.data?.role) {
        throw new Error(
          "اطلاعات حساب در پاسخ سرور کامل نیست؛ صفحه را تازه کنید."
        );
      }

      await notify("با موفقیت وارد شدید.", "success", "ورود به پنل");
      signal.throwIfAborted();

      router.replace(
        String(data.data.role).toUpperCase() === "ADMIN"
          ? "/p-admin"
          : "/p-user"
      );

      router.refresh();
    });
  }

  function handleLoginWithOtp() {
    if (cooldown.remaining) return;

    run(async (signal) => {
      const phone = toEnglishDigits(phoneOrEmail).trim();

      if (!validatePhone(phone)) {
        return notify("برای ورود با کد تأیید، شماره موبایل معتبر وارد کنید.");
      }

      let data;

      try {
        data = await authRequest(
          "/api/auth/sms/send/login",
          { phone },
          { signal }
        );
      } catch (error) {
        if (error.status === 429) {
          cooldown.start(error.retryAfter || 60);
        }

        throw error;
      }

      const delay = retrySeconds(data, 120);

      cooldown.start(delay);
      setOtpDelay(delay);
      setSentPhone(phone);

      await notify(data.message || "کد تأیید ارسال شد.", "success", "ادامه");
      signal.throwIfAborted();

      setIsLoginWithOtp(true);
    });
  }

  if (isLoginWithOtp) {
    return (
      <Sms
        hideOtpForm={() => setIsLoginWithOtp(false)}
        phone={sentPhone}
        mode="login"
        initialRetryAfter={otpDelay}
        onBusyChange={onBusyChange}
      />
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="mb-6">
        <h2 className="text-base font-bold text-text-dark">
          ورود به حساب
        </h2>

        <p className="mt-2 text-xs leading-7 text-text-muted">
          شماره موبایل یا ایمیل و رمز عبورتان را وارد کنید.
        </p>
      </div>

      <form
        noValidate
        onSubmit={loginWithPassword}
        aria-busy={busy}
        className="space-y-5"
      >
        <div>
          <label htmlFor="login-identity" className={labelClass}>
            شماره موبایل یا ایمیل
          </label>

          <input
            id="login-identity"
            type="text"
            autoComplete="username"
            placeholder="شماره موبایل یا ایمیل"
            value={phoneOrEmail}
            disabled={busy}
            onChange={(event) => setPhoneOrEmail(event.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <PasswordInput
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />

          <div className="mt-1 flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={showForgotPasswordForm}
              className={inlineLinkClass}
            >
              رمز عبور را فراموش کرده‌اید؟
            </button>
          </div>
        </div>

        <button type="submit" disabled={busy} className={primaryClass}>
          {busy ? "لطفاً صبر کنید…" : "ورود به حساب"}
          {!busy && <FiArrowLeft aria-hidden="true" className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] text-text-muted">یا</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={handleLoginWithOtp}
          disabled={busy || cooldown.remaining > 0}
          className={outlineClass}
        >
          {cooldown.remaining
            ? `ارسال مجدد بعد از ${formatTime(cooldown.remaining)}`
            : "ورود با کد یکبار مصرف"}
        </button>

        <div className="flex flex-wrap items-center justify-center gap-x-2 border-t border-border pt-4">
          <span className="text-xs text-text-muted">
            هنوز حساب ندارید؟
          </span>

          <button
            type="button"
            disabled={busy}
            onClick={showRegisterForm}
            className={inlineLinkClass}
          >
            ایجاد حساب کاربری
          </button>
        </div>
      </form>
    </div>
  );
}