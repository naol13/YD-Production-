"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";

interface SmartVideoThumbProps {
  src: string;
  alt: string;
  className?: string;
  playBadgeSize?: "sm" | "md";
  hoverPlay?: boolean;
  /** When true, adapts container aspect ratio from natural video dimensions (portrait vs landscape). */
  autoAspect?: boolean;
  defaultOrientation?: "portrait" | "landscape";
  preloadMode?: "metadata" | "none";
}

/**
 * Renders the actual first frame of a video (via #t=0.15 + preload="metadata")
 * and automatically detects portrait vs. landscape orientation from video metadata.
 */
export function SmartVideoThumb({
  src,
  alt,
  className = "",
  playBadgeSize = "md",
  hoverPlay = true,
  autoAspect = false,
  defaultOrientation = "portrait",
  preloadMode = "metadata",
}: SmartVideoThumbProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ratio, setRatio] = useState<string>(
    defaultOrientation === "landscape" ? "16 / 9" : "3 / 4"
  );
  const [isPlaying, setIsPlaying] = useState(false);

  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) return;

    if (autoAspect) {
      const naturalRatio = vid.videoWidth / vid.videoHeight;
      if (naturalRatio >= 1.1) {
        setRatio("16 / 9");
      } else if (naturalRatio <= 0.85) {
        setRatio("3 / 4");
      } else {
        setRatio("1 / 1");
      }
    }
  };

  const handleMouseEnter = () => {
    if (!hoverPlay) return;
    const vid = videoRef.current;
    if (!vid) return;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleMouseLeave = () => {
    if (!hoverPlay) return;
    const vid = videoRef.current;
    if (!vid) return;
    vid.pause();
    setIsPlaying(false);
  };

  const badgeCls =
    playBadgeSize === "sm"
      ? "h-8 w-8 right-3 top-3"
      : "h-10 w-10 bottom-3.5 right-3.5";

  return (
    <div
      style={autoAspect ? { aspectRatio: ratio } : undefined}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full overflow-hidden bg-[#0b0c10] ${
        autoAspect ? "transition-[aspect-ratio] duration-300" : "h-full"
      } ${className}`}
    >
      <video
        ref={videoRef}
        src={preloadMode === "none" ? src : `${src}#t=0.15`}
        preload={preloadMode}
        muted
        loop
        playsInline
        draggable={false}
        aria-label={alt}
        onLoadedMetadata={handleLoadedMetadata}
        onError={(e) => {
          e.stopPropagation();
          setIsPlaying(false);
        }}
        className="pointer-events-none h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inline-flex items-center justify-center rounded-full bg-white/95 text-[#09090b] shadow-lg transition-all duration-300 ${badgeCls} ${
          isPlaying ? "opacity-0 scale-90" : "opacity-100 group-hover:scale-110"
        }`}
      >
        <Play className="ml-0.5 h-4 w-4 fill-current" />
      </span>
    </div>
  );
}
