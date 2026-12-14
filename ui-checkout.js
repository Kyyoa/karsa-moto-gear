/* Checkout, cek ongkir otomatis, payment gateway (gaya Midtrans Snap), struk digital. */
(function () {
  "use strict";
  const K = window.Karsa, esc = K.esc, rp = K.rupiah;
  const PAID = ["Dibayar", "Diproses", "Dikirim", "Selesai"];
  const pad = (n) => String(n).padStart(2, "0");

  /* ---------- Ongkir ---------- */
  const CITIES = {
    Yogyakarta: { base: 9000, d: [1, 2] },
    Jakarta: { base: 18000, d: [2, 3] },
    Bandung: { base: 17000, d: [2, 3] },
    Surabaya: { base: 16000, d: [2, 3] },
    Semarang: { base: 12000, d: [1, 2] },
    Medan: { base: 38000, d: [4, 6] },
    Denpasar: { base: 26000, d: [3, 4] },
    Makassar: { base: 42000, d: [4, 6] }
  };
  const COURIERS = [
    { id: "jne-reg", name: "JNE Reguler", mult: 1, shift: 0, code: "JNE" },
    { id: "jne-yes", name: "JNE YES", mult: 1.9, yes: true, code: "JNE" },
    { id: "jnt", name: "J&T Express", mult: 0.92, shift: 0, code: "JNT" },
    { id: "sicepat", name: "SiCepat BEST", mult: 1.15, shift: -1, code: "SCP" }
  ];
  const WEIGHT = { 1: 1.8, 2: 1.2, 3: 1.6, 4: 0.4, 5: 0.7, 6: 0.3, 7: 0.9, 8: 0.3, 9: 0.8, 10: 1.4, 11: 0.9, 12: 1.5 };
  const weight = (lines) => lines.reduce((s, l) => s + (WEIGHT[l.id] || 1) * l.qty, 0);

  function etaText(city, c) {
    if (c.yes) return "1 hari";
    const d = CITIES[city].d;
    const lo = Math.max(1, d[0] + (c.shift || 0));
    const hi = Math.max(lo, d[1] + (c.shift || 0));
    return lo === hi ? lo + " hari" : lo + " sampai " + hi + " hari";
  }
  function quote(city, courierId, lines) {
    const c = COURIERS.find((x) => x.id === courierId) || COURIERS[0];
    const kg = Math.max(1, Math.ceil(weight(lines)));
    return { id: c.id, name: c.name, eta: etaText(city, c), cost: Math.round((CITIES[city].base * c.mult * kg) / 500) * 500 };
  }
  K.shipping = { cities: Object.keys(CITIES), couriers: COURIERS, quote };

  function totals(lines, city, courierId, promoCode) {
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const discount = promoCode ? K.promo.calc(promoCode, subtotal) : 0;
    let q = null, shipping = 0, shipDiscount = 0;
    if (city && courierId) {
      q = quote(city, courierId, lines);
      shipping = q.cost;
      if (subtotal >= K.FREE_SHIP) shipDiscount = Math.min(shipping, quote(city, "jne-reg", lines).cost);
    }
    return { subtotal, discount, q, shipping, shipDiscount, total: subtotal - discount + shipping - shipDiscount };
  }

  /* ---------- Pembuat pesanan, nomor, resi ---------- */
  function genNo(date) {
    const ymd = String(date.getFullYear()).slice(2) + pad(date.getMonth() + 1) + pad(date.getDate());
    let no;
    do { no = "KMG-" + ymd + "-" + (1000 + Math.floor(Math.random() * 9000)); } while (K.orders.get(no));
    return no;
  }
  function genResi(code) {
    const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
    if (code === "JNT") return "JP" + digits(10);
    if (code === "SCP") return "00" + digits(10);
    return "0" + digits(15);
  }
  K.makeOrder = (o) => {
    const lines = o.lines.map((l) => {
      const p = K.byId(l.id);
      return { id: p.id, name: p.name, variants: l.variants || {}, qty: l.qty, price: p.price };
    });
    const t = totals(lines, o.customer.city, o.courierId, o.promo);
    const created = o.createdAt || Date.now();
    return {
      no: genNo(new Date(created)), createdAt: created, expiresAt: created + 15 * 60 * 1000,
      status: o.status || "Menunggu Pembayaran", customer: o.customer, lines,
      subtotal: t.subtotal, promo: o.promo || null, discount: t.discount,
      courier: { id: t.q.id, name: t.q.name, eta: t.q.eta }, shipping: t.shipping, shipDiscount: t.shipDiscount,
      total: t.total, method: o.method || null, paidAt: o.paidAt || null, resi: o.resi || null, demo: !!o.demo
    };
  };

  /* ---------- Data contoh untuk Demo Panel Admin ---------- */
  K.seedDemo = () => {
    if (K.load("karsa_seeded", false)) return;
    const DAY = 86400000, now = Date.now();
    const S = [
      [6.2, "Bagas Pratama", "081234567801", "Jakarta", "Jl. Kemang Raya No. 12, Jakarta Selatan", [[1, 1, { Ukuran: "L", Warna: "Hitam Doff" }], [8, 1, { Tipe: "Untuk Apex Pro", Warna: "Silver" }]], "jne-reg", "KARSA10", { type: "Virtual Account", name: "BCA" }, "Selesai"],
      [5.4, "Dewi Lestari", "081234567802", "Bandung", "Jl. Dago Atas No. 7, Bandung", [[3, 1, { Ukuran: "M", Warna: "Hitam" }], [4, 1, { Ukuran: "M", Warna: "Hitam" }]], "jnt", null, { type: "QRIS", name: "QRIS" }, "Selesai"],
      [4.1, "Rizky Ananta", "081234567803", "Surabaya", "Jl. Darmo Permai III No. 21, Surabaya", [[6, 1, { Paket: "Dual Pack" }]], "sicepat", null, { type: "E-Wallet", name: "GoPay" }, "Selesai"],
      [3.3, "Sinta Maharani", "081234567804", "Yogyakarta", "Jl. Kaliurang Km 5 No. 18, Sleman", [[2, 1, { Ukuran: "M", Warna: "Krem" }], [5, 1, { Ukuran: "L", Warna: "Hitam" }]], "jne-reg", "KARSA10", { type: "E-Wallet", name: "OVO" }, "Selesai"],
      [2.5, "Fajar Nugroho", "081234567805", "Semarang", "Jl. Pandanaran No. 40, Semarang", [[10, 1, { Panjang: "120 cm" }], [9, 1, { Warna: "Hitam" }]], "jnt", null, { type: "Gerai Retail", name: "Indomaret" }, "Dikirim"],
      [1.6, "Putu Aditya", "081234567806", "Denpasar", "Jl. Sunset Road No. 88, Kuta", [[1, 1, { Ukuran: "XL", Warna: "Oranye" }], [3, 1, { Ukuran: "XL", Warna: "Abu Gelap" }]], "jne-yes", "KARSA10", { type: "Virtual Account", name: "Mandiri" }, "Dikirim"],
      [1.2, "Nadia Putri", "081234567810", "Jakarta", "Jl. Tebet Barat Dalam No. 3, Jakarta Selatan", [[7, 1, { Warna: "Hitam" }]], "jne-reg", null, null, "Kedaluwarsa"],
      [0.9, "Andi Mappasessu", "081234567807", "Makassar", "Jl. Pengayoman No. 15, Makassar", [[7, 1, { Warna: "Hitam Oranye" }], [8, 2, { Tipe: "Universal Full-Face", Warna: "Biru Iridium" }]], "sicepat", null, { type: "QRIS", name: "QRIS" }, "Diproses"],
      [0.4, "Hendra Siregar", "081234567808", "Medan", "Jl. Gatot Subroto No. 66, Medan", [[4, 2, { Ukuran: "L", Warna: "Hitam Oranye" }]], "jne-reg", null, { type: "E-Wallet", name: "DANA" }, "Dibayar"],
      [0.1, "Laras Wulandari", "081234567809", "Yogyakarta", "Jl. Gejayan No. 9, Sleman", [[5, 1, { Ukuran: "M", Warna: "Biru Navy" }], [9, 1, { Warna: "Merah" }]], "jne-reg", null, { type: "Virtual Account", name: "BRI" }, "Dibayar"]
    ];
    const list = S.map((r) => {
      const created = now - r[0] * DAY;
      const paid = r[9] !== "Kedaluwarsa";
      const c = COURIERS.find((x) => x.id === r[6]);
      return K.makeOrder({
        createdAt: created, status: r[9], demo: true, courierId: r[6], promo: r[7], method: r[8],
        customer: { name: r[1], wa: r[2], city: r[3], address: r[4] },
        lines: r[5].map((l) => ({ id: l[0], qty: l[1], variants: l[2] })),
        paidAt: paid ? created + 4 * 60000 : null, resi: paid ? genResi(c.code) : null
      });
    });
    const real = K.orders.all().filter((o) => !o.demo);
    K.orders.saveAll(real.concat(list.sort((a, b) => b.createdAt - a.createdAt)));
    K.save("karsa_seeded", true);
  };

  /* ---------- Struk digital ---------- */
  const methodText = (m) => (!m ? "Belum dipilih" : m.type === m.name ? m.name : m.type + " " + m.name);
  const STAMP = { "Menunggu Pembayaran": "BELUM BAYAR", Kedaluwarsa: "KEDALUWARSA" };

  function receiptHTML(o) {
    const paid = PAID.includes(o.status);
    const info = [
      ["Nomor pesanan", o.no],
      ["Tanggal", K.fmtDate(o.paidAt || o.createdAt)],
      ["Pelanggan", o.customer.name],
      ["WhatsApp", o.customer.wa],
      ["Tujuan", o.customer.city + ", " + o.customer.address],
      ["Kurir", o.courier.name + ", estimasi " + o.courier.eta],
      ["Nomor resi", o.resi || "Terbit setelah pembayaran"],
      ["Metode bayar", methodText(o.method)]
    ].map((r) => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join("");
    const lines = o.lines.map((l) => `
      <div class="rc-line"><span>${esc(l.name)}<small>${esc(K.varText(l.variants))}, ${l.qty} x ${rp(l.price)}</small></span><strong>${rp(l.price * l.qty)}</strong></div>`).join("");
    return `
      <div class="receipt">
        <div class="rc-top">
          <div class="rc-brand">Karsa Moto Gear</div>
          <div>Yogyakarta, Indonesia</div>
          <div class="rc-title">Struk Pembayaran Digital</div>
          <span class="rc-stamp${paid ? "" : " off"}">${paid ? "LUNAS" : STAMP[o.status] || o.status}</span>
        </div>
        <dl class="rc-info">${info}</dl>
        <div class="rc-lines">${lines}</div>
        <div class="rc-tot">
          <div><span>Subtotal</span><span>${rp(o.subtotal)}</span></div>
          ${o.discount ? `<div><span>Diskon ${esc(o.promo)}</span><span>-${rp(o.discount)}</span></div>` : ""}
          <div><span>Ongkir ${esc(o.courier.name)}</span><span>${rp(o.shipping)}</span></div>
          ${o.shipDiscount ? `<div><span>Potongan ongkir</span><span>-${rp(o.shipDiscount)}</span></div>` : ""}
          <div class="grand"><span>Total dibayar</span><strong>${rp(o.total)}</strong></div>
        </div>
        <p class="rc-foot">Simpan struk ini sebagai bukti pembayaran. Lacak pengiriman dengan nomor resi di atas. Ini struk demo, tidak ada transaksi sungguhan.</p>
      </div>`;
  }
  K.receiptHTML = receiptHTML;
  K.printReceipt = (o) => {
    let area = document.getElementById("printArea");
    if (!area) { area = document.createElement("div"); area.id = "printArea"; document.body.appendChild(area); }
    area.innerHTML = receiptHTML(o);
    window.print();
    setTimeout(() => { area.innerHTML = ""; }, 600);
  };

  /* ---------- Checkout ---------- */
  K.openCheckout = () => {
    const items = K.cart.get();
    if (!items.length) { K.toast("Keranjang masih kosong. Pilih produk dulu."); return; }
    const lines = items.map((it) => {
      const p = K.byId(it.id);
      return { id: p.id, name: p.name, variants: it.variants, qty: it.qty, price: p.price };
    });
    const promo = K.promo.code();
    const f = Object.assign({ name: "", wa: "", city: "", address: "" }, K.load("karsa_form_v1", {}), { courier: "" });
    if (f.city && !CITIES[f.city]) f.city = "";
    if (f.city) f.courier = "jne-reg";

    const m = K.openModal("checkout", "", { label: "Checkout" });
    m.el.innerHTML = `
      <button class="x" type="button" data-close aria-label="Tutup">${K.icons.x}</button>
      <div class="co-head"><h2>Checkout</h2><p>Isi data pengiriman, pilih kurir, lalu lanjut bayar. Ongkir terhitung otomatis.</p></div>
      <div class="co-grid">
        <form class="co-form" id="coForm" novalidate>
          <fieldset>
            <legend>Data penerima</legend>
            <label class="fld" data-f="name"><span>Nama lengkap</span><input id="coName" autocomplete="name" placeholder="Contoh: Bagas Pratama"><em class="err"></em></label>
            <label class="fld" data-f="wa"><span>Nomor WhatsApp</span><input id="coWa" inputmode="tel" autocomplete="tel" placeholder="Contoh: 081234567890"><em class="err"></em></label>
            <label class="fld" data-f="city"><span>Kota tujuan</span>
              <select id="coCity"><option value="">Pilih kota tujuan</option>${K.shipping.cities.map((c) => `<option value="${c}">${c}</option>`).join("")}</select><em class="err"></em></label>
            <label class="fld" data-f="address"><span>Alamat lengkap</span><textarea id="coAddr" rows="3" placeholder="Nama jalan, nomor rumah, kecamatan, kode pos"></textarea><em class="err"></em></label>
          </fieldset>
          <fieldset data-f="courier">
            <legend>Pilih kurir</legend>
            <div id="coCouriers"></div><em class="err"></em>
          </fieldset>
        </form>
        <aside class="co-sum">
          <h3>Ringkasan pesanan</h3>
          <div id="coLines"></div>
          <div id="coTotals"></div>
          <button class="btn btn-primary btn-block btn-lg" id="coPay" type="button">Lanjut ke Pembayaran</button>
          <p class="note">Demo showcase: tidak ada uang yang ditagihkan.</p>
        </aside>
      </div>`;
    const q = (s) => m.el.querySelector(s);
    q("#coName").value = f.name; q("#coWa").value = f.wa; q("#coCity").value = f.city; q("#coAddr").value = f.address;

    function renderCouriers() {
      const box = q("#coCouriers");
      if (!f.city) { box.innerHTML = '<p class="hint">Pilih kota tujuan untuk melihat tarif dan estimasi tiba.</p>'; return; }
      box.innerHTML = COURIERS.map((c) => {
        const r = quote(f.city, c.id, lines);
        return `<label class="co-courier${f.courier === c.id ? " on" : ""}">
          <input type="radio" name="courier" value="${c.id}"${f.courier === c.id ? " checked" : ""}>
          <span class="cn">${esc(c.name)}</span><span class="ce">Estimasi tiba ${esc(r.eta)}</span><strong>${rp(r.cost)}</strong></label>`;
      }).join("");
    }
    function renderSum() {
      const t = totals(lines, f.city, f.courier, promo);
      q("#coLines").innerHTML = lines.map((l) => `
        <div class="co-line"><span>${esc(l.name)}<small>${esc(K.varText(l.variants))}, jumlah ${l.qty}</small></span><strong>${rp(l.price * l.qty)}</strong></div>`).join("");
      q("#coTotals").innerHTML = `
        <div class="row"><span>Subtotal</span><span>${rp(t.subtotal)}</span></div>
        ${t.discount ? `<div class="row disc"><span>Diskon ${esc(promo)}</span><span>-${rp(t.discount)}</span></div>` : ""}
        <div class="row"><span>Ongkir${t.q ? " " + esc(t.q.name) : ""}</span><span>${t.q ? rp(t.shipping) : "Pilih kurir"}</span></div>
        ${t.shipDiscount ? `<div class="row disc"><span>Potongan ongkir</span><span>-${rp(t.shipDiscount)}</span></div>` : ""}
        <div class="row total"><span>Total tagihan</span><strong>${rp(t.total)}</strong></div>
        ${t.q ? "" : '<p class="note">Belum termasuk ongkir.</p>'}`;
    }
    renderCouriers(); renderSum();

    const setErr = (name, msg) => {
      const holder = q(`[data-f="${name}"]`);
      holder.classList.toggle("bad", !!msg);
      holder.querySelector(".err").textContent = msg || "";
    };
    q("#coName").addEventListener("input", (e) => { f.name = e.target.value; setErr("name", ""); });
    q("#coWa").addEventListener("input", (e) => { f.wa = e.target.value; setErr("wa", ""); });
    q("#coAddr").addEventListener("input", (e) => { f.address = e.target.value; setErr("address", ""); });
    q("#coCity").addEventListener("change", (e) => {
      f.city = e.target.value;
      f.courier = f.city ? f.courier || "jne-reg" : "";
      setErr("city", ""); setErr("courier", "");
      renderCouriers(); renderSum();
    });
    q("#coCouriers").addEventListener("change", (e) => {
      if (e.target.name !== "courier") return;
      f.courier = e.target.value;
      setErr("courier", "");
      renderCouriers(); renderSum();
    });
    m.el.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) m.close(); });

    q("#coPay").addEventListener("click", () => {
      const wa = f.wa.replace(/[\s\-().]/g, "");
      const errs = {};
      if (f.name.trim().length < 3) errs.name = "Isi nama lengkap, minimal 3 huruf.";
      if (!/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(wa)) errs.wa = "Nomor WhatsApp belum sesuai. Contoh: 081234567890.";
      if (!f.city) errs.city = "Pilih kota tujuan.";
      if (f.address.trim().length < 10) errs.address = "Isi alamat lengkap, minimal 10 karakter.";
      if (!f.courier) errs.courier = f.city ? "Pilih salah satu kurir." : "Pilih kota tujuan dulu untuk melihat kurir.";
      ["name", "wa", "city", "address", "courier"].forEach((k) => setErr(k, errs[k]));
      const first = ["name", "wa", "city", "address", "courier"].find((k) => errs[k]);
      if (first) {
        const target = q(`[data-f="${first}"]`);
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = target.querySelector("input,select,textarea");
        if (input) input.focus({ preventScroll: true });
        return;
      }
      K.save("karsa_form_v1", { name: f.name.trim(), wa: f.wa.trim(), city: f.city, address: f.address.trim() });
      const order = K.makeOrder({
        lines: lines.map((l) => ({ id: l.id, qty: l.qty, variants: l.variants })),
        customer: { name: f.name.trim(), wa: f.wa.trim(), city: f.city, address: f.address.trim() },
        courierId: f.courier, promo
      });
      K.orders.add(order);
      K.save("karsa_last_order", order.no);
      K.cart.clear();
      K.promo.clear();
      m.close();
      K.openPayment(order.no);
    });
  };

  /* ---------- Payment gateway (gaya Midtrans Snap) ---------- */
  const GROUPS = [
    { title: "QRIS", items: [{ type: "QRIS", name: "QRIS", sub: "Scan dengan e-wallet atau m-banking apa saja" }] },
    { title: "Virtual Account", items: ["BCA", "Mandiri", "BNI", "BRI", "BSI"].map((n) => ({ type: "Virtual Account", name: n, sub: n + " Virtual Account" })) },
    { title: "E-Wallet", items: ["GoPay", "OVO", "DANA", "ShopeePay"].map((n) => ({ type: "E-Wallet", name: n, sub: "Bayar lewat aplikasi " + n })) },
    { title: "Gerai Retail", items: ["Alfamart", "Indomaret"].map((n) => ({ type: "Gerai Retail", name: n, sub: "Bayar tunai di kasir " + n })) }
  ];
  const VA_PREFIX = { BCA: "39201", Mandiri: "88908", BNI: "8808", BRI: "26215", BSI: "9020" };

  function hashNum(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }
  function digitStr(seed, n) {
    let h = hashNum(seed), out = "";
    while (out.length < n) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; out += (h >>> 8) % 10; }
    return out;
  }
  const group4 = (s) => s.replace(/(.{4})/g, "$1 ").trim();

  function qrSvg(seed) {
    const N = 25, cell = 8, size = N * cell;
    let h = hashNum(seed), rects = "";
    const inFinder = (r, c) => (r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (inFinder(r, c)) continue;
        h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
        if (((h >>> 16) & 7) < 3) rects += `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}"/>`;
      }
    }
    const finder = (x, y) =>
      `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}"/><rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/><rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}"/>`;
    return `<svg class="qr" viewBox="-16 -16 ${size + 32} ${size + 32}" shape-rendering="crispEdges" role="img" aria-label="Kode QRIS simulasi">
      <rect x="-16" y="-16" width="${size + 32}" height="${size + 32}" fill="#fff"/>
      <g fill="#0b0d10">${rects}${finder(0, 0)}${finder(N - 7, 0)}${finder(0, N - 7)}</g>
      <rect x="${size / 2 - 17}" y="${size / 2 - 17}" width="34" height="34" rx="6" fill="#fff"/>
      <path d="M${size / 2 - 10} ${size / 2 + 4} C${size / 2 - 10} ${size / 2 - 8} ${size / 2 - 3} ${size / 2 - 11} ${size / 2 + 3} ${size / 2 - 11} C${size / 2 + 9} ${size / 2 - 11} ${size / 2 + 11} ${size / 2 - 6} ${size / 2 + 11} ${size / 2} L${size / 2 + 11} ${size / 2 + 4} Z" fill="#ff5a1f"/>
    </svg>`;
  }

  function copyText(text) {
    const done = () => K.toast("Tersalin: " + text);
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, done); return; }
    const t = document.createElement("textarea");
    t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (e) { /* abaikan */ }
    document.body.removeChild(t); done();
  }

  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); };

  function detailHTML(o, sel) {
    const seed = o.no + sel.name;
    const amount = `<div class="pd-amt"><span>Nominal bayar</span><strong>${rp(o.total)}</strong></div>`;
    const brand = K.payBrand(sel.name);
    const head = `<div class="pd-head">${brand ? K.payTile(brand, "pm-tile") : ""}<div><strong>${esc(methodText(sel))}</strong><span>${esc(sel.sub)}</span></div></div>`;
    if (sel.type === "QRIS") {
      return `${head}<div class="pd-qr">${qrSvg(seed)}</div>${amount}
        <ol class="pd-steps"><li>Buka aplikasi e-wallet atau m-banking yang mendukung QRIS.</li><li>Pilih menu Scan, arahkan kamera ke kode di atas.</li><li>Pastikan nominal sesuai, lalu konfirmasi pembayaran.</li></ol>`;
    }
    if (sel.type === "Virtual Account") {
      const pre = VA_PREFIX[sel.name];
      const va = pre + digitStr(seed, 16 - pre.length);
      return `${head}
        <div class="pd-code"><span>Nomor Virtual Account</span><div><strong>${group4(va)}</strong><button class="btn btn-outline sm" type="button" data-copy="${va}">${K.icons.copy} Salin</button></div></div>${amount}
        <ol class="pd-steps"><li>Buka m-banking atau ATM ${esc(sel.name)}, pilih menu Transfer lalu Virtual Account.</li><li>Masukkan nomor di atas dan cek nama penerima: Karsa Moto Gear.</li><li>Konfirmasi nominal. Pesanan terkonfirmasi otomatis setelah pembayaran masuk.</li></ol>`;
    }
    if (sel.type === "E-Wallet") {
      return `${head}${amount}
        <div class="pd-app"><button class="btn btn-primary" type="button" data-open-app="${esc(sel.name)}">Buka aplikasi ${esc(sel.name)}</button></div>
        <ol class="pd-steps"><li>Tekan tombol di atas, Anda diarahkan ke aplikasi ${esc(sel.name)}.</li><li>Cek detail tagihan dari Karsa Moto Gear.</li><li>Masukkan PIN untuk menyelesaikan pembayaran.</li></ol>`;
    }
    const code = digitStr(seed + "retail", 12);
    return `${head}
      <div class="pd-code"><span>Kode pembayaran</span><div><strong>${group4(code)}</strong><button class="btn btn-outline sm" type="button" data-copy="${code}">${K.icons.copy} Salin</button></div></div>${amount}
      <ol class="pd-steps"><li>Datang ke kasir ${esc(sel.name)} terdekat.</li><li>Sebutkan kode pembayaran di atas dan nama merchant Karsa Moto Gear.</li><li>Bayar tunai sesuai nominal, simpan struk dari kasir.</li></ol>`;
  }

  function successHTML(o) {
    return `
      <button class="x" type="button" data-close aria-label="Tutup">${K.icons.x}</button>
      <div class="ok">
        <svg class="ok-check" viewBox="0 0 52 52" aria-hidden="true"><circle class="ok-circle" cx="26" cy="26" r="24"/><path class="ok-tick" d="M14 27l8 8 16-18"/></svg>
        <h2>Pembayaran berhasil</h2>
        <p>Terima kasih, ${esc(o.customer.name.split(" ")[0])}. Pesanan Anda sudah masuk dan segera dikemas.</p>
        <div class="ok-ids"><div><span>Nomor pesanan</span><strong>${esc(o.no)}</strong></div><div><span>Nomor resi</span><strong>${esc(o.resi)}</strong></div></div>
      </div>
      <div class="receipt-wrap">${receiptHTML(o)}</div>
      <div class="ok-actions">
        <button class="btn btn-primary" type="button" data-act="print">Cetak atau simpan struk</button>
        <button class="btn btn-outline" type="button" data-act="admin">Lihat di Demo Panel Admin</button>
        <button class="btn btn-ghost" type="button" data-close>Kembali belanja</button>
      </div>`;
  }

  K.openPayment = (no) => {
    let o = K.orders.get(no);
    if (!o) return;
    const m = K.openModal("pay-modal", "", { label: "Pembayaran" });
    let timer = null;
    m.onClose = () => clearInterval(timer);

    function bindSuccess() {
      m.el.addEventListener("click", (e) => {
        if (e.target.closest("[data-close]")) { m.close(); return; }
        const a = e.target.closest("[data-act]");
        if (!a) return;
        if (a.getAttribute("data-act") === "print") K.printReceipt(K.orders.get(no));
        if (a.getAttribute("data-act") === "admin") { m.close(); K.setAdmin(true); }
      });
    }
    if (PAID.includes(o.status)) { m.el.innerHTML = successHTML(o); bindSuccess(); return; }

    let sel = GROUPS[0].items[0];
    m.el.innerHTML = `
      <button class="x" type="button" data-close aria-label="Tutup">${K.icons.x}</button>
      <div class="pay-head">
        <div class="pay-brand"><span class="logo-mark"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M3 22 C3 11 11 5 19 5 C26 5 30 10 30 17 L30 22 Z" fill="#ff5a1f"/><path d="M15 12 L29 12 C29.6 14 30 16 30 18 L17 18 C14.6 18 13.6 15 15 12Z" fill="#fff"/></svg></span>
          <div><strong>Karsa Moto Gear</strong><span>Pembayaran aman lewat Midtrans Snap (demo)</span></div></div>
        <div class="pay-timer" id="payTimer"><span>Bayar sebelum</span><strong id="payClock">15:00</strong></div>
      </div>
      <div class="pay-meta"><div><span>Nomor pesanan</span><strong>${esc(o.no)}</strong></div><div><span>Total tagihan</span><strong class="amt">${rp(o.total)}</strong></div></div>
      <div class="pay-body">
        <div class="pay-methods" id="payMethods"></div>
        <div class="pay-detail" id="payDetail"></div>
      </div>
      <div class="pay-foot">
        <button class="btn btn-primary btn-lg" type="button" id="payDone">Simulasi Bayar Lunas</button>
        <p>Ini simulasi untuk showcase. Tidak ada uang yang ditagihkan.</p>
      </div>`;
    const q = (s) => m.el.querySelector(s);

    function renderMethods() {
      q("#payMethods").innerHTML = GROUPS.map((g) => `
        <div class="pm-group"><h4>${g.title}</h4>${g.items.map((it) => `
          <button type="button" class="pm-item${it === sel ? " on" : ""}" data-m="${esc(it.name)}">
            ${K.payBrand(it.name) ? K.payTile(K.payBrand(it.name), "pm-tile") : ""}<span><strong>${esc(it.name)}</strong><small>${esc(it.sub)}</small></span>
          </button>`).join("")}</div>`).join("");
    }
    const renderDetail = () => { q("#payDetail").innerHTML = detailHTML(o, sel); };
    renderMethods(); renderDetail();

    function expire() {
      clearInterval(timer);
      K.orders.update(no, { status: "Kedaluwarsa" });
      q("#payTimer").classList.add("expired");
      q("#payClock").textContent = "00:00";
      q("#payDetail").innerHTML = '<div class="pd-expired"><strong>Waktu pembayaran habis</strong><p>Pesanan ini otomatis dibatalkan. Tambahkan produk lagi ke keranjang untuk membuat pesanan baru.</p></div>';
      const b = q("#payDone");
      b.disabled = true; b.textContent = "Waktu pembayaran habis";
    }
    function tick() {
      const left = o.expiresAt - Date.now();
      if (left <= 0) { expire(); return; }
      q("#payClock").textContent = clock(left);
      q("#payTimer").classList.toggle("low", left < 60000);
    }
    tick();
    if (o.expiresAt > Date.now()) timer = setInterval(tick, 1000); else expire();

    m.el.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-close]")) { m.close(); return; }
      const item = t.closest("[data-m]");
      if (item) {
        const name = item.getAttribute("data-m");
        GROUPS.forEach((g) => g.items.forEach((it) => { if (it.name === name) sel = it; }));
        renderMethods(); renderDetail();
        return;
      }
      const cp = t.closest("[data-copy]");
      if (cp) { copyText(cp.getAttribute("data-copy")); return; }
      const app = t.closest("[data-open-app]");
      if (app) { K.toast("Simulasi: aplikasi " + app.getAttribute("data-open-app") + " terbuka. Klik Simulasi Bayar Lunas untuk lanjut."); return; }
      if (t.closest("#payDone")) finalize();
    });

    function finalize() {
      const btn = q("#payDone");
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span> Memverifikasi pembayaran';
      clearInterval(timer);
      setTimeout(() => {
        const cur = K.orders.get(no);
        const c = COURIERS.find((x) => x.id === cur.courier.id) || COURIERS[0];
        o = K.orders.update(no, { status: "Dibayar", paidAt: Date.now(), method: { type: sel.type, name: sel.name }, resi: genResi(c.code) });
        o.lines.forEach((l) => { const p = K.byId(l.id); if (p) K.setStock(l.id, p.stock - l.qty); });
        if (K.renderGrid) K.renderGrid();
        m.el.innerHTML = successHTML(o);
        m.el.scrollTop = 0;
        bindSuccess();
      }, 1300);
    }
  };

  /* ---------- Pil pengingat pembayaran ---------- */
  const pill = document.createElement("div");
  pill.className = "pay-pill";
  pill.hidden = true;
  pill.innerHTML = '<span>Menunggu pembayaran <strong id="pillClock">15:00</strong></span><button class="btn btn-primary sm" type="button" id="pillBtn">Bayar sekarang</button>';
  document.body.appendChild(pill);
  pill.querySelector("#pillBtn").addEventListener("click", () => {
    const no = K.load("karsa_last_order", null);
    if (no) K.openPayment(no);
  });
  function tickPill() {
    const no = K.load("karsa_last_order", null);
    const o = no && K.orders.get(no);
    if (!o || o.status !== "Menunggu Pembayaran") { pill.hidden = true; return; }
    const left = o.expiresAt - Date.now();
    if (left <= 0) { K.orders.update(no, { status: "Kedaluwarsa" }); pill.hidden = true; return; }
    pill.hidden = false;
    pill.querySelector("#pillClock").textContent = clock(left);
  }
  setInterval(tickPill, 1000);
  tickPill();

  /* ---------- Lacak pesanan dan resi ---------- */
  K.openTracking = (initialQuery) => {
    K.seedDemo();
    const list = K.orders.all();
    const recent = list.filter((o) => o.resi || o.no).slice(0, 3);
    const m = K.openModal("track-modal", "", { label: "Lacak pesanan dan resi" });

    function renderResult(o, tried) {
      const box = m.el.querySelector("#trkResult");
      if (!o) {
        box.innerHTML = tried
          ? `<div class="trk-empty"><strong>Pesanan "${esc(tried)}" belum ditemukan.</strong><span>Periksa kembali nomor pesanan (contoh: KMG-...) atau pilih contoh resi di atas.</span></div>`
          : '<div class="trk-empty"><strong>Masukkan nomor pesanan atau resi</strong><span>Status pengiriman dan struk digital akan langsung muncul di sini.</span></div>';
        return;
      }
      const FLOW = ["Dibayar", "Diproses", "Dikirim", "Selesai"];
      const idx = FLOW.indexOf(o.status);
      const steps = FLOW.map((s, i) => `<li class="${idx >= i ? "on" : ""}${idx === i ? " now" : ""}"><i></i>${s}</li>`).join("");
      box.innerHTML = `
        <div class="trk-card">
          <div class="trk-top">
            <div><span class="trk-lbl">Status Pengiriman</span><strong>${esc(o.no)} · ${esc(o.status)}</strong></div>
            <span class="trk-kurir">${esc(o.courier.name)} (${esc(o.courier.eta)})</span>
          </div>
          <ol class="tl">${steps}</ol>
          <div class="trk-meta">
            <div><span>Penerima</span><strong>${esc(o.customer.name)} (${esc(o.customer.city)})</strong></div>
            <div><span>Nomor Resi</span><strong>${esc(o.resi || "Menunggu pembayaran")}</strong></div>
            <div><span>Total</span><strong>${rp(o.total)}</strong></div>
          </div>
          <div class="trk-actions">
            <button type="button" class="btn btn-primary sm" id="trkPrint">Cetak Struk</button>
            ${o.status === "Menunggu Pembayaran" ? `<button type="button" class="btn btn-outline sm" id="trkPay">Bayar Sekarang</button>` : ""}
          </div>
        </div>`;
      const pr = m.el.querySelector("#trkPrint");
      if (pr) pr.addEventListener("click", () => K.printReceipt(o));
      const py = m.el.querySelector("#trkPay");
      if (py) py.addEventListener("click", () => { m.close(); K.openPayment(o.no); });
    }

    m.el.innerHTML = `
      <button class="x" type="button" data-close aria-label="Tutup">${K.icons.x}</button>
      <div class="trk-wrap">
        <h2>Lacak Pesanan &amp; Resi</h2>
        <p class="trk-sub">Masukkan nomor pesanan KMG atau nomor resi kurir JNE, J&amp;T, atau SiCepat Anda.</p>
        <form class="trk-form" id="trkForm" autocomplete="off">
          <input id="trkInput" type="search" placeholder="Contoh: ${esc(recent[0] ? recent[0].no : "KMG-261214-1001")}" value="${esc(initialQuery || "")}" aria-label="Nomor pesanan atau resi">
          <button class="btn btn-primary" type="submit">Lacak Status</button>
        </form>
        ${recent.length ? `<div class="trk-samples"><span>Contoh aktif:</span>${recent.map((r) => `<button type="button" class="chip sm" data-pick="${esc(r.no)}">${esc(r.no)} (${esc(r.status)})</button>`).join("")}</div>` : ""}
        <div id="trkResult"></div>
      </div>`;

    const inp = m.el.querySelector("#trkInput");
    renderResult(K.orders.getByAny(initialQuery || (recent[0] ? recent[0].no : "")), "");

    m.el.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) { m.close(); return; }
      const pk = e.target.closest("[data-pick]");
      if (pk) {
        const no = pk.getAttribute("data-pick");
        inp.value = no;
        renderResult(K.orders.getByAny(no), no);
      }
    });
    m.el.querySelector("#trkForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = inp.value.trim();
      renderResult(K.orders.getByAny(val), val);
    });
  };
})();
