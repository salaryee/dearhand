/**
 * Generates the explicit DEMO placeholder hand illustrations used when DEMO_SEED=true.
 * They are abstract SVG drawings (not real people's hands) — clearly watermarked "DEMO".
 * Run: node scripts/generate-demo-hands.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'demo', 'hands');
fs.mkdirSync(OUT, { recursive: true });

const PALETTES = [
  { bg1: '#C8A274', bg2: '#A87F52', cloth: '#E7DAC4', cuff: '#5E6B5A', skin1: '#E8C2A0', skin2: '#C9966F' },
  { bg1: '#E7DCC8', bg2: '#D2C2A6', cloth: '#C9B699', cuff: '#8A5A3C', skin1: '#EDCBAA', skin2: '#D09E76' },
  { bg1: '#5B5751', bg2: '#3F3C38', cloth: '#8C877D', cuff: '#2F3B48', skin1: '#E6BE9A', skin2: '#C08E66' },
  { bg1: '#B98B5E', bg2: '#946B43', cloth: '#EFE6D6', cuff: '#7B4A3A', skin1: '#F0CFB0', skin2: '#D4A47C' },
  { bg1: '#D9CBB2', bg2: '#BFAE90', cloth: '#A89677', cuff: '#3E4A5A', skin1: '#E9C3A2', skin2: '#C7946C' },
  { bg1: '#8F7A62', bg2: '#6C5A47', cloth: '#E3D6BF', cuff: '#6B4E3D', skin1: '#EDCBA9', skin2: '#CC9B73' },
  { bg1: '#4E4A44', bg2: '#36332F', cloth: '#77726A', cuff: '#3B4A3F', skin1: '#E4BB97', skin2: '#BC8A62' },
  { bg1: '#C7A67B', bg2: '#A58257', cloth: '#EFE5D3', cuff: '#41506A', skin1: '#EAC5A4', skin2: '#C6936B' },
  { bg1: '#E1D5C1', bg2: '#C9B99D', cloth: '#B7A587', cuff: '#7A3F3F', skin1: '#EECBAA', skin2: '#CF9D76' },
  { bg1: '#A57F58', bg2: '#7F5D3D', cloth: '#E9DEC9', cuff: '#2E3A46', skin1: '#E9C29F', skin2: '#C49169' },
  { bg1: '#5D5852', bg2: '#413E3A', cloth: '#8E897F', cuff: '#4A3F36', skin1: '#E7BF9C', skin2: '#C18F67' },
  { bg1: '#CBB08A', bg2: '#AC8C62', cloth: '#F0E7D6', cuff: '#55604E', skin1: '#EFCDAE', skin2: '#D3A37B' },
];

const ANGLES = [-22, -12, -4, 6, 16, 26, -18, -8, 2, 12, 22, -14];
const SCALES = [1.0, 0.94, 1.04, 0.98, 0.92, 1.02, 1.0, 0.95, 1.03, 0.97, 0.9, 1.01];

function handSvg(i) {
  const p = PALETTES[i % PALETTES.length];
  const angle = ANGLES[i % ANGLES.length];
  const scale = SCALES[i % SCALES.length];
  const mirror = i % 2 === 1 ? -1 : 1;
  const id = String(i + 1).padStart(2, '0');
  const skinGrad = `skin${id}`;
  const bgGrad = `bg${id}`;
  const shadow = `sh${id}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800" role="img" aria-label="Demo placeholder hand illustration">
  <defs>
    <linearGradient id="${bgGrad}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.bg1}"/>
      <stop offset="1" stop-color="${p.bg2}"/>
    </linearGradient>
    <linearGradient id="${skinGrad}" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="${p.skin1}"/>
      <stop offset="1" stop-color="${p.skin2}"/>
    </linearGradient>
    <filter id="${shadow}" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="10" dy="18" stdDeviation="18" flood-color="#1c1b18" flood-opacity="0.28"/>
    </filter>
  </defs>

  <rect width="1000" height="800" fill="url(#${bgGrad})"/>
  <!-- table grain -->
  <g stroke="#1c1b18" stroke-opacity="0.06" stroke-width="2">
    <line x1="0" y1="140" x2="1000" y2="120"/>
    <line x1="0" y1="300" x2="1000" y2="270"/>
    <line x1="0" y1="470" x2="1000" y2="460"/>
    <line x1="0" y1="640" x2="1000" y2="620"/>
  </g>

  <!-- folded linen cloth -->
  <g transform="translate(90 80) rotate(-8)">
    <rect x="0" y="0" width="330" height="400" rx="26" fill="${p.cloth}" opacity="0.92"/>
    <rect x="22" y="26" width="286" height="348" rx="18" fill="none" stroke="#1c1b18" stroke-opacity="0.08" stroke-width="3"/>
    <path d="M30 300 Q160 250 300 316" fill="none" stroke="#1c1b18" stroke-opacity="0.09" stroke-width="6" stroke-linecap="round"/>
  </g>

  <!-- hand (back view) -->
  <g transform="translate(575 430) scale(${scale * mirror} ${scale}) rotate(${angle})" filter="url(#${shadow})">
    <!-- forearm / cuff -->
    <rect x="-78" y="210" width="156" height="230" rx="44" fill="url(#${skinGrad})"/>
    <rect x="-100" y="392" width="200" height="120" rx="34" fill="${p.cuff}"/>
    <!-- thumb -->
    <g transform="rotate(-38 -108 30)">
      <rect x="-136" y="-126" width="52" height="176" rx="26" fill="url(#${skinGrad})"/>
    </g>
    <!-- palm -->
    <path d="M-98 -30 Q-112 -116 -58 -126 L54 -126 Q110 -116 98 -30 L88 150 Q84 226 0 232 Q-84 226 -88 150 Z" fill="url(#${skinGrad})"/>
    <!-- fingers -->
    <g transform="rotate(-7 -55 -120)">
      <rect x="-79" y="-322" width="46" height="214" rx="23" fill="url(#${skinGrad})"/>
    </g>
    <g transform="rotate(-2 -8 -126)">
      <rect x="-31" y="-354" width="48" height="244" rx="24" fill="url(#${skinGrad})"/>
    </g>
    <g transform="rotate(4 36 -120)">
      <rect x="15" y="-334" width="46" height="226" rx="23" fill="url(#${skinGrad})"/>
    </g>
    <g transform="rotate(11 78 -88)">
      <rect x="60" y="-282" width="40" height="184" rx="20" fill="url(#${skinGrad})"/>
    </g>
    <!-- knuckle creases -->
    <g fill="none" stroke="#7a4f33" stroke-opacity="0.24" stroke-width="4" stroke-linecap="round">
      <path d="M-66 -196 Q-56 -190 -44 -196"/>
      <path d="M-18 -226 Q-8 -220 4 -226"/>
      <path d="M28 -212 Q38 -206 50 -212"/>
      <path d="M70 -178 Q78 -172 88 -178"/>
      <path d="M-58 -52 Q0 -36 58 -52"/>
      <path d="M-64 44 Q0 62 64 44" stroke-opacity="0.14"/>
    </g>
    <!-- tendon hints -->
    <g fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="5" stroke-linecap="round">
      <path d="M-46 -120 Q-40 -40 -44 60"/>
      <path d="M-4 -126 Q0 -40 -4 70"/>
      <path d="M38 -114 Q42 -36 38 54"/>
    </g>
  </g>
</svg>
`;
}

for (let i = 0; i < 12; i += 1) {
  const file = path.join(OUT, `demo-${String(i + 1).padStart(2, '0')}.svg`);
  fs.writeFileSync(file, handSvg(i));
  console.log('wrote', path.relative(path.join(__dirname, '..'), file));
}
