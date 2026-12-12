// Daftar bundle script game, DIMUAT BERURUTAN di browser (lihat app/components/GameLoader.tsx).
//
// Setiap bundle adalah gabungan beberapa file sumber kecil (satu file = satu fitur) yang
// disajikan sebagai SATU classic script lewat app/game-scripts/[bundle]/route.ts:
//   /game-scripts/<nama-bundle>  ->  isi semua file di `files`, berurutan.
// Dengan begitu kode tetap rapi per fitur, tetapi perilaku saat berjalan sama persis seperti
// satu file besar (urutan eksekusi, scope global dan hoisting tidak berubah).
//
// Aturan:
// - Bundle belakang boleh memakai global dari bundle depan, tidak sebaliknya saat dimuat.
// - Di dalam satu bundle, urutan `files` adalah urutan eksekusi. Jangan diacak.
// - `critical: true` berarti pemuatan berhenti bila bundle itu gagal dimuat.

export type ScriptBundle = {
  /** Nama bundle, menjadi URL /game-scripts/<name>. */
  name: string;
  /** Penjelasan singkat isi bundle. */
  description: string;
  /** File sumber relatif terhadap app/game, tanpa ekstensi .js. */
  files: readonly string[];
  /** Hentikan pemuatan bundle berikutnya bila bundle ini gagal. */
  critical?: boolean;
};

export const SCRIPT_BUNDLES: readonly ScriptBundle[] = [
  {
    name: "boot",
    description: "Viewport ponsel landscape dan sinyal muat awal.",
    files: ["core/boot"],
  },
  {
    name: "transitions",
    description: "Animasi transisi antar layar (Title, Pick a Song, My Cards, Shop, Daily, Credits).",
    files: [
      "features/transitions/transition-core",
      "features/transitions/song-select-enter",
      "features/transitions/song-select-exit",
      "features/transitions/title-exit",
      "features/transitions/screen-close",
      "features/transitions/circle-overlay",
      "features/transitions/click-hooks",
    ],
  },
  {
    name: "icons",
    description: "Ikon SVG bersama (global Icon).",
    files: ["core/icons"],
  },
  {
    name: "data",
    description: "Data member dan daftar lagu.",
    files: ["data/members", "data/songs"],
  },
  {
    name: "server-clock",
    description: "Jam terpercaya dari server (reset harian WIB).",
    files: ["core/server-clock"],
  },
  {
    name: "sound-effects",
    description: "Efek suara UI kartu / pack / shop (global SFX).",
    files: ["core/sound-effects"],
  },
  {
    name: "points",
    description: "Saldo Points pemain (global Points).",
    files: ["features/points/points"],
  },
  {
    name: "cards",
    description: "Koleksi kartu, album My Cards, viewer dan animasi combine (global Cards).",
    files: [
      "features/cards/card-collection",
      "features/cards/card-face",
      "features/cards/album-screen",
      "features/cards/card-viewer",
      "features/cards/member-sheet",
      "features/cards/combine-animation",
      "features/cards/cards-api",
    ],
  },
  {
    name: "treasure",
    description: "Note treasure dan hadiahnya.",
    files: ["features/treasure/treasure"],
  },
  {
    name: "packs",
    description: "Pack kartu: isi, efek partikel, pembukaan dan onboarding pemain baru (global Packs).",
    files: [
      "features/packs/pack-catalog",
      "features/packs/pack-fx",
      "features/packs/pack-opening",
      "features/packs/starter-onboarding",
      "features/packs/packs-api",
    ],
  },
  {
    name: "shop",
    description: "Card Shop, pilih oshi, bar lineup, center stage, editor lineup dan cheer HUD (global Shop).",
    files: [
      "features/shop/shop-core",
      "features/shop/shop-screen",
      "features/shop/oshi-picker",
      "features/shop/squad-bar",
      "features/shop/center-stage",
      "features/shop/lineup-editor",
      "features/shop/cheer-hud",
      "features/shop/shop-api",
    ],
  },
  {
    name: "daily",
    description: "Daily check-in dan misi.",
    files: ["features/daily/daily"],
  },
  {
    name: "credits",
    description: "Layar Credits.",
    files: ["features/credits/credits"],
  },
  {
    name: "mods",
    description: "Panel dan state mod permainan (global Mods).",
    files: ["features/mods/mods"],
  },
  {
    name: "engine",
    description: "Mesin game utama. Semua file berbagi satu scope global dan disajikan sebagai satu script.",
    files: [
      "engine/core/environment",
      "engine/core/helpers",
      "engine/audio/music-player",
      "engine/stage/stage-elements",
      "engine/pause/pause-menu",
      "engine/game-over/game-over-screen",
      "engine/gameplay/config",
      "engine/versus/versus-state",
      "engine/gameplay/run-state",
      "engine/settings/options-store",
      "engine/mods/mod-rules",
      "engine/gameplay/song-clock",
      "engine/debug/debug-overlay",
      "engine/song-select/best-scores",
      "engine/song-select/song-preview",
      "engine/navigation/screens",
      "engine/song-select/song-cards",
      "engine/song-select/carousel",
      "engine/song-select/sort-button",
      "engine/charts/chart-loader",
      "engine/song-select/asset-prefetch",
      "engine/gameplay/song-launch",
      "engine/notices/sound-warning",
      "engine/notices/new-player-notice",
      "engine/results/results-screen",
      "engine/gameplay/scoring",
      "engine/transitions/exit-transition",
      "engine/audio/sfx",
      "engine/renderer/field-state",
      "engine/renderer/note-themes",
      "engine/renderer/field-renderer",
      "engine/renderer/hit-effects",
      "engine/song-fx/petals",
      "engine/song-fx/moon",
      "engine/song-fx/sparkler",
      "engine/song-fx/lightning",
      "engine/song-fx/cold-mist",
      "engine/song-fx/meteors",
      "engine/song-fx/song-fx",
      "engine/song-fx/song-theme",
      "engine/graphics/quality",
      "engine/hud/hud-feedback",
      "engine/gameplay/note-queue",
      "engine/gameplay/judgement",
      "engine/gameplay/play-intro",
      "engine/gameplay/warmup",
      "engine/gameplay/playback",
      "engine/audio/ui-sounds",
      "engine/ui/modal-motion",
      "engine/play-modal/confirm-play",
      "engine/results/high-score-view",
      "engine/options/options-panel",
      "engine/options/save-data",
      "engine/versus/versus-stage",
      "engine/versus/versus-input",
      "engine/versus/versus-flow",
      "engine/versus/versus-options",
      "engine/input/lane-input",
      "engine/gameplay/game-loop",
      "engine/app/bootstrap",
    ],
    critical: true,
  },
  {
    name: "song-duration",
    description: "Badge durasi lagu di kartu Pick a Song.",
    files: ["features/song-duration/song-duration"],
  },
  {
    name: "leaderboard",
    description: "Leaderboard online dan kirim skor.",
    files: ["features/leaderboard/leaderboard"],
  },
  {
    name: "gifts",
    description: "Klaim hadiah Points dari server.",
    files: ["features/gifts/gifts"],
  },
  {
    name: "controller",
    description: "Dukungan controller dan ikon tombol Xbox / PlayStation / keyboard.",
    files: [
      "features/controller/input-device",
      "features/controller/pad-reader",
      "features/controller/pad-overlay",
      "features/controller/focus-navigation",
      "features/controller/pad-actions",
      "features/controller/pad-loop",
      "features/controller/button-prompts",
      "features/controller/controls-options",
      "features/controller/gamepad-init",
    ],
  },
];

/** Versi cache script; naikkan saat file game berubah agar browser memuat ulang. */
export const SCRIPT_VERSION = 100;

export function findBundle(name: string): ScriptBundle | undefined {
  return SCRIPT_BUNDLES.find((bundle) => bundle.name === name);
}