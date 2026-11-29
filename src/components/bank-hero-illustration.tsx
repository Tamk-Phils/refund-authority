export function BankHeroIllustration({ className = "w-full max-w-[340px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 300"
      className={className}
      role="img"
      aria-label="Summit Bank Classical Building Emblem"
    >
      {/* Roof / Pediment */}
      <path d="M58 78 L80 30 L280 30 L302 78 Z" fill="#0E8A8C" />
      <path d="M180 30 L280 30 L302 78 L180 78 Z" fill="#0B7476" />
      <rect x="44" y="76" width="272" height="16" rx="8" fill="#0D8082" />

      {/* White circle with $ sign on roof */}
      <circle cx="180" cy="54" r="22" fill="#FFFFFF" />
      <text
        x="180"
        y="63"
        textAnchor="middle"
        fontSize="26"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fill="#0E8A8C"
      >
        $
      </text>

      {/* Four Classical Columns spelling B A N K */}
      {[
        { x: 60, letter: "B", shade: "#0E8A8C" },
        { x: 125, letter: "A", shade: "#0E8A8C" },
        { x: 190, letter: "N", shade: "#0B7476" },
        { x: 255, letter: "K", shade: "#0B7476" },
      ].map((col) => (
        <g key={col.letter}>
          {/* Capital */}
          <rect x={col.x - 4} y="98" width="53" height="10" rx="4" fill={col.shade} />
          {/* Shaft */}
          <rect x={col.x} y="108" width="45" height="96" fill={col.shade} />
          {/* Base */}
          <rect x={col.x - 4} y="204" width="53" height="10" rx="4" fill={col.shade} />
          {/* Cutout Letter */}
          <text
            x={col.x + 22.5}
            y="182"
            textAnchor="middle"
            fontSize="68"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fill="#FFFFFF"
          >
            {col.letter}
          </text>
        </g>
      ))}

      {/* Stepped Foundation Base */}
      <rect x="42" y="220" width="276" height="16" rx="8" fill="#0E8A8C" />
      <rect x="180" y="220" width="138" height="16" rx="8" fill="#0B7476" />
      <rect x="54" y="242" width="252" height="18" rx="9" fill="#0E8A8C" />
      <rect x="180" y="242" width="126" height="18" rx="9" fill="#0B7476" />
    </svg>
  );
}
