"use client";

import { cn } from "@/lib/utils";

const AsChild = ({ children: ch, ...rest }) => <span {...rest}>{ch}</span>;

export const Btn = ({
  asChild = false,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  className = "",
  children,
  ...props
}) => {
  const Comp = asChild ? AsChild : "button";

  const base =
    "inline-flex items-center justify-center rounded font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none";
  const variants = {
    primary:
      "bg-sd-primary text-white hover:bg-sd-primary-hover focus-visible:outline-sd-primary",
    secondary:
      "bg-sd-raised text-sd-text hover:bg-sd-raised-hover focus-visible:outline-sd-violet",
    ghost:
      "text-sd-muted hover:bg-sd-card focus-visible:outline-sd-border",
    danger:
      "bg-sd-danger text-sd-text hover:bg-sd-danger hover:bg-opacity-90 focus-visible:outline-sd-danger",
    outline:
      "border border-sd-border text-sd-text hover:bg-sd-card focus-visible:outline-sd-border",
  };
  const sizes = {
    sm: "h-8 px-2 text-xs",
    md: "h-10 px-3 text-sm",
    lg: "h-12 px-4 text-sm",
  };

  return (
    <Comp
      type="button"
      disabled={disabled || loading}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </Comp>
  );
};

export default Btn;
