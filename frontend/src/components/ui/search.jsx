"use client";

import { cn } from "@/lib/utils";

export const SearchInput = ({
  value,
  onChange,
  placeholder = "Search",
  className = "",
  ...props
}) => (
  <label
    className={cn("flex items-center gap-2 rounded-lg border border-[#30274a] bg-[#28203a] px-3 py-2 focus-within:border-sd-primary", className)}
  >
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-sd-muted"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
    <input
      type="search"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      aria-label={placeholder}
      className="flex-1 bg-transparent text-sm text-sd-text outline-none placeholder-sd-faint"
      {...props}
    />
  </label>
);

export default SearchInput;
