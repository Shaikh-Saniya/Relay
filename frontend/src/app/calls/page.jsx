"use client";

import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/auth.store";
import { AppShell, PageHeader } from "@/components/layout/shell";
import { Btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/icons";

export default function CallsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  return (
    <AppShell active="calls" user={user}>
      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader title="Calls" subtitle="Voice and video calls" />

        <div className="flex min-w-0 flex-1 items-center justify-center overflow-y-auto p-6">
          <div className="sd-grad-card relative w-full max-w-md overflow-hidden rounded-[24px] border border-sd-border p-8 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#6b51a8]/30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#bd4a7e]/25 blur-3xl"
            />

            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] sd-grad-violet text-white shadow-[0_12px_32px_rgba(107,81,168,0.38)]">
              <Icon name="calls" size={28} />
            </div>

            <span className="sd-grad-chip relative mt-5 inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f8d8e7]">
              Coming soon
            </span>

            <h2 className="relative mt-4 font-display text-3xl tracking-[0.03em] text-sd-text">
              Calls aren&apos;t here yet
            </h2>
            <p className="relative mx-auto mt-2 max-w-sm text-sm leading-relaxed text-sd-muted">
              Call functionality is not available in the current backend.
              There are no call APIs or call sockets to connect to yet — when
              they arrive, they&apos;ll live right here.
            </p>

            <div className="relative mt-7 flex justify-center">
              <Btn variant="primary" size="md" onClick={() => router.push("/chat")}>
                Back to chats
              </Btn>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
