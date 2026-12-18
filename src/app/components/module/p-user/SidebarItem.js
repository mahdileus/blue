"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SidebarItem({
  icon,
  label,
  href,
  onClick,
  onNavigate,
  className = "",
  exact = true,
  variant = "default",
  disabled = false,
  badge,
  activePaths = [],
}) {
  const pathname = usePathname();

  const isActive =
    !disabled &&
    Boolean(
      activePaths.includes(pathname) ||
      (
        href &&
        href !== "#" &&
        (
          pathname === href ||
          (!exact && pathname?.startsWith(`${href}/`))
        )
      )
    );

  const isDanger = variant === "danger";

  const baseClass = `
    flex min-h-11 w-full items-center gap-3
    rounded-md border px-3 py-2.5 text-right
    text-sm transition-colors
    focus-visible:outline-2
    focus-visible:outline-offset-2
    focus-visible:outline-action
  `;

  const stateClass = disabled
    ? "cursor-not-allowed border-transparent text-text-muted opacity-60"
    : isDanger
      ? "border-transparent text-rose-700 hover:border-rose-100 hover:bg-rose-50"
      : isActive
        ? "border-primary/30 bg-fourth font-semibold text-action"
        : "border-transparent text-text-muted hover:bg-light-gray hover:text-text-dark";

  const content = (
    <>
      <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center">
        {icon}
      </span>

      <span className="min-w-0 flex-1 truncate">
        {label}
      </span>

      {badge && (
        <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] font-normal">
          {badge}
        </span>
      )}

      {isActive && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-action"
        />
      )}
    </>
  );

  if (disabled) {
    return (
      <button
        type="button"
        disabled
        className={`${baseClass} ${stateClass} ${className}`}
      >
        {content}
      </button>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} ${stateClass} ${className}`}
      >
        {content}
      </button>
    );
  }

  if (!href) return null;

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={`${baseClass} ${stateClass} ${className}`}
    >
      {content}
    </Link>
  );
}