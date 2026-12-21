"use client";

import { useCallback, useEffect, useState } from "react";

import { statusService } from "@/features/status/status.service";
import { useAuthStore } from "@/stores/auth.store";

import { AppShell } from "@/components/layout/shell";
import { ToastProvider, useToast } from "@/components/ui/toast";
import StatusList from "@/components/status/status-list";
import StatusViewer from "@/components/status/status-viewer";
import StatusCreator from "@/components/status/status-creator";

const getId = (value) =>
  value?._id?.toString() || value?.id?.toString() || value?.toString();

export default function StatusPage() {
  const user = useAuthStore((state) => state.user);
  const currentUserId = getId(user);
  const { toast } = useToast();

  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewerGroup, setViewerGroup] = useState(null);
  const [showCreator, setShowCreator] = useState(false);

  const loadStatuses = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const result = await statusService.getStatuses();
      const safeGroups = Array.isArray(result) ? result : [];
      setGroups(safeGroups);
      return safeGroups;
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load statuses");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatuses();
  }, [loadStatuses]);

  const handleStatusCreated = async () => {
    setShowCreator(false);
    toast({ title: "Status posted", description: "Visible to your contacts for 24 hours." });
    const next = await loadStatuses();

    if (next && viewerGroup) {
      const ownerId = getId(viewerGroup.user);
      const updated = next.find((group) => getId(group.user) === ownerId);
      if (updated) setViewerGroup(updated);
    }
  };

  const handleStatusDeleted = async (deletedStatusId) => {
    const next = await loadStatuses();

    if (viewerGroup) {
      const remaining = viewerGroup.statuses.filter(
        (item) => item._id !== deletedStatusId
      );
      if (remaining.length === 0) {
        setViewerGroup(null);
      } else {
        setViewerGroup({ ...viewerGroup, statuses: remaining });
      }
    } else if (!next) {
      return;
    }

    toast({ title: "Status deleted" });
  };

  return (
    <ToastProvider>
      <AppShell active="status" user={user}>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <StatusList
            groups={groups}
            currentUserId={currentUserId}
            isLoading={isLoading}
            error={error}
            onOpenGroup={(group) => setViewerGroup(group)}
            onOpenCreator={() => setShowCreator(true)}
          />
        </div>

        {viewerGroup && (
          <StatusViewer
            group={viewerGroup}
            currentUserId={currentUserId}
            onClose={() => setViewerGroup(null)}
            onStatusDeleted={handleStatusDeleted}
            onAddStatus={() => setShowCreator(true)}
          />
        )}

        {showCreator && (
          <StatusCreator
            onCreated={handleStatusCreated}
            onClose={() => setShowCreator(false)}
          />
        )}
      </AppShell>
    </ToastProvider>
  );
}
