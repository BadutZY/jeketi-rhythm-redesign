/* ==========================================================================
   NOTE THEMES
   --------------------------------------------------------------------------
   Warna note default dan tema warna khusus lagu.
   ========================================================================== */

const NOTE_COLS = [
  { top: '#ffd2e6', bot: '#ff6ba6', glow: 'rgba(255,107,166,0.9)', hi: 'rgba(255,255,255,0.85)', lo: 'rgba(140,20,70,0.5)', hex: '#ff6ba6' },
  { top: '#d2eaff', bot: '#4da8ff', glow: 'rgba(77,168,255,0.9)',  hi: 'rgba(255,255,255,0.85)', lo: 'rgba(20,70,160,0.5)', hex: '#4da8ff' },
  { top: '#fff2b0', bot: '#ffcc33', glow: 'rgba(255,204,51,0.9)',  hi: 'rgba(255,255,255,0.9)',  lo: 'rgba(160,100,0,0.5)', hex: '#ffcc33' },
  { top: '#B84A9E', bot: '#4A0A3E', glow: 'rgba(190,60,170,0.95)', hi: 'rgba(255,180,240,0.6)',  lo: 'rgba(40,0,30,0.65)',  hex: '#c040a8' },
];

const crimsonNote = (top, bot, glow) => ({ top, bot, glow, hi: 'rgba(255,225,230,0.85)', lo: 'rgba(80,0,15,0.55)', hex: bot });
const whiteNote = (top, bot, glow) => ({ top, bot, glow, hi: 'rgba(255,255,255,0.8)', lo: 'rgba(120,135,180,0.4)', hex: bot });
const THEMES = {
  crimson: {
    hex: '#dc143c', lane: '#dc143c',
    atmo: 'radial-gradient(ellipse at 50% 38%,rgba(190,12,48,0.34) 0%,rgba(120,6,32,0.46) 45%,rgba(40,0,10,0.72) 100%)',
    pulse: 'radial-gradient(ellipse at 50% 60%,rgba(255,30,70,0.55),rgba(160,0,30,0) 70%)', flash: 'rgba(255,40,80,0.38)',
    notes: [null,
      crimsonNote('#ff8da1', '#dc143c', 'rgba(220,20,60,0.9)'),
      crimsonNote('#ff6f88', '#d10a30', 'rgba(230,15,55,0.95)'),
      crimsonNote('#ff5a78', '#b80026', 'rgba(240,10,50,0.95)')],
    fx: { perfect: '#ff5a78', great: '#dc143c', good: '#b0122f' },
    petals: ['#ff4d6d', '#dc143c', '#e8284a', '#c1122f', '#ff2a52'],
    track: ['rgba(60,0,14,0)', 'rgba(90,6,26,0.55)', 'rgba(130,10,36,0.78)'],
    edge: 'rgba(255,90,120,0.2)', rail: 'rgba(255,170,185,0.9)', railGlow: 'rgba(220,20,60,0.95)',
    padLine: 'rgba(255,190,200,0.85)', recStroke: 'rgba(220,20,60,0.75)',
    atmoOpacity: [0.55, 0.65, 0.78, 0.9, 1],
  },
  white: {
    hex: '#e9efff', lane: '#ff6ba6',
    atmo: 'radial-gradient(ellipse at 50% -8%,rgba(236,242,255,0.30) 0%,rgba(205,218,255,0.12) 42%,rgba(190,205,255,0) 75%),radial-gradient(ellipse at 50% 108%,rgba(225,234,255,0.16) 0%,rgba(225,234,255,0) 55%)',
    pulse: 'radial-gradient(ellipse at 50% 100%,rgba(232,240,255,0.26) 0%,transparent 62%)', flash: 'rgba(232,240,255,0.18)',
    notes: [null,
      whiteNote('#ffffff', '#dfe7fb', 'rgba(225,235,255,0.55)'),
      whiteNote('#ffffff', '#e6edff', 'rgba(230,238,255,0.72)'),
      whiteNote('#ffffff', '#eef3ff', 'rgba(238,244,255,0.88)')],
    fx: { perfect: '#f4f7ff', great: '#dfe7fb', good: '#c9d6f5' },
    petals: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], petalShape: 'feather',
    track: ['rgba(20,8,40,0)', 'rgba(34,12,60,0.55)', 'rgba(70,18,80,0.78)'],
    edge: 'rgba(255,170,215,0.16)', rail: 'rgba(255,196,228,0.9)', railGlow: 'rgba(255,107,166,0.9)',
    padLine: 'rgba(255,205,230,0.85)', recStroke: 'rgba(255,107,166,0.65)',
    atmoOpacity: [0.5, 0.62, 0.76, 0.9, 1],
  },
};
const popNote = (top, bot, glow, lo) => ({ top, bot, glow, hi: 'rgba(255,255,255,0.4)', lo, hex: bot });
THEMES.popfight = {
  hex: '#f59cc6', lane: '#f7c6dd',
  atmo: 'repeating-conic-gradient(from 0deg at 50% 36%,rgba(255,175,218,0.16) 0deg 8deg,rgba(255,215,238,0.07) 8deg 16deg,rgba(255,255,255,0) 16deg 24deg),' +
        'radial-gradient(ellipse at 50% 30%,rgba(130,222,222,0.62) 0%,rgba(104,196,212,0.66) 50%,rgba(122,152,208,0.74) 100%)',
  pulse: 'radial-gradient(ellipse at 50% 62%,rgba(255,175,218,0.3),rgba(255,150,205,0) 70%)', flash: 'rgba(255,195,228,0.16)',
  notes: [
    popNote('#c9f4f1', '#4fcfd0', 'rgba(80,205,208,0.65)', 'rgba(20,100,130,0.45)'),
    popNote('#fff4c8', '#f6d56e', 'rgba(246,213,110,0.6)', 'rgba(150,100,0,0.45)'),
    popNote('#ffe3d1', '#ffab8a', 'rgba(255,171,138,0.6)', 'rgba(150,70,30,0.45)'),
    popNote('#f2ecff', '#cbbff6', 'rgba(203,191,246,0.6)', 'rgba(70,60,130,0.45)')],
  fx: { perfect: '#ffe58f', great: '#6fd9dd', good: '#d9f3ee' },
  petals: ['#ffb3d4', '#7fe0e0', '#ffe6a3', '#ff9cc8', '#a8e6e8'], petalShape: 'bead',
  track: ['rgba(210,90,160,0.28)', 'rgba(215,95,165,0.55)', 'rgba(205,85,155,0.7)'],
  edge: 'rgba(170,240,240,0.3)', rail: 'rgba(190,240,240,0.75)', railGlow: 'rgba(110,220,225,0.55)',
  padLine: 'rgba(255,235,245,0.65)', recStroke: 'rgba(255,240,248,0.6)',
  atmoOpacity: [0.9, 0.9, 0.9, 0.9, 0.9],
};
const bwWhite = { top: '#ffffff', bot: '#e4e8f4', glow: 'rgba(235,240,255,0.5)', hi: 'rgba(255,255,255,0.85)', lo: 'rgba(120,130,170,0.35)', hex: '#e6e9f4' };
const bwBlack = { top: '#4a4a56', bot: '#1d1d25', glow: 'rgba(225,225,240,0.5)', hi: 'rgba(255,255,255,0.3)', lo: 'rgba(0,0,0,0.55)', hex: '#5e5e6c', rim: 'rgba(235,235,248,0.65)' };
THEMES.blackwhite = {
  hex: '#ececf6', lane: '#ececf6', byLane: true, mixPetals: true,
  atmo: 'linear-gradient(90deg,rgba(255,255,255,0.07) 0%,rgba(255,255,255,0) 45%,rgba(0,0,0,0) 55%,rgba(0,0,0,0.2) 100%)',
  pulse: 'radial-gradient(ellipse at 50% 100%,rgba(235,235,245,0.2) 0%,transparent 62%)', flash: 'rgba(235,235,245,0.12)',
  notes: [bwWhite, bwWhite, bwBlack, bwBlack],
  fx: { perfect: '#ffffff', great: '#dcdce8', good: '#b0b0c2' },
  petals: ['#ffffff', '#2a2a33', '#f0f0f5', '#1f1f27'],
  track: ['rgba(20,8,40,0)', 'rgba(34,12,60,0.55)', 'rgba(70,18,80,0.78)'],
  edge: 'rgba(255,170,215,0.16)', rail: 'rgba(255,196,228,0.9)', railGlow: 'rgba(255,107,166,0.9)',
  padLine: 'rgba(255,205,230,0.85)', recStroke: 'rgba(255,107,166,0.65)',
  atmoOpacity: [1, 1, 1, 1, 1],
};
THEMES.kusuka = {
  hex: '#ff6ba6', lane: '#ff6ba6',
  atmo: 'radial-gradient(circle,#fff6fa 0 3.5px,transparent 4.5px) 0 0/30px 30px,' +
        'radial-gradient(circle,#fff6fa 0 3.5px,transparent 4.5px) 15px 15px/30px 30px,' +
        '#ffe4ee',
  pulse: 'radial-gradient(ellipse at 50% 100%,rgba(255,255,255,0.3) 0%,transparent 62%)', flash: 'rgba(255,255,255,0.15)',
  notes: [],
  fx: { perfect: '#ffffff', great: '#8ec5f4', good: '#c9b8ff' },
  petals: ['#ffffff', '#cfe6ff', '#ffffff', '#e4f1ff'], petalShape: 'bead',
  track: ['rgba(20,8,40,0)', 'rgba(34,12,60,0.55)', 'rgba(70,18,80,0.78)'],
  edge: 'rgba(255,170,215,0.16)', rail: 'rgba(255,196,228,0.9)', railGlow: 'rgba(255,107,166,0.9)',
  padLine: 'rgba(255,205,230,0.85)', recStroke: 'rgba(255,107,166,0.65)',
  atmoOpacity: [1, 1, 1, 1, 1],
};
let TH = null;
let COLS_NOW = NOTE_COLS;
const noteCols = () => COLS_NOW;
const ACCENT = () => (TH ? TH.hex : '#ff6ba6');
const _rgbCache = {};
