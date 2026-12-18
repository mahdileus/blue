"use client";

import { useReducer, useState } from "react";
import { useRouter } from "next/navigation";

import userReducer from "@/app/reducers/userReducers";
import {
  setField,
  showPassword,
  showOtp,
  hideOtp,
} from "@/app/actions/userActions";

import {
  validateEmail,
  validatePassword,
  validatePhone,
} from "@/utils/auth-client";

import Sms from "./Sms";
import { PasswordInput } from "./AuthInputs";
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

const initialState = {
  name: "",
  phone: "",
  email: "",
  password: "",
  isRegisterWithPass: false,
  isRegisterWithOtp: false,
};

export default function Register({ showLoginForm, onBusyChange }) {
  const router = useRouter();
  const [state, dispatch] = useReducer(userReducer, initialState);

  const {
    name,
    phone,
    email,
    password,
    isRegisterWithOtp,
    isRegisterWithPass,
  } = state;

  const [otpDelay, setOtpDelay] = useState(120);
  const [sentPhone, setSentPhone] = useState("");

  const { busy, run } = useAuthAction(onBusyChange);
  const cooldown = useCountdown();

  function values() {
    const data = {
      name: name.trim(),
      phone: toEnglishDigits(phone).trim(),
      email: email.trim(),
      password,
    };

    if (!data.name) throw new Error("نام و نام خانوادگی را وارد کنید.");

    if (!validatePhone(data.phone)) {
      throw new Error("شماره موبایل معتبر نیست.");
    }

    if (data.email && !validateEmail(data.email)) {
      throw new Error("ایمیل معتبر نیست.");
    }

    return data;
  }

  function signUp() {
    run(async (signal) => {
      const payload = values();

      if (!validatePassword(password)) {
        throw new Error(
          "رمز عبور با شرایط ثبت‌نام سازگار نیست؛ رمز قوی‌تری وارد کنید."
        );
      }

      const data = await authRequest(
        "/api/auth/signup",
        payload,
        { signal }
      );

      await notify(
        data.message || "ثبت‌نام با موفقیت انجام شد.",
        "success",
        "ورود به پنل کاربری"
      );

      signal.throwIfAborted();

      router.replace("/p-user");
      router.refresh();
    });
  }

  function sendOtp() {
    if (cooldown.remaining) return;

    run(async (signal) => {
      const payload = values();
      let data;

      try {
        data = await authRequest(
          "/api/auth/sms/send",
          { phone: payload.phone },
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
      setSentPhone(payload.phone);

      await notify(data.message || "کد تأیید ارسال شد.", "success", "ادامه");
      signal.throwIfAborted();

      dispatch(showOtp());
    });
  }

  if (isRegisterWithOtp) {
    return (
      <Sms
        hideOtpForm={() => dispatch(hideOtp())}
        phone={sentPhone}
        name={name.trim()}
        email={email.trim()}
        mode="register"
        initialRetryAfter={otpDelay}
        onBusyChange={onBusyChange}
      />
    );
  }

  return (
    <div className="w-full min-w-0">
      <div className="mb-6">
        <h2 className="text-base font-bold text-text-dark">
          ایجاد حساب کاربری
        </h2>

        <p className="mt-2 text-xs leading-7 text-text-muted">
          اطلاعات خود را برای ثبت‌نام در دیجی باربر وارد کنید.
        </p>
      </div>

      <form
        noValidate
        aria-busy={busy}
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();

          if (isRegisterWithPass) signUp();
          else sendOtp();
        }}
      >
        <div>
          <label htmlFor="register-name" className={labelClass}>
            نام و نام خانوادگی
          </label>

          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="نام و نام خانوادگی"
            value={name}
            disabled={busy}
            onChange={(event) =>
              dispatch(setField("name", event.target.value))
            }
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="register-phone" className={labelClass}>
            شماره موبایل
          </label>

          <input
            id="register-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="09xxxxxxxxx"
            value={phone}
            disabled={busy}
            onChange={(event) =>
              dispatch(setField("phone", event.target.value))
            }
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="register-email" className={labelClass}>
            ایمیل
            <span className="mr-1 font-normal text-text-muted">
              (اختیاری)
            </span>
          </label>

          <input
            id="register-email"
            type="email"
            autoComplete="email"
            dir="ltr"
            placeholder="name@example.com"
            value={email}
            disabled={busy}
            onChange={(event) =>
              dispatch(setField("email", event.target.value))
            }
            className={inputClass}
          />
        </div>

        {isRegisterWithPass && (
          <PasswordInput
            value={password}
            onChange={(event) =>
              dispatch(setField("password", event.target.value))
            }
            autoComplete="new-password"
            disabled={busy}
          />
        )}

        <button
          type="submit"
          disabled={busy || (!isRegisterWithPass && cooldown.remaining > 0)}
          className={primaryClass}
        >
          {busy
            ? "لطفاً صبر کنید…"
            : isRegisterWithPass
              ? "ایجاد حساب با رمز عبور"
              : cooldown.remaining
                ? `دریافت کد بعد از ${formatTime(cooldown.remaining)}`
                : "دریافت کد و ادامه ثبت‌نام"}
        </button>

        <button
          type="button"
          disabled={busy || (isRegisterWithPass && cooldown.remaining > 0)}
          onClick={() => {
            if (isRegisterWithPass) sendOtp();
            else dispatch(showPassword());
          }}
          className={outlineClass}
        >
          {isRegisterWithPass
            ? cooldown.remaining
              ? `دریافت کد بعد از ${formatTime(cooldown.remaining)}`
              : "ثبت‌نام با کد تأیید"
            : "ثبت‌نام با رمز عبور"}
        </button>

        <div className="flex flex-wrap items-center justify-center gap-x-2 border-t border-border pt-4">
          <span className="text-xs text-text-muted">
            قبلاً ثبت‌نام کرده‌اید؟
          </span>

          <button
            type="button"
            disabled={busy}
            onClick={showLoginForm}
            className={inlineLinkClass}
          >
            ورود به حساب
          </button>
        </div>
      </form>
    </div>
  );
}