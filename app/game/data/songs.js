// =====================================================================
//  DATA LAGU  -  satu-satunya tempat untuk menambah / mengubah lagu
// =====================================================================
//  Setiap lagu = satu objek. Field penting:
//    id      : nama unik (huruf kecil, tanpa spasi). Jangan diubah kalau lagu
//              sudah dipakai di features/treasure / skor, karena id jadi kuncinya.
//    ready   : true  = lagu muncul di game dan bisa dimainkan
//              false = lagu belum siap (file musik/chart belum ada), disembunyikan
//    title / artist / team ("love" | "dream" | "passion" | null)
//    audio   : file lagu      -> public/music/<nama>.ogg
//    chart   : file chart     -> public/charts/<nama>.js  (baris 1: window.CHART_DATA = [)
//    cover   : gambar cover   -> public/images/cover/<nama>.webp
//              (lagu satu single / satu album boleh memakai cover yang sama)
//
//  Urutan baris tiap lagu:
//    1) id, ready
//    2) title, artist, team
//    3) only  (daftar id member yang boleh dipakai)
//    4) slots, duet, guest
//    5) efek: theme, fx, petal*, noteJump, volume
//    6) audio, chart, cover
//
//  CARA MENYIAPKAN LAGU BARU:
//    1) taruh musik di public/music, chart di public/charts, cover di public/images/cover
//    2) ubah  ready: false  ->  ready: true  pada lagu tersebut
//    3) jalankan  npm run check:assets  untuk memastikan tidak ada file yang kurang
// =====================================================================
window.SONG_LIST = [
  {
    id: "ayo_senyumlah", ready: true,
    title: "Ayo Senyumlah", artist: "JKT48", team: null,
    audio: "music/ayo_senyumlah.ogg", chart: "charts/ayo_senyumlah.js", cover: "images/cover/ayo_senyumlah.webp",
  },
  {
    id: "wakaka_people", ready: true,
    title: "WAKAKA People", artist: "JKT48 Team Dream", team: "dream",
    audio: "music/wakaka_people.ogg", chart: "charts/wakaka_people.js", cover: "images/cover/wakaka_people.webp",
  },
  {
    id: "12_seconds", ready: true,
    title: "12 Seconds", artist: "JKT48 Team Love", team: "love",
    audio: "music/12_seconds.ogg", chart: "charts/12_seconds.js", cover: "images/cover/12_seconds.webp",
  },
  {
    id: "dekat_namun_jauh", ready: true,
    title: "Dekat Namun Jauh", artist: "JKT48 Team Passion", team: "passion",
    audio: "music/dekat_namun_jauh.ogg", chart: "charts/dekat_namun_jauh.js", cover: "images/cover/dekat_namun_jauh.webp",
  },
  {
    id: "bagai_cinta_pertama", ready: true,
    title: "Bagai Cinta Pertama", artist: "JKT48 Trainee", team: null,
    only: ["ekin", "jemima", "intan", "virgi", "bella", "rilly", "maxine", "giaa", "sona", "mikaela", "maira", "carissa", "fahira", "ralyne", "heidi", "fera", "rara", "jazzy"],
    audio: "music/bagai_cinta_pertama.ogg", chart: "charts/bagai_cinta_pertama.js", cover: "images/cover/bagai_cinta_pertama.webp",
  },
  {
    id: "jurus_rahasia_teleport_revoice", ready: false,
    title: "Jurus Rahasia Teleport", artist: "JKT48 REVOICE", team: null,
    only: ["aralie", "oniel", "cynthia", "freya", "ella"],
    audio: "music/jurus_rahasia_teleport_revoice.ogg", chart: "charts/jurus_rahasia_teleport_revoice.js", cover: "images/cover/jurus_rahasia_teleport_revoice.webp",
  },
  {
    id: "refrain_penuh_harapan_revoice", ready: false,
    title: "Refrain Penuh Harapan", artist: "JKT48 REVOICE", team: null,
    only: ["greesel", "eli", "lyn", "lulu"],
    audio: "music/refrain_penuh_harapan_revoice.ogg", chart: "charts/refrain_penuh_harapan_revoice.js", cover: "images/cover/refrain_penuh_harapan_revoice.webp",
  },
  {
    id: "seesaw_game_penuh_air_mata_revoice", ready: false,
    title: "Seesaw Game Penuh Air Mata", artist: "JKT48 REVOICE", team: null,
    only: ["lulu", "oniel", "freya", "eli"],
    audio: "music/seesaw_game_penuh_air_mata_revoice.ogg", chart: "charts/seesaw_game_penuh_air_mata_revoice.js", cover: "images/cover/seesaw_game_penuh_air_mata_revoice.webp",
  },
  {
    id: "kamulah_yang_memberi_tahu_aku", ready: false,
    title: "Kamulah yang Memberitahu Aku", artist: "JKT48 REVOICE", team: null,
    only: ["cynthia", "freya", "lyn", "nachia"],
    audio: "music/kamulah_yang_memberi_tahu_aku_revoice.ogg", chart: "charts/kamulah_yang_memberi_tahu_aku_revoice.js", cover: "images/cover/kamulah_yang_memberi_tahu_aku_revoice.webp",
  },
  {
    id: "pujangga_revoice", ready: false,
    title: "Ku Tak Pantas jadi Seorang Pujangga Cinta", artist: "JKT48 REVOICE", team: null,
    only: ["lulu", "aralie"],
    audio: "music/pujangga_revoice.ogg", chart: "charts/pujangga_revoice.js", cover: "images/cover/pujangga_revoice.webp",
  },
  {
    id: "andai_ku_bukan_idola", ready: true,
    title: "Andai 'Ku Bukan Idola", artist: "JKT48", team: null,
    only: ["fiony", "christy", "olla", "freya", "gita", "gracie", "greesel", "jessi", "kathrina", "marsha", "michie", "muthe"],
    audio: "music/andai_ku_bukan_idola.ogg", chart: "charts/andai_ku_bukan_idola.js", cover: "images/cover/andai_ku_bukan_idola.webp",
  },
  {
    id: "dai_dai_dai", ready: true,
    title: "Dai Dai Dai", artist: "JKT48", team: null,
    slots: 3,
    petalHeart: true,
    audio: "music/dai_dai_dai.ogg", chart: "charts/dai_dai_dai.js", cover: "images/cover/pertaruhan_cinta.webp",
  },
  {
    id: "onyx", ready: true,
    title: "Onyx", artist: "JKT48", team: null,
    slots: 4,
    audio: "music/onyx.ogg", chart: "charts/onyx.js", cover: "images/cover/pertaruhan_cinta.webp",
  },
  {
    id: "beginners_gamble", ready: true,
    title: "Beginner's Gamble", artist: "JKT48", team: null,
    only: ["christy", "lia", "fiony", "freya", "gita", "gracie", "greesel", "jessi", "marsha", "michie", "muthe", "kathrina"],
    audio: "music/beginners_gamble.ogg", chart: "charts/beginners_gamble.js", cover: "images/cover/pertaruhan_cinta.webp",
  },
  {
    id: "raja_hati", ready: true,
    title: "Raja Hati", artist: "JKT48", team: null,
    only: ["christy", "lia", "fiony", "freya", "gita", "gracie", "greesel", "jessi", "marsha", "michie", "muthe", "kathrina"],
    audio: "music/raja_hati.ogg", chart: "charts/raja_hati.js", cover: "images/cover/pertaruhan_cinta.webp",
  },
  {
    id: "sahabat_atau_cinta", ready: true,
    title: "Sahabat atau Cinta", artist: "JKT48", team: null,
    slots: 2,
    audio: "music/sahabat_atau_cinta.ogg", chart: "charts/sahabat_atau_cinta.js", cover: "images/cover/pertaruhan_cinta.webp",
  },
  {
    id: "percik_kecil", ready: true,
    title: "Percik Kecil", artist: "Bernadya, JKT48", team: null,
    only: ["freya", "gita", "christy", "jessi", "muthe", "fiony", "kathrina", "marsha", "ella", "michie", "greesel"],
    guest: "bernadya",
    fx: "sparkler",
    audio: "music/percik_kecil.ogg", chart: "charts/percik_kecil.js", cover: "images/cover/percik_kecil.webp",
  },
  {
    id: "oh_my_pumpkin", ready: true,
    title: "Oh my pumpkin!", artist: "JKT48", team: null,
    audio: "music/oh_my_pumpkin.ogg", chart: "charts/oh_my_pumpkin.js", cover: "images/cover/oh_my_pumpkin.webp",
  },
  {
    id: "go_and_fight", ready: true,
    title: "GO AND FIGHT!", artist: "JKT48", team: null,
    only: ["michie", "lia", "lana", "elin", "fritzy", "ella", "gracie", "greesel", "lyn", "christy", "fiony", "freya"],
    theme: "popfight",
    audio: "music/go_and_fight.ogg", chart: "charts/go_and_fight.js", cover: "images/cover/go_and_fight.webp",
  },
  {
    id: "kusuka_hari_minggu", ready: false,
    title: "Kusuka Hari Minggu", artist: "Ella JKT48, Pia", team: null,
    only: ["ella"],
    guest: "pia",
    theme: "kusuka",
    audio: "music/kusuka_hari_minggu.ogg", chart: "charts/kusuka_hari_minggu.js", cover: "images/cover/kusuka_hari_minggu.webp",
  },
  {
    id: "bibir_yang_telah_dicuri", ready: true,
    title: "Bibir yang Telah Dicuri", artist: "JKT48", team: null,
    only: ["indah", "olla", "lana", "gracie", "erine", "kathrina", "greesel", "eli", "ella", "delynn"],
    audio: "music/bibir_yang_telah_dicuri.ogg", chart: "charts/bibir_yang_telah_dicuri.js", cover: "images/cover/bibir_yang_telah_dicuri.webp",
  },
  {
    id: "kusangatsuka", ready: true,
    title: "#KuSangatSuka", artist: "JKT48", team: null,
    only: ["feni", "christy", "jessi", "fiony", "muthe", "freya", "gita", "marsha", "lia", "lulu", "oniel"],
    audio: "music/kusangatsuka.ogg", chart: "charts/kusangatsuka.js", cover: "images/cover/bibir_yang_telah_dicuri.webp",
  },
  {
    id: "ingatan_kosmos", ready: false,
    title: "Ingatan Kosmos", artist: "JKT48", team: null,
    audio: "music/ingatan_kosmos.ogg", chart: "charts/ingatan_kosmos.js", cover: "images/cover/ingatan_kosmos.webp",
  },
  {
    id: "laptime_masa_remaja", ready: false,
    title: "LapTime Masa Remaja", artist: "JKT48", team: null,
    volume: 1.3,
    audio: "music/laptime_masa_remaja.ogg", chart: "charts/laptime_masa_remaja.js", cover: "images/cover/laptime_masa_remaja.webp",
  },
  {
    id: "belalang_yang_membangkang", ready: true,
    title: "Belalang yang Membangkang", artist: "JKT48", team: null,
    only: ["michie", "anindya", "elin", "cynthia", "danella", "daisy", "aralie", "lana", "erine", "fritzy", "lily", "trisha", "levi", "nayla", "nachia", "oline", "nala", "ribka", "kimmy"],
    volume: 1.3,
    audio: "music/belalang_yang_membangkang.ogg", chart: "charts/belalang_yang_membangkang.js", cover: "images/cover/belalang_yang_membangkang.webp",
  },
  {
    id: "magic_hour", ready: false,
    title: "Magic Hour", artist: "JKT48", team: null,
    only: ["marsha", "christy", "feni", "fiony", "freya", "gita", "jessi", "kathrina", "muthe"],
    petalSpell: true, coldMist: true, volume: 2,
    audio: "music/magic_hour.ogg", chart: "charts/magic_hour.js", cover: "images/cover/magic_hour.webp",
  },
  {
    id: "langit_biru_cinta_searah", ready: false,
    title: "Langit Biru Cinta Searah", artist: "JKT48", team: null,
    only: ["ella", "lulu", "oniel", "eli", "greesel", "freya"],
    guest: "pia",
    volume: 1.3,
    audio: "music/langit_biru_cinta_searah.ogg", chart: "charts/langit_biru_cinta_searah.js", cover: "images/cover/langit_biru_cinta_searah.webp",
  },
  {
    id: "must_be_now", ready: false,
    title: "Must Be Now", artist: "JKT48", team: null,
    audio: "music/must_be_now.ogg", chart: "charts/must_be_now.js", cover: "images/cover/must_be_now.webp",
  },
  {
    id: "apa_yang_sang_gadis_perbuat_di_musim_panas", ready: false,
    title: "Apa yang Sang Gadis Perbuat di Musim Panas", artist: "JKT48", team: null,
    audio: "music/apa_yang_sang_gadis_perbuat_di_musim_panas.ogg", chart: "charts/apa_yang_sang_gadis_perbuat_di_musim_panas.js", cover: "images/cover/must_be_now.webp",
  },
  {
    id: "eureka_milik_kita", ready: false,
    title: "Eureka Milik Kita", artist: "JKT48", team: null,
    guest: "zee",
    audio: "music/eureka_milik_kita.ogg", chart: "charts/eureka_milik_kita.js", cover: "images/cover/jiwaru_days.webp",
  },
  {
    id: "jiwaru_days", ready: false,
    title: "Jiwaru Days", artist: "JKT48", team: null,
    audio: "music/jiwaru_days.ogg", chart: "charts/jiwaru_days.js", cover: "images/cover/jiwaru_days.webp",
  },
  {
    id: "green_flash", ready: false,
    title: "Green Flash", artist: "JKT48", team: null,
    audio: "music/green_flash.ogg", chart: "charts/green_flash.js", cover: "images/cover/jiwaru_days.webp",
  },
  {
    id: "better", ready: false,
    title: "Better", artist: "JKT48", team: null,
    audio: "music/better.ogg", chart: "charts/better.js", cover: "images/cover/jiwaru_days.webp",
  },
  {
    id: "seventeen", ready: false,
    title: "Seventeen", artist: "JKT48", team: null,
    audio: "music/seventeen.ogg", chart: "charts/seventeen.js", cover: "images/cover/jiwaru_days.webp",
  },
  {
    id: "aitakatta", ready: false,
    title: "Aitakatta", artist: "JKT48", team: null,
    audio: "music/aitakatta.ogg", chart: "charts/aitakatta.js", cover: "images/cover/jiwaru_days.webp",
  },
  {
    id: "sayonara_crawl", ready: false,
    title: "Sayonara Crawl", artist: "JKT48", team: null,
    only: ["christy", "feni", "fiony", "gita", "eli", "indah", "kathrina", "marsha", "muthe"],
    audio: "music/sayonara_crawl.ogg", chart: "charts/sayonara_crawl.js", cover: "images/cover/sayonara_crawl.webp",
  },
  {
    id: "kebun_binatang_saat_hujan", ready: false,
    title: "Kebun Binatang Saat Hujan", artist: "JKT48", team: null,
    only: ["christy", "freya", "ella", "gita", "marsha"],
    audio: "music/kebun_binatang_saat_hujan.ogg", chart: "charts/kebun_binatang_saat_hujan.js", cover: "images/cover/kebun_binatang_saat_hujan.webp",
  },
  {
    id: "punkish", ready: false,
    title: "Punkish", artist: "JKT48V", team: null,
    only: ["kanaia", "pia", "tana"],
    noteJump: 48,
    audio: "music/punkish.ogg", chart: "charts/punkish.js", cover: "images/cover/punkish.webp",
  },
  {
    id: "heart_gata_virus", ready: false,
    title: "Heart Gata Virus", artist: "JKT48V", team: null,
    only: ["kanaia", "pia", "tana"],
    petalHeart: true,
    audio: "music/heart_gata_virus.ogg", chart: "charts/heart_gata_virus.js", cover: "images/cover/heart_gata_virus.webp",
  },
  {
    id: "Ponytail_dan_Shu-Shu", ready: false,
    title: "Ponytail dan Shu-Shu", artist: "JKT48", team: null,
    volume: 1.5,
    audio: "music/ponytail_dan_shu_shu.ogg", chart: "charts/ponytail_dan_shu_shu.js", cover: "images/cover/ponytail_dan_shu_shu.webp",
  },
  {
    id: "masa_depan_yang_menyilaukan_mata", ready: false,
    title: "Masa Depan yang Menyilaukan Mata", artist: "JKT48", team: null,
    only: ["ella", "lia", "lyn", "raisha", "greesel", "gracie", "anindya", "elin", "cynthia", "danella", "daisy", "michie"],
    audio: "music/masa_depan_yang_menyilaukan_mata.ogg", chart: "charts/masa_depan_yang_menyilaukan_mata.js", cover: "images/cover/masa_depan_yang_menyilaukan_mata.webp",
  },
  {
    id: "benang_sari_putik_dan_kupu_kupu_malam", ready: true,
    title: "Benang Sari, Putik, dan Kupu Kupu Malam", artist: "JKT48", team: null,
    only: ["marsha", "greesel", "muthe", "kathrina", "freya"],
    fx: "moon",
    audio: "music/benang_sari_putik_dan_kupu_kupu_malam.ogg", chart: "charts/benang_sari_putik_dan_kupu_kupu_malam.js", cover: "images/cover/new_era.webp",
  },
  {
    id: "dialog_dengan_kenari", ready: false,
    title: "Dialog dengan Kenari", artist: "JKT48", team: null,
    audio: "music/dialog_dengan_kenari.ogg", chart: "charts/dialog_dengan_kenari.js", cover: "images/cover/new_era.webp",
  },
  {
    id: "only_today", ready: true,
    title: "Only Today (New Era Version)", artist: "JKT48", team: null,
    petalText: "oaoeeee",
    audio: "music/only_today.ogg", chart: "charts/only_today.js", cover: "images/cover/new_era.webp",
  },
  {
    id: "109_marukyuu", ready: false,
    title: "109 Marukyuu", artist: "JKT48", team: null,
    audio: "music/109_marukyuu.ogg", chart: "charts/109_marukyuu.js", cover: "images/cover/new_era.webp",
  },
  {
    id: "flying_high", ready: false,
    title: "Flying High", artist: "JKT48", team: null,
    audio: "music/flying_high.ogg", chart: "charts/flying_high.js", cover: "images/cover/flying_high.webp",
  },
  {
    id: "cara_ceroboh_untuk_mencinta", ready: false,
    title: "Cara Ceroboh Untuk Mencinta", artist: "JKT48", team: null,
    theme: "crimson",
    audio: "music/cara_ceroboh_untuk_mencinta.ogg", chart: "charts/cara_ceroboh_untuk_mencinta.js", cover: "images/cover/cara_ceroboh_untuk_mencinta.webp",
  },
  {
    id: "cara_meminum_ramune", ready: false,
    title: "Cara Meminum Ramune", artist: "JKT48", team: null,
    audio: "music/cara_meminum_ramune.ogg", chart: "charts/cara_meminum_ramune.js", cover: "images/cover/ramune.webp",
  },
  {
    id: "balerina_dalam_sepi", ready: false,
    title: "Balerina dalam Sepi", artist: "JKT48", team: null,
    guest: "tasya",
    theme: "white",
    audio: "music/balerina_dalam_sepi.ogg", chart: "charts/balerina_dalam_sepi.js", cover: "images/cover/ramune.webp",
  },
  {
    id: "burung_unta_si_pembohong", ready: false,
    title: "Burung Unta si Pembohong", artist: "JKT48", team: null,
    slots: 4,
    audio: "music/burung_unta_si_pembohong.ogg", chart: "charts/burung_unta_si_pembohong.js", cover: "images/cover/ramune.webp",
  },
  {
    id: "finland_miracle", ready: false,
    title: "Finland Miracle", artist: "JKT48", team: null,
    slots: 3,
    audio: "music/finland_miracle.ogg", chart: "charts/finland_miracle.js", cover: "images/cover/ramune.webp",
  },
  {
    id: "rapsodi", ready: true,
    title: "Rapsodi", artist: "JKT48", team: null,
    guest: "shani",
    theme: "white",
    audio: "music/rapsodi.ogg", chart: "charts/rapsodi.js", cover: "images/cover/rapsodi.webp",
  },
  {
    id: "menanti", ready: false,
    title: "Menanti", artist: "JKT48", team: null,
    slots: 2, duet: true, guest: "shani",
    audio: "music/menanti.ogg", chart: "charts/menanti.js", cover: "images/cover/rapsodi.webp",
  },
  {
    id: "sweet___bitter", ready: false,
    title: "Sweet & Bitter", artist: "JKT48", team: null,
    petalChoco: true,
    audio: "music/sweet_&_bitter.ogg", chart: "charts/sweet___bitter.js", cover: "images/cover/rapsodi.webp",
  },
  {
    id: "relax", ready: false,
    title: "Relax!", artist: "JKT48", team: null,
    slots: 3,
    audio: "music/relax.ogg", chart: "charts/relax.js", cover: "images/cover/relax.webp",
  },
  {
    id: "bukan_alpukat", ready: false,
    title: "Bukan Alpukat...", artist: "JKT48", team: null,
    slots: 2,
    petalFruit: true,
    audio: "music/bukan_alpukat.ogg", chart: "charts/bukan_alpukat.js", cover: "images/cover/relax.webp",
  },
  {
    id: "fajar_sang_idola", ready: true,
    title: "Fajar Sang Idola", artist: "JKT48", team: null,
    petalNotes: true,
    audio: "music/fajar_sang_idola.ogg", chart: "charts/fajar_sang_idola.js", cover: "images/cover/fajar_sang_idola.webp",
  },
  {
    id: "bersama_sama_semuanya", ready: false,
    title: "Bersama-sama Semuanya", artist: "JKT48", team: null,
    petalIndo: true,
    audio: "music/bersama_sama_semuanya.ogg", chart: "charts/bersama_sama_semuanya.js", cover: "images/cover/fajar_sang_idola.webp",
  },
  {
    id: "sobakasu_no_kiss", ready: false,
    title: "Sobakasu no Kiss", artist: "JKT48", team: null,
    audio: "music/sobakasu_no_kiss.ogg", chart: "charts/sobakasu_no_kiss.js", cover: "images/cover/fajar_sang_idola.webp",
  },
  {
    id: "high_tension", ready: false,
    title: "High Tension", artist: "JKT48", team: null,
    fx: "lightning",
    audio: "music/high_tension.ogg", chart: "charts/high_tension.js", cover: "images/cover/high_tension.webp",
  },
  {
    id: "kenyataan_yang_ternoda", ready: false,
    title: "Kenyataan yang Ternoda", artist: "JKT48", team: null,
    audio: "music/kenyataan_yang_ternoda.ogg", chart: "charts/kenyataan_yang_ternoda.js", cover: "images/cover/high_tension.webp",
  },
  {
    id: "after_rain", ready: false,
    title: "After Rain", artist: "JKT48", team: null,
    audio: "music/after_rain.ogg", chart: "charts/after_rain.js", cover: "images/cover/high_tension.webp",
  },
  {
    id: "musim_yang_selanjutnya", ready: false,
    title: "Musim yang Selanjutnya", artist: "JKT48", team: null,
    audio: "music/musim_yang_selanjutnya.ogg", chart: "charts/musim_yang_selanjutnya.js", cover: "images/cover/high_tension.webp",
  },
  {
    id: "everyday_kachuusha", ready: false,
    title: "Everyday, Kachuusha", artist: "JKT48", team: null,
    audio: "music/everyday_kachuusha.ogg", chart: "charts/everyday_kachuusha.js", cover: "images/cover/kachuusha.webp",
  },
  {
    id: "seesaw_game_penuh_air_mata", ready: false,
    title: "Seesaw Game Penuh Air Mata", artist: "JKT48", team: null,
    audio: "music/seesaw_game_penuh_air_mata.ogg", chart: "charts/seesaw_game_penuh_air_mata.js", cover: "images/cover/kachuusha.webp",
  },
  {
    id: "uza", ready: false,
    title: "UZA", artist: "JKT48", team: null,
    audio: "music/uza.ogg", chart: "charts/uza.js", cover: "images/cover/uza.webp",
  },
  {
    id: "saka_agari", ready: false,
    title: "Saka Agari", artist: "JKT48", team: null,
    audio: "music/saka_agari.ogg", chart: "charts/saka_agari.js", cover: "images/cover/saka_agari.webp",
  },
  {
    id: "balada_serangga", ready: false,
    title: "Balada Serangga", artist: "JKT48", team: null,
    slots: 2, duet: true, guest: "sisca",
    petalRoach: true,
    audio: "music/balada_serangga.ogg", chart: "charts/balada_serangga.js", cover: "images/cover/saka_agari.webp",
  },
  {
    id: "to_be_continued", ready: false,
    title: "To be continued", artist: "JKT48", team: null,
    audio: "music/to_be_continued.ogg", chart: "charts/to_be_continued.js", cover: "images/cover/saka_agari.webp",
  },
  {
    id: "telapak_tangan", ready: false,
    title: "Telapak Tangan", artist: "JKT48", team: null,
    guest: "yona",
    audio: "music/telapak_tangan.ogg", chart: "charts/telapak_tangan.js", cover: "images/cover/saka_agari.webp",
  },
  {
    id: "dirimu_melody", ready: false,
    title: "Dirimu Melody", artist: "JKT48", team: null,
    guest: "melody",
    audio: "music/dirimu_melody.ogg", chart: "charts/dirimu_melody.js", cover: "images/cover/dirimu_melody.webp",
  },
  {
    id: "cinta_pertama", ready: false,
    title: "Cinta Pertama di Jam 7 Lewat 12", artist: "JKT48", team: null,
    slots: 5,
    audio: "music/cinta_pertama.ogg", chart: "charts/cinta_pertama.js", cover: "images/cover/sekarang_sedang_jatuh_cinta.webp",
  },
  {
    id: "sungai_impian", ready: false,
    title: "Sungai Impian", artist: "JKT48", team: null,
    slots: 7, guest: "haruka",
    petalSunflower: true, volume: 1.5,
    audio: "music/sungai_impian.ogg", chart: "charts/sungai_impian.js", cover: "images/cover/saikou_kayo.webp",
  },
  {
    id: "pesawat_kertas_365_hari", ready: false,
    title: "Pesawat Kertas 365 Hari", artist: "JKT48", team: null,
    petalPlane: true, volume: 1.2,
    audio: "music/pesawat_kertas_365_hari.ogg", chart: "charts/pesawat_kertas_365_hari.js", cover: "images/cover/mahagita.webp",
  },
  {
    id: "persentase_meteor", ready: false,
    title: "Persentase Meteor", artist: "JKT48", team: null,
    fx: "meteors",
    audio: "music/persentase_meteor.ogg", chart: "charts/persentase_meteor.js", cover: "images/cover/dewi_theater.webp",
  },
  {
    id: "sambil_menggandeng_erat_tanganku", ready: false,
    title: "Sambil Menggandeng Erat Tanganku", artist: "JKT48", team: null,
    audio: "music/sambil_menggandeng_erat_tanganku.ogg", chart: "charts/sambil_menggandeng_erat_tanganku.js", cover: "images/cover/sambil_menggandeng_erat_tanganku.webp",
  },
  {
    id: "arah_sang_cinta_dan_balasannya", ready: true,
    title: "Arah Sang Cinta dan Balasannya", artist: "JKT48", team: null,
    audio: "music/arah_sang_cinta_dan_balasannya.ogg", chart: "charts/arah_sang_cinta_dan_balasannya.js", cover: "images/cover/sambil_menggandeng_erat_tanganku.webp",
  },
  {
    id: "papan_penanda_isi_hati", ready: false,
    title: "Papan Penanda Isi Hati", artist: "JKT48", team: null,
    audio: "music/papan_penanda_isi_hati.ogg", chart: "charts/papan_penanda_isi_hati.js", cover: "images/cover/papan_penanda_isi_hati.webp",
  },
  {
    id: "sakura_no_hanabiratachi", ready: false,
    title: "Sakura no Hanabiratachi", artist: "JKT48", team: null,
    petalSakura: true,
    audio: "music/sakura_no_hanabiratachi.ogg", chart: "charts/sakura_no_hanabiratachi.js", cover: "images/cover/gingham_check.webp",
  },
  {
    id: "dua_orang_yang_terlarang", ready: false,
    title: "Dua Orang yang Terlarang", artist: "JKT48", team: null,
    slots: 2,
    theme: "blackwhite",
    audio: "music/dua_orang_yang_terlarang.ogg", chart: "charts/dua_orang_yang_terlarang.js", cover: "images/cover/seishun_girls.webp",
  },
  {
    id: "beach_sandal", ready: false,
    title: "Beach Sandal", artist: "JKT48", team: null,
    audio: "music/beach_sandal.ogg", chart: "charts/beach_sandal.js", cover: "images/cover/seishun_girls.webp",
  },
  {
    id: "dont_disturb", ready: false,
    title: "Don't Disturb!", artist: "JKT48", team: null,
    audio: "music/dont_disturb.ogg", chart: "charts/dont_disturb.js", cover: "images/cover/seishun_girls.webp",
  },
  {
    id: "fortune_cookie_yang_mencinta", ready: false,
    title: "Fortune Cookie yang Mencinta", artist: "JKT48", team: null,
    audio: "music/fortune_cookie_yang_mencinta.ogg", chart: "charts/fortune_cookie_yang_mencinta.js", cover: "images/cover/fortune_cookie_yang_mencinta.webp",
  },
  {
    id: "baby_baby_baby", ready: false,
    title: "Baby! Baby! Baby! (Passionate Prayer Version)", artist: "JKT48", team: null,
    audio: "music/baby_baby_baby.ogg", chart: "charts/baby_baby_baby.js", cover: "images/cover/fortune_cookie_yang_mencinta.webp",
  },
  {
    id: "bingo", ready: false,
    title: "BINGO!", artist: "JKT48", team: null,
    audio: "music/bingo.ogg", chart: "charts/bingo.js", cover: "images/cover/matahari_milikku.webp",
  },
  {
    id: "himawari", ready: false,
    title: "Himawari", artist: "JKT48", team: null,
    slots: 4, guest: "vienny",
    petalSunflower: true,
    audio: "music/himawari.ogg", chart: "charts/himawari.js", cover: "images/cover/matahari_milikku.webp",
  },
  {
    id: "river", ready: false,
    title: "River", artist: "JKT48", team: null,
    audio: "music/river.ogg", chart: "charts/river.js", cover: "images/cover/river.webp",
  },
  {
    id: "jejak_awan_pesawat", ready: false,
    title: "Jejak Awan Pesawat", artist: "JKT48", team: null,
    guest: "mystery",
    audio: "music/jejak_awan_pesawat.ogg", chart: "charts/jejak_awan_pesawat.js", cover: "images/cover/rkj.webp",
  },
  {
    id: "cahaya_panjang", ready: false,
    title: "Cahaya Panjang", artist: "JKT48", team: null,
    audio: "music/cahaya_panjang.ogg", chart: "charts/cahaya_panjang.js", cover: "images/cover/rkj.webp",
  },
  {
    id: "ekor_malaikat", ready: true,
    title: "Ekor Malaikat", artist: "JKT48", team: null,
    slots: 3,
    audio: "music/ekor_malaikat.ogg", chart: "charts/ekor_malaikat.js", cover: "images/cover/pajama_drive.webp",
  },
  {
    id: "jurus_rahasia_teleport", ready: true,
    title: "Jurus Rahasia Teleport", artist: "JKT48", team: null,
    audio: "music/jurus_rahasia_teleport.ogg", chart: "charts/jurus_rahasia_teleport.js", cover: "images/cover/pajama_drive.webp",
  },
  {
    id: "Heavy_Rotation", ready: false,
    title: "Heavy Rotation", artist: "JKT48", team: null,
    audio: "music/heavy_rotation.ogg", chart: "charts/heavy_rotation.js", cover: "images/cover/heavy_rotation.webp",
  },
  {
    id: "overture", ready: true,
    title: "Overture", artist: "DJ Taz", team: null,
    slots: 2, duet: true, guest: "djtaz",
    audio: "music/overture.ogg", chart: "charts/overture.js", cover: "images/cover/heavy_rotation.webp",
  },
];

// Yang dipakai game hanya lagu yang ready: true
window.SONGS = window.SONG_LIST.filter(function (s) { return s.ready; });