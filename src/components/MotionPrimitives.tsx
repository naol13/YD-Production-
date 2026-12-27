"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";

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
}

/**
 * 06 Text reveal (on mount for hero headlines)
 */
export function AnimatedHeadline({
  text,
  as = "h1",
  className = "",
  baseDelayMs = 40,
}: AnimatedHeadlineProps) {
  const words = text.split(" ");
  const Tag = as;

  return (
    <Tag className={className}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          style={{ animationDelay: `${baseDelayMs + index * 65}ms` }}
          className="animate-word-reveal inline-block"
        >
          {word}
          {index < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </Tag>
  );
}

interface ScrollTextRevealProps {
  text: string;
  as?: "h2" | "h3" | "p";
  className?: string;
}

/**
 * 06 Text reveal (scroll-triggered masked word reveal for section titles)
 */
export function ScrollTextReveal({
  text,
  as = "h2",
  className = "",
}: ScrollTextRevealProps) {
  const { ref, visible } = useInViewportOnce(0.15);
  const words = text.split(" ");
  const Tag = as;

  return (
    <div ref={ref} className={visible ? "text-reveal-visible" : ""}>
      <Tag className={className}>
        {words.map((word, index) => (
          <span key={`${word}-${index}`} className="inline-block overflow-hidden align-top">
            <span
              style={{ transitionDelay: `${index * 45}ms` }}
              className="text-reveal-word"
            >
              {word}
              {index < words.length - 1 ? "\u00A0" : ""}
            </span>
          </span>
        ))}
      </Tag>
    </div>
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

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setCoords({ x, y, active: true });
  };

  const handleMouseLeave = () => {
    setCoords((prev) => ({ ...prev, active: false }));
  };

  const glowColor =
    theme === "dark" ? "rgba(255, 77, 0, 0.22)" : "rgba(255, 77, 0, 0.08)";

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative overflow-hidden transition-all duration-300 ${className}`}
    >
      <div
        aria-hidden="true"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${coords.x}% ${coords.y}%, ${glowColor}, transparent 65%)`,
        }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
