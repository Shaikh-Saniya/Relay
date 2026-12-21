"use client";

import { cn } from "@/lib/utils";

export const Avatar = ({
  src,
  name = "",
  size = 40,
  className = "",
  style,
  ...props
}) => {
  const cls = cn(
    "sd-grad-avatar flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white",
    className
  );
  const mergedStyle = {
    width: size,
    height: size,
    fontSize: Math.round((size / 40) * 14),
    ...style,
  };

  return (
    <div {...props} style={mergedStyle} className={cls}>
      {src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
        />
      ) : (
        (name.charAt(0) || "U").toUpperCase()
      )}
    </div>
  );
};

export default Avatar;
