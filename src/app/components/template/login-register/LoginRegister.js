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
  if (typeof window === "undefined") return authTypes.LOGIN;

  if (window.location.hash === "#register") {
    return authTypes.REGISTER;
  }

  if (window.location.hash === "#forgot-password") {
    return FORGOT_PASSWORD;
  }

  return authTypes.LOGIN;
}

export default function LoginRegister() {
  const [authType, setAuthType] = useState(authTypes.LOGIN);
  const [busy, setBusy] = useState(false);

  const isLogin = authType === authTypes.LOGIN;
  const isRegister = authType === authTypes.REGISTER;
  const isForgot = authType === FORGOT_PASSWORD;

  useEffect(() => {
    const sync = () => setAuthType(getAuthTypeFromHash());

    sync();

    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);

    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  function changeForm(type) {
    const hash =
      type === authTypes.REGISTER
        ? "#register"
        : type === FORGOT_PASSWORD
          ? "#forgot-password"
          : "#login";

    if (window.location.hash !== hash) {
      window.history.replaceState(window.history.state, "", hash);
    }

    setAuthType(type);
  }

  const showLoginForm = () => changeForm(authTypes.LOGIN);
  const showRegisterForm = () => changeForm(authTypes.REGISTER);
  const showForgotPasswordForm = () => changeForm(FORGOT_PASSWORD);

  return (
    <main
      dir="rtl"
      className="
        flex min-h-svh flex-col
        bg-light-gray font-yekan-bakh text-text
      "
    >
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            aria-label="صفحه اصلی دیجی باربر"
            className="
              shrink-0 rounded-sm
              focus-visible:outline-2
              focus-visible:outline-offset-4
              focus-visible:outline-action
            "
          >
            <img
              src="/bluenial/Group.png"
              alt="دیجی باربر"
              className="h-11 w-28 object-contain"
            />
          </Link>

          <Link
            href="/"
            className="
              inline-flex min-h-11 items-center gap-2
              rounded-sm px-2 text-xs text-text-muted
              transition-colors hover:text-action
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-action
            "
          >
            <FiArrowRight aria-hidden="true" className="h-4 w-4" />
            بازگشت به فروشگاه
          </Link>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold text-text-dark">
              {isForgot ? "بازیابی حساب کاربری" : "حساب کاربری دیجی باربر"}
            </h1>

            <p className="mt-2 text-xs leading-7 text-text-muted">
              {isForgot
                ? "دسترسی به حساب خود را دوباره برقرار کنید."
                : "برای خرید و پیگیری سفارش‌ها، وارد حساب خود شوید."}
            </p>
          </div>

          <section
            id="auth-card"
            aria-label="فرم حساب کاربری"
            className="rounded-[26px] border border-border bg-white shadow-[0_16px_50px_-25px_#003cff40]"
          >
            {!isForgot && (
              <div className="grid grid-cols-2 border-b border-border px-5 sm:px-7">
                {[
                  {
                    label: "ورود",
                    active: isLogin,
                    onClick: showLoginForm,
                  },
                  {
                    label: "ثبت‌نام",
                    active: isRegister,
                    onClick: showRegisterForm,
                  },
                ].map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    disabled={busy}
                    aria-pressed={tab.active}
                    onClick={tab.onClick}
                    className={`
                      -mb-px min-h-14 border-b-2 px-3 py-4
                      text-sm font-semibold transition-colors
                      focus-visible:outline-2
                      focus-visible:outline-offset-[-2px]
                      focus-visible:outline-action
                      disabled:cursor-not-allowed disabled:opacity-50
                      ${
                        tab.active
                          ? "border-action text-action"
                          : "border-transparent text-text-muted hover:text-action"
                      }
                    `}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            <div className="p-5 sm:p-7">
              {isForgot ? (
                <ForgotPassword
                  showLoginForm={showLoginForm}
                  onBusyChange={setBusy}
                />
              ) : isLogin ? (
                <Login
                  showRegisterForm={showRegisterForm}
                  showForgotPasswordForm={showForgotPasswordForm}
                  onBusyChange={setBusy}
                />
              ) : (
                <Register
                  showLoginForm={showLoginForm}
                  onBusyChange={setBusy}
                />
              )}
            </div>
          </section>

          <p className="mt-5 text-center text-[11px] leading-7 text-text-muted">
            فروشگاه محصولات آرایشی، بهداشتی و مراقبت شخصی دیجی باربر
          </p>
        </div>
      </div>
    </main>
  );
}