"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

import { authTypes } from "@/utils/constants";

import Login from "@/app/components/template/login-register/Login";
import Register from "@/app/components/template/login-register/Register";
import ForgotPassword from "@/app/components/template/login-register/ForgotPassword";

const FORGOT_PASSWORD = "forgot-password";

function getAuthTypeFromHash() {
  if (typeof window === "undefined") {
    return authTypes.LOGIN;
  }

  switch (window.location.hash) {
    case "#register":
      return authTypes.REGISTER;

    case "#forgot-password":
      return FORGOT_PASSWORD;

    default:
      return authTypes.LOGIN;
  }
}

export default function LoginRegister() {
  const [authType, setAuthType] = useState(authTypes.LOGIN);
  const [busy, setBusy] = useState(false);

  const isLogin = authType === authTypes.LOGIN;
  const isRegister = authType === authTypes.REGISTER;
  const isForgotPassword = authType === FORGOT_PASSWORD;

  useEffect(() => {
    function syncAuthTypeWithUrl() {
      setAuthType(getAuthTypeFromHash());
    }

    syncAuthTypeWithUrl();

    window.addEventListener("hashchange", syncAuthTypeWithUrl);
    window.addEventListener("popstate", syncAuthTypeWithUrl);

    return () => {
      window.removeEventListener("hashchange", syncAuthTypeWithUrl);
      window.removeEventListener("popstate", syncAuthTypeWithUrl);
    };
  }, []);

  function updateUrlHash(type) {
    const nextHash =
      type === authTypes.REGISTER
        ? "#register"
        : type === FORGOT_PASSWORD
          ? "#forgot-password"
          : "#login";

    if (window.location.hash !== nextHash) {
      window.history.replaceState(
        window.history.state,
        "",
        nextHash
      );
    }

    setAuthType(type);
  }

  function showRegisterForm() {
    updateUrlHash(authTypes.REGISTER);
  }

  function showLoginForm() {
    updateUrlHash(authTypes.LOGIN);
  }

  function showForgotPasswordForm() {
    updateUrlHash(FORGOT_PASSWORD);
  }

  return (
    <main
      dir="rtl"
      className="
        flex min-h-svh flex-col
        bg-light-gray font-yekan-bakh text-text
      "
    >
      {/* هدر ساده */}
      <header className="border-b border-border bg-white">
        <div
          className="
            mx-auto flex min-h-20 w-full max-w-6xl
            items-center justify-between gap-4
            px-4 py-3 sm:px-6
          "
        >
          <Link
            href="/"
            aria-label="صفحه اصلی دیجی باربر"
            className="
              inline-flex shrink-0 rounded-sm
              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-action
            "
          >
            <img
              src="/pic/header/logo.png"
              alt="دیجی باربر"
              className="h-12 w-28 object-contain sm:w-32"
            />
          </Link>

          <Link
            href="/"
            className="
              inline-flex min-h-11 items-center gap-2
              rounded-sm px-2
              text-xs text-text-muted
              transition-colors hover:text-action
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-action
            "
          >
            <FiArrowRight
              aria-hidden="true"
              className="h-4 w-4"
            />
            بازگشت به فروشگاه
          </Link>
        </div>
      </header>

      {/* فرم حساب کاربری */}
      <div
        className="
          flex flex-1 items-center justify-center
          px-4 py-10 sm:py-14
        "
      >
        <div className="w-full max-w-[440px]">
          <div className="mb-6 text-center">
            <p className="mb-2 text-xs font-medium text-action">
              دیجی باربر
            </p>

            <h1 className="text-xl font-bold text-text-dark">
              {isForgotPassword
                ? "بازیابی حساب کاربری"
                : "به فروشگاه ما خوش آمدید"}
            </h1>

            <p className="mt-2 text-xs leading-7 text-text-muted">
              {isForgotPassword
                ? "دسترسی به حساب خود را دوباره برقرار کنید."
                : isLogin
                  ? "برای خرید و پیگیری سفارش‌ها وارد حساب خود شوید."
                  : "با ایجاد حساب، خریدهای خود را آسان‌تر مدیریت کنید."}
            </p>
          </div>

          <section
            id="auth-card"
            aria-label="ورود، ثبت‌نام و بازیابی حساب"
            className="rounded-md border border-border bg-white"
          >
            {!isForgotPassword && (
              <div
                id="auth-switcher"
                className="border-b border-border px-5 sm:px-7"
              >
                <div className="grid grid-cols-2">
                  <button
                    id="login-tab"
                    type="button"
                    disabled={busy}
                    onClick={showLoginForm}
                    aria-pressed={isLogin}
                    className={`
                      -mb-px min-h-14
                      border-b-2 px-3 py-4
                      text-sm font-semibold
                      transition-colors duration-200
                      focus-visible:outline-2
                      focus-visible:outline-offset-[-2px]
                      focus-visible:outline-action
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                      ${
                        isLogin
                          ? "border-action text-action"
                          : "border-transparent text-text-muted hover:text-action"
                      }
                    `}
                  >
                    ورود
                  </button>

                  <button
                    id="register-tab"
                    type="button"
                    disabled={busy}
                    onClick={showRegisterForm}
                    aria-pressed={isRegister}
                    className={`
                      -mb-px min-h-14
                      border-b-2 px-3 py-4
                      text-sm font-semibold
                      transition-colors duration-200
                      focus-visible:outline-2
                      focus-visible:outline-offset-[-2px]
                      focus-visible:outline-action
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                      ${
                        isRegister
                          ? "border-action text-action"
                          : "border-transparent text-text-muted hover:text-action"
                      }
                    `}
                  >
                    ثبت‌نام
                  </button>
                </div>
              </div>
            )}

            <div className="p-5 sm:p-7">
              {isForgotPassword ? (
                <div id="forgot-password-form">
                  <ForgotPassword
                    showLoginForm={showLoginForm}
                    onBusyChange={setBusy}
                  />
                </div>
              ) : isLogin ? (
                <div id="login-form">
                  <Login
                    showRegisterForm={showRegisterForm}
                    showForgotPasswordForm={showForgotPasswordForm}
                    onBusyChange={setBusy}
                  />
                </div>
              ) : (
                <div id="register-form">
                  <Register
                    showLoginForm={showLoginForm}
                    onBusyChange={setBusy}
                  />
                </div>
              )}
            </div>
          </section>

          <p className="mx-auto mt-5 max-w-sm text-center text-[11px] leading-7 text-text-muted">
            با ورود یا ثبت‌نام، قوانین و شرایط استفاده از دیجی باربر
            را می‌پذیرید.
          </p>
        </div>
      </div>
    </main>
  );
}