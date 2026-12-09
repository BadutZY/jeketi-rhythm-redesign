// Daftar script mesin game, DIMUAT BERURUTAN (script belakang memakai global dari script depan).
// File aslinya ada di app/game/<dir>/<nama>.js dan disajikan lewat
// app/game-scripts/[dir]/[name]/route.ts  ->  /game-scripts/<dir>/<nama>
//
// Folder public/ sekarang hanya berisi aset: images, music, charts, fonts.
export const SCRIPTS = [
  "legacy/boot",
  "legacy/transitions", // animasi transisi Title <-> Pick a Song   (app/game/legacy/transitions.js)
  "legacy/icons", //  ikon SVG bersama (global `Icon`), pengganti semua emoji   (app/game/legacy/icons.js)
  "data/members", //  daftar member + foto kartu   (app/game/data/members.js)
  "data/songs", //    daftar lagu                  (app/game/data/songs.js)
  "legacy/clock",
  "legacy/sfx",
  "legacy/points",
  "legacy/cards",
  "legacy/treasure",
  "legacy/packs",
  "legacy/shop",
  "legacy/daily",
  "legacy/credits",
  "legacy/mods", //     mod permainan: Autoplay, No Fail, Sudden Death, Perfect, Double Time   (app/game/legacy/mods.js)
  "legacy/game",
  "legacy/song-duration", // badge durasi lagu di kartu pilih lagu   (app/game/legacy/song-duration.js)
  "legacy/leaderboard",
  "legacy/gifts",
  "legacy/gamepad", //  dukungan controller + ikon tombol Xbox/PS/Keyboard   (app/game/legacy/gamepad.js)
] as const;

export type ScriptId = (typeof SCRIPTS)[number];