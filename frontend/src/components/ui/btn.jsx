"use client";

import { cloneElement, isValidElement } from "react";
import { cn } from "@/lib/utils";

export const Btn = ({
  asChild = false,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  className = "",
  children,
  type = "button",
  ...props
}) => {
  const base =
    "inline-flex items-center justify-center gap-1.5 font-semibold transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed min-h-[44px] min-w-[44px]";

  const variants = {
    primary: "sd-grad-primary text-[var(--on-accent)] shadow-[0_6px_18px_rgba(255,138,122,0.28)] hover:brightness-110",
    secondary: "bg-sd-raised text-sd-text hover:bg-sd-raised-hover",
    violet: "sd-grad-violet text-white shadow-[0_6px_18px_rgba(107,81,168,0.22)] hover:brightness-110",
    ghost: "text-sd-muted hover:bg-sd-card hover:text-sd-text",
    danger:
      "sd-grad-danger text-white hover:brightness-110",
    outline:
      "border border-sd-border bg-transparent text-sd-text hover:bg-sd-card hover:border-sd-violet",
    chip:
      "rounded-[10px] text-sd-muted hover:bg-sd-card hover:text-sd-text",
  };

  const sizes = {
    xs: "h-7 px-2.5 text-[11px] rounded-[10px]",
    sm: "h-9 px-3.5 text-[12px] rounded-[11px]",
    md: "h-10 px-4 text-sm rounded-[11px]",
    lg: "h-12 px-5 text-sm rounded-[13px]",
  };

  const classes = cn(base, variants[variant], sizes[size], className);
  const isDisabled = disabled || loading;

  if (asChild && isValidElement(children)) {
    return cloneElement(children, {
      ...props,
      disabled: children.props.disabled || isDisabled,
      className: cn(children.props.className, classes),
    });
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={classes}
      {...props}
    >
      {children}
    </button>
  );
};

export default Btn;
