"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";
import { FoldText } from "./FoldText";
import { useLanguage } from "./LanguageProvider";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function useInViewportOnce(threshold = 0.08) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (prefersReducedMotion()) {
      setVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: "0px 0px 40px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

interface RevealProps {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * 01 Fade up + 07 Stagger (via delayMs)
 */
export function Reveal({ children, delayMs = 0, className = "" }: RevealProps) {
  const { ref, visible } = useInViewportOnce(0.05);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`reveal-base ${visible ? "reveal-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * 05 Scale in reveal for gallery frames and featured showcases
 */
export function ScaleIn({ children, delayMs = 0, className = "" }: RevealProps) {
  const { ref, visible } = useInViewportOnce(0.08);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`scale-in-base ${visible ? "scale-in-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

interface ParallaxLayerProps {
  children: ReactNode;
  speed?: number;
  className?: string;
}

/**
 * 02 Parallax scroll-driven vertical depth offset
 */
export function ParallaxLayer({
  children,
  speed = 0.14,
  className = "",
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const viewportCenter = window.innerHeight / 2;
      const elementCenter = rect.top + rect.height / 2;
      const delta = (viewportCenter - elementCenter) * speed;
      const clamped = Math.max(-44, Math.min(44, delta));
      setOffsetY(Number(clamped.toFixed(1)));
    };

    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [speed]);

  return (
    <div
      ref={ref}
      style={{ transform: `translate3d(0, ${offsetY}px, 0)` }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

interface AnimatedHeadlineProps {
  text: string;
  as?: "h1" | "h2";
  className?: string;
  baseDelayMs?: number;
  /** Syncs fold duration (~3.3s) with the aperture logo animation (for Home hero only). */
  syncWithAperture?: boolean;
}

/**
 * 06 Hero headline fold reveal (top-hinge paper unfold on mount + hover refold)
 * Splits by character in English and by word in Amharic to preserve Balderasu spacing.
 */
export function AnimatedHeadline({
  text,
  as = "h1",
  className = "",
  baseDelayMs = 40,
  syncWithAperture = false,
}: AnimatedHeadlineProps) {
  const { lang } = useLanguage();
  const isAmharic = lang === "am";
  const Tag = as;

  const duration = syncWithAperture
    ? isAmharic
      ? 1.9
      : 1.35
    : isAmharic
    ? 0.92
    : 0.85;
  const stagger = syncWithAperture
    ? isAmharic
      ? 0.65
      : 0.075
    : isAmharic
    ? 0.11
    : 0.036;

  return (
    <Tag className={className}>
      <FoldText
        key={`${lang}-${text}-${syncWithAperture ? "hero" : "std"}`}
        text={text}
        foldStyle="paper"
        hinge="top"
        trigger="mount"
        splitBy={isAmharic ? "word" : "char"}
        foldAngle={88}
        duration={duration}
        stagger={stagger}
        perspective={750}
        creaseShading={0.48}
        ease="power3.out"
        hoverRefold={true}
        refoldRadius={135}
        refoldAngle={38}
        style={baseDelayMs > 0 ? { transitionDelay: `${baseDelayMs}ms` } : undefined}
      />
    </Tag>
  );
}

interface ScrollTextRevealProps {
  text: string;
  as?: "h2" | "h3" | "p";
  className?: string;
}

/**
 * 06 Section title scroll fold reveal (top-hinge paper unfold when scrolled into view + hover refold)
 * Splits by character in English and by word in Amharic to preserve Balderasu spacing.
 */
export function ScrollTextReveal({
  text,
  as = "h2",
  className = "",
}: ScrollTextRevealProps) {
  const { lang } = useLanguage();
  const isAmharic = lang === "am";
  const Tag = as;

  return (
    <Tag className={className}>
      <FoldText
        key={`${lang}-${text}`}
        text={text}
        foldStyle="paper"
        hinge="top"
        trigger="scroll"
        splitBy={isAmharic ? "word" : "char"}
        foldAngle={86}
        duration={isAmharic ? 0.9 : 0.82}
        stagger={isAmharic ? 0.11 : 0.034}
        perspective={750}
        creaseShading={0.45}
        ease="power3.out"
        hoverRefold={true}
        refoldRadius={130}
        refoldAngle={34}
      />
    </Tag>
  );
}

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  theme?: "dark" | "light";
}

/**
 * Interactive Bento/feature card with cursor-tracking warm burnt-orange spotlight glow.
 */
export function SpotlightCard({
  children,
  className = "",
  theme = "dark",
}: SpotlightCardProps) {
  const [coords, setCoords] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const isDark = theme === "dark";

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!isDark) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y, active: true });
  };

  const handleMouseLeave = () => {
    if (!isDark) return;
    setCoords((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative overflow-hidden transition-all duration-300 ${className}`}
    >
      {isDark && (
        <div
          aria-hidden="true"
          style={{
            opacity: coords.active ? 1 : 0,
            background: `radial-gradient(420px circle at ${coords.x}% ${coords.y}%, rgba(255, 77, 0, 0.24), transparent 65%)`,
          }}
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
