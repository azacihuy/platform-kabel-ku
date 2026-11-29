/* =========================================================================
   KABEL-KU — Data materi, simbol vektor, kode warna resistor, dan soal kuis
   ========================================================================= */
(function (global) {
  'use strict';

  /* ---------- Helper simbol vektor ---------- */
  const f = (n) => Number(n.toFixed(1));

  // Zigzag horizontal (resistor) dari x1 ke x2 pada garis y
  const zigH = (x1, x2, y, amp = 9, teeth = 6) => {
    const step = (x2 - x1) / teeth;
    let d = `L${x1} ${y}`;
    for (let i = 0; i < teeth; i++) d += ` L${f(x1 + step * (i + 0.5))} ${i % 2 ? y + amp : y - amp}`;
    return `${d} L${x2} ${y}`;
  };

  // Zigzag vertikal dari y1 ke y2 pada garis x
  const zigV = (x, y1, y2, amp = 8, teeth = 6) => {
    const step = (y2 - y1) / teeth;
    let d = `L${x} ${y1}`;
    for (let i = 0; i < teeth; i++) d += ` L${i % 2 ? x + amp : x - amp} ${f(y1 + step * (i + 0.5))}`;
    return `${d} L${x} ${y2}`;
  };

  // Kepala panah berujung di (x2, y2) mengikuti arah dari (x1, y1)
  const head = (x1, y1, x2, y2, s = 7) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const bx = x2 - s * Math.cos(a);
    const by = y2 - s * Math.sin(a);
    const px = Math.sin(a) * s * 0.55;
    const py = Math.cos(a) * s * 0.55;
    return `<polygon points="${f(x2)},${f(y2)} ${f(bx + px)},${f(by - py)} ${f(bx - px)},${f(by + py)}" fill="currentColor" stroke="none"/>`;
  };

  const arrow = (x1, y1, x2, y2, s = 6) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    return `<path d="M${x1} ${y1} L${f(x2 - s * Math.cos(a))} ${f(y2 - s * Math.sin(a))}"/>${head(x1, y1, x2, y2, s)}`;
  };

  const p = (d, extra = '') => `<path d="${d}" ${extra}/>`;
  const txt = (x, y, t, size = 11) =>
    `<text x="${x}" y="${y}" font-size="${size}" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" fill="currentColor" stroke="none" text-anchor="middle">${t}</text>`;
  const svg = (inner, vb = '0 0 120 80', sw = 2.5) =>
    `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full" aria-hidden="true">${inner}</svg>`;

  const RES = `M6 40 H30 ${zigH(30, 90, 40)} H114`;
  const CAP = 'M6 40 H54 M54 20 V60 M66 20 V60 M66 40 H114';
  const DIODE = p('M6 40 H46 M74 40 H114') + '<path d="M46 24 L46 56 L74 40 Z" fill="currentColor" fill-opacity=".14"/>';
  const BAR = p('M74 24 V56');
  const COIL = 'M6 40 H26 a8.5 8.5 0 0 1 17 0 a8.5 8.5 0 0 1 17 0 a8.5 8.5 0 0 1 17 0 a8.5 8.5 0 0 1 17 0 H114';
  const BJT = '<circle cx="62" cy="40" r="27"/>' + p('M6 40 H48 M48 24 V56 M48 32 L70 20 V2 M48 48 L70 60 V78');
  const BJT_LABEL = txt(16, 33, 'B', 10) + txt(82, 12, 'C', 10) + txt(82, 76, 'E', 10);

  const SYMBOL = {
    resTetap: svg(p(RES)),
    potensio: svg(p(RES) + arrow(60, 4, 60, 29, 7)),
    ldr: svg(p(`M6 40 H36 ${zigH(36, 84, 40, 8)} H114`) + '<circle cx="60" cy="40" r="30"/>' + arrow(8, 4, 28, 20) + arrow(24, 1, 42, 14)),
    termistor: svg(p(RES) + p('M22 68 H36 L86 12') + txt(102, 22, 't°', 13)),
    kapKeramik: svg(p(CAP)),
    kapElco: svg(p('M6 40 H54 M54 20 V60 M74 20 Q62 40 74 60 M68 40 H114') + txt(42, 24, '+', 15)),
    kapVar: svg(p(CAP) + arrow(32, 68, 90, 12, 8)),
    dioda: svg(DIODE + BAR),
    zener: svg(DIODE + p('M66 20 L74 24 V56 L82 60')),
    led: svg(DIODE + BAR + arrow(64, 20, 80, 4) + arrow(78, 26, 94, 10)),
    fotodioda: svg(DIODE + BAR + arrow(82, 2, 66, 18) + arrow(98, 8, 82, 24)),
    npn: svg(BJT + head(48, 48, 68, 58.9) + BJT_LABEL),
    pnp: svg(BJT + head(70, 60, 52, 50.2) + BJT_LABEL),
    mosfet: svg(
      p('M6 40 H42 M42 22 V58 M50 18 V30 M50 34 V46 M50 50 V62 M50 24 H72 V2 M50 56 H72 V78 M72 40 V56') +
        arrow(72, 40, 51, 40, 7) + txt(16, 33, 'G', 10) + txt(84, 12, 'D', 10) + txt(84, 76, 'S', 10)
    ),
    indUdara: svg(p(COIL)),
    indFerit: svg(p(COIL) + p('M26 26 H94 M26 18 H94', 'stroke-dasharray="5 4"')),
    indBesi: svg(p(COIL) + p('M26 26 H94 M26 18 H94')),
  };

  /* ---------- Skema rangkaian (viewBox 260 x 150) ---------- */
  const batt = (x, y1, y2) => {
    const c = (y1 + y2) / 2;
    return p(`M${x} ${y1} V${c - 6} M${x - 14} ${c - 6} H${x + 14} M${x - 7} ${c + 6} H${x + 7} M${x} ${c + 6} V${y2}`) +
      txt(x - 22, c - 2, '+', 12) + txt(x + 24, c + 4, 'V', 11);
  };
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="currentColor" stroke="none"/>`;
  const label = (x, y, t) => `<text x="${x}" y="${y}" font-size="11" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" fill="#1a5ff5" stroke="none" text-anchor="middle">${t}</text>`;
  const branch = (x) => p(`M${x} 20 V45 ${zigV(x, 45, 95)} V130`);

  const SCHEMATICS = {
    seri: svg(
      batt(30, 20, 130) +
        p(`M30 20 H50 ${zigH(50, 100, 20, 8)} H140 ${zigH(140, 190, 20, 8)} H230 V45 ${zigV(230, 45, 95)} V130 H30`) +
        head(150, 130, 128, 130, 8) + label(75, 9, 'R1') + label(165, 9, 'R2') + label(250, 74, 'R3') + label(138, 146, 'I'),
      '0 0 260 150', 2.2
    ),
    paralel: svg(
      batt(30, 20, 130) + p('M30 20 H210 M30 130 H210') + branch(90) + branch(150) + branch(210) +
        dot(90, 20) + dot(150, 20) + dot(90, 130) + dot(150, 130) +
        label(110, 74, 'R1') + label(170, 74, 'R2') + label(230, 74, 'R3'),
      '0 0 260 150', 2.2
    ),
    gabungan: svg(
      batt(30, 20, 130) + p(`M30 20 H45 ${zigH(45, 95, 20, 8)} H210 M30 130 H210`) + branch(130) + branch(210) +
        dot(130, 20) + dot(130, 130) + label(70, 9, 'R1') + label(150, 74, 'R2') + label(230, 74, 'R3'),
      '0 0 260 150', 2.2
    ),
  };

  /* ---------- Materi komponen (5 komponen, warna berbeda) ---------- */
  const COMPONENTS = [
    {
      key: 'resistor',
      name: 'Resistor',
      color: '#D97706',
      soft: '#FEF3C7',
      unit: 'Ohm (Ω)',
      symbol: SYMBOL.resTetap,
      intro: [
        'Resistor adalah komponen elektronika pasif yang berfungsi menghambat dan membatasi arus listrik yang mengalir dalam rangkaian. Besarnya hambatan dinyatakan dalam satuan Ohm (Ω) dan diberi notasi huruf R.',
        'Hampir semua rangkaian elektronika menggunakan resistor, misalnya untuk melindungi LED dari arus berlebih, membagi tegangan, dan mengatur bias transistor. Nilai resistor biasanya dibaca melalui gelang kode warna pada badannya.',
      ],
      points: ['Membatasi arus listrik', 'Membagi tegangan (voltage divider)', 'Nilai dibaca dengan kode warna 4 atau 5 gelang', 'Memiliki batas daya (watt), misalnya ¼ W atau ½ W'],
      rumus: [
        { judul: "Nilai dari kode warna", tex: "R = (\\text{gelang 1 dan 2}) \\times \\text{pengali}", contoh: "Coklat–Hitam–Merah: $10 \\times 100 = 1.000\\,\\Omega = 1\\,\\text{k}\\Omega$." },
        { judul: "Daya resistor", tex: "P = V \\times I = I^2 \\times R", contoh: "Resistor $100\\,\\Omega$ dialiri $50\\,\\text{mA}$: $P = (0{,}05)^2 \\times 100 = 0{,}25\\,\\text{W}$. Ini tepat di batas resistor ¼ W, jadi sebaiknya pakai yang dayanya lebih besar." },
      ],
      types: [
        {
          id: 'res-tetap', name: 'Resistor Tetap', notation: 'R', unit: 'Ohm (Ω)', symbol: SYMBOL.resTetap,
          fungsi: 'Membatasi arus pada LED, membentuk pembagi tegangan, dan mengatur arus basis transistor.',
          prinsip: 'Bahan resistif (karbon atau lapisan logam) menghambat aliran elektron sehingga sebagian energi listrik diubah menjadi panas. Nilai hambatannya tetap dan tidak dapat diubah.',
          spek: ['Rentang nilai 1 Ω – 10 MΩ', 'Toleransi 1% (metal film) hingga 5% (karbon)', 'Daya ⅛ W, ¼ W, ½ W, 1 W, 5 W', 'Nilai dibaca dengan kode warna 4/5 gelang'],
        },
        {
          id: 'res-variabel', name: 'Potensiometer', notation: 'VR', unit: 'Ohm (Ω)', symbol: SYMBOL.potensio,
          fungsi: 'Mengatur besaran listrik secara manual, contohnya volume audio, kecerahan lampu, dan kecepatan motor.',
          prinsip: 'Kontak geser (wiper) bergerak di atas jalur resistif ketika poros diputar. Panjang jalur yang dilewati arus berubah sehingga nilai hambatannya ikut berubah.',
          spek: ['Memiliki 3 kaki: ujung 1, wiper, ujung 2', 'Nilai umum 1 kΩ, 10 kΩ, 50 kΩ, 100 kΩ', 'Tipe linier (B) dan logaritmik (A)', 'Versi kecil disebut trimpot'],
        },
        {
          id: 'res-ldr', name: 'LDR (Light Dependent Resistor)', notation: 'LDR', unit: 'Ohm (Ω)', symbol: SYMBOL.ldr,
          fungsi: 'Sensor cahaya, misalnya pada lampu jalan atau lampu taman otomatis.',
          prinsip: 'Bahan semikonduktor CdS melepaskan lebih banyak elektron bebas saat terkena cahaya. Saat terang hambatannya kecil, saat gelap hambatannya sangat besar.',
          spek: ['Kondisi terang: ± 100 Ω – 1 kΩ', 'Kondisi gelap: hingga ± 1 MΩ', 'Tidak memiliki polaritas', 'Respons relatif lambat (puluhan milidetik)'],
        },
        {
          id: 'res-termistor', name: 'Termistor (NTC / PTC)', notation: 'TH', unit: 'Ohm (Ω)', symbol: SYMBOL.termistor,
          fungsi: 'Sensor suhu dan pengaman rangkaian, misalnya pada dispenser, setrika, dan charger baterai.',
          prinsip: 'Nilai hambatan berubah mengikuti suhu. Pada NTC, suhu naik menyebabkan hambatan turun. Pada PTC, suhu naik menyebabkan hambatan naik.',
          spek: ['NTC umum: 10 kΩ pada 25 °C', 'Rentang kerja ± -40 °C – 125 °C', 'Tidak memiliki polaritas', 'PTC sering dipakai sebagai sekring reset otomatis'],
        },
      ],
    },
    {
      key: 'kapasitor',
      name: 'Kapasitor',
      color: '#0284C7',
      soft: '#E0F2FE',
      unit: 'Farad (F)',
      symbol: SYMBOL.kapKeramik,
      intro: [
        'Kapasitor (kondensator) adalah komponen pasif yang dapat menyimpan muatan listrik untuk sementara waktu. Kapasitor tersusun dari dua keping konduktor yang dipisahkan oleh bahan isolator yang disebut dielektrik.',
        'Kemampuan menyimpan muatan disebut kapasitansi dengan satuan Farad (F). Karena 1 F sangat besar, nilai yang umum dipakai adalah mikrofarad (µF), nanofarad (nF), dan pikofarad (pF).',
      ],
      points: ['Menyimpan dan melepas muatan listrik', 'Meratakan tegangan (filter) pada power supply', 'Menahan DC dan melewatkan sinyal AC (kopling)', 'Ada jenis polar dan non-polar'],
      rumus: [
        { judul: "Muatan kapasitor", tex: "Q = C \\times V", contoh: "$C = 100\\,\\mu\\text{F}$ pada $10\\,\\text{V}$: $Q = 100 \\times 10^{-6} \\times 10 = 10^{-3}\\,\\text{C} = 1\\,\\text{mC}$." },
        { judul: "Paralel (nilai bertambah)", tex: "C_t = C_1 + C_2 + C_3", contoh: "$10\\,\\mu\\text{F} + 22\\,\\mu\\text{F} = 32\\,\\mu\\text{F}$." },
        { judul: "Seri (nilai mengecil)", tex: "\\dfrac{1}{C_t} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}", contoh: "Dua kapasitor $4\\,\\mu\\text{F}$ seri: $\\dfrac{1}{C_t} = \\dfrac{1}{4} + \\dfrac{1}{4} = \\dfrac{1}{2}$, jadi $C_t = 2\\,\\mu\\text{F}$." },
      ],
      types: [
        {
          id: 'kap-keramik', name: 'Kapasitor Keramik', notation: 'C', unit: 'pikofarad – nanofarad', symbol: SYMBOL.kapKeramik,
          fungsi: 'Meredam derau frekuensi tinggi, kopling sinyal, dan decoupling di dekat kaki IC.',
          prinsip: 'Dua keping logam dipisahkan dielektrik keramik. Saat diberi tegangan, muatan positif dan negatif terkumpul di masing-masing keping dan tersimpan sebagai medan listrik.',
          spek: ['Non-polar (boleh dipasang bolak-balik)', 'Kode 104 = $10 \\times 10^{4}\\,\\text{pF} = 100\\,\\text{nF}$', 'Tegangan kerja umum 50 V', 'Bentuk pipih bulat berwarna cokelat/oranye'],
        },
        {
          id: 'kap-elco', name: 'Kapasitor Elektrolit (Elco)', notation: 'C', unit: 'mikrofarad (µF)', symbol: SYMBOL.kapElco,
          fungsi: 'Menyaring dan meratakan tegangan DC hasil penyearahan pada adaptor dan power supply.',
          prinsip: 'Dielektriknya berupa lapisan oksida aluminium yang sangat tipis sehingga kapasitansinya besar. Elco bersifat polar: kaki positif harus mendapat tegangan lebih tinggi.',
          spek: ['Nilai 1 µF – 10.000 µF', 'Tegangan kerja tertulis di badan (16 V, 25 V, 50 V)', 'Kaki panjang (+), sisi bergaris putih (−)', 'Dapat menggembung/meledak jika terbalik atau kelebihan tegangan'],
        },
        {
          id: 'kap-variabel', name: 'Kapasitor Variabel (Varco)', notation: 'VC', unit: 'pikofarad (pF)', symbol: SYMBOL.kapVar,
          fungsi: 'Mengatur frekuensi resonansi, misalnya untuk memilih gelombang stasiun pada radio.',
          prinsip: 'Poros yang diputar mengubah luas keping yang saling berhadapan. Semakin luas bagian yang berhadapan, semakin besar kapasitansinya.',
          spek: ['Rentang umum 10 pF – 365 pF', 'Non-polar', 'Versi kecil yang diatur obeng disebut trimmer', 'Dielektrik udara atau plastik tipis'],
        },
      ],
    },
    {
      key: 'dioda',
      name: 'Dioda',
      color: '#E11D48',
      soft: '#FFE4E6',
      unit: 'Volt (tegangan maju)',
      symbol: SYMBOL.dioda,
      intro: [
        'Dioda adalah komponen semikonduktor yang tersusun dari sambungan bahan tipe P dan tipe N. Dioda hanya menghantarkan arus listrik dalam satu arah, yaitu dari anoda (A) ke katoda (K).',
        'Dioda menghantar ketika diberi bias maju (forward bias) dan menyumbat ketika diberi bias mundur (reverse bias). Tegangan maju dioda silikon ± 0,7 V dan dioda germanium ± 0,3 V.',
      ],
      points: ['Menghantarkan arus satu arah', 'Kaki anoda (+) dan katoda (−) bergaris', 'Penyearah AC menjadi DC', 'Jenis khusus: Zener, LED, fotodioda'],
      rumus: [
        { judul: "Resistor pembatas arus LED", tex: "R = \\dfrac{V_s - V_{LED}}{I_{LED}}", contoh: "Sumber $9\\,\\text{V}$, LED merah $1{,}8\\,\\text{V}$, arus $20\\,\\text{mA}$: $R = \\dfrac{9 - 1{,}8}{0{,}02} = 360\\,\\Omega$. Pilih nilai resistor standar terdekat di atasnya." },
      ],
      types: [
        {
          id: 'dio-penyearah', name: 'Dioda Penyearah', notation: 'D', unit: 'Ampere / Volt', symbol: SYMBOL.dioda,
          fungsi: 'Mengubah arus bolak-balik (AC) menjadi arus searah (DC) pada adaptor dan charger.',
          prinsip: 'Saat anoda lebih positif dari katoda (bias maju), lapisan pengosongan menyempit dan arus mengalir. Saat dibalik (bias mundur), lapisan melebar dan arus tertahan.',
          spek: ['Seri populer 1N4001 – 1N4007', 'Arus maksimum 1 A', 'Tegangan balik 50 V – 1000 V', 'Tegangan maju ± 0,7 V'],
        },
        {
          id: 'dio-zener', name: 'Dioda Zener', notation: 'DZ', unit: 'Volt (Vz)', symbol: SYMBOL.zener,
          fungsi: 'Menstabilkan tegangan agar tetap pada nilai tertentu walaupun tegangan sumber berubah.',
          prinsip: 'Zener sengaja dipasang bias mundur. Saat tegangan mencapai tegangan Zener (Vz), dioda mulai menghantar dan menjaga tegangan di kakinya tetap konstan.',
          spek: ['Vz umum: 3,3 V; 5,1 V; 9,1 V; 12 V', 'Daya 0,5 W atau 1 W', 'Dipasang bersama resistor seri', 'Kode contoh: 1N4733 (5,1 V)'],
        },
        {
          id: 'dio-led', name: 'LED (Light Emitting Diode)', notation: 'LED', unit: 'miliampere (mA)', symbol: SYMBOL.led,
          fungsi: 'Lampu indikator, penerangan hemat energi, dan tampilan seven segment.',
          prinsip: 'Saat bias maju, elektron dan hole bertemu (rekombinasi) di sambungan P-N dan melepaskan energi dalam bentuk cahaya. Warna cahaya bergantung pada bahan semikonduktornya.',
          spek: ['Tegangan maju 1,8 V (merah) – 3,3 V (putih/biru)', 'Arus kerja 10 – 20 mA', 'Wajib dipasang resistor pembatas arus', 'Kaki panjang = anoda (+)'],
        },
        {
          id: 'dio-foto', name: 'Fotodioda', notation: 'PD', unit: 'mikroampere (µA)', symbol: SYMBOL.fotodioda,
          fungsi: 'Sensor cahaya atau inframerah, misalnya penerima remote TV dan sensor penghitung barang.',
          prinsip: 'Dipasang bias mundur. Cahaya yang mengenai sambungan P-N membangkitkan pasangan elektron-hole sehingga arus bocor meningkat sebanding dengan intensitas cahaya.',
          spek: ['Respons sangat cepat (nanodetik)', 'Peka terhadap inframerah ± 940 nm', 'Arus keluaran kecil (µA)', 'Biasanya dipasangkan dengan LED IR'],
        },
      ],
    },
    {
      key: 'transistor',
      name: 'Transistor',
      color: '#7C3AED',
      soft: '#EDE9FE',
      unit: 'hFE (β) & Ampere',
      symbol: SYMBOL.npn,
      intro: [
        'Transistor adalah komponen semikonduktor aktif dengan tiga kaki yang berfungsi sebagai saklar elektronik dan penguat sinyal. Pada transistor bipolar (BJT) ketiga kakinya disebut Basis (B), Kolektor (C), dan Emitor (E).',
        'Prinsip utamanya: arus kecil pada basis dapat mengendalikan arus yang jauh lebih besar pada kolektor. Perbandingan penguatan arus ini disebut hFE atau β (beta) dan tidak memiliki satuan.',
      ],
      points: ['Saklar elektronik tanpa kontak mekanis', 'Penguat sinyal audio dan sensor', 'Jenis BJT: NPN dan PNP', 'Jenis FET/MOSFET dikendalikan tegangan'],
      rumus: [
        { judul: "Penguatan arus (hFE)", tex: "h_{FE} = \\dfrac{I_C}{I_B}", contoh: "Jika $h_{FE} = 100$ dan $I_B = 0{,}2\\,\\text{mA}$, maka $I_C = 100 \\times 0{,}2 = 20\\,\\text{mA}$." },
        { judul: "Arus emitor", tex: "I_E = I_C + I_B", contoh: "Dari contoh di atas: $I_E = 20 + 0{,}2 = 20{,}2\\,\\text{mA}$." },
      ],
      types: [
        {
          id: 'tr-npn', name: 'Transistor NPN', notation: 'Q', unit: 'hFE (tanpa satuan)', symbol: SYMBOL.npn,
          fungsi: 'Saklar elektronik untuk menyalakan relay, LED, atau buzzer dan sebagai penguat sinyal.',
          prinsip: 'Transistor aktif ketika basis diberi tegangan ± 0,7 V lebih tinggi dari emitor. Arus kecil basis-emitor membuka jalan bagi arus besar dari kolektor ke emitor. Panah emitor mengarah keluar.',
          spek: ['Contoh: BC547, 2N2222, TIP31', 'BC547: Ic maks 100 mA, Vce 45 V', 'hFE BC547: 110 – 800', 'Emitor biasanya ke ground'],
        },
        {
          id: 'tr-pnp', name: 'Transistor PNP', notation: 'Q', unit: 'hFE (tanpa satuan)', symbol: SYMBOL.pnp,
          fungsi: 'Saklar sisi positif (high-side) dan pasangan penguat push-pull bersama NPN.',
          prinsip: 'Kebalikan NPN: emitor terhubung ke sisi positif dan transistor aktif ketika basis ± 0,7 V lebih rendah dari emitor. Arus mengalir dari emitor ke kolektor. Panah emitor mengarah ke dalam.',
          spek: ['Contoh: BC557, 2N2907, TIP32', 'BC557: Ic maks 100 mA, Vce 45 V', 'Pasangan komplemen BC547', 'Emitor biasanya ke Vcc'],
        },
        {
          id: 'tr-mosfet', name: 'MOSFET Kanal-N', notation: 'Q', unit: 'Volt (Vgs) & Ampere', symbol: SYMBOL.mosfet,
          fungsi: 'Saklar daya untuk beban besar seperti motor DC, LED strip, dan inverter.',
          prinsip: 'Tegangan pada Gate (G) membentuk kanal penghantar antara Drain (D) dan Source (S). MOSFET dikendalikan oleh tegangan, bukan arus, sehingga hampir tidak ada arus yang masuk ke gate.',
          spek: ['Contoh: IRF540N, IRFZ44N', 'IRF540N: Id 33 A, Vds 100 V', 'Tegangan ambang Vgs(th) 2 – 4 V', 'Sensitif listrik statis, pegang di badannya'],
        },
      ],
    },
    {
      key: 'induktor',
      name: 'Induktor',
      color: '#059669',
      soft: '#D1FAE5',
      unit: 'Henry (H)',
      symbol: SYMBOL.indUdara,
      intro: [
        'Induktor (kumparan/coil) adalah komponen pasif berupa lilitan kawat email yang dapat menyimpan energi dalam bentuk medan magnet. Kemampuan ini disebut induktansi dengan satuan Henry (H) dan notasi L.',
        'Induktor bersifat menahan perubahan arus. Arus searah (DC) dapat lewat dengan mudah, sedangkan arus bolak-balik (AC) berfrekuensi tinggi akan dihambat. Nilai induktansi dipengaruhi jumlah lilitan dan jenis intinya.',
      ],
      points: ['Menyimpan energi dalam medan magnet', 'Melewatkan DC, menghambat AC frekuensi tinggi', 'Dipakai pada filter, osilator, dan trafo', 'Semakin banyak lilitan, induktansi makin besar'],
      rumus: [
        { judul: "Seri", tex: "L_t = L_1 + L_2 + L_3", contoh: "$10\\,\\text{mH} + 22\\,\\text{mH} = 32\\,\\text{mH}$." },
        { judul: "Paralel", tex: "\\dfrac{1}{L_t} = \\dfrac{1}{L_1} + \\dfrac{1}{L_2}", contoh: "Dua induktor $10\\,\\text{mH}$ paralel: $L_t = 5\\,\\text{mH}$." },
        { judul: "Reaktansi induktif", tex: "X_L = 2\\pi f L", contoh: "$L = 10\\,\\text{mH}$, $f = 1\\,\\text{kHz}$: $X_L = 2\\pi \\times 1000 \\times 0{,}01 \\approx 62{,}8\\,\\Omega$." },
      ],
      types: [
        {
          id: 'ind-udara', name: 'Induktor Inti Udara', notation: 'L', unit: 'mikrohenry (µH)', symbol: SYMBOL.indUdara,
          fungsi: 'Rangkaian frekuensi tinggi seperti pemancar FM, penala radio, dan osilator RF.',
          prinsip: 'Lilitan kawat tanpa inti logam. Induktansinya kecil, tetapi tidak ada rugi-rugi inti sehingga sangat stabil pada frekuensi tinggi.',
          spek: ['Nilai 0,1 µH – ratusan µH', 'Bekerja di frekuensi MHz', 'Nilai dapat diubah dengan merenggangkan lilitan', 'Kawat email tanpa koker/inti'],
        },
        {
          id: 'ind-ferit', name: 'Induktor Inti Ferit', notation: 'L', unit: 'µH – mH', symbol: SYMBOL.indFerit,
          fungsi: 'Filter derau (EMI), choke, dan penyimpan energi pada power supply switching (SMPS).',
          prinsip: 'Inti ferit memiliki permeabilitas magnet tinggi sehingga memusatkan medan magnet. Induktansi menjadi besar walaupun jumlah lilitannya sedikit.',
          spek: ['Nilai umum 10 µH – 10 mH', 'Bentuk silinder, toroida, atau manik ferit', 'Kode warna mirip resistor (satuan µH)', 'Simbol: dua garis putus-putus'],
        },
        {
          id: 'ind-besi', name: 'Induktor Inti Besi', notation: 'L', unit: 'milihenry – Henry', symbol: SYMBOL.indBesi,
          fungsi: 'Frekuensi rendah seperti trafo daya 50 Hz, ballast lampu, dan filter choke audio.',
          prinsip: 'Inti berupa lempengan besi tipis berlapis (laminasi) yang menghasilkan induktansi sangat besar. Laminasi mengurangi arus pusar (eddy current) agar inti tidak terlalu panas.',
          spek: ['Nilai mH hingga beberapa Henry', 'Bekerja di frekuensi rendah (50/60 Hz)', 'Ukuran besar dan berat', 'Simbol: dua garis lurus sejajar'],
        },
      ],
    },
  ];

  /* ---------- Kode warna resistor ---------- */
  const RCOLORS = [
    { key: 'hitam', name: 'Hitam', hex: '#111827', digit: 0, mult: 1 },
    { key: 'coklat', name: 'Coklat', hex: '#7C4A1E', digit: 1, mult: 10, tol: 1 },
    { key: 'merah', name: 'Merah', hex: '#DC2626', digit: 2, mult: 100, tol: 2 },
    { key: 'oranye', name: 'Oranye', hex: '#F97316', digit: 3, mult: 1e3 },
    { key: 'kuning', name: 'Kuning', hex: '#FACC15', digit: 4, mult: 1e4 },
    { key: 'hijau', name: 'Hijau', hex: '#16A34A', digit: 5, mult: 1e5, tol: 0.5 },
    { key: 'biru', name: 'Biru', hex: '#2563EB', digit: 6, mult: 1e6, tol: 0.25 },
    { key: 'ungu', name: 'Ungu', hex: '#7C3AED', digit: 7, mult: 1e7, tol: 0.1 },
    { key: 'abu', name: 'Abu-abu', hex: '#9CA3AF', digit: 8, mult: 1e8, tol: 0.05 },
    { key: 'putih', name: 'Putih', hex: '#F8FAFC', digit: 9, mult: 1e9 },
    { key: 'emas', name: 'Emas', hex: '#C9A227', mult: 0.1, tol: 5 },
    { key: 'perak', name: 'Perak', hex: '#BFC5CE', mult: 0.01, tol: 10 },
    { key: 'none', name: 'Tanpa Warna', hex: null, tol: 20 },
  ];

  /* ---------- Soal kuis HOTS ---------- */
  const QUIZ = [
    {
      topic: 'Resistor',
      question: 'Kamu akan memasang resistor 1 kΩ dengan toleransi 5% sebagai pembatas arus LED. Urutan gelang warna (4 gelang) yang harus kamu pilih adalah…',
      options: ['Coklat – Hitam – Merah – Emas', 'Coklat – Hitam – Oranye – Emas', 'Merah – Hitam – Coklat – Perak', 'Coklat – Merah – Merah – Emas'],
      answer: 0,
      explanation: 'Coklat = 1, Hitam = 0, Merah = pengali $\\times 100$, Emas = $\\pm 5\\%$. Jadi $10 \\times 100 = 1.000\\,\\Omega = 1\\,\\text{k}\\Omega \\pm 5\\%$. Pilihan B bernilai 10 kΩ, C bernilai 200 Ω ±10%, dan D bernilai 1,2 kΩ.',
    },
    {
      topic: 'Dioda',
      question: 'Sebuah LED dirangkai dengan resistor dan baterai yang masih baik. Semua kabel tersambung, tetapi LED tidak menyala. Penyebab yang paling mungkin adalah…',
      options: ['Resistor yang dipakai terlalu kecil', 'LED terpasang terbalik sehingga mendapat bias mundur', 'Baterai menghasilkan arus searah (DC)', 'LED hanya dapat menyala dengan arus bolak-balik'],
      answer: 1,
      explanation: 'LED adalah dioda, jadi hanya menghantar jika anoda (+) mendapat tegangan lebih positif dari katoda. Jika terbalik, LED mendapat bias mundur dan arus tidak mengalir. Resistor terlalu kecil justru membuat LED terlalu terang atau rusak, bukan padam sejak awal.',
    },
    {
      topic: 'Hukum Ohm',
      question: 'Sebuah lampu dengan hambatan tetap 24 Ω dialiri arus 0,5 A saat dihubungkan ke sumber 12 V. Jika tegangan sumber dinaikkan menjadi 24 V, arus yang mengalir menjadi…',
      options: ['0,25 A', '0,5 A', '1 A', '2 A'],
      answer: 2,
      explanation: 'Menurut Hukum Ohm $I = \\dfrac{V}{R}$. Dengan $R$ tetap $24\\,\\Omega$, $I = \\dfrac{24\\,\\text{V}}{24\\,\\Omega} = 1\\,\\text{A}$. Artinya, jika tegangan dinaikkan dua kali lipat, arus juga naik dua kali lipat (berbanding lurus).',
    },
    {
      topic: 'Rangkaian Seri',
      question: 'Lampu hias pada pohon dirangkai secara seri. Ketika satu lampu putus, semua lampu ikut padam. Alasan yang paling tepat adalah…',
      options: ['Tegangan setiap lampu menjadi dua kali lipat', 'Hambatan total rangkaian menjadi nol', 'Arus hanya memiliki satu jalur, sehingga jika terputus di satu titik arus berhenti di seluruh rangkaian', 'Lampu lain kekurangan daya karena dibagi rata'],
      answer: 2,
      explanation: 'Pada rangkaian seri hanya ada satu jalur arus. Lampu yang putus membuat rangkaian terbuka (open circuit) sehingga arus tidak dapat mengalir ke lampu lainnya. Itulah kelemahan rangkaian seri dibanding paralel.',
    },
    {
      topic: 'K3',
      question: 'Saat akan menyolder di bengkel, kamu melihat kabel solder sedikit terkelupas. Tindakan yang paling tepat adalah…',
      options: ['Tetap dipakai dengan hati-hati karena hanya sebentar', 'Membalut sendiri dengan selotip kertas lalu dipakai', 'Tidak menggunakannya, melaporkan ke guru/toolman, dan memberi tanda alat rusak', 'Memakai sarung tangan kain agar tidak tersengat'],
      answer: 2,
      explanation: 'Kabel terkelupas berisiko menyebabkan sengatan listrik dan korsleting. Sesuai SOP K3, alat rusak tidak boleh digunakan, harus dilaporkan, dan diberi label agar tidak dipakai siswa lain. Selotip kertas dan sarung tangan kain bukan isolator yang aman.',
    },
    {
      topic: 'Rangkaian Gabungan',
      question: 'Resistor $R_1 = 4\\,\\Omega$ dirangkai seri dengan rangkaian paralel $R_2 = 6\\,\\Omega$ dan $R_3 = 3\\,\\Omega$. Rangkaian dihubungkan ke baterai 12 V. Besar arus total yang mengalir adalah…',
      options: ['1 A', '2 A', '0,92 A', '3 A'],
      answer: 1,
      explanation: 'Hitung paralel dulu: $R_p = \\dfrac{6 \\times 3}{6 + 3} = 2\\,\\Omega$. Lalu seri dengan $R_1$: $R_{total} = 4 + 2 = 6\\,\\Omega$. Arus total $I = \\dfrac{V}{R} = \\dfrac{12}{6} = 2\\,\\text{A}$. Pilihan C muncul jika semua resistor dijumlahkan seri ($R = 13\\,\\Omega$ sehingga $I = \\dfrac{12}{13}\\,\\text{A}$), yang keliru.',
    },
    {
      topic: 'Pengukuran',
      question: 'Kamu akan mengukur tegangan baterai 9 V menggunakan multimeter analog yang memiliki batas ukur DCV 2,5 – 10 – 50 – 250. Posisi saklar pemilih yang paling tepat adalah…',
      options: ['DCV 2,5', 'DCV 10', 'DCV 250', 'ACV 10'],
      answer: 1,
      explanation: 'Pilih batas ukur yang sedikit lebih besar dari nilai perkiraan. DCV 10 lebih besar dari 9 V sehingga jarum tidak melewati skala dan simpangannya besar (pembacaan lebih teliti). DCV 2,5 berisiko merusak meter, DCV 250 membuat jarum hampir tidak bergerak, dan ACV untuk tegangan bolak-balik.',
    },
    {
      topic: 'Pengukuran',
      question: 'Kamu ingin mengukur nilai sebuah resistor yang masih terpasang pada rangkaian yang sedang menyala. Langkah yang benar adalah…',
      options: ['Langsung mengukur agar cepat selesai', 'Mematikan sumber listrik dan melepas salah satu kaki resistor sebelum mengukur', 'Memindahkan saklar ke ACV agar aman', 'Memegang kedua ujung probe dengan jari agar kontak lebih kuat'],
      answer: 1,
      explanation: 'Pengukuran ohm menggunakan baterai di dalam multimeter, jadi komponen tidak boleh bertegangan. Satu kaki dilepas agar komponen lain yang paralel tidak ikut terukur. Memegang probe dengan jari membuat hambatan tubuh ikut terbaca.',
    },
    {
      topic: 'Kapasitor',
      question: 'Kapasitor elco 470 µF / 16 V pada sebuah power supply 24 V menggembung dan rusak. Komponen pengganti yang paling tepat adalah…',
      options: ['470 µF / 10 V', '470 µF / 16 V', '470 µF / 35 V', '47 µF / 16 V'],
      answer: 2,
      explanation: 'Elco rusak karena tegangan kerjanya (16 V) lebih kecil dari tegangan rangkaian (24 V). Pengganti harus memiliki kapasitansi sama dan tegangan kerja lebih tinggi dari tegangan rangkaian, yaitu 470 µF / 35 V.',
    },
    {
      topic: 'Transistor',
      question: 'Pada lampu taman otomatis, sensor LDR hanya menghasilkan arus kecil, padahal relay lampu membutuhkan arus yang lebih besar. Komponen yang paling tepat sebagai penghubung keduanya adalah…',
      options: ['Transistor yang bekerja sebagai saklar', 'Kapasitor keramik 100 nF', 'Dioda Zener 5,1 V', 'Induktor inti udara'],
      answer: 0,
      explanation: 'Transistor dapat mengendalikan arus kolektor yang besar hanya dengan arus basis yang kecil. Karena itu transistor dipakai sebagai saklar elektronik di antara sensor (arus kecil) dan beban seperti relay (arus besar).',
    },
  ];

  global.KABELKU_DATA = { COMPONENTS, RCOLORS, QUIZ, SCHEMATICS, SYMBOL };
})(window);
