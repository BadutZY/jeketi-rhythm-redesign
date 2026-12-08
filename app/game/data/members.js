// =====================================================================
//  DATA MEMBER & FOTO KARTU  -  satu-satunya tempat daftar member
// =====================================================================
//  Setiap member = { id, name, photo }
//    id    : huruf kecil, tanpa spasi (dipakai di data lagu: only / guest)
//    name  : nama yang tampil di kartu
//    photo : path foto kartu. KOSONGKAN ('') untuk memakai default:
//              member tim (Love/Dream/Passion) -> images/cards/<tim>/<id>.webp
//                  contoh: images/cards/love/lana.webp
//              trainee (tab Trainee)           -> images/cards/trainee/<id>.webp
//              guest   (tab Other)             -> images/cards/guest/<id>.webp
//            Path selalu relatif terhadap public/ (tanpa awalan "/").
//            Selama file fotonya belum ada, game otomatis menampilkan
//            kartu placeholder (nama + tim), jadi game tetap jalan.
//
//  Foto yang dibutuhkan juga:
//    punggung kartu tiap tim -> back (images/cards/love_back / dream_back / passion_back .webp)
//
//  Cek foto yang masih kurang:  npm run check:assets
//  (hasilnya juga ditulis ke ASSETS-CHECKLIST.md)
// =====================================================================
window.MEMBER_DATA = {
  // ---- Tim utama: 4 tier kartu (C, B, A, S, SS) per member ----
  teams: [
    {
      id: 'Love', color: '#e0488a', back: 'images/cards/love_back.webp',
      members: [
        { id: 'anindya', name: 'Anindya', photo: '' },
        { id: 'lia', name: 'Lia', photo: '' },
        { id: 'lana', name: 'Lana', photo: '' },
        { id: 'elin', name: 'Elin', photo: '' },
        { id: 'cynthia', name: 'Cynthia', photo: '' },
        { id: 'fiony', name: 'Fiony', photo: '' },
        { id: 'fritzy', name: 'Fritzy', photo: '' },
        { id: 'gracie', name: 'Gracie', photo: '' },
        { id: 'lily', name: 'Lily', photo: '' },
        { id: 'indah', name: 'Indah', photo: '' },
        { id: 'trisha', name: 'Trisha', photo: '' },
        { id: 'michie', name: 'Michie', photo: '' },
        { id: 'nayla', name: 'Nayla', photo: '' },
      ],
    },
    {
      id: 'Dream', color: '#17b3a3', back: 'images/cards/dream_back.webp',
      members: [
        { id: 'delynn', name: 'Delynn', photo: '' },
        { id: 'olla', name: 'Olla', photo: '' },
        { id: 'freya', name: 'Freya', photo: '' },
        { id: 'ella', name: 'Ella', photo: '' },
        { id: 'gita', name: 'Gita', photo: '' },
        { id: 'greesel', name: 'Greesel', photo: '' },
        { id: 'eli', name: 'Eli', photo: '' },
        { id: 'lyn', name: 'Lyn', photo: '' },
        { id: 'marsha', name: 'Marsha', photo: '' },
        { id: 'nachia', name: 'Nachia', photo: '' },
        { id: 'oline', name: 'Oline', photo: '' },
        { id: 'nala', name: 'Nala', photo: '' },
      ],
    },
    {
      id: 'Passion', color: '#e8541e', back: 'images/cards/passion_back.webp',
      members: [
        { id: 'aralie', name: 'Aralie', photo: '' },
        { id: 'christy', name: 'Christy', photo: '' },
        { id: 'erine', name: 'Erine', photo: '' },
        { id: 'oniel', name: 'Oniel', photo: '' },
        { id: 'danella', name: 'Danella', photo: '' },
        { id: 'daisy', name: 'Daisy', photo: '' },
        { id: 'feni', name: 'Feni', photo: '' },
        { id: 'jessi', name: 'Jessi', photo: '' },
        { id: 'kathrina', name: 'Kathrina', photo: '' },
        { id: 'lulu', name: 'Lulu', photo: '' },
        { id: 'levi', name: 'Levi', photo: '' },
        { id: 'muthe', name: 'Muthe', photo: '' },
        { id: 'raisha', name: 'Raisha', photo: '' },
        { id: 'ribka', name: 'Ribka', photo: '' },
        { id: 'kimmy', name: 'Kimmy', photo: '' },
      ],
    },
  ],

  // ---- Kartu spesial / guest (kartu "R" di lagu tertentu; tampil di My Cards tab "Other") ----
  //  caption = tulisan kecil di kartu, label = huruf di badge, secret = kartu terkunci
  guests: [
    { id: 'bernadya', name: 'Bernadya', photo: '' },
    { id: 'tasya', name: 'Tasya', caption: 'Tasya Tety', photo: '' },
    { id: 'pia', name: 'Pia', caption: 'Pia Meraleo', photo: '' },
    { id: 'kanaia', name: 'Kanaia', caption: 'Kanaia Asa', photo: '' },
    { id: 'tana', name: 'Tana', caption: 'Tana Nona', photo: '' },
    { id: 'shani', name: 'Shani', caption: 'Kak Ci Shani', photo: '' },
    { id: 'sisca', name: 'Sisca', caption: 'Phi Sisca', photo: '' },
    { id: 'melody', name: 'Melody', label: 'GM', photo: '' },
    { id: 'yona', name: 'Yona', photo: '' },
    { id: 'zee', name: 'Zee', photo: '' },
    { id: 'haruka', name: 'Haruka', photo: '' },
    { id: 'vienny', name: 'Vienny', photo: '' },
    { id: 'djtaz', name: 'DJ Taz', photo: '' },
    { id: 'mystery', name: '???', label: '???', secret: true, photo: '' }, // sengaja tanpa foto
  ],

  // ---- Trainee (kartu "T"; tampil di My Cards tab "Trainee") ----
  trainees: [
    { id: 'ekin', name: 'Ekin', photo: '' },
    { id: 'jemima', name: 'Jemima', photo: '' },
    { id: 'intan', name: 'Intan', photo: '' },
    { id: 'virgi', name: 'Virgi', photo: '' },
    { id: 'bella', name: 'Bella', photo: '' },
    { id: 'rilly', name: 'Rilly', photo: '' },
    { id: 'maxine', name: 'Maxine', photo: '' },
    { id: 'giaa', name: 'Giaa', photo: '' },
    { id: 'sona', name: 'Sona', photo: '' },
    { id: 'mikaela', name: 'Mikaela', photo: '' },
    { id: 'maira', name: 'Maira', photo: '' },
    { id: 'carissa', name: 'Carissa', photo: '' },
    { id: 'fahira', name: 'Fahira', photo: '' },
    { id: 'ralyne', name: 'Ralyne', photo: '' },
    { id: 'heidi', name: 'Heidi', photo: '' },
    { id: 'fera', name: 'Fera', photo: '' },
    { id: 'rara', name: 'Rara', photo: '' },
    { id: 'jazzy', name: 'Jazzy', photo: '' },
  ],
};