"use client";

const formatTime = (value) =>
  new Date(value).toLocaleString([], {
    hour: "2-digit",
    minute: "2-digit",
    day: "numeric",
    month: "short"
  });

function StatusAvatar({ user, hasUnseen, size = "h-12 w-12" }) {
  return (
    <div
      className={`flex ${size} shrink-0 items-center justify-center rounded-full p-[2px] ${
        hasUnseen ? "bg-green-500" : "bg-[#444444]"
      }`}
    >
      <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#252525] text-sm font-semibold">
        {user?.avatar?.url ? (
          <img
            src={user.avatar.url}
            alt={user?.name || "User"}
            className="h-full w-full object-cover"
          />
        ) : (
          user?.name?.charAt(0).toUpperCase() || "+"
        )}
      </div>
    </div>
  );
}

export default function StatusList({
  groups,
  currentUserId,
  isLoading,
  error,
  onOpenGroup,
  onOpenCreator,
  onClose
}) {
  const myGroup = groups?.find((group) => group.isMine);
  const contactGroups = (groups || []).filter((group) => !group.isMine);

  const latestTime = (group) => {
    if (!group?.statuses?.length) return null;

    return group.statuses[group.statuses.length - 1].createdAt;
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col overflow-y-auto bg-[#0b0b0b]">
      <div className="flex items-center justify-between border-b border-[#252525] px-5 py-4">
        <h1 className="text-xl font-semibold">Status</h1>

        <button
          type="button"
          onClick={onClose}
          className="text-2xl text-gray-400 hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="p-4">
        {isLoading ? (
          <p className="text-sm text-gray-500">Loading statuses...</p>
        ) : error ? (
          <p className="text-sm text-red-400">{error}</p>
        ) : (
          <>
            {/* MY STATUS */}
            <div className="flex w-full items-center gap-3 rounded-xl border border-[#2a2a2a] bg-[#151515] p-3 hover:bg-[#1c1c1c]">
              <div className="relative">
                <StatusAvatar
                  user={{
                    name: "My",
                    avatar: null
                  }}
                  hasUnseen={false}
                />

                <button
                  type="button"
                  title="Add a status"
                  onClick={onOpenCreator}
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-green-600 text-xs font-bold text-white hover:bg-green-500"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (myGroup?.statuses?.length) {
                    onOpenGroup(myGroup);
                  } else {
                    onOpenCreator();
                  }
                }}
                className="min-w-0 flex-1 text-left"
              >
                <p className="text-sm font-semibold">My status</p>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {myGroup?.statuses?.length
                    ? `${myGroup.statuses.length} update${
                        myGroup.statuses.length === 1 ? "" : "s"
                      } · ${formatTime(latestTime(myGroup))}`
                    : "Add a status update"}
                </p>
              </button>
            </div>

            {/* CONTACTS */}
            <h2 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Contacts
            </h2>

            {contactGroups.length === 0 ? (
              <p className="text-sm text-gray-500">
                No recent status updates from your contacts
              </p>
            ) : (
              <div className="space-y-1">
                {contactGroups.map((group) => {
                  const hasUnseen = group.statuses.some(
                    (status) => status.hasUnseen
                  );

                  return (
                    <button
                      key={group.user?._id}
                      type="button"
                      onClick={() => onOpenGroup(group)}
                      className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-[#1c1c1c]"
                    >
                      <StatusAvatar
                        user={group.user}
                        hasUnseen={hasUnseen}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {group.user?.name || "Unknown"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-gray-500">
                          {formatTime(latestTime(group))} ·{" "}
                          {group.statuses.length} update
                          {group.statuses.length === 1 ? "" : "s"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
