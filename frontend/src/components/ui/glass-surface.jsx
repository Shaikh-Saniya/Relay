"use client";

import { cn } from "@/lib/utils";

export const GlassSurface = ({
  variant = "regular",
  className = "",
  children,
  ...props
}) => {
  const glassClasses = cn(
    "relative select-none",
    variant === "clear"
      ? "sd-glass-clear"
      : "sd-glass",
    className
  );

  return (
    <div {...props} className={glassClasses}>
      {children}
    </div>
  );
};

export default GlassSurface;
