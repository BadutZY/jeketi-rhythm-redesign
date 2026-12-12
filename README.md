<div align="center">

<img src="public/icon-192.png" height="120" alt="Logo JEKETI RHYTHM">

# JEKETI RHYTHM

**Game Ritme Berbasis Browser Bertema JKT48 - Mainkan Lagu, Kumpulkan Kartu Member**

[![Status](https://img.shields.io/badge/Status-Active%20Development-brightgreen?style=for-the-badge)]()
[![Platform](https://img.shields.io/badge/Platform-Web%20%26%20Mobile-0078D6?style=for-the-badge)]()
[![Type](https://img.shields.io/badge/Type-Rhythm%20Game-A80000?style=for-the-badge)]()
[![Frontend](https://img.shields.io/badge/Frontend-React%2019-61DAFB?style=for-the-badge&logo=react&logoColor=white)]()
[![Build](https://img.shields.io/badge/Build-Next.js%2015-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)]()
[![Language](https://img.shields.io/badge/Language-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)]()

[Tentang](#tentang) &nbsp;|&nbsp; [Fitur](#fitur-utama) &nbsp;|&nbsp; [Memulai](#memulai) &nbsp;|&nbsp; [Data Lagu dan Member](#data-lagu-dan-member)

</div>

> **Disclaimer:** Proyek ini dibuat oleh penggemar dan **bukan produk resmi JKT48**. Lihat [Lisensi dan Kredit](#lisensi-dan-kredit).

---

## Daftar Isi

- [Tentang](#tentang)
- [Fitur Utama](#fitur-utama)
- [Memulai](#memulai)
- [Dukungan Controller](#dukungan-controller)
- [Skrip yang Tersedia](#skrip-yang-tersedia)
- [Cara Bermain](#cara-bermain)
- [Sistem Kartu](#sistem-kartu)
- [Struktur Proyek](#struktur-proyek)
- [Aset yang Dibutuhkan](#aset-yang-dibutuhkan)
- [Data Lagu dan Member](#data-lagu-dan-member)
- [Menambah Lagu Baru](#menambah-lagu-baru)
- [Leaderboard](#leaderboard)
- [Teknologi](#teknologi)
- [Deployment](#deployment)
- [Catatan](#catatan)
- [Lisensi dan Kredit](#lisensi-dan-kredit)

---

## Tentang

JEKETI RHYTHM adalah game ritme empat lajur yang berjalan langsung di browser. Pemain memilih lagu, menekan note tepat waktu, lalu mengumpulkan poin untuk membeli pack dan melengkapi koleksi kartu member.

Proyek ini adalah port dari versi HTML asli ke **Next.js (App Router)**. Gameplay, CSS, dan animasi tetap sama dengan versi asli, tetapi kodenya sudah ditata ulang menjadi satu file per fitur. Mesin game berupa kumpulan script klasik yang dimuat berurutan oleh komponen klien, sedangkan Next.js bertugas menyajikan halaman, aset, dan satu endpoint waktu server.

---

## Fitur Utama

| Fitur | Deskripsi |
|---|---|
| Game Ritme 4 Lajur | Penilaian PERFECT, GREAT, GOOD, BAD, dan MISS, dengan note tahan (hold) dan meter combo bertingkat |
| Pilih Lagu | Daftar 93 lagu, 25 di antaranya sudah siap dimainkan, lengkap dengan cover dan badge durasi |
| Koleksi Kartu | Kartu member Team Love, Dream, dan Passion dengan 5 tingkat dan fitur combine |
| Card Shop | Beli pack kartu memakai poin, dengan opsi melewati animasi pembukaan pack |
| Daily | Hadiah login 7 hari dan misi harian dengan tingkat easy, medium, dan hard |
| Treasure | Lagu tertentu memberi hadiah kartu spesial |
| Bonus Lineup | Kartu yang dipasang memberi bonus poin berdasarkan tier, posisi center, oshi, dan kesamaan tim |
| Option | Volume musik dan efek, getaran, kualitas grafis, kecepatan note, dan pengaturan tombol |
| Waktu Server Tepercaya | Reset harian pukul 00:00 WIB memakai jam server, bukan jam perangkat |
| Mobile Friendly | Manifest PWA, layar penuh, dan viewport khusus untuk HP posisi landscape |
| Respek Aksesibilitas | Mengikuti pengaturan `prefers-reduced-motion` |

---

## Memulai

### Prasyarat

- Node.js v18.18 atau lebih baru
- npm atau pnpm

### Instalasi

```bash
# Kloning repositori
git clone <repository-url>
cd jeketi-rhythm-next

# Pasang dependensi
npm install
```

### Menyiapkan Musik

```bash
npm run fetch:music   # mengunduh public/music/12_seconds.ogg
```

Alternatifnya, salin sendiri file musik ke folder `public/music/`.

### Menjalankan Server Pengembangan

```bash
npm run dev
```

Game tersedia di [http://localhost:3000](http://localhost:3000).

### Build Produksi

```bash
npm run build
npm start
```

Font Baloo 2, Fredoka, dan M PLUS Rounded 1c dimuat dari Google Fonts, sehingga perlu koneksi internet bila font kustom belum dipasang.

---

## Dukungan Controller

Game otomatis mendeteksi controller (Xbox, PlayStation, atau controller generik berpetakan standar). Cukup tekan tombol apa saja setelah terhubung. Ikon tombol di layar mengikuti perangkat terakhir yang dipakai: ikon Xbox, ikon PlayStation, atau keycap keyboard.

| Aksi | Xbox | PlayStation | Keyboard |
|---|---|---|---|
| Pindah fokus menu | D-pad / stik kiri | D-pad / stik kiri | - |
| Pilih / Play | A | Cross | Enter / Space |
| Kembali / Tutup | B | Circle | Esc |
| Jelajah lagu | Kiri / Kanan, LT / RT loncat 5 lagu | Kiri / Kanan, L2 / R2 loncat 5 lagu | Panah kiri / kanan |
| Shop / My Cards / Daily | X / Y / LB | Square / Triangle / L1 | - |
| Sort / Option | View / Menu | Share / Options | - |
| Ganti tab (Option, My Cards) | LB / RB | L1 / R1 | - |
| Pause saat bermain | Menu | Options | Esc |

Tombol lajur bawaan controller: X (atau D-pad kiri), A (atau D-pad bawah), B (atau D-pad kanan), Y (atau D-pad atas). Semua tombol (termasuk bumper, trigger, klik stik, dan arah stik) bisa dipasang ke lajur lewat **Option > CONTROLS**. Pengaturan disimpan di `localStorage` (`jeketi.padkeys`).

Ikon ada di `public/images/controller/{xbox,ps,keyboard}/`. Logika ada di `app/game/features/controller/` dan gaya di `app/styles/controller/controller.css`.

---

## Skrip yang Tersedia

| Skrip | Deskripsi |
|---|---|
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run build` | Membangun game untuk produksi |
| `npm start` | Menjalankan hasil build produksi |
| `npm run fetch:music` | Mengunduh file musik awal ke `public/music/` |
| `npm run check:assets` | Memeriksa aset yang masih kurang dan menulis `ASSETS-CHECKLIST.md` |

---

## Cara Bermain

Tekan tombol sesuai lajur saat note mencapai garis. Tombol bawaan adalah **D, F, J, K** dan dapat diubah lewat Option. Di layar sentuh, ketuk lajur secara langsung.

| Penilaian | Jendela Waktu | Poin |
|---|---|---|
| PERFECT | 40 ms | 100 |
| GREAT | 80 ms | 70 |
| GOOD | 130 ms | 40 |
| BAD | 200 ms | 0 |
| MISS | Lewat jendela | 0 |

- Meter combo naik tingkat pada 48, 100, 200, dan 480 combo.
- Setelah lagu selesai, hasil menampilkan grade, akurasi, dan penanda FULL COMBO atau ALL PERFECT.
- Poin dipakai di Card Shop untuk membeli pack kartu.

---

## Sistem Kartu

Tab di My Cards:

| Tab | Isi | Upgrade |
|---|---|---|
| Team Love, Dream, Passion | Kartu member dengan 5 tingkat | Bisa di-combine |
| Trainee | Seluruh trainee dalam satu halaman | Tidak ada tier |
| Other | Kartu guest | Tidak ada tier |

Tingkat kartu:

| Kode | Nama | Cara Mendapatkan |
|---|---|---|
| C | Common | Beli pack di shop |
| B | Bronze | Combine kartu |
| A | Silver | Combine kartu |
| S | Radiant Gold | Combine kartu |
| SS | Dazzling Gold | Combine kartu |

Kartu Trainee dan Other hanya bisa dilihat: klik untuk memperbesar, klik lagi untuk membalik.

---

## Struktur Proyek

Prinsip utamanya: **satu file = satu fitur**. Fitur yang saling berkaitan dikelompokkan dalam satu folder, baik untuk JavaScript maupun CSS.

```
jeketi-rhythm-next/
├── app/                              # Seluruh kode (tidak ada kode di public/)
│   ├── layout.tsx                    # Viewport, metadata, Google Fonts, impor styles/index.css
│   ├── page.tsx                      # GameShell + ComboMeter + GameLoader
│   ├── components/
│   │   ├── GameShell.tsx             # Menyusun markup statis halaman
│   │   ├── shell/                    # RotateHint, TitleScreen, SongSelectScreen, CardsScreen, GameStage
│   │   ├── GameLoader.tsx            # Memuat bundle script game secara berurutan
│   │   └── ComboMeter.tsx            # Meteran tier combo
│   ├── api/time/route.ts             # Jam server tepercaya (reset harian 00:00 WIB)
│   ├── game-scripts/[bundle]/route.ts
│   │                                 # Menggabungkan file sebuah bundle menjadi satu script
│   ├── game/
│   │   ├── manifest.ts               # Daftar bundle, urutan muat, dan versi cache
│   │   ├── core/                     # boot, icons, server-clock, sound-effects
│   │   ├── data/                     # songs.js dan members.js (tempat edit lagu dan member)
│   │   ├── engine/                   # Mesin game (satu scope global, satu bundle "engine")
│   │   │   ├── core/                 # environment, helpers
│   │   │   ├── audio/                # music-player, sfx, ui-sounds
│   │   │   ├── stage/  hud/          # Elemen panggung dan animasi HUD
│   │   │   ├── gameplay/             # config, run-state, song-clock, judgement, playback, game-loop, dst.
│   │   │   ├── renderer/             # Gambar lintasan, note, tema warna, efek hit
│   │   │   ├── song-fx/              # Efek khusus lagu: petals, moon, sparkler, lightning, cold-mist, meteors
│   │   │   ├── graphics/             # Kualitas grafis adaptif
│   │   │   ├── song-select/          # Kartu lagu, carousel, preview, rekor, tombol sort
│   │   │   ├── play-modal/           # Modal PLAY THIS SONG?
│   │   │   ├── pause/  game-over/  results/
│   │   │   ├── options/              # Panel OPTION dan save data
│   │   │   ├── input/                # Sentuhan dan keyboard saat bermain
│   │   │   ├── mods/                 # Aturan mod di dalam permainan
│   │   │   ├── navigation/  transitions/  notices/  charts/  debug/  ui/
│   │   │   └── app/bootstrap.js      # Menjalankan mesin game
│   │   └── features/                 # Fitur di luar mesin inti (masing-masing modul tertutup)
│   │       ├── cards/                # Koleksi, kartu, album, viewer, member sheet, combine
│   │       ├── packs/                # Isi pack, efek partikel, pembukaan pack, onboarding
│   │       ├── shop/                 # Shop, pilih oshi, squad bar, center stage, cheer HUD
│   │       ├── transitions/          # Animasi antar layar
│   │       ├── controller/           # Dukungan controller
│   │       └── daily/ credits/ mods/ treasure/ points/ leaderboard/ gifts/ song-duration/
│   └── styles/
│       ├── index.css                 # Satu-satunya titik masuk CSS (urutan import = urutan cascade)
│       ├── base/                     # Font, fondasi, tombol, kartu overlay, ikon, animasi layar
│       └── title/ song-select/ play-modal/ gameplay/ pause/ results/ game-over/ transitions/
│           options/ cards/ packs/ shop/ daily/ credits/ treasure/ mods/ controller/
│           leaderboard/ notices/
│
├── public/                           # Hanya aset
│   ├── images/                       # GIF UI, ilustrasi, cards/, cover/, controller/
│   ├── music/                        # <id>.ogg
│   ├── charts/                       # <id>.js (window.CHART_DATA = [...])
│   ├── fonts/                        # font1.otf, font2.otf
│   └── manifest.webmanifest          # Konfigurasi PWA
│
├── scripts/
│   ├── check-assets.mjs              # Pemeriksa kelengkapan aset
│   └── fetch-music.mjs               # Pengunduh musik awal
│
├── next.config.mjs
├── tsconfig.json
└── package.json
```

### Arsitektur Script Game

- **Bundle.** `app/game/manifest.ts` berisi daftar bundle yang dimuat berurutan oleh `GameLoader`. Setiap bundle adalah gabungan beberapa file kecil yang disajikan sebagai satu script lewat `/game-scripts/<bundle>`. Hasilnya kode tetap rapi per fitur, tetapi perilaku saat berjalan sama dengan satu file besar.
- **Engine.** File di `app/game/engine/` berbagi satu scope global (fungsi dan variabel bisa dipakai lintas file). Urutan file di bundle `engine` adalah urutan eksekusi, jadi file baru ditambahkan di posisi yang sesuai di `manifest.ts`.
- **Features.** Setiap fitur adalah modul tertutup (IIFE). Bila satu fitur terdiri dari beberapa file, state bersamanya disimpan di objek internal (`window.ShopKit`, `window.CardsKit`, `window.PacksKit`, `window.PadKit`, `window.TransitionKit`). API publiknya tetap sama: `window.Shop`, `window.Cards`, `window.Packs`, `window.JeketiPad`, dan seterusnya.

### Arsitektur CSS

- Satu file CSS per fitur, dikelompokkan per folder area.
- `app/styles/index.css` hanya berisi `@import`. Urutannya adalah urutan cascade, jadi aturan yang menarget elemen yang sama tetap menimpa dengan urutan yang benar. Tambahkan aturan baru di file fiturnya, bukan di file lain.
- Tidak ada lagi CSS yang disuntikkan lewat JavaScript; semua gaya ada di `app/styles/`.

### Menambah Fitur Baru

1. Buat file JS di `app/game/features/<fitur>/` (atau `app/game/engine/<area>/` bila bagian dari mesin inti).
2. Daftarkan file tersebut di bundle yang sesuai pada `app/game/manifest.ts`, lalu naikkan `SCRIPT_VERSION`.
3. Buat file CSS di `app/styles/<fitur>/` dan tambahkan `@import` di `app/styles/index.css`.

---

## Aset yang Dibutuhkan

| Aset | Lokasi | Keterangan |
|---|---|---|
| Musik | `public/music/<id>.ogg` | Satu file per lagu. Contoh awal diunduh lewat `npm run fetch:music` |
| Chart | `public/charts/<id>.js` | Baris pertama harus `window.CHART_DATA = [` |
| Cover | `public/images/cover/<id>.webp` | Cover pada kartu pilih lagu |
| Font | `public/fonts/font1.otf`, `font2.otf` | Opsional. Tanpa file ini, CSS memakai font Google cadangan |
| Foto kartu | `public/images/cards/...` | Format `.webp` rasio potret. Tanpa foto, kartu menampilkan placeholder bawaan |

Lokasi foto kartu:

| Jenis | Lokasi |
|---|---|
| Member tim | `public/images/cards/<tim>/<id>.webp` (love, dream, passion) |
| Trainee | `public/images/cards/trainee/<id>.webp` |
| Guest (tab Other) | `public/images/cards/guest/<id>.webp` |
| Punggung kartu | `public/images/cards/<tim>_back.webp` |

Jalankan `npm run check:assets` kapan saja untuk melihat file yang masih kurang.

---

## Data Lagu dan Member

Semua data dikelola di satu tempat sehingga tidak perlu menyentuh mesin game.

| File | Isi |
|---|---|
| `app/game/data/songs.js` | 93 entri lagu. `ready: true` tampil dan bisa dimainkan, `ready: false` disembunyikan sampai musik dan chart tersedia |
| `app/game/data/members.js` | 3 tim (Love, Dream, Passion), 14 kartu guest, dan 18 trainee. Kolom `photo` dikosongkan karena foto dicari otomatis sesuai aturan lokasi di atas |

Format satu entri lagu:

```js
{
  id: 'ayo_senyumlah',
  ready: true,
  title: 'Ayo Senyumlah',
  artist: 'JKT48',
  team: null,
  audio: 'music/ayo_senyumlah.ogg',
  chart: 'charts/ayo_senyumlah.js',
  cover: 'images/cover/ayo_senyumlah.webp'
}
```

---

## Menambah Lagu Baru

1. Taruh `public/music/<id>.ogg`.
2. Taruh `public/charts/<id>.js` dengan baris pertama `window.CHART_DATA = [`.
3. Taruh cover di `public/images/cover/<id>.webp`.
4. Ubah `ready: true` pada entri lagu di `app/game/data/songs.js`.
5. Jalankan `npm run check:assets` untuk memastikan tidak ada file yang kurang.

---

## Leaderboard

Leaderboard dinonaktifkan secara bawaan karena `app/game/features/leaderboard/leaderboard.js` masih berisi placeholder Supabase. Untuk mengaktifkannya, isi `SUPABASE_URL` dan `SUPABASE_KEY` di file tersebut dengan project milik sendiri. Pakai key publik (anon) saja, karena file ini berjalan di browser.

---

## Teknologi

| Lapisan | Teknologi | Fungsi |
|---|---|---|
| Framework | Next.js 15 (App Router) | Routing, penyajian aset, dan route handler |
| Antarmuka | React 19 | Shell dan komponen pendukung |
| Bahasa | TypeScript 5 | Komponen dan route Next.js |
| Mesin Game | JavaScript klasik | Gameplay, kartu, shop, daily, dan efek |
| Styling | CSS biasa | Satu stylesheet per area fitur |
| Audio | File OGG | Musik dan efek suara |
| Opsional | Supabase | Leaderboard dan pengiriman hadiah poin |

---

## Deployment

Proyek dapat dideploy ke Vercel atau hosting lain yang mendukung Next.js.

1. Dorong repositori ke GitHub.
2. Impor proyek ke [Vercel](https://vercel.com).
3. Deploy. Tidak ada environment variable wajib.

Pastikan seluruh file di `public/music/` dan `public/charts/` ikut ter-commit, karena game membutuhkannya saat berjalan. Bila memakai hosting sendiri, jalankan `npm run build` lalu `npm start`.

---

## Catatan

- `reactStrictMode` sengaja dimatikan di `next.config.mjs` karena mesin game melekat ke DOM satu kali dan akan terpasang ganda pada mode ketat saat pengembangan.
- Script game disajikan per bundle lewat `/game-scripts/<bundle>`. Nomor versi cache-bust (`SCRIPT_VERSION`) ada di `app/game/manifest.ts` dan perlu dinaikkan setelah mengubah script game.
- Analytics, service worker, auto-updater, dan pengunduh pack dari situs asli sengaja tidak disertakan.

---

## Lisensi dan Kredit

Proyek ini dibuat oleh penggemar untuk tujuan non-komersial. Nama JKT48, lagu, ilustrasi, font, dan materi lain tetap menjadi milik pemiliknya masing-masing.

Kredit: game asli [JEKETI RHYTHM](https://jeketi-rhythm.web.id/). Daftar kredit ilustrasi dan font tersedia di menu Credits dalam game.

---

<div align="center">

**Selamat bermain, dan semoga combo-mu tak putus!**

[Kembali ke Atas](#jeketi-rhythm)

</div>
## 2 Player Versus (PC / laptop)

Mode bermain berdua di satu layar. Hanya tersedia di perangkat dengan mouse atau keyboard (layar minimal 900 px lebar); pemain HP tetap bermain 1 pemain.

Alur:
1. Pilih lagu, tekan PLAY, lalu YES di modal.
2. Modal "HOW MANY PLAYERS?" muncul. Pilih 2 PLAYERS.
3. Pemain 1 memilih center dari lineup, tekan NEXT. Pemain 2 memilih center dari lineup yang sama, tekan YES.
4. Layar terbagi: lintasan P1 di kiri, lintasan P2 di kanan, skor + combo + life kedua pemain di kolom tengah (P1 di sisi kiri kolom, P2 di sisi kanan, sejajar dan simetris).

Aturan:
- Mod (Mods) berlaku untuk kedua pemain dan chart yang sama dipakai keduanya.
- Pemain yang nyawanya habis ditandai FAILED, pemain lain terus bermain. Pemenang: skor tertinggi (lawan gagal berarti pemain lain menang), skor sama berarti DRAW.
- Mode 2 pemain tidak memberi point, tidak masuk leaderboard, dan tidak menyimpan best score.

Pengaturan (Option > CONTROLS, sub-tab SOLO / PLAYER 1 / PLAYER 2):
- Keyboard tiap pemain. Default P1: A S D F, P2: J K L ;. Tombol yang sudah dipakai pemain lain ditolak.
- Controller tiap pemain (4 lajur). Tiap pemain memilih device: Auto, Keyboard only, atau controller tertentu. Banyak controller terdeteksi sekaligus.
- Disimpan di localStorage `jeketi.vs` (tidak ikut export save data karena khusus perangkat).

Struktur kode (`app/game/engine/versus/`, satu file satu fitur):
- `versus-state.js`: state per pemain (pertukaran konteks), pengaturan tersimpan, penugasan controller.
- `versus-stage.js`: panggung 2 lintasan, HUD pemain 2, petunjuk tombol, FAILED.
- `versus-input.js`: routing keyboard dan controller ke pemain.
- `versus-flow.js`: modal jumlah pemain, urutan pilih center, layar hasil.
- `versus-options.js`: tab 2 PLAYERS di Option.

Cara kerja singkat: mesin game memakai variabel global untuk satu pemain. Mode 2 pemain tidak menduplikasi logika; setiap pemain punya satu slot state dan `vsUse(i)` menukarnya ke variabel global, jadi penilaian, animasi, dan efek pemain 2 memakai kode yang sama persis dengan pemain 1. CSS HUD asli dipakai ulang lewat `:is(#id, [data-vs="..."])`.