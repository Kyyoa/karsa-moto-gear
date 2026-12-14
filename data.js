/* Data produk, metode pembayaran resmi, lookbook rute, dan FAQ Karsa Moto Gear. */
window.KARSA_PRODUCTS = [
  {
    id: 1, name: "Helm Full-Face Apex Pro", category: "Helm", price: 1850000, rating: 4.9, sold: 1240, stock: 18,
    img: "images/prod-1-apex-pro.webp",
    desc: "Helm full-face shell polycarbonate berlapis, double visor anti-fog, dan liner yang bisa dicuci. Senyap dan nyaman untuk touring jarak jauh.",
    variants: { Ukuran: ["M", "L", "XL"], Warna: ["Hitam Doff", "Oranye", "Putih"] }
  },
  {
    id: 2, name: "Helm Half-Face Urban Retro", category: "Helm", price: 749000, rating: 4.7, sold: 2310, stock: 42,
    img: "images/prod-2-urban-retro.webp",
    desc: "Helm half-face bergaya klasik dengan busa dalam empuk, visor jernih lebar, dan pengunci double D-ring. Pas untuk harian di dalam kota.",
    variants: { Ukuran: ["M", "L", "XL"], Warna: ["Putih Glossy", "Hitam Doff", "Krem"] }
  },
  {
    id: 3, name: "Jaket Touring Waterproof Rangga", category: "Apparel", price: 1490000, rating: 4.8, sold: 860, stock: 25,
    img: "images/prod-3-jaket-rangga.webp",
    desc: "Jaket touring tiga lapis dengan outer waterproof, protector CE di bahu, siku, dan punggung, serta ventilasi zipper untuk cuaca panas.",
    variants: { Ukuran: ["M", "L", "XL", "XXL"], Warna: ["Charcoal Oranye", "Hitam"] }
  },
  {
    id: 4, name: "Sarung Tangan Kulit Sirkuit", category: "Apparel", price: 459000, rating: 4.6, sold: 1570, stock: 60,
    img: "images/prod-4-glove-sirkuit.webp",
    desc: "Sarung tangan kulit asli dengan knuckle protector karbon dan ujung jari layar sentuh. Genggaman mantap dan tahan gesek aspal.",
    variants: { Ukuran: ["M", "L", "XL"], Warna: ["Hitam", "Hitam Oranye"] }
  },
  {
    id: 5, name: "Jas Hujan Premium Monsoon Set", category: "Apparel", price: 389000, rating: 4.7, sold: 3050, stock: 80,
    img: "images/prod-5-monsoon-set.webp",
    desc: "Jas hujan setelan atas bawah dengan jahitan seam-sealed anti rembes dan reflektor malam. Ringan dilipat lengkap dengan tas penyimpanan.",
    variants: { Ukuran: ["M", "L", "XL", "XXL"], Warna: ["Oranye Slate", "Hitam"] }
  },
  {
    id: 6, name: "Intercom Bluetooth DuoComm V5", category: "Aksesoris", price: 1250000, rating: 4.8, sold: 540, stock: 14,
    img: "images/prod-6-intercom-v5.webp",
    desc: "Intercom Bluetooth 5.0 untuk komunikasi antar rider hingga jarak 1 km, noise cancelling angin, dan baterai tahan 20 jam bicara.",
    variants: { Paket: ["Single", "Dual Pack"] }
  },
  {
    id: 7, name: "Tas Tangki Magnetik 12L", category: "Aksesoris", price: 679000, rating: 4.5, sold: 720, stock: 33,
    img: "images/prod-7-tank-bag.webp",
    desc: "Tas tangki magnet neodymium kuat dengan rain cover bawaan dan slot transparan ponsel untuk navigasi GPS saat berkendara.",
    variants: { Warna: ["Hitam", "Hitam Oranye"] }
  },
  {
    id: 8, name: "Visor Iridium Silver Anti-Fog", category: "Aksesoris", price: 385000, rating: 4.6, sold: 980, stock: 47,
    img: "images/prod-8-visor-iridium.webp",
    desc: "Visor iridium dengan lapisan UV400 dan anti-gores presisi. Mengurangi silau matahari siang dan tetap jernih saat gerimis.",
    variants: { Tipe: ["Universal Full-Face", "Khusus Apex Pro"], Warna: ["Biru Iridium", "Silver"] }
  },
  {
    id: 9, name: "Kunci Cakram Alarm Sentinel", category: "Keamanan", price: 349000, rating: 4.7, sold: 1890, stock: 55,
    img: "images/prod-9-disc-lock.webp",
    desc: "Kunci cakram berpengaman alarm 110 dB yang aktif saat ada getaran. Rangka baja anti gergaji lengkap dengan 2 kunci pengaman.",
    variants: { Warna: ["Hitam Oranye", "Hitam"] }
  },
  {
    id: 10, name: "Gembok Rantai Baja Anti Potong", category: "Keamanan", price: 529000, rating: 4.8, sold: 630, stock: 21,
    img: "images/prod-10-chain-lock.webp",
    desc: "Rantai baja manganese 120 cm berselubung kain anti gores velg dengan gembok silinder kokoh untuk parkir malam maupun touring.",
    variants: { Panjang: ["90 cm", "120 cm"] }
  },
  {
    id: 11, name: "Pelindung Lutut & Siku Carbon", category: "Keamanan", price: 429000, rating: 4.8, sold: 790, stock: 29,
    img: "images/prod-11-armor-guard.webp",
    desc: "Set pelindung lutut dan siku cangkang high-impact berlapis EVA foam empuk dan strap elastis quick-release yang pas saat bermanuver.",
    variants: { Ukuran: ["All Size", "XL Strap"] }
  },
  {
    id: 12, name: "Sepatu Touring Waterproof Trail", category: "Apparel", price: 1190000, rating: 4.9, sold: 410, stock: 16,
    img: "images/prod-12-boots-touring.webp",
    desc: "Sepatu riding kulit sintetis tahan air dengan proteksi mata kaki, shift-pad reinforced, dan sol karet anti selip di aspal basah.",
    variants: { Ukuran: ["40", "41", "42", "43", "44"], Warna: ["Hitam Matte"] }
  }
];

window.KARSA_PAYMENTS = [
  { name: "Midtrans", logo: "images/payments/midtrans.svg", group: "Gateway" },
  { name: "QRIS", logo: "images/payments/qris.svg", group: "QRIS" },
  { name: "BCA", logo: "images/payments/bca.svg", group: "Virtual Account" },
  { name: "Mandiri", logo: "images/payments/mandiri.svg", group: "Virtual Account" },
  { name: "BNI", logo: "images/payments/bni.svg", group: "Virtual Account" },
  { name: "BRI", logo: "images/payments/bri.svg", group: "Virtual Account" },
  { name: "BSI", logo: "images/payments/bsi.svg", group: "Virtual Account" },
  { name: "GoPay", logo: "images/payments/gopay.svg", group: "E-Wallet" },
  { name: "OVO", logo: "images/payments/ovo.svg", group: "E-Wallet" },
  { name: "DANA", logo: "images/payments/dana.svg", group: "E-Wallet" },
  { name: "ShopeePay", logo: "images/payments/shopeepay.svg", group: "E-Wallet" },
  { name: "Alfamart", logo: "images/payments/alfamart.svg", group: "Gerai Retail" },
  { name: "Indomaret", logo: "images/payments/indomaret.svg", group: "Gerai Retail" }
];

window.KARSA_LOOKBOOK = [
  {
    title: "Komuter Harian Kota",
    desc: "Helm half-face ringan dan sarung tangan layar sentuh untuk mobilitas kerja cepat.",
    tag: "Mulai Rp 459.000",
    category: "Helm",
    img: "images/look-komuter.webp"
  },
  {
    title: "Touring Lintas Pulau",
    desc: "Helm full-face senyap, jaket 3 lapis CE protector, sepatu tahan air, dan intercom.",
    tag: "Perlengkapan Jarak Jauh",
    category: "Apparel",
    img: "images/look-touring.webp"
  },
  {
    title: "Riding Malam & Hujan",
    desc: "Jas hujan seam-sealed dengan reflektor terang, visor anti-fog, serta kunci pengaman.",
    tag: "Siap Cuaca Ekstrem",
    category: "Aksesoris",
    img: "images/look-hujan.webp"
  }
];
