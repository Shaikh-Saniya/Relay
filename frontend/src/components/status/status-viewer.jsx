
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { statusService } from "@/features/status/status.service";
import StatusProgress from "./status-progress";

const STATUS_DURATION_MS = 5000;

const formatTime = (value) =>
  new Date(value).toLocaleString([], {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });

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

  // Keep the count synchronized with the status data.
  useEffect(() => {
    setViewerCount(status?.viewers?.length || 0);
  }, [statusId, status?.viewers?.length]);

  // Fetch the latest viewer count when opening your own status.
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

  // Progress timer for the current status.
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

  // Record a view once per status for contacts' statuses.
  useEffect(() => {
    if (!status || group?.isMine) return;
    if (recordedViewIdsRef.current.has(status._id)) return;

    recordedViewIdsRef.current.add(status._id);

    statusService
      .recordView(status._id)
      .catch(() => {
        recordedViewIdsRef.current.delete(status._id);
      });
  }, [status, group]);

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

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="px-4 pt-4">
        <StatusProgress
          total={statusList.length}
          currentIndex={safeIndex}
          progress={progress}
        />

        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#303030]">
            {group.user?.avatar?.url ? (
              <img
                src={group.user.avatar.url}
                alt={group.user.name}
                className="h-full w-full object-cover"
              />
            ) : (
              group.user?.name?.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {group.isMine ? "My status" : group.user?.name}
            </p>

            <p className="text-xs text-gray-400">
              {formatTime(status.createdAt)}
            </p>
          </div>

          {group.isMine && (
            <>
              {onAddStatus && (
                <button
                  type="button"
                  onClick={onAddStatus}
                  title="Add another status"
                  className="rounded-lg bg-white/10 px-3 py-2 text-xs text-white hover:bg-white/20"
                >
                  + Add
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleViewers}
                className="rounded-lg bg-white/10 px-3 py-2 text-xs text-white hover:bg-white/20"
              >
                👁 {viewerCount}
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="rounded-lg bg-red-600/80 px-3 py-2 text-xs text-white hover:bg-red-600 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-2xl text-gray-300 hover:text-white"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <button
          type="button"
          aria-label="Previous status"
          onClick={goToPrevious}
          className="absolute left-0 top-0 z-10 h-full w-1/3"
        />

        <button
          type="button"
          aria-label="Next status"
          onClick={goToNext}
          className="absolute right-0 top-0 z-10 h-full w-1/3"
        />

        {status.type === "image" && (
          <img
            src={status.mediaUrl}
            alt="Status"
            className="max-h-full max-w-full object-contain"
          />
        )}

        {status.type === "video" && (
          <video
            src={status.mediaUrl}
            controls
            autoPlay
            className="max-h-full max-w-full"
          />
        )}

        {status.type === "text" && (
          <div
            className="flex h-full w-full items-center justify-center p-8 text-center"
            style={{
              background:
                "linear-gradient(135deg, #0b3d2e 0%, #121212 100%)",
            }}
          >
            <p className="whitespace-pre-wrap break-words text-2xl font-medium text-white">
              {status.text}
            </p>
          </div>
        )}
      </div>

      {showViewers && (
        <div className="absolute bottom-0 left-0 right-0 z-20 max-h-[40vh] overflow-y-auto border-t border-white/10 bg-[#151515]/95 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Viewed by
            </h3>

            <button
              type="button"
              onClick={() => setShowViewers(false)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          {isLoadingViewers ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : viewersError ? (
            <p className="text-sm text-red-400">{viewersError}</p>
          ) : viewers.length === 0 ? (
            <p className="text-sm text-gray-400">
              No one has viewed this status yet
            </p>
          ) : (
            <div className="space-y-2">
              {viewers.map((viewer) => (
                <div
                  key={viewer.user?._id || viewer._id}
                  className="flex items-center gap-3"
                >
                  <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#303030] text-xs font-semibold text-white">
                    {viewer.user?.avatar?.url ? (
                      <img
                        src={viewer.user.avatar.url}
                        alt={viewer.user.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      viewer.user?.name?.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">
                      {viewer.user?.name || "Unknown"}
                      {viewer.user?._id === currentUserId
                        ? " (You)"
                        : ""}
                    </p>

                    <p className="text-[10px] text-gray-500">
                      {formatTime(viewer.viewedAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
