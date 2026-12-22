import Link from "next/link";
import { GlassSurface } from "@/components/ui/glass-surface";
import AuthForm from "@/components/auth/auth-form";

export default function RegisterPage() {
  return (
    <main className="sd-page-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-sd-text">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-[#6b51a8]/25 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-96 w-96 rounded-full bg-[#ff8a7a]/20 blur-[110px]"
      />

      <GlassSurface variant="regular" className="grid w-full max-w-[980px] overflow-hidden rounded-[26px] border border-sd-border/60 p-4 shadow-[0_30px_90px_rgba(8,5,14,0.6)] lg:grid-cols-[1.1fr_0.9fr]">
        <section className="order-2 p-7 sm:p-10 lg:order-1">
          <div className="mb-8">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-1.5 text-xs text-sd-muted transition-colors hover:text-sd-pink lg:hidden"
            >
              ← Back home
            </Link>
            <span className="sd-grad-chip inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f8d8e7]">
              Create account
            </span>
            <h1 className="mt-4 font-display text-4xl tracking-[0.03em] text-sd-text">
              Join the conversation
            </h1>
            <p className="mt-2 text-sm text-sd-muted">
              Register to start connecting with people.
            </p>
          </div>

          <AuthForm mode="register" />
        </section>

        <GlassSurface variant="regular" className="sd-grad-violet relative order-1 hidden flex-col justify-between p-8 lg:order-2 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_300px_at_80%_0%,rgba(240,166,198,0.22),transparent_60%)]"
          />
          <Link href="/" className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[13px] bg-white/15 text-lg font-bold text-white backdrop-blur">
              E
            </span>
            <span className="font-display text-2xl tracking-[0.08em] text-white">
              EXCHANGO
            </span>
          </Link>

          <div className="relative space-y-4">
            <p className="font-display text-4xl leading-tight text-white">
              A calmer place for the people you love.
            </p>
            <ul className="space-y-2.5 text-sm text-white/85">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px]">
                  ✓
                </span>
                Direct messages &amp; group chats
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px]">
                  ✓
                </span>
                Voice notes, photos &amp; documents
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px]">
                  ✓
                </span>
                Status updates &amp; pinned messages
              </li>
            </ul>
          </div>

          <div className="relative flex items-center gap-3 text-[11px] text-white/75">
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            No noise. Just your people.
          </div>
        </GlassSurface>
      </GlassSurface>
    </main>
  );
}
