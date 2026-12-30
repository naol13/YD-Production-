import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AnimatedHeadline } from "@/components/MotionPrimitives";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden bg-[#f6f6f8] py-28 text-[#09090b] dark:bg-[#050507] dark:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-[radial-gradient(ellipse_at_bottom,rgba(255,77,0,0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_bottom,rgba(255,77,0,0.45),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-2xl px-4 text-center sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff4d00] dark:text-[#ff7b3b]">
          404 &mdash; Page Not Found
        </p>
        <AnimatedHeadline
          text="We couldn't find that page"
          as="h1"
          className="font-display mt-4 text-4xl font-semibold text-[#09090b] dark:text-white sm:text-5xl"
        />
        <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
          The page you requested may have moved or does not exist. Use the links below
          to return to YD Production&apos;s main sections.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-6 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
          <Link
            href="/booking"
            className="rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-[#09090b] transition-colors hover:bg-zinc-100 dark:border-white/20 dark:bg-white/[0.04] dark:text-white dark:hover:bg-white/10"
          >
            Request a Booking
          </Link>
        </div>
      </div>
    </section>
  );
}
