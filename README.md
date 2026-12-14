# Karsa Moto Gear (showcase toko online, frontend-only)

Website demo toko perlengkapan riding premium dari Yogyakarta. Tanpa backend, semua data tersimpan di browser lewat `localStorage`.

## Cara membuka
Ekstrak zip, lalu buka `index.html` di browser. Tidak perlu build atau server. Perlu internet hanya untuk memuat font Google.

## Struktur
- `index.html` : kerangka halaman
- `styles.css` : gaya halaman utama (tema gelap, aksen oranye)
- `modules.css` : gaya modal, keranjang, checkout, payment, struk, chat, admin
- `data.js` : data 10 produk dan daftar 13 badge payment
- `core.js` : keranjang, kode promo, stok, pesanan, sistem modal
- `app.js` : katalog (filter, pencarian, sort) dan ilustrasi produk
- `ui-shop.js` : modal detail produk dan keranjang slide-over
- `ui-checkout.js` : checkout, cek ongkir, payment gateway, struk
- `ui-chat.js` : live chat widget
- `ui-admin.js` : Demo Panel Admin

## Yang bisa dicoba
1. Klik produk, pilih varian dan jumlah, tambahkan ke keranjang.
2. Pakai kode `KARSA10` di keranjang untuk diskon 10%.
3. Checkout: isi data, pilih kota dan kurir, tarif langsung masuk ke total.
4. Pilih metode bayar, klik Simulasi Bayar Lunas, lihat struk dan nomor resi.
5. Buka Demo Panel Admin: pesanan baru langsung muncul, status bisa diproses sampai selesai.
6. Live chat di pojok kanan bawah: pertanyaan cepat atau ketik bebas.

## Menyesuaikan
- Nomor WhatsApp asli: ubah `WA_NUMBER` di `ui-chat.js`.
- Produk dan harga: ubah `data.js`.
- Warna: ubah variabel di bagian atas `styles.css`.
- Reset data demo: tombol Reset data demo di panel admin.
