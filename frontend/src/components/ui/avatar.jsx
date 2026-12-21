"use client";

import { cn } from "@/lib/utils";

export const Avatar = ({
  src,
  name = "",
  size = 40,
  className = "",
  ...props
}) => {
  const cls = cn(
    "flex shrink-0 items-center justify-center overflow-hidden rounded-full text-white font-semibold",
    className
  );
  const style = {
    width: size,
    height: size,
    fontSize: Math.round((size / 40) * 13),
  };

  return (
    <div {...props} style={style} className={cls}>
      {src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          aria-hidden="true"
        />
      ) : (
        (name.charAt(0) || "U").toUpperCase()
      )}
    </div>
  );
};

export default Avatar;
