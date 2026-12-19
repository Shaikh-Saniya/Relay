"use client";

export default function StatusProgress({
  total,
  currentIndex,
  progress
}) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: total }).map((_, index) => (
        <div
          key={index}
          className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
        >
          <div
            className="h-full rounded-full bg-white transition-[width] duration-200 ease-linear"
            style={{
              width:
                index < currentIndex
                  ? "100%"
                  : index === currentIndex
                    ? `${Math.min(progress * 100, 100)}%`
                    : "0%"
            }}
          />
        </div>
      ))}
    </div>
  );
}
