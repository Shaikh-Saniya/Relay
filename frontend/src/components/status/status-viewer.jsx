"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { statusService } from "@/features/status/status.service";
import { Avatar } from "@/components/ui/avatar";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";
import { GlassSurface } from "@/components/ui/glass-surface";
import StatusProgress from "./status-progress";

const STATUS_DURATION_MS = 5000;

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
};

export default function StatusViewer({
  group,
  currentUserId,
  onClose,
  onStatusDeleted,
  onAddStatus,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [viewers, setViewers] = useState([]);
  const [viewerCount, setViewerCount] = useState(0);
  const [isLoadingViewers, setIsLoadingViewers] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [viewersError, setViewersError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const recordedViewIdsRef = useRef(new Set());
  const intervalRef = useRef(null);

  const statusList = group?.statuses || [];

  const safeIndex = statusList.length
    ? Math.min(currentIndex, statusList.length - 1)
    : 0;

  const status = statusList[safeIndex];
  const statusId = status?._id;

  useEffect(() => {
    setViewerCount(status?.viewers?.length || 0);
  }, [statusId, status?.viewers?.length]);

  useEffect(() => {
    if (!statusId || !group?.isMine) return;

    let cancelled = false;

    const fetchViewerCount = async () => {
      try {
        const result = await statusService.getViewers(statusId);

        if (!cancelled) {
          setViewerCount(result.length);
        }
      } catch (error) {
        console.error("Failed to fetch status viewer count:", error);
      }
    };

    fetchViewerCount();

    return () => {
      cancelled = true;
    };
  }, [statusId, group?.isMine]);

  const goToNext = useCallback(() => {
    if (!group) return;

    if (safeIndex < statusList.length - 1) {
      setCurrentIndex(safeIndex + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [group, safeIndex, statusList.length, onClose]);

  const goToPrevious = useCallback(() => {
    if (safeIndex === 0) return;

    setCurrentIndex(safeIndex - 1);
    setProgress(0);
  }, [safeIndex]);

  useEffect(() => {
    if (!statusId) return;

    const startedAt = Date.now();

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const nextProgress = elapsed / STATUS_DURATION_MS;

      if (nextProgress >= 1) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        goToNext();
        return;
      }

      setProgress(nextProgress);
    }, 100);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [statusId, goToNext]);

  useEffect(() => {
    if (!status || group?.isMine) return;
    if (recordedViewIdsRef.current.has(status._id)) return;

    recordedViewIdsRef.current.add(status._id);

    statusService.recordView(status._id).catch(() => {
      recordedViewIdsRef.current.delete(status._id);
    });
  }, [status, group]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
      if (event.key === "ArrowRight") goToNext();
      if (event.key === "ArrowLeft") goToPrevious();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToNext, goToPrevious, onClose]);

  const handleToggleViewers = async () => {
    if (!status) return;

    if (showViewers) {
      setShowViewers(false);
      return;
    }

    setShowViewers(true);
    setViewersError("");
    setIsLoadingViewers(true);

    try {
      const result = await statusService.getViewers(status._id);

      setViewers(result);
      setViewerCount(result.length);
    } catch (error) {
      setViewersError(
        error.response?.data?.message || "Unable to load viewers"
      );
    } finally {
      setIsLoadingViewers(false);
    }
  };

  const handleDelete = async () => {
    if (!status || !group?.isMine) return;

    if (!window.confirm("Delete this status?")) return;

    setIsDeleting(true);

    try {
      await statusService.deleteStatus(status._id);
      onStatusDeleted(status._id);
    } catch {
      setViewersError("Unable to delete this status");
    } finally {
      setIsDeleting(false);
    }
  };

  if (!status) return null;

  const owner = group.user || {};
  const isMedia = status.type === "image" || status.type === "video";

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-[#0b0810]"
      role="dialog"
      aria-modal="true"
      aria-label="Status viewer"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_500px_at_50%_0%,rgba(107,81,168,0.18),transparent_65%)]"
      />

      <GlassSurface
        variant={isMedia ? "clear" : "regular"}
        className="shrink-0 px-4 pt-4 sm:px-6"
      >
        <StatusProgress
          total={statusList.length}
          currentIndex={safeIndex}
          progress={progress}
        />

        <div className="mt-3 flex items-center gap-3">
          <div className="rounded-full p-[2px] sd-grad-ring">
            <div className="rounded-full border-2 border-[#0b0810]">
              <Avatar src={owner.avatar?.url} name={owner.name || "User"} size={38} />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {group.isMine ? "My status" : owner.name || "Unknown User"}
            </p>

            <p className="text-xs text-sd-muted">
              {formatTime(status.createdAt)}
            </p>
          </div>

          {group.isMine && (
            <div className="flex items-center gap-1.5">
              {onAddStatus && (
                <button
                  type="button"
                  onClick={onAddStatus}
                  title="Add another status"
                  className="flex items-center gap-1.5 rounded-[10px] bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20 min-h-[44px]"
                >
                  <Icon name="plus" size={14} />
                  <span className="hidden sm:inline">Add</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleViewers}
                title="Viewers"
                className="flex items-center gap-1.5 rounded-[10px] bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20 min-h-[44px]"
              >
                <Icon name="eye" size={14} />
                {viewerCount}
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                title="Delete status"
                className="flex items-center gap-1.5 rounded-[10px] border border-sd-danger/40 bg-sd-danger/15 px-3 py-2 text-xs font-medium text-[#f7a3b7] transition-colors hover:bg-sd-danger/25 disabled:opacity-50 min-h-[44px]"
              >
                <Icon name="logout" size={14} />
                <span className="hidden sm:inline">
                  {isDeleting ? "Deleting…" : "Delete"}
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 min-h-[44px] min-w-[44px]"
          >
            <Icon name="close" size={17} />
          </button>
        </div>
      </GlassSurface>

      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
        <button
          type="button"
          aria-label="Previous status"
          onClick={goToPrevious}
          className="absolute left-0 top-0 z-10 h-full w-1/4 cursor-w-resize"
        />

        <button
          type="button"
          aria-label="Next status"
          onClick={goToNext}
          className="absolute right-0 top-0 z-10 h-full w-1/4 cursor-e-resize"
        />

        {status.type === "image" && (
          <img
            src={status.mediaUrl}
            alt="Status"
            className="max-h-full max-w-full rounded-[18px] object-contain shadow-2xl"
          />
        )}

        {status.type === "video" && (
          <video
            src={status.mediaUrl}
            controls
            autoPlay
            className="max-h-full max-w-full rounded-[18px] shadow-2xl"
            aria-label="Video"
          />
        )}

        {(status.type === "text" || !status.type) && (
          <div className="relative flex min-h-[320px] w-full max-w-xl items-center justify-center overflow-hidden rounded-[26px] border border-sd-border p-8 text-center shadow-2xl">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(135deg,#3f2b5c_0%,#5a3160_48%,#7a3560_100%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(420px_260px_at_80%_0%,rgba(240,166,198,0.28),transparent_65%)]"
            />
            <p className="relative whitespace-pre-wrap break-words text-2xl font-medium leading-relaxed text-white sm:text-3xl">
              {status.text}
            </p>
          </div>
        )}
      </div>

      {showViewers && (
        <GlassSurface variant="regular" className="absolute bottom-0 left-0 right-0 z-20 max-h-[45vh] overflow-y-auto rounded-t-[22px] border-t border-sd-border p-4 shadow-2xl sm:left-auto sm:right-5 sm:bottom-5 sm:w-[340px] sm:rounded-[20px] sm:border">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Icon name="eye" size={15} className="text-sd-pink" />
              Viewed by {viewerCount}
            </h3>

            <button
              type="button"
              onClick={() => setShowViewers(false)}
              aria-label="Close viewers"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-sd-icon text-sd-muted transition-colors hover:text-sd-text min-h-[44px] min-w-[44px]"
            >
              <Icon name="close" size={14} />
            </button>
          </div>

          {isLoadingViewers ? (
            <p className="text-sm text-sd-muted">Loading…</p>
          ) : viewersError ? (
            <p className="text-sm text-sd-danger">{viewersError}</p>
          ) : viewers.length === 0 ? (
            <p className="text-sm text-sd-muted">
              No one has viewed this status yet
            </p>
          ) : (
            <div className="space-y-2.5">
              {viewers.map((viewer) => (
                <div
                  key={viewer.user?._id || viewer._id}
                  className="flex items-center gap-3 min-h-[44px]"
                >
                  <Avatar
                    src={viewer.user?.avatar?.url}
                    name={viewer.user?.name || "U"}
                    size={32}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">
                      {viewer.user?.name || "Unknown"}
                      {viewer.user?._id === currentUserId ? " (You)" : ""}
                    </p>

                    <p className="text-[10px] text-sd-muted">
                      {formatTime(viewer.viewedAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassSurface>
      )}
    </div>
  );
}
