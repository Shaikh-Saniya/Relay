import Link from "next/link";
import { GlassSurface } from "@/components/ui/glass-surface";
import AuthForm from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <main className="sd-page-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-sd-text">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-[#ff8a7a]/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#6b51a8]/25 blur-[110px]"
      />

      <GlassSurface variant="regular" className="grid w-full max-w-[940px] overflow-hidden rounded-[26px] border border-sd-border/60 p-4 shadow-[0_30px_90px_rgba(8,5,14,0.6)] lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="sd-grad-primary relative hidden flex-col justify-between p-8 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_300px_at_20%_0%,rgba(255,255,255,0.16),transparent_60%)]"
          />
          <Link href="/" className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-white/15 text-lg font-bold text-white backdrop-blur">
              E
            </span>
            <span className="font-display text-2xl tracking-[0.08em] text-white">
              EXCHANGO
            </span>
          </Link>

          <div className="relative">
            <p className="font-display text-4xl leading-tight text-white">
              Welcome back to the quiet side of your inbox.
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/80">
              Pick up right where you left off — your conversations, statuses
              and shared media are waiting.
            </p>
          </div>

          <div className="relative flex items-center gap-3 text-[11px] text-white/75">
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            Real-time messaging · SUNDOWN edition
          </div>
        </aside>

        <div className="p-7 sm:p-10 bg-sd-panel/60 backdrop-blur-sm">
          <div className="mb-8">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-1.5 text-xs text-sd-muted transition-colors hover:text-sd-pink lg:hidden"
            >
              ← Back home
            </Link>
            <span className="sd-grad-chip inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f8d8e7]">
              Sign in
            </span>
            <h1 className="mt-4 font-display text-4xl tracking-[0.03em] text-sd-text">
              Good to see you again
            </h1>
            <p className="mt-2 text-sm text-sd-muted">
              Login to continue your conversations.
            </p>
          </div>

          <AuthForm mode="login" />
        </div>
      </GlassSurface>
    </main>
  );
}
