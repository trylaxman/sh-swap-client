import { Suspense } from "react";
import SwapWidgetRoute from "@/components/swap/SwapWidgetRoute";

export default function SwapWithIdPage() {
    return (
        <main className="min-h-screen w-full">
            {/* soft background like Changelly */}
            <div className="relative min-h-screen w-full overflow-hidden bg-white">
                <div className="pointer-events-none absolute inset-0">
                    <div className="absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-emerald-200/40 blur-[110px]" />
                    <div className="absolute -right-48 top-24 h-[520px] w-[520px] rounded-full bg-sky-200/35 blur-[110px]" />
                    <div className="absolute left-1/2 top-[55%] h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-violet-200/25 blur-[130px]" />
                </div>

                {/* header placeholder */}
                <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-black/90" />
                        <span className="text-lg font-semibold text-black/90">Our Logo</span>
                    </div>

                    <nav className="hidden items-center gap-6 text-sm text-black/60 md:flex">
                        <a href="#" className="hover:text-black/80">Blog</a>
                        <a href="#" className="hover:text-black/80">Support</a>
                        <a href="#" className="hover:text-black/80">FAQ</a>
                    </nav>

                    <div className="flex items-center gap-3">
                        <button className="hidden rounded-full border border-black/10 bg-white px-4 py-2 text-sm text-black/70 hover:bg-black/5 md:inline-flex">
                            Connect
                        </button>
                        <div className="h-9 w-9 rounded-full bg-black/10" />
                    </div>
                </header>

                {/* center widget */}
                <section className="mx-auto flex max-w-6xl justify-center px-6 pb-20 pt-6">
                    <Suspense fallback={<div className="text-sm text-black/50">Loading…</div>}>
                        <SwapWidgetRoute />
                    </Suspense>
                </section>

                {/* chat bubble */}
                <button
                    className="fixed bottom-6 right-6 grid h-14 w-14 place-items-center rounded-full bg-emerald-300 shadow-lg shadow-black/10"
                    aria-label="Chat"
                >
                    <span className="text-xl">💬</span>
                </button>
            </div>
        </main>
    );
}
