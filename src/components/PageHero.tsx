import type { ReactNode } from "react";
import { AnimatedHeadline } from "./MotionPrimitives";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  centered?: boolean;
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  centered = false,
}: PageHeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-zinc-200/70 bg-[#f6f6f8] pb-16 pt-14 text-[#09090b] dark:border-white/5 dark:bg-[#050507] dark:text-white sm:pb-24 sm:pt-20">
      {/* Subtle diagonal burnt-orange light flare */}
      <div
        aria-hidden="true"
        className="animate-flare-drift pointer-events-none absolute -right-24 -top-24 h-72 w-[520px] rounded-full bg-gradient-to-br from-[#ff4d00]/16 via-orange-500/8 to-transparent blur-3xl dark:from-[#ff4d00]/28 dark:via-orange-500/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.08),transparent_62%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.14),transparent_62%)]"
      />

      <div
        className={`yd-container relative ${
          centered ? "text-center" : ""
        }`}
      >
        <p
          className={`animate-fade-in-up text-xs font-semibold uppercase tracking-[0.18em] text-[#ff4d00] dark:text-[#ff7b3b] ${
            centered ? "mx-auto" : ""
          }`}
        >
          {eyebrow}
        </p>

        <AnimatedHeadline
          text={title}
          as="h1"
          className={`font-display mt-4 text-4xl font-semibold leading-[1.08] text-[#09090b] dark:text-white sm:text-5xl lg:text-6xl ${
            centered ? "mx-auto max-w-5xl" : "max-w-4xl"
          }`}
        />

        {description && (
          <p
            style={{ animationDelay: "260ms" }}
            className={`animate-fade-in-up mt-5 text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg ${
              centered ? "mx-auto max-w-3xl" : "max-w-3xl"
            }`}
          >
            {description}
          </p>
        )}

        {children && (
          <div
            style={{ animationDelay: "360ms" }}
            className="animate-fade-in-up mt-7"
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
