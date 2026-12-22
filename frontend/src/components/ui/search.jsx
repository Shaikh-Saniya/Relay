"use client";

import { cn } from "@/lib/utils";
import { Icon } from "./icons";

export const SearchInput = ({
  value,
  onChange,
  placeholder = "Search",
  className = "",
  ...props
}) => (
  <label
    className={cn(
      "flex h-[44px] items-center gap-2 rounded-[14px] border border-transparent bg-sd-input/90 px-3.5 transition-colors focus-within:border-sd-primary focus-within:bg-sd-input",
      className
    )}
  >
    <Icon name="search" size={16} className="shrink-0 text-sd-muted" />
    <input
      type="search"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      aria-label={placeholder}
      className="min-w-0 flex-1 bg-transparent text-[13px] text-sd-text outline-none placeholder-sd-faint"
      {...props}
    />
  </label>
);

export default SearchInput;
