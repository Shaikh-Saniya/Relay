"use client";

import { useEffect, useRef, useState } from "react";

const BAR_HEIGHTS = [
  34, 58, 44, 78, 52, 92, 66, 38, 82, 56, 48, 88, 62, 34, 72, 48, 92, 44,
  58, 78, 38, 68, 52, 84, 42, 62, 48, 88
];

const formatDuration = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";

  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
};

export default function VoiceMessage({ url, isMine = false }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setDuration(0);
    setError("");

    const audio = audioRef.current;

    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, [url]);

  if (!url) return null;

  const handleToggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      return;
    }

    try {
      if (audio.ended || (duration > 0 && audio.currentTime >= duration)) {
        audio.currentTime = 0;
        setProgress(0);
      }

      await audio.play();
    } catch {
      setError("Unable to play voice message");
    }
  };

  const handleTimeUpdate = (event) => {
    const audio = event.currentTarget;
    const safeDuration =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : duration;

    if (safeDuration > 0) {
      setProgress(Math.min(1, audio.currentTime / safeDuration));
    }
  };

  const handleLoadedMetadata = (event) => {
    const nextDuration = event.currentTarget.duration;
    if (Number.isFinite(nextDuration) && nextDuration > 0) {
      setDuration(nextDuration);
    }
  };

  const handleSeek = (event) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;

    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;

    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width)
    );

    audio.currentTime = ratio * duration;
    setProgress(ratio);
  };

  const activeBars = Math.round(progress * BAR_HEIGHTS.length);

  // Outgoing voice uses bubble-out gradient, incoming uses bubble-in surface
  const bubbleBg = isMine
    ? "sd-grad-bubble-out"
    : "bg-sd-bubble-in text-sd-text";
  const playButtonBg = isMine
    ? "bg-[var(--on-accent)] text-[var(--accent)]"
    : "bg-white text-[#6d4fc0]";
  const barColor = isMine ? "bg-[var(--on-accent)]" : "bg-white";
  const barInactive = isMine ? "bg-[var(--on-accent)]/45" : "bg-white/45";
  const textColor = isMine ? "text-[var(--on-accent)]" : "text-white/80";
  const textMuted = isMine ? "text-[var(--on-accent)]/80" : "text-white/80";

  return (
    <div className="flex w-[232px] max-w-full flex-col sm:w-[272px]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleToggle}
          title={isPlaying ? "Pause voice message" : "Play voice message"}
          aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-[0_4px_12px_rgba(32,16,64,0.28)] transition-transform hover:scale-[1.04] active:scale-95 ${playButtonBg}`}
        >
          {isPlaying ? (
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <rect x="6" y="4" width="4" height="16" rx="1.4" />
              <rect x="14" y="4" width="4" height="16" rx="1.4" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="translate-x-[1px]"
            >
              <path d="M7 4.5l12 7.5-12 7.5z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={handleSeek}
          title="Seek voice message"
          aria-label={`Seek voice message, ${Math.round(progress * 100)}% played`}
          className="flex h-9 min-w-0 flex-1 items-center gap-[3px]"
        >
          {BAR_HEIGHTS.map((height, index) => (
            <span
              key={index}
              aria-hidden="true"
              style={{ height: `${height}%` }}
              className={`min-w-[2px] flex-1 rounded-full transition-colors ${
                index < activeBars ? barColor : barInactive
              }`}
            />
          ))}
        </button>
      </div>

      <div className={`mt-1 flex items-center pl-[52px] text-[10px] font-medium tracking-wide ${textColor}`}>
        <span>{error ? error : duration > 0 ? formatDuration(duration) : "--:--"}</span>
      </div>

      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        className="hidden"
        onPlay={() => {
          setIsPlaying(true);
          setError("");
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setProgress(0);
        }}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={handleLoadedMetadata}
        onError={() => {
          setIsPlaying(false);
          setError("Voice message unavailable");
        }}
      />
    </div>
  );
}
