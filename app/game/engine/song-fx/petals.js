/* ==========================================================================
   PETALS
   --------------------------------------------------------------------------
   Hujan kelopak bunga (efek latar umum).
   ========================================================================== */

const petals = (() => {
  const cv = mk('canvas', 'petals');
  const ctx = cv.getContext ? cv.getContext('2d') : null;
  const DEFAULT_COLORS = ['#ffb3d1', '#ffb3d1', '#9fd0ff', '#ffe08a', '#d98cff'];
  let COLORS = DEFAULT_COLORS;
  const SAKURA_COLORS = ['#ff80b0', '#ff93bd', '#ff6fa6', '#ff9fc6'];
  let sakuraMode = false, themeCols = null, themeShape = null, themeMix = false;
  function applyColors() {
    COLORS = sakuraMode ? SAKURA_COLORS : (themeCols || DEFAULT_COLORS);
    mixPal = sakuraMode || !!(themeCols && themeMix);
    shape = sakuraMode ? null : ((themeCols && themeShape) || null);
  }
  let mixPal = false;
  const TARGETS = COARSE ? [4, 6, 9, 12, 16] : [8, 14, 22, 32, 44];
  const PETAL_SCALE = 0.7;
  const sprites = [];
  const list = [];
  let w = 0, h = 0, dpr = 1, tier = 0, quality = 0.3, dirty = false;

  function makeSprite(color) {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(16, 16);
    g.fillStyle = color;
    g.globalAlpha = 0.95;
    g.beginPath();
    g.moveTo(0, 13);
    g.bezierCurveTo(-14, 3, -10, -14, 0, -8);
    g.bezierCurveTo(10, -14, 14, 3, 0, 13);
    g.fill();
    const n = parseInt(color.slice(1), 16);
    if (color.length === 7 && ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 90) {
      g.globalAlpha = 0.5; g.strokeStyle = '#e8e8f2'; g.lineWidth = 1.3; g.stroke();
    }
    g.globalAlpha = 0.5;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(-2, -2, 3, 6, -0.4, 0, Math.PI * 2);
    g.fill();
    return c;
  }
  let heartMode = false;
  const HEART_N = COARSE ? [3, 4, 6, 9, 12] : [5, 9, 14, 20, 28];
  const HEART_BASE = 0.675;
  const HEART_AMP = [0.08, 0.11, 0.14, 0.18, 0.22];
  const HEART_RATE = [0.9, 1.05, 1.2, 1.4, 1.65];
  const BEAT_N = 64;
  const BEAT = new Float32Array(BEAT_N);
  for (let i = 0; i < BEAT_N; i++) {
    const x = i / BEAT_N;
    const lub = x < 0.22 ? Math.sin(x / 0.22 * Math.PI) : 0;
    const dub = x > 0.3 && x < 0.5 ? Math.sin((x - 0.3) / 0.2 * Math.PI) * 0.6 : 0;
    BEAT[i] = Math.max(lub, dub);
  }
  function makeHeart() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(32, 33);
    const path = () => {
      g.beginPath();
      g.moveTo(0, 17);
      g.bezierCurveTo(-24, 1, -17, -17, 0, -7);
      g.bezierCurveTo(17, -17, 24, 1, 0, 17);
      g.closePath();
    };
    g.shadowColor = 'rgba(255,105,170,0.95)'; g.shadowBlur = 11;
    g.fillStyle = '#ff6fa8'; g.globalAlpha = 0.9;
    path(); g.fill();
    g.shadowBlur = 5; g.globalAlpha = 0.6;
    path(); g.fill();
    g.shadowBlur = 0;
    const grad = g.createRadialGradient(-6, -8, 2, 0, 0, 24);
    grad.addColorStop(0, '#ffa6cf');
    grad.addColorStop(1, '#ff5c9d');
    g.fillStyle = grad; g.globalAlpha = 0.96;
    path(); g.fill();
    g.globalAlpha = 0.55; g.strokeStyle = '#ffd0e4'; g.lineWidth = 1.4;
    path(); g.stroke();
    g.globalAlpha = 0.6; g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(-9, -8, 4, 2.4, -0.6, 0, Math.PI * 2); g.fill();
    return c;
  }
  let textMode = false;
  function makeTextSprite(color, text) {
    const c = document.createElement('canvas');
    const g = c.getContext ? c.getContext('2d') : null;
    const font = '900 30px system-ui, "Segoe UI", Arial, sans-serif';
    if (!g) { c.width = c.height = 32; return c; }
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 14;
    c.height = 44;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 6; g.strokeStyle = 'rgba(40,10,60,0.45)';
    g.strokeText(text, c.width / 2, c.height / 2 + 1);
    g.fillStyle = color; g.globalAlpha = 0.97;
    g.fillText(text, c.width / 2, c.height / 2 + 1);
    return c;
  }
  function makeFeather(color) {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(20, 20);
    g.shadowColor = 'rgba(235,242,255,0.9)'; g.shadowBlur = 5;
    g.fillStyle = color; g.globalAlpha = 0.9;
    g.beginPath();
    g.moveTo(0, -15);
    g.bezierCurveTo(-10, -10, -10, 4, -1, 14);
    g.lineTo(1, 14);
    g.bezierCurveTo(10, 4, 10, -10, 0, -15);
    g.fill();
    g.shadowBlur = 0; g.globalAlpha = 0.55;
    g.strokeStyle = 'rgba(165,180,215,1)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 17); g.stroke();
    g.globalAlpha = 0.3; g.lineWidth = 0.8;
    g.beginPath();
    for (let y = -9; y <= 7; y += 4) { g.moveTo(0, y); g.lineTo(-6.5, y + 4.5); g.moveTo(0, y); g.lineTo(6.5, y + 4.5); }
    g.stroke();
    return c;
  }
  let fruitMode = false;
  const FRUIT_SET = [0, 1, 2, 3, 3];
  const FRUIT_KINDS = 6;
  const fruitSets = [];
  function paintFruit(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(24, 24);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const leaf = (x, y, rot) => { g.fillStyle = '#3fae49'; g.beginPath(); g.ellipse(x, y, 5, 2.5, rot, 0, Math.PI * 2); g.fill(); };
    const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    if (kind === 0) {
      g.fillStyle = '#e8283c';
      g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(-14, 2, -11, -9, 0, -8); g.bezierCurveTo(11, -9, 14, 2, 0, 13); g.fill();
      [[-4, -2], [4, -2], [0, 3], [-5, 4], [5, 4], [0, -5]].forEach(p => dot(p[0], p[1], 1, '#ffe27a'));
      leaf(-4, -9, 0.5); leaf(4, -9, -0.5); leaf(0, -11, 1.57);
    } else if (kind === 1) {
      g.beginPath(); g.arc(0, -6, 15, 0.2 * Math.PI, 0.8 * Math.PI);
      g.strokeStyle = '#b8860b'; g.lineWidth = 10; g.stroke();
      g.strokeStyle = '#ffd43b'; g.lineWidth = 7; g.stroke();
      dot(-11.5, 4.5, 2, '#6b4a1a'); dot(11.5, 4.5, 2, '#6b4a1a');
    } else if (kind === 2) {
      g.fillStyle = '#e02f3a';
      g.beginPath(); g.arc(-5, 1, 9, 0, Math.PI * 2); g.arc(5, 1, 9, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(0, 7, 10, 7, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#6b4a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -6); g.lineTo(1, -13); g.stroke();
      leaf(6, -11, -0.5);
      g.globalAlpha = 0.5; dot(-7, -1, 2.5, '#fff'); g.globalAlpha = 1;
    } else if (kind === 3) {
      g.fillStyle = '#2e9e4f'; g.beginPath(); g.arc(0, -4, 14, 0, Math.PI); g.closePath(); g.fill();
      g.fillStyle = '#ff5d73'; g.beginPath(); g.arc(0, -4, 10.5, 0, Math.PI); g.closePath(); g.fill();
      [[-5, 1], [0, 4], [5, 1]].forEach(p => dot(p[0], p[1], 1.3, '#3a1b1b'));
    } else if (kind === 4) {
      g.strokeStyle = '#4a8f2f'; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(-6, 4); g.quadraticCurveTo(-3, -8, 3, -13); g.moveTo(6, 6); g.quadraticCurveTo(5, -6, 3, -13); g.stroke();
      dot(-6, 7, 6, '#d0102f'); dot(6, 9, 6, '#d0102f');
      g.globalAlpha = 0.55; dot(-8, 5, 1.8, '#fff'); dot(4, 7, 1.8, '#fff'); g.globalAlpha = 1;
    } else if (kind === 5) {
      dot(0, 1, 12, '#ff9f1c');
      g.globalAlpha = 0.5; dot(-4, -3, 3, '#fff'); g.globalAlpha = 1;
      dot(0, -10, 1.3, '#a85a00'); leaf(4, -11, -0.4);
    } else {
      g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(-5, -14, -6, -6, -10, 1); g.bezierCurveTo(-14, 9, -6, 15, 0, 15); g.bezierCurveTo(6, 15, 14, 9, 10, 1); g.bezierCurveTo(6, -6, 5, -14, 0, -14);
      g.fillStyle = '#2f5d1e'; g.fill();
      g.save(); g.translate(0, 2); g.scale(0.78, 0.78); g.translate(0, -2); g.fillStyle = '#c4e07a'; g.fill(); g.restore();
      dot(0, 6, 5, '#7a4a21');
      g.globalAlpha = 0.5; dot(-1.5, 4.5, 1.6, '#fff'); g.globalAlpha = 1;
    }
    return c;
  }
  function glowFruit(src, color) {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.shadowColor = color; g.shadowBlur = 8;
    g.drawImage(src, 0, 0);
    g.shadowBlur = 0;
    g.drawImage(src, 0, 0);
    return c;
  }
  function buildFruit() {
    fruitSets.length = 0;
    const fr = [], av = paintFruit(-1);
    for (let k = 0; k < FRUIT_KINDS; k++) fr.push(paintFruit(k));
    fruitSets.push(fr);
    fruitSets.push(fr.map(s => glowFruit(s, 'rgba(255,244,190,0.95)')));
    fruitSets.push(fr.map(() => av));
    const gav = glowFruit(av, 'rgba(170,240,90,0.95)');
    fruitSets.push(fr.map(() => gav));
  }
  let noteMode = false;
  const noteSprites = [];
  function makeNote(color, variant) {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(20, 20);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const shapeIt = (col, grow) => {
      g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 2.2 + grow;
      if (variant === 0) {
        g.beginPath(); g.ellipse(-4, 9, 5 + grow / 2, 3.7 + grow / 2, -0.45, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(0.6, 8); g.lineTo(0.6, -12); g.stroke();
        g.beginPath(); g.moveTo(0.6, -12); g.bezierCurveTo(1, -6, 9, -6, 8, 1); g.stroke();
      } else {
        g.beginPath(); g.ellipse(-8, 10, 4.6 + grow / 2, 3.4 + grow / 2, -0.45, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(5, 7, 4.6 + grow / 2, 3.4 + grow / 2, -0.45, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(-4, 9); g.lineTo(-4, -10); g.moveTo(9, 6); g.lineTo(9, -13); g.stroke();
        g.lineWidth = 4.2 + grow; g.beginPath(); g.moveTo(-4, -10); g.lineTo(9, -13); g.stroke();
      }
    };
    g.globalAlpha = 0.45; shapeIt('rgba(40,10,60,1)', 2.2);
    g.globalAlpha = 0.97; shapeIt(color, 0);
    return c;
  }
  let indoMode = false;
  const INDO_SET = [0, 0, 1, 2, 2];
  const indoSets = [];
  function paintIndo(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 56;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(28, 28);
    if (kind === 0) {
      const w = 30, hh = 20, wv = 2.2;
      const edge = (x, y) => y + Math.sin((x / w + 0.5) * Math.PI * 2) * wv;
      g.beginPath();
      g.moveTo(-w / 2, edge(-w / 2, -hh / 2));
      for (let x = -w / 2; x <= w / 2; x += 3) g.lineTo(x, edge(x, -hh / 2));
      for (let x = w / 2; x >= -w / 2; x -= 3) g.lineTo(x, edge(x, hh / 2));
      g.closePath();
      g.save(); g.clip();
      g.fillStyle = '#e70011'; g.fillRect(-w / 2 - 2, -hh / 2 - 4, w + 4, hh / 2 + 4);
      g.fillStyle = '#ffffff'; g.fillRect(-w / 2 - 2, 0, w + 4, hh / 2 + 4);
      g.restore();
      g.strokeStyle = 'rgba(40,10,60,0.45)'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = '#6b4a1a'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-w / 2 - 1.5, -hh / 2 - 3); g.lineTo(-w / 2 - 1.5, hh / 2 + 9); g.stroke();
    } else {
      g.font = '32px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('\u{1F480}', 0, 2);
    }
    return c;
  }
  function glowIcon(src, blur, passes, col) {
    const c = document.createElement('canvas');
    c.width = c.height = 56;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.shadowColor = col || 'rgba(255,255,255,0.95)'; g.shadowBlur = blur;
    for (let i = 0; i < passes; i++) g.drawImage(src, 0, 0);
    g.shadowBlur = 0;
    g.drawImage(src, 0, 0);
    return c;
  }
  function buildIndo() {
    indoSets.length = 0;
    const base = [paintIndo(0), paintIndo(1)];
    indoSets.push(base);
    indoSets.push(base.map(s => glowIcon(s, 7, 1)));
    indoSets.push(base.map(s => glowIcon(s, 14, 2)));
  }
  let roachMode = false;
  const ROACH_SET = [0, 0, 0, 0, 0];
  const roachSets = [];
  function paintRoach(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 56;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(28, 29);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const legs = (col, lw) => {
      g.strokeStyle = col; g.lineWidth = lw;
      [[-5, -9, 4], [-6, 0, 7], [-5, 8, 10]].forEach(l => {
        for (let s = -1; s <= 1; s += 2) {
          g.beginPath(); g.moveTo(s * 5, l[1]); g.lineTo(s * 12, l[1] + (l[2] - 6) * 0.6 - 3); g.lineTo(s * 16, l[1] + l[2] * 0.5); g.stroke();
        }
      });
    };
    const ants = (col, lw) => {
      g.strokeStyle = col; g.lineWidth = lw;
      const sw = kind ? 1 : -1;
      g.beginPath(); g.moveTo(-2, -13); g.quadraticCurveTo(-9, -22, -10 + sw * 3, -26); g.stroke();
      g.beginPath(); g.moveTo(2, -13); g.quadraticCurveTo(9, -22, 10 + sw * 3, -26); g.stroke();
    };
    const body = (col) => {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(0, 3, 8.5, 13, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(0, -9, 6.2, 4.6, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(0, -13, 3.2, 3, 0, 0, Math.PI * 2); g.fill();
    };
    g.globalAlpha = 0.45;
    legs('rgba(40,10,60,1)', 4.2); ants('rgba(40,10,60,1)', 3.4);
    g.save(); g.translate(0, 0); g.scale(1.18, 1.1); body('rgba(40,10,60,1)'); g.restore();
    g.globalAlpha = 1;
    legs('#4a2610', 2); ants('#4a2610', 1.5);
    body('#6b3b1b');
    g.fillStyle = '#93582b';
    g.beginPath(); g.ellipse(0, -9, 5, 3.4, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3d1f0d'; g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 15); g.stroke();
    g.beginPath(); g.moveTo(-6.5, 0); g.quadraticCurveTo(-8, 9, -3, 15); g.stroke();
    g.beginPath(); g.moveTo(6.5, 0); g.quadraticCurveTo(8, 9, 3, 15); g.stroke();
    g.globalAlpha = 0.3; g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(-3.2, 3, 1.8, 6, 0.1, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    return c;
  }
  function buildRoach() {
    roachSets.length = 0;
    const base = [paintRoach(0), paintRoach(1)];
    roachSets.push(base);
  }
  let sunMode = false;
  const SUN_SET = [0, 0, 0, 0, 0];
  const SUN_N = COARSE ? [3, 3, 4, 5, 5] : [5, 5, 7, 9, 9];
  const sunSets = [];
  function paintSunflower() {
    const c = document.createElement('canvas');
    c.width = c.height = 56;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(28, 28);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const N = 15, petalsList = [];
    for (let i = 0; i < N; i++) {
      petalsList.push({
        a: (Math.PI * 2 * i) / N + (rnd() - 0.5) * 0.28,
        d: 12 + rnd() * 3.5,
        rx: 5.2 + rnd() * 6.6,
        ry: 2.4 + rnd() * 2.2,
        back: rnd() < 0.4,
      });
    }
    g.fillStyle = 'rgba(40,10,60,0.4)';
    for (const p of petalsList) {
      g.save(); g.rotate(p.a); g.translate(p.d + 0.6, 0);
      g.beginPath(); g.ellipse(0, 0, p.rx + 0.7, p.ry + 0.7, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    for (const pass of [true, false]) {
      g.fillStyle = pass ? '#f2a900' : '#ffd21f';
      for (const p of petalsList) {
        if (p.back !== pass) continue;
        g.save(); g.rotate(p.a); g.translate(p.d, 0);
        g.beginPath(); g.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
    g.fillStyle = '#6b3d12';
    g.beginPath(); g.arc(0, 0, 7.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4a2810';
    g.beginPath(); g.arc(0, 0, 4.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8f5a24';
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 1 + (i % 3) * 1.8;
      g.beginPath(); g.arc(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6, 0.9, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 0.3; g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(-2.5, -3, 2, 1.2, -0.5, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    return c;
  }
  function buildSunflower() {
    sunSets.length = 0;
    sunSets.push([paintSunflower()]);
  }
  function makeBead(color) {
    const c = document.createElement('canvas');
    c.width = c.height = 36;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(18, 18);
    g.fillStyle = color; g.globalAlpha = 0.95;
    g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.14; g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 0.28;
    g.beginPath(); g.ellipse(-4, -5, 3.2, 2, -0.6, 0, Math.PI * 2); g.fill();
    return c;
  }
  let chocoMode = false;
  const chocoSprites = [];
  const CHOCO_N = COARSE ? [6, 6, 10, 15, 15] : [12, 12, 22, 36, 36];
  function makeChoco(variant) {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(24, 24);
    g.lineJoin = 'round';
    const bw = 24, bh = 34;
    const rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
    g.fillStyle = 'rgba(40,10,60,0.4)'; rr(-bw / 2 - 1.5, -bh / 2 - 1.5, bw + 3, bh + 3, 4); g.fill();
    g.fillStyle = '#5a3420'; rr(-bw / 2, -bh / 2, bw, bh, 3); g.fill();
    const cw = bw / 3, ch = bh / 4;
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      const x = -bw / 2 + k * cw, y = -bh / 2 + r * ch;
      g.fillStyle = '#7b4a2d'; rr(x + 1, y + 1, cw - 2, ch - 2, 1.5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 1.5, y + 1.5, cw - 3, 1.2);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 1.5, y + ch - 2.7, cw - 3, 1.2);
    }
    if (variant === 1) {
      g.save();
      rr(-bw / 2, -bh / 2, bw, bh, 3); g.clip();
      g.fillStyle = '#d9a441';
      g.beginPath(); g.moveTo(-bw / 2, 2);
      for (let x = -bw / 2, i = 0; x <= bw / 2 + 4; x += 4, i++) g.lineTo(x, i % 2 ? 4 : 0);
      g.lineTo(bw / 2, bh / 2); g.lineTo(-bw / 2, bh / 2); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-bw / 2, 9, bw, 2);
      g.fillStyle = '#b3282d'; g.fillRect(-bw / 2, 13, bw, 4);
      g.restore();
    }
    return c;
  }
  let spellMode = false;
  const spl = [];
  const spSpr = { streak: null, ember: null, star: null };
  function buildSpell() {
    if (spSpr.streak) return;
    let c = document.createElement('canvas'), g;
    c.width = 96; c.height = 16;
    if ((g = c.getContext ? c.getContext('2d') : null)) {
      const gr = g.createLinearGradient(0, 0, 96, 0);
      gr.addColorStop(0, 'rgba(255,100,15,0)'); gr.addColorStop(0.5, 'rgba(255,135,35,0.4)'); gr.addColorStop(0.88, 'rgba(255,190,90,0.9)'); gr.addColorStop(1, 'rgba(255,244,205,1)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, 8); g.lineTo(84, 3); g.quadraticCurveTo(96, 8, 84, 13); g.closePath(); g.fill();
      const hg = g.createRadialGradient(88, 8, 0, 88, 8, 8);
      hg.addColorStop(0, 'rgba(255,240,200,0.95)'); hg.addColorStop(1, 'rgba(255,150,40,0)');
      g.fillStyle = hg; g.fillRect(78, 0, 18, 16);
    }
    spSpr.streak = c;
    c = document.createElement('canvas'); c.width = c.height = 32;
    if ((g = c.getContext ? c.getContext('2d') : null)) {
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,245,215,1)'); gr.addColorStop(0.3, 'rgba(255,190,90,0.85)'); gr.addColorStop(0.7, 'rgba(255,120,30,0.25)'); gr.addColorStop(1, 'rgba(255,100,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    }
    spSpr.ember = c;
    c = document.createElement('canvas'); c.width = c.height = 40;
    if ((g = c.getContext ? c.getContext('2d') : null)) {
      g.translate(20, 20);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 10);
      rg.addColorStop(0, 'rgba(255,240,200,0.95)'); rg.addColorStop(1, 'rgba(255,150,40,0)');
      g.fillStyle = rg; g.fillRect(-20, -20, 40, 40);
      for (let k = 0; k < 2; k++) {
        const lg = g.createLinearGradient(-19, 0, 19, 0);
        lg.addColorStop(0, 'rgba(255,200,110,0)'); lg.addColorStop(0.5, 'rgba(255,236,185,0.95)'); lg.addColorStop(1, 'rgba(255,200,110,0)');
        g.fillStyle = lg; g.fillRect(-19, -1, 38, 2);
        g.rotate(Math.PI / 2);
      }
    }
    spSpr.star = c;
  }
  const SPELL_N = COARSE ? [8, 10, 18, 30, 36] : [14, 18, 34, 56, 64];
  function spawnSpell(fast) {
    const p = { x: Math.random() * w, y: Math.random() * h, a: -1.57 + (Math.random() - 0.5) * 1.6, sp: 6 + Math.random() * 12, age: 0, life: 2 + Math.random() * 2.4, s: 0.5 + Math.random() * 0.8, kind: Math.random() < 0.55 ? 1 : 2, rise: 6 + Math.random() * 14, ph: Math.random() * 6.283 };
    if (fast) p.life *= 0.7;
    spl.push(p);
  }
  function updateSpell(dt, t) {
    tier = t;
    const sec = Math.min(dt, 100) / 1000;
    const want = reduceMotion ? 0 : Math.round(SPELL_N[tier] * quality * PETAL_SCALE);
    if (want === 0 && !spl.length) {
      if (dirty) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); dirty = false; }
      return;
    }
    for (let k = 0; k < 3 && spl.length < want; k++) if (Math.random() < 0.5) spawnSpell(false);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    dirty = true;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = spl.length - 1; i >= 0; i--) {
      const p = spl[i];
      p.age += sec;
      const u = p.age / p.life;
      if (u >= 1) { spl.splice(i, 1); continue; }
      const fade = Math.min(1, u / 0.25) * Math.min(1, (1 - u) / 0.4);
      p.x += Math.cos(p.a) * p.sp * sec; p.y += Math.sin(p.a) * p.sp * sec - p.rise * sec;
      if (p.y < -60) { spl.splice(i, 1); continue; }
      const tw = 0.7 + 0.3 * Math.sin(p.age * 9 + p.ph);
      ctx.globalAlpha = 0.9 * fade * tw;
      if (p.kind === 1) {
        const d = 15 * p.s * tw;
        ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
        ctx.drawImage(spSpr.ember, -d / 2, -d / 2, d, d);
      } else {
        const d = 22 * p.s * tw, rot = p.age * 1.2, ca = Math.cos(rot) * dpr, sa = Math.sin(rot) * dpr;
        ctx.setTransform(ca, sa, -sa, ca, p.x * dpr, p.y * dpr);
        ctx.drawImage(spSpr.star, -d / 2, -d / 2, d, d);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  let planeMode = false;
  const pln = [];
  const planeSprites = [];
  const PLANE_N = COARSE ? [2, 2, 3, 4, 4] : [2, 2, 4, 5, 5];
  function paintPlane(kind) {
    const c = document.createElement('canvas');
    c.width = 72; c.height = 48;
    const g = c.getContext ? c.getContext('2d') : null;
    if (!g) return c;
    g.translate(36, 24);
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(40,10,60,0.4)'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(30, 0); g.lineTo(-30, -17); g.lineTo(-24, 0); g.lineTo(-30, 17); g.closePath(); g.stroke();
    g.fillStyle = kind ? '#eaf3ff' : '#ffffff';
    g.beginPath(); g.moveTo(30, 0); g.lineTo(-30, -17); g.lineTo(-23, -1.5); g.closePath(); g.fill();
    g.fillStyle = kind ? '#c9dcf2' : '#dde4ec';
    g.beginPath(); g.moveTo(30, 0); g.lineTo(-30, 17); g.lineTo(-23, 1.5); g.closePath(); g.fill();
    g.fillStyle = kind ? '#9fb6d3' : '#aab6c6';
    g.beginPath(); g.moveTo(30, 0); g.lineTo(-23, -1.5); g.lineTo(-27, 0); g.lineTo(-23, 1.5); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(110,125,150,0.45)'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(30, 0); g.lineTo(-26, -8.5); g.moveTo(30, 0); g.lineTo(-26, 8.5); g.stroke();
    return c;
  }
  function buildPlane() {
    planeSprites.length = 0;
    planeSprites.push(paintPlane(0), paintPlane(1));
  }
  function spawnPlane() {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const s = 0.65 + Math.random() * 0.45;
    pln.push({
      x: dir > 0 ? -50 - Math.random() * 60 : w + 50 + Math.random() * 60,
      y: h * (0.06 + Math.random() * 0.55),
      dir, s,
      v0: 34 + 36 * s + Math.random() * 12,
      glide: 0.07 + Math.random() * 0.07,
      amp: 0.22 + Math.random() * 0.18,
      phase: Math.random() * 6.28,
      freq: 0.8 + Math.random() * 0.5,
      bank: Math.random() * 6.28,
      flut: Math.random() * 6.28,
      a: 0.85 + Math.random() * 0.12,
      kind: Math.random() < 0.7 ? 0 : 1,
    });
  }
  function updatePlane(dt, t) {
    tier = t;
    const sec = Math.min(dt, 50) / 1000;
    const want = target();
    if (want === 0 && !pln.length) {
      if (dirty) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); dirty = false; }
      return;
    }
    if (pln.length < want && Math.random() < 0.04) spawnPlane();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    dirty = true;
    for (let i = pln.length - 1; i >= 0; i--) {
      const p = pln[i];
      p.phase += p.freq * sec; p.bank += 0.45 * sec; p.flut += 3.1 * sec;
      const c = Math.cos(p.phase);
      const al = p.glide + p.amp * c;
      const sp = p.v0 * (1 + 0.3 * c);
      const vx = p.dir * sp * Math.cos(al), vy = sp * Math.sin(al);
      p.x += vx * sec; p.y += vy * sec;
      if (p.x < -140 || p.x > w + 140 || p.y > h + 50 || p.y < -80) {
        pln.splice(i, 1);
        if (pln.length < want) spawnPlane();
        continue;
      }
      const ang = Math.atan2(vy, vx) + Math.sin(p.flut) * 0.04;
      const sy = 0.55 + 0.45 * Math.abs(Math.cos(p.bank));
      const k = p.s * dpr, cs = Math.cos(ang), sn = Math.sin(ang);
      ctx.globalAlpha = p.a;
      ctx.setTransform(cs * k, sn * k, -sn * k * sy, cs * k * sy, p.x * dpr, p.y * dpr);
      const spr = planeSprites[p.kind];
      ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
    }
    ctx.globalAlpha = 1;
  }
  let shape = null;
  function buildSprites(text) {
    sprites.length = 0;
    if (planeMode) { buildPlane(); return; }
    if (spellMode) { buildSpell(); return; }
    if (heartMode) { textMode = false; sprites.push(makeHeart()); return; }
    if (chocoMode) { chocoSprites.length = 0; chocoSprites.push(makeChoco(0), makeChoco(1)); return; }
    if (fruitMode) { buildFruit(); return; }
    if (indoMode) { buildIndo(); return; }
    if (roachMode) { buildRoach(); return; }
    if (sunMode) { buildSunflower(); return; }
    if (noteMode) { noteSprites.length = 0; COLORS.forEach(c => noteSprites.push([makeNote(c, 0), makeNote(c, 1)])); return; }
    textMode = !!text;
    COLORS.forEach(c => sprites.push(text ? makeTextSprite(c, text) : shape === 'feather' ? makeFeather(c) : shape === 'bead' ? makeBead(c) : makeSprite(c)));
  }
  buildSprites(null);

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = COARSE ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    const dprFloor = COARSE ? 0.6 : 1;
    while (w * h * dpr * dpr > (COARSE ? 0.8e6 : 1.2e6) && dpr > dprFloor) dpr = Math.max(dprFloor, dpr - 0.1);
    cv.width = Math.floor(w * dpr);
    cv.height = Math.floor(h * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function spawn(fromTop, fast) {
    list.push({
      x: Math.random() * w,
      y: fromTop ? -20 - Math.random() * h * 0.3 : Math.random() * h,
      vy: (fast ? 160 : 45) + Math.random() * (fast ? 160 : 55),
      sway: 18 + Math.random() * 30,
      phase: Math.random() * 6.28,
      freq: 0.6 + Math.random() * 0.9,
      rot: Math.random() * 6.28,
      r0: (Math.random() - 0.5) * 0.7,
      vr: (Math.random() - 0.5) * 2.4,
      s: 0.45 + Math.random() * 0.5,
      a: 0.35 + Math.random() * 0.4,
      spriteIdx: heartMode ? 0 : mixPal ? (Math.random() * COLORS.length) | 0 : tier,
      big: 1.3 + Math.random() * 0.2,
      bp: Math.random(),
      kind: Math.floor(Math.random() * FRUIT_KINDS),
      fast: !!fast,
    });
  }

  function target() {
    if (reduceMotion) return 0;
    if (planeMode) return Math.round(PLANE_N[tier] * quality);
    if (heartMode) return Math.round(HEART_N[tier] * quality * PETAL_SCALE);
    if (chocoMode) return Math.round(CHOCO_N[tier] * quality * PETAL_SCALE);
    if (sunMode) return Math.round(SUN_N[tier] * quality * PETAL_SCALE);
    return Math.round(TARGETS[tier] * quality * PETAL_SCALE);
  }

  let curText = null;
  return {
    setTier(t) { tier = t; },
    setPlane(on) {
      on = !!on;
      if (on === planeMode) return;
      planeMode = on; pln.length = 0; buildSprites(curText);
    },
    setSpell(on) {
      on = !!on;
      if (on === spellMode) return;
      spellMode = on; spl.length = 0; buildSprites(curText);
    },
    setRoach(on) {
      on = !!on;
      if (on === roachMode) return;
      roachMode = on; buildSprites(curText);
    },
    setSunflower(on) {
      on = !!on;
      if (on === sunMode) return;
      sunMode = on; buildSprites(curText);
    },
    setIndo(on) {
      on = !!on;
      if (on === indoMode) return;
      indoMode = on; buildSprites(curText);
    },
    setNotes(on) {
      on = !!on;
      if (on === noteMode) return;
      noteMode = on; buildSprites(curText);
    },
    setChoco(on) {
      on = !!on;
      if (on === chocoMode) return;
      chocoMode = on; buildSprites(curText);
    },
    setHeart(on) {
      on = !!on;
      if (on === heartMode) return;
      heartMode = on; list.length = 0; buildSprites(curText);
    },
    setFruit(on) {
      on = !!on;
      if (on === fruitMode) return;
      fruitMode = on; buildSprites(curText);
    },
    setText(text) {
      text = text || null;
      if (text === curText) return;
      curText = text; buildSprites(text);
    },
    setQuality(q) { quality = q; },
    setColors(cols, shp, mix) {
      themeCols = cols; themeShape = shp; themeMix = mix;
      applyColors();
      buildSprites(curText);
    },
    setSakura(on) {
      on = !!on;
      if (on === sakuraMode) return;
      sakuraMode = on;
      applyColors();
      buildSprites(curText);
    },
    burst(count) {
      if (reduceMotion || fxLight() || songFx) return;
      if (planeMode) return;
      if (spellMode) { for (let i = 0; i < Math.min(count, 3) && spl.length < 80; i++) spawnSpell(true); return; }
      const nb = Math.ceil(count * 0.6);
      for (let i = 0; i < nb && list.length < 60; i++) spawn(true, true);
    },
    update(dt, t) {
      if (!ctx) return;
      if (planeMode) { updatePlane(dt, t); return; }
      if (spellMode) { updateSpell(dt, t); return; }
      tier = t;
      const sec = dt / 1000;
      const want = target();
      if (want === 0 && !list.length) {
        if (dirty) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); dirty = false; }
        return;
      }
      if (list.length < want && Math.random() < 0.25) spawn(true, false);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      dirty = true;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.y += p.vy * sec;
        p.phase += p.freq * sec;
        p.x += Math.sin(p.phase) * p.sway * sec;
        p.rot += p.vr * sec;
        if (p.y > h + 30) {
          if (list.length > want || p.fast) { list.splice(i, 1); continue; }
          p.y = -20; p.x = Math.random() * w; p.spriteIdx = heartMode ? 0 : mixPal ? (Math.random() * COLORS.length) | 0 : tier;
        }
        let sc = p.s;
        let ang;
        if (heartMode) {
          p.bp += HEART_RATE[tier] * sec;
          if (p.bp >= 1) p.bp -= 1;
          sc = p.s * HEART_BASE * p.big * (1 + HEART_AMP[tier] * BEAT[(p.bp * BEAT_N) | 0]);
          ang = p.r0 + Math.sin(p.phase * 1.3) * 0.4;
        } else {
          ang = textMode ? p.r0 + Math.sin(p.phase * 1.3) * 0.5 : p.rot;
        }
        const cos = Math.cos(ang) * sc * dpr, sin = Math.sin(ang) * sc * dpr;
        ctx.globalAlpha = p.a;
        ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
        const sp = sunMode ? sunSets[SUN_SET[tier]][0] : roachMode ? roachSets[ROACH_SET[tier]][p.kind & 1] : chocoMode ? chocoSprites[p.kind & 1] : fruitMode ? fruitSets[FRUIT_SET[tier]][p.kind] : indoMode ? indoSets[INDO_SET[tier]][p.kind & 1] : noteMode ? noteSprites[p.spriteIdx][p.kind & 1] : sprites[p.spriteIdx];
        ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
      }
      ctx.globalAlpha = 1;
    },
    clear() {
      list.length = 0; spl.length = 0; pln.length = 0;
      if (ctx && dirty) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        dirty = false;
      }
    },
  };
})();
