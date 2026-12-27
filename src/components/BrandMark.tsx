import Image from "next/image";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  tone?: "dark" | "light";
  className?: string;
}

/**
 * Unified YD Production aperture emblem using the uploaded transparent logo asset,
 * color-matched cleanly for both dark obsidian and light white surfaces.
 */
export function BrandMark({
  size = "md",
  tone = "dark",
  className = "",
}: BrandMarkProps) {
  const dimensions =
    size === "sm" ? "h-10 w-10" : size === "lg" ? "h-16 w-16" : "h-12 w-12";

  const wrapperClass =
    tone === "dark"
      ? "border-white/15 bg-gradient-to-br from-[#16171f] to-[#0b0c10] shadow-[0_0_24px_rgba(255,77,0,0.18)]"
      : "border-zinc-200 bg-white shadow-sm";

  const imgClass =
    tone === "dark"
      ? "object-contain p-1.5 brightness-0 invert"
      : "object-contain p-1.5";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border ${wrapperClass} ${dimensions} ${className}`}
    >
      <Image
        src="/images/yd-aperture-logo.png"
        alt="YD Production Photography and Video logo"
        fill
        sizes="64px"
        className={imgClass}
      />
    </span>
  );
}
