# JEKETI RHYTHM – Next.js

Port of the original HTML rhythm game to **Next.js (App Router)**. Gameplay, CSS and
animations are the original ones, so the look and feel stay identical.

## Run

```bash
npm install
npm run fetch:music   # downloads public/music/12_seconds.ogg (or copy the file there yourself)
npm run dev           # http://localhost:3000
```

Production: `npm run build && npm start`.

## Structure

```
app/                      SEMUA kode (tidak ada kode di public/)
  layout.tsx              imports the 7 original CSS files, viewport, Google Fonts
  page.tsx                GameShell (static markup) + GameLoader
  GameShell.tsx           original static HTML as JSX
  GameLoader.tsx          loads the game engine scripts in order (client component)
  api/time/route.ts       trusted server clock (daily reset 00:00 WIB)
  game/
    scripts.ts            daftar + urutan script mesin game
    data/                 songs.js, members.js  (satu tempat untuk edit lagu & member)
    legacy/               mesin game asli (game.js, cards.js, shop.js, daily.js, ...)
  game-scripts/[dir]/[name]/route.ts
                          menyajikan app/game/** sebagai /game-scripts/<dir>/<nama>
  styles/*.css            original stylesheets
public/                   HANYA aset
  images/                 UI gifs, mascot art, cards/, cover/
  music/                  <id>.ogg
  charts/                 <id>.js  (window.CHART_DATA = [...])
  fonts/                  font1.otf, font2.otf
scripts/                  check-assets.mjs, fetch-music.mjs
```

## Things you need to add

- `public/music/12_seconds.ogg` – the song (`npm run fetch:music`).
- `public/fonts/font1.otf`, `public/fonts/font2.otf` – the original page loads these two
  custom fonts, but they were not inside the zip. Without them the CSS falls back to the
  Google fonts (Baloo 2 / Fredoka / M PLUS Rounded 1c).
- Foto kartu (format `.webp`, rasio potret). Kartu tanpa foto menampilkan placeholder bawaan:
  - member tim -> `public/images/cards/<tim>/<id>.webp` (love / dream / passion)
  - trainee (tab Trainee) -> `public/images/cards/<id>.webp`
  - guest (tab Other) -> `public/images/cards/guest/<id>.webp`
  - punggung kartu -> `public/images/cards/<tim>_back.webp`

## Data lagu & member (satu tempat untuk diedit)

- `app/game/data/songs.js` - semua lagu (93 entri). `ready: true` = tampil & bisa dimainkan,
  `ready: false` = disembunyikan sampai musik/chart-nya ada.
- `app/game/data/members.js` - semua member (Love, Dream, Passion), kartu guest, dan trainee.
  Kolom `photo` dikosongkan: foto otomatis dicari sesuai aturan di atas.
- `npm run check:assets` - mengecek file yang masih kurang dan menulis `ASSETS-CHECKLIST.md`.

## My Cards

Tab di My Cards: **Team Love / Dream / Passion** (5 tier, bisa di-combine), **Trainee** (semua trainee
dalam satu halaman) dan **Other** (kartu guest). Trainee dan Other tidak punya tier sehingga tidak bisa
di-upgrade; kartunya hanya bisa dilihat (klik untuk memperbesar, klik lagi untuk membalik).

Menyiapkan lagu baru: taruh `music/<id>.ogg`, `charts/<id>.js`, cover di `public/images/cover/`, ubah `ready: true`,
lalu jalankan `npm run check:assets`.

## Adding more songs (cara lama, sekarang cukup lewat data/songs.js)

1. Put `music/<id>.ogg`, `charts/<id>.js` (first line `window.CHART_DATA = [`) and
   `images/cover/<nama>.webp` in `public/`.
2. Set `ready: true` on its entry in `app/game/data/songs.js`.

## Notes

- Leaderboard is disabled (Supabase placeholders in `app/game/legacy/leaderboard.js`);
  fill in your own project URL/key to enable it.
- Analytics, service worker, auto-updater and the pack downloader of the original site
  were left out.

## UI polish update
- `app/styles/polish.css`: unified smooth open/close animations and refreshed visuals for Option, Daily, My Card (+ card viewer), Credits, Card Shop and pack opening.
- Option → **Skip Pack Animation**: when ON, opening a pack shows all cards at once (no rip / one-by-one reveal). OFF keeps the normal flow.
- Credits now include the original website (https://jeketi-rhythm.web.id/).
- Script cache-bust bumped to `?v=76` in `app/GameLoader.tsx`.
