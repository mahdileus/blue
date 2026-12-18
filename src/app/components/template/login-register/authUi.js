"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import swal from "sweetalert";

export const inputClass = `
  min-h-12 w-full rounded-sm
  border border-border bg-white px-3.5 py-3
  text-sm text-text-dark
  placeholder:text-text-muted/60
  outline-none transition-colors duration-200
  focus:border-action focus:ring-2 focus:ring-action/10
  disabled:cursor-not-allowed
  disabled:bg-light-gray disabled:opacity-60
`;

export const labelClass =
  "mb-2 block text-xs font-medium text-text-dark";

export const primaryClass = `
  inline-flex min-h-12 w-full items-center justify-center gap-2
  rounded-full bg-action px-4 py-3
  text-sm font-semibold text-white
  transition-colors hover:bg-text-dark
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-60
`;

export const outlineClass = `
  inline-flex min-h-12 w-full items-center justify-center gap-2
  rounded-sm border border-border bg-white px-4 py-3
  text-sm font-medium text-text-dark
  transition-colors hover:border-action hover:bg-fourth hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-60
`;

export const textClass = `
  inline-flex min-h-11 w-full items-center justify-center gap-2
  rounded-sm px-2 py-2 text-xs text-text-muted
  transition-colors hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-60
`;

export const inlineLinkClass = `
  inline-flex min-h-9 items-center rounded-sm
  text-xs font-medium text-action transition-colors
  hover:text-text-dark
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-60
`;

export function notify(message, icon = "error", button = "متوجه شدم") {
  return swal({
    title: icon === "success" ? "موفق" : "توجه",
    text: message,
    icon,
    buttons: button,
  });
}

export function useAuthAction(onBusyChange) {
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const active = useRef(false);
  const controller = useRef(null);

  useEffect(() => {
    active.current = true;

    return () => {
      active.current = false;
      controller.current?.abort();
    };
  }, []);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  useEffect(() => {
    return () => onBusyChange?.(false);
  }, [onBusyChange]);

  async function run(task) {
    if (locked.current || !active.current) return;

    locked.current = true;
    setBusy(true);

    const requestController = new AbortController();
    controller.current = requestController;

    try {
      await task(requestController.signal);
    } catch (error) {
      if (
        active.current &&
        !requestController.signal.aborted &&
        error?.name !== "AbortError"
      ) {
        await notify(error?.message || "انجام درخواست ممکن نشد.");
      }
    } finally {
      locked.current = false;

      if (controller.current === requestController) {
        controller.current = null;
      }

      if (active.current) setBusy(false);
    }
  }

  return { busy, run };
}

export function useCountdown() {
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);

  const start = useCallback((seconds) => {
    const number = Number(seconds);
    const duration = Number.isFinite(number) ? Math.max(0, number) : 0;

    setDeadline(duration ? Date.now() + duration * 1000 : 0);
    setRemaining(Math.ceil(duration));
  }, []);

  useEffect(() => {
    if (!deadline) {
      setRemaining(0);
      return;
    }

    let timer;

    const tick = () => {
      const next = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );

      setRemaining(next);

      if (next === 0 && timer) clearInterval(timer);
    };

    tick();
    timer = setInterval(tick, 1000);

    return () => clearInterval(timer);
  }, [deadline]);

  return { remaining, start };
}

export function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}