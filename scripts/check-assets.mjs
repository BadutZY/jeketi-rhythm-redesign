// npm run check:assets
// Memeriksa semua file yang dibutuhkan data lagu & member, lalu menulis ASSETS-CHECKLIST.md
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const ctx = { window: {}, console };
vm.createContext(ctx);
for (const f of ["app/game/data/members.js", "app/game/data/songs.js"]) {
  vm.runInContext(readFileSync(f, "utf8"), ctx, { filename: f });
}
const { MEMBER_DATA: M, SONG_LIST: SONGS } = ctx.window;
const has = (p) => existsSync("public/" + p.replace(/^\/+/, ""));
const mark = (ok) => (ok ? "x" : " ");
const out = [];

// ---------- lagu ----------
out.push("# Checklist aset\n");
out.push("Dibuat otomatis oleh `npm run check:assets`. Centang `[x]` = file sudah ada.\n");
out.push("## Lagu\n");
out.push("`ready: true` di `app/game/data/songs.js` = tampil & bisa dimainkan.\n");
const ready = SONGS.filter((s) => s.ready);
const notReady = SONGS.filter((s) => !s.ready);
out.push(`### Siap dimainkan (${ready.length})\n`);
for (const s of ready) {
  out.push(`- **${s.title}** (\`${s.id}\`)`);
  for (const k of ["audio", "chart", "cover"]) out.push(`  - [${mark(has(s[k]))}] ${s[k]}`);
}
out.push(`\n### Belum siap (${notReady.length}) - isi file lalu ubah \`ready: true\`\n`);
out.push("| Lagu | id | musik | chart | cover |\n|---|---|:-:|:-:|:-:|");
for (const s of notReady) {
  out.push(`| ${s.title} | ${s.id} | ${has(s.audio) ? "ada" : "BELUM " + s.audio} | ${has(s.chart) ? "ada" : "BELUM " + s.chart} | ${has(s.cover) ? "ada" : "BELUM " + s.cover} |`);
}

// ---------- member ----------
// member tim: images/cards/<tim>/<id>.webp  |  trainee: images/cards/trainee/<id>.webp  |  guest: images/cards/guest/<id>.webp
const photoOf = (m, kind) => m.photo || `images/cards/${kind.toLowerCase()}/${m.id}.webp`;
let missingPhotos = 0, totalPhotos = 0;
const section = (title, list, kind) => {
  out.push(`\n### ${title}\n`);
  for (const m of list) {
    const p = photoOf(m, kind);
    totalPhotos++;
    const ok = has(p);
    if (!ok) missingPhotos++;
    out.push(`- [${mark(ok)}] ${m.name} -> \`public/${p}\``);
  }
};
out.push("\n## Foto kartu\n");
out.push("Member tim di `public/images/cards/<tim>/` (love, dream, passion), guest di `public/images/cards/guest/`, trainee di `public/images/cards/trainee/`. Format `.webp` (rasio kartu potret).\n");
out.push("### Punggung kartu tim\n");
for (const T of M.teams) {
  totalPhotos++;
  const ok = has(T.back);
  if (!ok) missingPhotos++;
  out.push(`- [${mark(ok)}] ${T.id} -> \`public/${T.back}\``);
}
for (const T of M.teams) section(`Team ${T.id} (${T.members.length})`, T.members, T.id);
section(`Other / guest (${M.guests.filter((g) => !g.secret).length})`, M.guests.filter((g) => !g.secret), "guest");
section(`Trainee (${M.trainees.length})`, M.trainees, "trainee");

// ---------- validasi id di data lagu ----------
const known = new Set([
  ...M.teams.flatMap((T) => T.members.map((m) => m.id)),
  ...M.guests.map((g) => g.id),
  ...M.trainees.map((t) => t.id),
]);
const bad = [];
for (const s of SONGS) {
  for (const id of [].concat(s.only || [], s.guest || [])) if (!known.has(id)) bad.push(`${s.id}: ${id}`);
}
if (bad.length) {
  out.push("\n## Peringatan: id member di data lagu yang tidak ada di members.js\n");
  bad.forEach((b) => out.push(`- ${b}`));
}

writeFileSync("ASSETS-CHECKLIST.md", out.join("\n") + "\n");
console.log(`Lagu siap: ${ready.length}/${SONGS.length}`);
console.log(`Foto kartu: ${totalPhotos - missingPhotos}/${totalPhotos} sudah ada, ${missingPhotos} belum`);
if (bad.length) console.log("PERINGATAN id tidak dikenal:", bad.join(", "));
console.log("Detail: ASSETS-CHECKLIST.md");