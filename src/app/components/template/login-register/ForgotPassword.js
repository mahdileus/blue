"use client";

import { useState } from "react";
import { FiArrowRight, FiCheck } from "react-icons/fi";

import { validatePhone } from "@/utils/auth-client";
import { authRequest, retrySeconds, toEnglishDigits } from "./authRequest";
import { OtpInput, PasswordInput } from "./AuthInputs";

import {
  inputClass,
  labelClass,
  primaryClass,
  textClass,
  notify,
  useAuthAction,
  useCountdown,
  formatTime,
} from "./authUi";

const emptyCode = () => ["", "", "", "", ""];

const steps = [
  { key: "phone", label: "شماره موبایل" },
  { key: "code", label: "تأیید شماره" },
  { key: "password", label: "رمز جدید" },
];

export default function ForgotPassword({ showLoginForm, onBusyChange }) {
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [code, setCode] = useState(emptyCode);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [needsNewCode, setNeedsNewCode] = useState(false);

  const { busy, run } = useAuthAction(onBusyChange);
  const resend = useCountdown();
  const expiry = useCountdown();

  const currentIndex =
    step === "done"
      ? steps.length
      : steps.findIndex((item) => item.key === step);

  function restart() {
    setStep("phone");
    setChallengeId("");
    setCode(emptyCode());
    setNewPassword("");
    setConfirmPassword("");
    setNeedsNewCode(false);
    expiry.start(0);
  }

  function sendCode() {
    if (resend.remaining) return;

    run(async (signal) => {
      const target =
        step === "code" ? sentPhone : toEnglishDigits(phone).trim();

      if (!validatePhone(target)) {
        throw new Error("شماره موبایل معتبر وارد کنید.");
      }

      let data;

      try {
        data = await authRequest(
          "/api/auth/forgot-password",
          { phone: target },
          { signal }
        );
      } catch (error) {
        if (error.status === 429) resend.start(error.retryAfter || 60);
        throw error;
      }

      if (!/^[a-f0-9]{64}$/.test(data?.data?.challengeId || "")) {
        throw new Error(
          "شناسه درخواست از سرور دریافت نشد؛ دوباره کد دریافت کنید."
        );
      }

      setChallengeId(data.data.challengeId);
      setSentPhone(target);
      setPhone(target);
      setCode(emptyCode());
      setNeedsNewCode(false);

      resend.start(retrySeconds(data, 60));
      expiry.start(Number(data.data.expiresIn) || 300);
      setStep("code");

      await notify(
        data.message ||
          "اگر حساب فعالی با این شماره وجود داشته باشد، کد بازیابی ارسال می‌شود.",
        "success",
        "ادامه"
      );
    });
  }

  function verifyCode() {
    if (needsNewCode || expiry.remaining <= 0) return;

    run(async (signal) => {
      const digits = code.join("");

      if (!/^\d{5}$/.test(digits)) {
        throw new Error("کد تأیید باید پنج‌رقمی باشد.");
      }

      if (!challengeId) {
        restart();
        throw new Error("ابتدا کد بازیابی دریافت کنید.");
      }

      let data;

      try {
        data = await authRequest(
          "/api/auth/forgot-password/verify",
          { phone: sentPhone, code: digits, challengeId },
          { signal }
        );
      } catch (error) {
        if (
          error.status === 410 ||
          error.status === 429 ||
          (error.status === 409 && !(error.data?.data?.attemptsLeft > 0))
        ) {
          setNeedsNewCode(true);
        }

        if (error.retryAfter) resend.start(error.retryAfter);

        throw error;
      }

      setCode(emptyCode());
      setNewPassword("");
      setConfirmPassword("");

      expiry.start(Number(data.data?.expiresIn) || 300);
      setStep("password");

      await notify(
        data.message || "کد تأیید شد؛ رمز جدید را وارد کنید.",
        "success",
        "ادامه"
      );
    });
  }

  function resetPassword() {
    if (expiry.remaining <= 0) return;

    run(async (signal) => {
      if (!newPassword || !confirmPassword) {
        throw new Error("رمز جدید و تکرار آن را وارد کنید.");
      }

      if (newPassword.length < 8) {
        throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
      }

      if (new TextEncoder().encode(newPassword).length > 72) {
        throw new Error("رمز بیش از حد طولانی است؛ رمز کوتاه‌تری انتخاب کنید.");
      }

      if (newPassword !== confirmPassword) {
        throw new Error("رمز عبور و تکرار آن یکسان نیستند.");
      }

      let data;

      try {
        data = await authRequest(
          "/api/auth/forgot-password/reset",
          { newPassword, confirmPassword },
          { signal }
        );
      } catch (error) {
        if ([401, 403, 409, 410].includes(error.status)) {
          restart();
        }

        throw error;
      }

      setNewPassword("");
      setConfirmPassword("");
      setChallengeId("");
      setStep("done");
      expiry.start(0);

      await notify(
        data.message || "رمز عبور تغییر کرد؛ با رمز جدید وارد شوید.",
        "success",
        "ورود به حساب"
      );

      signal.throwIfAborted();
      showLoginForm();
    });
  }

  function submit(event) {
    event.preventDefault();

    if (step === "phone") sendCode();
    else if (step === "code") verifyCode();
    else if (step === "password") resetPassword();
  }

  return (
    <div dir="rtl" className="w-full min-w-0">
      <h2 className="text-base font-bold text-text-dark">
        فراموشی رمز عبور
      </h2>

      <p className="mt-2 text-xs leading-7 text-text-muted">
        با تأیید شماره موبایل، رمز جدیدی برای حساب خود تعیین کنید.
      </p>

      <ol
        aria-label="مراحل بازیابی رمز"
        className="my-6 grid grid-cols-3 gap-2 border-b border-border pb-5"
      >
        {steps.map((item, index) => {
          const current = step === item.key;
          const complete = currentIndex > index;

          return (
            <li
              key={item.key}
              aria-current={current ? "step" : undefined}
              className="flex flex-col items-center gap-2 text-center"
            >
              <span
                className={`
                  grid h-7 w-7 place-items-center rounded-sm
                  border text-xs
                  ${
                    current
                      ? "border-action bg-action text-white"
                      : complete
                        ? "border-border bg-fourth text-action"
                        : "border-border bg-white text-text-muted"
                  }
                `}
              >
                {complete ? (
                  <FiCheck aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  (index + 1).toLocaleString("fa-IR")
                )}
              </span>

              <span
                className={`text-[10px] sm:text-[11px] ${
                  current ? "font-semibold text-action" : "text-text-muted"
                }`}
              >
                {item.label}
              </span>
            </li>
          );
        })}
      </ol>

      <form
        noValidate
        onSubmit={submit}
        aria-busy={busy}
        className="space-y-5"
      >
        {step === "phone" && (
          <>
            <div>
              <label htmlFor="recovery-phone" className={labelClass}>
                شماره موبایل حساب
              </label>

              <input
                id="recovery-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                placeholder="09xxxxxxxxx"
                value={phone}
                disabled={busy}
                onChange={(event) => setPhone(event.target.value)}
                className={inputClass}
              />

              <p className="mt-2 text-[11px] leading-6 text-text-muted">
                شماره‌ای را وارد کنید که با آن ثبت‌نام کرده‌اید.
              </p>
            </div>

            <button
              type="submit"
              disabled={busy || resend.remaining > 0}
              className={primaryClass}
            >
              {busy
                ? "در حال ارسال…"
                : resend.remaining
                  ? `دریافت کد بعد از ${formatTime(resend.remaining)}`
                  : "دریافت کد بازیابی"}
            </button>
          </>
        )}

        {step === "code" && (
          <>
            <div className="text-center">
              <p className="text-xs leading-7 text-text-muted">
                کد پنج‌رقمی پیامک را وارد کنید.
              </p>

              <p
                dir="ltr"
                className="mt-2 text-base font-semibold tabular-nums text-text-dark"
              >
                {sentPhone}
              </p>
            </div>

            <OtpInput
              value={code}
              onChange={setCode}
              disabled={busy || needsNewCode || expiry.remaining <= 0}
            />

            <p
              className={`text-center text-xs leading-6 ${
                needsNewCode || expiry.remaining <= 0
                  ? "text-rose-700"
                  : "text-text-muted"
              }`}
            >
              {needsNewCode
                ? "برای ادامه کد جدید دریافت کنید."
                : expiry.remaining
                  ? `اعتبار کد: ${formatTime(expiry.remaining)}`
                  : "اعتبار کد تمام شده است؛ کد جدید دریافت کنید."}
            </p>

            <button
              type="submit"
              disabled={busy || needsNewCode || expiry.remaining <= 0}
              className={primaryClass}
            >
              {busy ? "در حال بررسی…" : "تأیید کد"}
            </button>

            <div>
              <button
                type="button"
                disabled={busy || resend.remaining > 0}
                onClick={sendCode}
                className={textClass}
              >
                {resend.remaining
                  ? `ارسال مجدد بعد از ${formatTime(resend.remaining)}`
                  : "دریافت دوباره کد"}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={restart}
                className={textClass}
              >
                ویرایش شماره موبایل
              </button>
            </div>
          </>
        )}

        {step === "password" && (
          <>
            <p className="text-xs leading-7 text-text-muted">
              رمز جدید را با حداقل ۸ کاراکتر وارد کنید.
            </p>

            <PasswordInput
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              label="رمز عبور جدید"
              autoComplete="new-password"
              disabled={busy || expiry.remaining <= 0}
            />

            <PasswordInput
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              label="تکرار رمز عبور جدید"
              autoComplete="new-password"
              disabled={busy || expiry.remaining <= 0}
            />

            <p
              className={`text-center text-xs leading-7 ${
                expiry.remaining ? "text-text-muted" : "text-rose-700"
              }`}
            >
              {expiry.remaining
                ? `مهلت ثبت رمز: ${formatTime(expiry.remaining)}`
                : "مهلت تغییر رمز تمام شده است؛ دوباره کد دریافت کنید."}
            </p>

            <button
              type="submit"
              disabled={busy || expiry.remaining <= 0}
              className={primaryClass}
            >
              {busy ? "در حال ثبت…" : "ثبت رمز جدید"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={restart}
              className={textClass}
            >
              شروع دوباره بازیابی
            </button>
          </>
        )}

        {step === "done" && (
          <p role="status" className="text-center text-sm leading-7 text-emerald-700">
            رمز جدید ثبت شد. اکنون وارد حساب شوید.
          </p>
        )}

        <div className="border-t border-border pt-3">
          <button
            type="button"
            disabled={busy}
            onClick={showLoginForm}
            className={textClass}
          >
            <FiArrowRight aria-hidden="true" className="h-4 w-4" />
            بازگشت به ورود
          </button>
        </div>
      </form>
    </div>
  );
}