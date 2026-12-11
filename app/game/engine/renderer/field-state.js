/* ==========================================================================
   FIELD STATE
   --------------------------------------------------------------------------
   Geometri lintasan dan state efek visual per lajur yang dipakai renderer.
   ========================================================================== */

const S_FAR = 0.34;
const Z_FAR = 1 / S_FAR;
const FIELD = { W: 0, H: 0, dpr: 1, cx: 0, left: 0, top: 0, topY: 0, hitY: 0, yH: 0, lw: 0, recH: 0, noteW: 0, noteH: 0 };
const lanePressedState = [false, false, false, false];
const laneFlashUntil = [0, 0, 0, 0];
const laneHitUntil = [0, 0, 0, 0];
const laneHitColor = ['#ff6ba6', '#ff6ba6', '#ff6ba6', '#ff6ba6'];
const beamA = [0, 0, 0, 0];
const beamColor = ['#ff6ba6', '#ff6ba6', '#ff6ba6', '#ff6ba6'];
const beamG = [null, null, null, null], beamGC = ['', '', '', ''], beamGV = [-1, -1, -1, -1];
let layoutVer = 0;
const fxRings = [];
const fxParts = [];
const ringFree = [], partFree = [];
const fxFlares = [];
const FLARE_SPR = { perfect: null, great: null, col: null, core: null };
const fxPops = [];
const FX_COL = { perfect: '#ffcc33', great: '#4da8ff', good: '#66d9a8' };

const NOTE_SPR = [];
