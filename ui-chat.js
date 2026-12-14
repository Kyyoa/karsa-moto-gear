/* Live chat widget: balasan otomatis instan, pertanyaan cepat, dan tombol alternatif ke WhatsApp. */
(function () {
  "use strict";
  const K = window.Karsa, esc = K.esc, rp = K.rupiah;
  const WA_NUMBER = "6285156548168";
  const QUICK = ["Cek ongkir ke luar Jawa", "Rekomendasi helm harian", "Cara pembayaran QRIS", "Lacak status resi"];

  const root = document.createElement("div");
  root.innerHTML = `
    <button class="chat-fab" id="chatFab" type="button" aria-label="Buka live chat" aria-expanded="false">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
      <span class="fab-text"><strong>Live Chat</strong><small><i class="dot"></i>Online</small></span>
    </button>
    <section class="chat" id="chatPanel" aria-label="Live chat Karsa Moto Gear" hidden>
      <header class="chat-head">
        <div class="av">KM</div>
        <div class="chat-who"><strong>Tim Karsa</strong><span><i class="dot"></i>Online, balas dalam hitungan detik</span></div>
        <button class="chat-x" type="button" id="chatClose" aria-label="Tutup chat">${K.icons.x}</button>
      </header>
      <div class="chat-msgs" id="chatMsgs" aria-live="polite"></div>
      <div class="chat-chips" id="chatChips"></div>
      <a class="chat-wa" id="chatWa" target="_blank" rel="noopener">Lanjut chat via WhatsApp</a>
      <form class="chat-form" id="chatForm" autocomplete="off">
        <input id="chatInput" type="text" placeholder="Tulis pertanyaan Anda" aria-label="Tulis pesan">
        <button class="send" type="submit" aria-label="Kirim">${K.icons.send}</button>
      </form>
    </section>`;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);
  const fab = $("chatFab"), panel = $("chatPanel"), msgs = $("chatMsgs");
  let started = false, lastUser = "";

  function waLink() {
    const text = lastUser || "Halo Karsa Moto Gear, saya mau tanya produk.";
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text);
  }
  function setChips(list) {
    $("chatChips").innerHTML = list.map((t) => `<button type="button" class="chip sm" data-q="${esc(t)}">${esc(t)}</button>`).join("");
  }
  function scroll() { msgs.scrollTop = msgs.scrollHeight; }
  function time() { return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }); }

  function addUser(text) {
    const d = document.createElement("div");
    d.className = "msg user";
    d.innerHTML = `<div class="bub">${esc(text)}</div><small>${time()}</small>`;
    msgs.appendChild(d); scroll();
  }
  function addBot(r) {
    const d = document.createElement("div");
    d.className = "msg bot";
    let extra = "";
    if (r.products) {
      extra = r.products.map((id) => {
        const p = K.byId(id);
        return p ? `<button type="button" class="mprod" data-prod="${p.id}"><span class="mp-art">${K.media(p, { eager: true })}</span><span><strong>${esc(p.name)}</strong><small>${rp(p.price)}</small></span></button>` : "";
      }).join("");
    }
    if (r.wa) extra += `<a class="btn btn-primary sm" target="_blank" rel="noopener" href="${waLink()}">Chat via WhatsApp</a>`;
    d.innerHTML = `<div class="bub">${esc(r.text)}${extra ? `<div class="bub-extra">${extra}</div>` : ""}</div><small>${time()}</small>`;
    msgs.appendChild(d); scroll();
    if (r.chips) setChips(r.chips); else setChips(QUICK);
  }

  function ongkirLuarJawa() {
    const sample = [{ id: 5, qty: 1 }];
    return ["Medan", "Denpasar", "Makassar"].map((c) => {
      const q = K.shipping.quote(c, "jne-reg", sample);
      return c + " " + rp(q.cost) + " (" + q.eta + ")";
    }).join(", ");
  }

  function reply(raw) {
    const t = raw.toLowerCase();
    if (/cicil|kredit|kartu|paylater|tukar tambah|grosir|reseller|dropship/.test(t)) {
      return { text: "Untuk layanan ini kami perlu cek langsung ke tim supaya jawabannya tepat. Silakan lanjut lewat WhatsApp, kami balas secepatnya.", wa: true };
    }
    if (/ongkir|kirim|ekspedisi|kurir|luar jawa|medan|makassar|denpasar|bali|sumatera|sulawesi/.test(t)) {
      return { text: "Estimasi ongkir JNE Reguler untuk paket 1 kg: " + ongkirLuarJawa() + ". Tarif pasti untuk semua kurir muncul otomatis di halaman checkout setelah Anda memilih kota. Belanja " + rp(K.FREE_SHIP) + " atau lebih mendapat potongan ongkir.", chips: ["Cara pembayaran QRIS", "Pakai kode promo"] };
    }
    if (/helm|rekomendasi|harian/.test(t)) {
      return { text: "Untuk pemakaian harian di dalam kota, Urban Retro ringan dan simpel. Kalau sering lewat tol atau touring, Apex Pro lebih senyap dan terlindungi penuh.", products: [2, 1], chips: ["Cek ongkir ke luar Jawa", "Pakai kode promo"] };
    }
    if (/qris|bayar|pembayaran|transfer|virtual|va\b|gopay|ovo|dana|shopee|alfamart|indomaret|midtrans/.test(t)) {
      return { text: "Pilih QRIS di halaman pembayaran, scan kodenya dengan e-wallet atau m-banking, nominal terisi otomatis. Pesanan terkonfirmasi sendiri begitu pembayaran masuk. Metode lain: Virtual Account BCA, Mandiri, BNI, BRI, BSI, e-wallet GoPay, OVO, DANA, ShopeePay, serta gerai Alfamart dan Indomaret. Batas waktu bayar 15 menit.", chips: ["Cek ongkir ke luar Jawa", "Rekomendasi helm harian"] };
    }
    if (/promo|diskon|voucher|kode/.test(t)) {
      return { text: "Masukkan kode KARSA10 di keranjang untuk diskon 10% dari subtotal. Kode bisa dipakai langsung tanpa syarat minimum.", chips: ["Cara pembayaran QRIS", "Cek ongkir ke luar Jawa"] };
    }
    if (/stok|ready|tersedia/.test(t)) {
      return { text: "Stok tiap produk tampil di halaman detail. Label Sisa muncul di kartu produk saat stok tinggal 20 unit atau kurang." };
    }
    if (/resi|lacak|status|pesanan saya/.test(t)) {
      return { text: "Klik tombol Lacak Resi di bagian atas halaman atau cek di Demo Panel Admin memakai nomor pesanan KMG-... atau nomor resi kurir." };
    }
    const prod = [[/jaket|touring/, 3], [/sarung|glove/, 4], [/hujan|jas/, 5], [/intercom|bluetooth/, 6], [/tas|tangki/, 7], [/visor|iridium/, 8], [/cakram|kunci/, 9], [/gembok|rantai/, 10], [/lutut|siku|armor|pelindung/, 11], [/sepatu|boot/, 12]].find((r) => r[0].test(t));
    if (prod) return { text: "Ini produk yang paling cocok dengan pertanyaan Anda. Ketuk untuk melihat varian dan stoknya.", products: [prod[1]] };
    if (/jam|buka|alamat|lokasi|gudang/.test(t)) {
      return { text: "Toko online buka 24 jam. Tim chat membalas setiap hari pukul 08.00 sampai 21.00 WIB. Gudang kami ada di Yogyakarta." };
    }
    if (/terima kasih|makasih|thanks|thx/.test(t)) return { text: "Sama-sama. Selamat berkendara dan tetap aman di jalan." };
    if (/^(halo|hai|hi|hello|selamat|p)\b/.test(t)) return { text: "Halo, selamat datang di Karsa Moto Gear. Mau cari helm, jaket, atau aksesoris?" };
    return { text: "Pertanyaan ini sebaiknya dijawab tim kami langsung supaya lebih akurat. Lanjutkan lewat WhatsApp, kami balas secepatnya.", wa: true };
  }

  function typing() {
    const d = document.createElement("div");
    d.className = "msg bot typing";
    d.innerHTML = '<div class="bub"><i></i><i></i><i></i></div>';
    msgs.appendChild(d); scroll();
    return d;
  }
  function ask(text) {
    const v = text.trim();
    if (!v) return;
    lastUser = v;
    $("chatWa").href = waLink();
    addUser(v);
    $("chatChips").innerHTML = "";
    const tp = typing();
    setTimeout(() => { tp.remove(); addBot(reply(v)); }, 650 + Math.min(700, v.length * 12));
  }

  function open() {
    panel.hidden = false;
    fab.setAttribute("aria-expanded", "true");
    fab.classList.add("hide");
    if (!started) {
      started = true;
      const tp = typing();
      setTimeout(() => {
        tp.remove();
        addBot({ text: "Halo, selamat datang di Karsa Moto Gear. Ada yang bisa kami bantu? Pilih pertanyaan cepat di bawah atau tulis sendiri." });
      }, 600);
    }
    $("chatWa").href = waLink();
    setTimeout(() => $("chatInput").focus(), 50);
  }
  function close() {
    panel.hidden = true;
    fab.setAttribute("aria-expanded", "false");
    fab.classList.remove("hide");
  }

  fab.addEventListener("click", open);
  $("chatClose").addEventListener("click", close);
  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = $("chatInput");
    ask(inp.value);
    inp.value = "";
  });
  panel.addEventListener("click", (e) => {
    const c = e.target.closest("[data-q]");
    if (c) { ask(c.getAttribute("data-q")); return; }
    const p = e.target.closest("[data-prod]");
    if (p) K.openProduct(parseInt(p.getAttribute("data-prod"), 10));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden && !document.querySelector(".overlay")) close(); });
})();
