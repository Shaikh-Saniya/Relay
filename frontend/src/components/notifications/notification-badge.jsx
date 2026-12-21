"use client";

export default function NotificationBadge({ count }) {
  if (!count) return null;

  return (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full sd-grad-danger px-1 text-[10px] font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}
