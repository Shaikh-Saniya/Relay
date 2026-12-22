import Link from "next/link";
import { GlassSurface } from "@/components/ui/glass-surface";

const FEATURES = [
  {
    title: "Real-time conversations",
    description:
      "Direct messages and groups that stay in sync across every device with instant delivery.",
    icon: "💬",
  },
  {
    title: "Status & presence",
    description:
      "Share moments that disappear, see who is online, and never miss a pinned update.",
    icon: "◉",
  },
  {
    title: "Your media, organised",
    description:
      "Photos, videos and documents shared in chats are always a tap away in shared media.",
    icon: "🖼",
  },
];

export default function HomePage() {
  return (
    <main className="sd-page-bg relative min-h-screen overflow-hidden text-sd-text">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#6b51a8]/25 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-32 h-[460px] w-[460px] rounded-full bg-[#ff8a7a]/20 blur-[120px]"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="sd-grad-primary flex h-10 w-10 items-center justify-center rounded-[13px] text-lg font-bold text-[var(--on-accent)] shadow-[0_8px_24px_rgba(255,138,122,0.35)]">
              E
            </span>
            <span className="font-display text-2xl tracking-[0.08em] text-sd-text">
              EXCHANGO
            </span>
          </div>

          <nav className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-[11px] px-4 py-2 text-sm font-semibold text-sd-muted transition-colors hover:bg-sd-card hover:text-sd-text min-h-[44px] min-w-[44px]"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="sd-grad-primary rounded-[11px] px-4 py-2 text-sm font-semibold text-[var(--on-accent)] shadow-[0_6px_18px_rgba(255,138,122,0.25)] transition-all hover:brightness-110 min-h-[44px] min-w-[44px]"
            >
              Get started
            </Link>
          </nav>
        </header>

        <section className="grid flex-1 items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="sd-grad-chip inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f8d8e7]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff8a7a]" />
              The SUNDOWN edition
            </span>

            <h1 className="mt-6 font-display text-5xl leading-[1.05] tracking-[0.02em] text-sd-text sm:text-6xl lg:text-7xl">
              Every conversation
              <span className="block bg-gradient-to-r from-[#ffb3a8] via-[#ff8a7a] to-[#e56f62] bg-clip-text text-transparent">
                brings us closer.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-sd-muted sm:text-lg">
              Exchango is a warm, after-hours messaging space for the people who
              matter. Send messages, share media, post status updates and stay
              close — all in one calm place.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="sd-grad-primary inline-flex h-12 items-center justify-center rounded-[13px] px-7 text-sm font-semibold text-[var(--on-accent)] shadow-[0_10px_28px_rgba(255,138,122,0.32)] transition-all hover:brightness-110 min-h-[44px]"
              >
                Create your account
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center rounded-[13px] border border-sd-border bg-sd-card/60 px-7 text-sm font-semibold text-sd-text transition-colors hover:border-sd-violet hover:bg-sd-card min-h-[44px]"
              >
                I already have an account
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-sd-muted">
              <span className="flex items-center gap-2">
                <span className="sd-grad-ring h-2 w-2 rounded-full" />
                Real-time chat &amp; groups
              </span>
              <span className="flex items-center gap-2">
                <span className="sd-grad-ring h-2 w-2 rounded-full" />
                Media &amp; voice notes
              </span>
              <span className="flex items-center gap-2">
                <span className="sd-grad-ring h-2 w-2 rounded-full" />
                Status updates
              </span>
            </div>
          </div>

          <div className="relative">
            <GlassSurface variant="regular" className="rounded-[28px] border border-sd-border/80 p-4 shadow-[0_30px_80px_rgba(8,5,14,0.55)]">
              <div className="rounded-[20px] border border-sd-border/80 p-4 bg-sd-panel/60">
                <div className="flex items-center gap-3 border-b border-sd-border/60 pb-4">
                  <div className="sd-grad-avatar flex h-11 w-11 items-center justify-center rounded-full text-base font-semibold text-white">
                    M
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-sd-text">
                      Maya Chen
                    </p>
                    <p className="text-[11px] text-[#ff8a7a]">Online</p>
                  </div>
                  <span className="rounded-full bg-sd-icon px-2.5 py-1 text-[10px] font-semibold text-sd-muted">
                    Today
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex justify-start">
                    <div className="sd-grad-bubble-in max-w-[82%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[13px] text-sd-text">
                      Sunset looks unreal from the rooftop tonight 🌇
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="sd-grad-bubble-out max-w-[82%] rounded-2xl rounded-br-md px-3.5 py-2.5 text-[13px] text-white">
                      Save me a spot — on my way up!
                    </div>
                  </div>
                  <div className="flex justify-start items-end gap-2">
                    <div className="sd-grad-bubble-in max-w-[78%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[13px] text-sd-text">
                      Bringing the playlist 🎶
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-[14px] border border-sd-border bg-sd-input px-3 py-2.5">
                  <span className="text-sm text-sd-muted">😊</span>
                  <span className="flex-1 text-[13px] text-sd-faint">
                    Type a message
                  </span>
                  <span className="sd-grad-primary flex h-8 w-8 items-center justify-center rounded-[10px] text-sm text-[var(--on-accent)]">
                    ➤
                  </span>
                </div>
              </div>
            </GlassSurface>

            <div className="sd-grad-primary absolute -bottom-5 -left-5 hidden rotate-[-3deg] items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-[var(--on-accent)] shadow-[0_14px_34px_rgba(255,138,122,0.4)] sm:flex">
              <span className="text-base">⏰</span>
              Scheduled message sent
            </div>
          </div>
        </section>

        <section className="grid gap-4 pb-10 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="sd-grad-card group rounded-[20px] border border-sd-border p-5 transition-colors hover:border-sd-violet/70"
            >
              <div
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-[14px] sd-grad-primary text-lg shadow-lg"
              >
                {feature.icon}
              </div>
              <h2 className="text-base font-semibold text-sd-text">
                {feature.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-sd-muted">
                {feature.description}
              </p>
            </article>
          ))}
        </section>

        <footer className="flex flex-col items-center justify-between gap-2 border-t border-sd-border/70 py-5 text-[11px] text-sd-faint sm:flex-row">
          <span>© {new Date().getFullYear()} Exchango</span>
          <span>Designed for the quiet hours after sunset.</span>
        </footer>
      </div>
    </main>
  );
}
