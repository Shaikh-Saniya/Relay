"use client";

import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { Btn } from "@/components/ui/btn";

export default function CallsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  return (
    <div className="flex h-screen overflow-hidden bg-sd-bg text-sd-text">
      <aside className="hidden shrink-0 flex-col items-center justify-between border-r border-[#30274a] bg-sd-rail py-5 gap-2 md:flex" style={{ width: 64 }}>
        <div className="flex flex-col items-center gap-4">
          <button title="Chats" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">☰</button>
          <button title="Calls" className="flex h-11 w-11 items-center justify-center rounded-full bg-sd-raised text-sd-pink">☎</button>
          <button title="Status" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">◉</button>
          <button title="Groups" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">👥</button>
          <button title="Contacts" className="flex h-11 w-11 items-center justify-center rounded-full text-sd-muted hover:bg-[#221b31] hover:text-sd-text">📇</button>
        </div>
        <button
          onClick={() => router.push("/profile")}
          title="Profile"
          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#444444] bg-sd-raised text-lg font-semibold hover:border-sd-violet"
        >
          {user?.avatar?.url ? (
            <img src={user.avatar.url} alt="Profile" className="h-full w-full object-cover" />
          ) : (
            user?.name?.charAt(0).toUpperCase()
          )}
        </button>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#30274a] px-5 bg-sd-rail">
          <h1 className="text-xl font-semibold font-display">Calls</h1>
          <Btn asChild variant="secondary" size="sm" onClick={() => router.push("/chat")}>
            <button>Back to chats</button>
          </Btn>
        </header>

        <div className="flex-1 min-w-0 flex flex-col items-center justify-center p-6 text-sd-muted">
          <span className="text-4xl mb-2">☎</span>
          <h2 className="text-lg font-semibold text-sd-text">Calls</h2>
          <p className="mt-1 text-sm">
            Call functionality is not available in the current backend.
            There are no call APIs or call sockets to connect to.
          </p>
          <Btn variant="outline" size="sm" mt-4 onClick={() => router.push("/chat")}>
            Back to chats
          </Btn>
        </div>
      </main>
    </div>
  );
}
