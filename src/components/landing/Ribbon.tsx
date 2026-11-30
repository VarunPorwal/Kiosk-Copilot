/**
 * The hero's signature device: a messy Hindi counter conversation flows along a looping
 * ribbon into the voice pill and leaves as a clean, filled form on a dark band.
 * Pure SVG + SMIL, no JS.
 */
const MESSY =
  "हाँ जी… आपका नाम बताइए? · कमला बाई… मतलब कमला बाई वर्मा · मोबाइल? · नौ आठ दो छह… नहीं नहीं, नौ आठ दो छह शून्य · आमदनी कितनी है? · अट्ठाईस हज़ार, साल की · बैंक कौन सा? · ग्रामीण बैंक, सीहोर वाला · ";
const CLEAN =
  "Name  Kamla Bai Verma   ·   Mobile  98260 41275   ·   Annual income  ₹28,000   ·   Bank  Gramin Bank, Sehore   ·   Rejection Guard  ✓ ready   ·   Read back in Hindi  ✓ हाँ, सही है   ·   ";

const LEFT = "M -60 250 C 120 250, 210 70, 330 80 C 440 90, 420 250, 320 250 C 230 250, 250 150, 380 175 C 500 198, 590 262, 668 262";
const RIGHT = "M 772 262 C 900 262, 1010 230, 1130 175 C 1250 120, 1360 80, 1520 60";

export function Ribbon() {
  const bars = [10, 18, 26, 14, 30, 20, 12, 24, 16, 8, 6, 6, 6];
  return (
    <div className="relative -mt-6 h-[190px] w-full overflow-hidden sm:mt-0 sm:h-[300px]" aria-hidden>
      <svg viewBox="0 0 1440 340" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <path id="kc-left" d={LEFT} />
          <path id="kc-right" d={RIGHT} />
        </defs>
        {/* Messy speech, faint, flowing into the pill */}
        <text className="hindi" fontSize="21" fill="var(--ink-faint)" letterSpacing="0.2">
          <textPath href="#kc-left" startOffset="0">
            <animate attributeName="startOffset" from="-1400" to="0" dur="34s" repeatCount="indefinite" />
            {MESSY + MESSY}
          </textPath>
        </text>
        {/* Clean output on an ink band */}
        <use href="#kc-right" stroke="var(--ink)" strokeWidth="46" fill="none" strokeLinecap="round" />
        <text fontSize="17" fontWeight="500" fill="var(--paper)" dy="6" letterSpacing="0.1">
          <textPath href="#kc-right" startOffset="0">
            <animate attributeName="startOffset" from="-1300" to="0" dur="30s" repeatCount="indefinite" />
            <tspan className="hindi">{CLEAN + CLEAN}</tspan>
          </textPath>
        </text>
        {/* Voice pill */}
        <g transform="translate(662 226)">
          <rect x="0" y="0" width="116" height="72" rx="36" fill="var(--ink)" stroke="var(--paper)" strokeWidth="3" />
          <rect x="-3" y="-3" width="122" height="78" rx="39" fill="none" stroke="var(--ink)" strokeWidth="2" />
          {bars.map((h, k) => (
            <rect key={k} x={22 + k * 6} width="3" rx="1.5" fill="var(--paper)" y={36 - h / 2} height={h}>
              {k < 10 && <animate attributeName="height" values={`${h};${Math.max(6, 32 - h)};${h}`} dur={`${0.7 + (k % 4) * 0.18}s`} repeatCount="indefinite" />}
              {k < 10 && <animate attributeName="y" values={`${36 - h / 2};${36 - Math.max(6, 32 - h) / 2};${36 - h / 2}`} dur={`${0.7 + (k % 4) * 0.18}s`} repeatCount="indefinite" />}
            </rect>
          ))}
        </g>
        <text x="720" y="206" textAnchor="middle" fontSize="22" fontWeight="600" fill="var(--ink)" className="hindi">
          कमला बाई वर्मा
        </text>
      </svg>
    </div>
  );
}
