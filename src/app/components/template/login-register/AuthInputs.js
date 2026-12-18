"use client";

import { useId, useRef, useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

import { toEnglishDigits } from "./authRequest";
import { inputClass, labelClass } from "./authUi";

export function PasswordInput({
  value,
  onChange,
  label = "رمز عبور",
  autoComplete = "current-password",
  disabled = false,
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          disabled={disabled}
          placeholder={label}
          className={`${inputClass} pl-12`}
        />

        <button
          type="button"
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
          aria-pressed={visible}
          className="
            absolute bottom-0 left-1 top-0
            grid w-11 place-items-center rounded-sm
            text-text-muted transition-colors hover:text-action
            focus-visible:outline-2 focus-visible:outline-action
            disabled:cursor-not-allowed disabled:opacity-50
          "
        >
          {visible ? (
            <FiEyeOff aria-hidden="true" className="h-[18px] w-[18px]" />
          ) : (
            <FiEye aria-hidden="true" className="h-[18px] w-[18px]" />
          )}
        </button>
      </div>
    </div>
  );
}

export function OtpInput({ value, onChange, disabled = false }) {
  const refs = useRef([]);
  const length = value.length;

  function fill(text, index) {
    const digits = toEnglishDigits(text).replace(/\D/g, "");

    if (!digits || !length) return;

    const next = [...value];
    const start = digits.length >= length ? 0 : index;
    const inserted = digits.slice(0, length - start);

    inserted.split("").forEach((digit, offset) => {
      next[start + offset] = digit;
    });

    onChange(next);
    refs.current[Math.min(start + inserted.length, length - 1)]?.focus();
  }

  return (
    <div
      dir="ltr"
      role="group"
      aria-label="کد تأیید پنج‌رقمی"
      className="flex justify-center gap-2 sm:gap-3"
    >
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={length}
          value={digit}
          disabled={disabled}
          aria-label={`رقم ${index + 1} کد تأیید`}
          onChange={(event) => {
            if (!event.target.value) {
              const next = [...value];
              next[index] = "";
              onChange(next);
            } else {
              fill(event.target.value, index);
            }
          }}
          onFocus={(event) => event.target.select()}
          onPaste={(event) => {
            event.preventDefault();
            fill(event.clipboardData.getData("text"), index);
          }}
          onKeyDown={(event) => {
            if (
              (event.key === "Backspace" && !digit && index > 0) ||
              (event.key === "ArrowLeft" && index > 0)
            ) {
              event.preventDefault();
              refs.current[index - 1]?.focus();
            }

            if (event.key === "ArrowRight" && index < length - 1) {
              event.preventDefault();
              refs.current[index + 1]?.focus();
            }
          }}
          className="
            h-12 w-full min-w-0 max-w-12 rounded-sm
            border border-border bg-white
            text-center text-xl font-semibold tabular-nums text-text-dark
            outline-none transition-colors
            focus:border-action focus:ring-2 focus:ring-action/10
            disabled:cursor-not-allowed disabled:bg-light-gray
            disabled:opacity-60
          "
        />
      ))}
    </div>
  );
}