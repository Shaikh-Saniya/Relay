"use client";

import { useState } from "react";
import { IconRail } from "@/components/ui/icon-rail";

export const ChatShell = ({ children, active = "chats", user, onProfile }) => {
  const [railItem, setRailItem] = useState(active);

  return (
    <div className="flex h-screen overflow-hidden bg-sd-bg text-sd-text">
      <IconRail
        active={railItem}
        user={user}
        onItem={(key) => {
          setRailItem(key);
          window.dispatchEvent(
            new CustomEvent("sd:rail", { detail: { key } })
          );
        }}
        onProfile={onProfile}
      />
      <main className="flex min-w-0 flex-1">{children}</main>
    </div>
  );
};

export default ChatShell;
