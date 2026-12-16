// Hand-drawn playful SVG illustrations. All inline (no external assets),
// colored with the brand palette. Decorative pieces are used with Framer Motion.

export function Blob({ className = '', color = '#8b5cf6' }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <path fill={color} d="M42.7,-62.9C54.9,-54.3,64,-41.6,69.6,-27.2C75.2,-12.8,77.3,3.3,73.1,17.8C68.9,32.3,58.4,45.2,45.3,54.9C32.2,64.6,16.1,71.1,-0.6,71.9C-17.3,72.7,-34.6,67.8,-48.3,57.9C-62,48,-72.1,33.1,-75.8,16.7C-79.5,0.3,-76.8,-17.6,-68.4,-31.9C-60,-46.2,-45.9,-56.9,-31.4,-64.9C-16.9,-72.9,-1.9,-78.2,11.9,-75.5C25.7,-72.8,30.5,-71.5,42.7,-62.9Z" transform="translate(100 100)"/>
    </svg>
  );
}

export const Star = ({ className = '', color = '#fbbf24' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill={color}>
    <path d="M12 2l2.6 6.3 6.8.5-5.2 4.4 1.7 6.6L12 16.9 6.1 20.3l1.7-6.6L2.6 9.3l6.8-.5L12 2z"/>
  </svg>
);

export const Cloud = ({ className = '', color = '#ffffff' }) => (
  <svg viewBox="0 0 64 40" className={className} aria-hidden="true" fill={color}>
    <path d="M20 34a12 12 0 0 1 1-24 14 14 0 0 1 26 4 9 9 0 0 1-3 20H20z"/>
  </svg>
);

export const Heart = ({ className = '', color = '#fb7185' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill={color}>
    <path d="M12 21s-7.5-4.6-10-9.3C.6 8.4 2.3 4.5 6 4.5c2.1 0 3.5 1.2 4.5 2.7C11.5 5.7 12.9 4.5 15 4.5c3.7 0 5.4 3.9 4 7.2C19.5 16.4 12 21 12 21z"/>
  </svg>
);

// A cheerful kindergarten scene for the hero.
export function HeroScene({ className = '' }) {
  return (
    <svg viewBox="0 0 400 360" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset="1" stopColor="#fef9c3" />
        </linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb7185" />
          <stop offset="1" stopColor="#f472b6" />
        </linearGradient>
      </defs>

      <rect x="8" y="8" width="384" height="344" rx="40" fill="url(#sky)" />

      {/* sun */}
      <g className="origin-center" style={{ transformOrigin: '330px 70px' }}>
        <circle cx="330" cy="70" r="30" fill="#fbbf24" />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x="328" y="22" width="4" height="14" rx="2" fill="#fbbf24"
            transform={`rotate(${i * 45} 330 70)`} />
        ))}
      </g>

      {/* clouds */}
      <g fill="#ffffff">
        <ellipse cx="90" cy="70" rx="34" ry="18" />
        <ellipse cx="120" cy="78" rx="26" ry="15" />
      </g>

      {/* ground */}
      <path d="M8 280 Q200 240 392 280 L392 320 Q392 352 360 352 L40 352 Q8 352 8 320 Z" fill="#86efac" />

      {/* tree */}
      <rect x="70" y="220" width="14" height="70" rx="6" fill="#b45309" />
      <circle cx="77" cy="210" r="34" fill="#34d399" />
      <circle cx="100" cy="225" r="24" fill="#10b981" />

      {/* building */}
      <rect x="170" y="190" width="150" height="110" rx="14" fill="#ffffff" />
      <path d="M160 195 L245 140 L330 195 Z" fill="url(#roof)" />
      <rect x="238" y="110" width="4" height="34" fill="#a16207" />
      <path d="M242 112 l26 8 -26 8 z" fill="#fbbf24" />
      <rect x="230" y="250" width="34" height="50" rx="6" fill="#8b5cf6" />
      <circle cx="256" cy="275" r="3" fill="#fde68a" />
      <rect x="186" y="214" width="30" height="26" rx="5" fill="#38bdf8" />
      <rect x="276" y="214" width="30" height="26" rx="5" fill="#38bdf8" />

      {/* kids */}
      <g>
        <circle cx="120" cy="286" r="13" fill="#fcd9b6" />
        <path d="M107 300 q13 -16 26 0 l0 10 -26 0 z" fill="#fb7185" />
      </g>
      <g>
        <circle cx="356" cy="290" r="12" fill="#f8c9a0" />
        <path d="M344 303 q12 -15 24 0 l0 8 -24 0 z" fill="#38bdf8" />
      </g>
    </svg>
  );
}
