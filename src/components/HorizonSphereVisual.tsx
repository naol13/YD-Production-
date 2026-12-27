export function HorizonSphereVisual() {
  const dots: { cx: number; cy: number; r: number; o: number }[] = [];
  const centerX = 320;
  const centerY = 230;
  const maxRadius = 210;

  for (let row = 0; row < 12; row += 1) {
    const angle = (row / 11) * Math.PI;
    const y = centerY - Math.sin(angle) * maxRadius * 0.78;
    const span = Math.cos(angle) * maxRadius;
    const count = Math.max(6, Math.round(Math.abs(span) / 14) + 12);
    for (let i = 0; i < count; i += 1) {
      const t = (i / (count - 1)) * 2 - 1;
      const x = centerX + t * maxRadius * Math.sin(angle * 0.85 + 0.25);
      const dist = Math.hypot(x - centerX, y - centerY);
      if (dist <= maxRadius && y <= centerY + 6) {
        const edgeFade = 1 - dist / (maxRadius * 1.15);
        dots.push({
          cx: Math.round(x),
          cy: Math.round(y),
          r: dist < 130 ? 2.1 : 1.6,
          o: Math.max(0.18, Number(edgeFade.toFixed(2))),
        });
      }
    }
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative mx-auto mt-10 h-44 w-full max-w-2xl overflow-hidden sm:h-56"
    >
      <div className="animate-ambient-pulse absolute inset-x-8 bottom-0 h-40 rounded-full bg-[radial-gradient(ellipse_at_bottom,rgba(255,77,0,0.48),rgba(255,77,0,0.12)_55%,transparent_75%)] blur-2xl" />
      <svg
        viewBox="0 0 640 240"
        fill="none"
        className="relative h-full w-full"
      >
        <path
          d="M90 230 A230 200 0 0 1 550 230"
          stroke="url(#horizonArcGrad)"
          strokeWidth="2"
        />
        {dots.map((d, idx) => (
          <circle
            key={idx}
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            fill="#ffffff"
            fillOpacity={d.o}
          />
        ))}
        <defs>
          <linearGradient id="horizonArcGrad" x1="90" y1="230" x2="550" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff4d00" stopOpacity="0" />
            <stop offset="50%" stopColor="#ff7b3b" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#ff4d00" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
