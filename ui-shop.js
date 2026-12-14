/* Modal detail produk dan keranjang slide-over. */
(function () {
  "use strict";
  const K = window.Karsa, esc = K.esc, rp = K.rupiah;

  /* ---------- Modal detail produk ---------- */
  K.openProduct = (id) => {
    const p = K.byId(id);
    if (!p) return;
    const sel = {};
    Object.keys(p.variants).forEach((k) => { sel[k] = p.variants[k][0]; });
    let qty = 1;
    const m = K.openModal("product-modal", "", { label: p.name });
    const maxQty = () => Math.max(1, p.stock);

    function html() {
      const out = p.stock <= 0;
      const stockLine = out ? "Stok habis" : p.stock <= 20 ? "Sisa " + p.stock + " unit" : "Stok tersedia: " + p.stock + " unit";
      const vars = Object.keys(p.variants).map((k) => `
        <div class="opt-group">
          <div class="opt-label">${esc(k)}: <strong>${esc(sel[k])}</strong></div>
          <div class="opts">${p.variants[k].map((v) =>
            `<button type="button" class="opt${v === sel[k] ? " on" : ""}" data-var="${esc(k)}" data-val="${esc(v)}">${esc(v)}</button>`).join("")}</div>
        </div>`).join("");
      return `
        <button class="x" type="button" data-close aria-label="Tutup">${K.icons.x}</button>
        <div class="pm">
          <div class="pm-art"><div class="pm-frame"><span class="tag">${esc(p.category)}</span>${K.media(p, { eager: true })}</div></div>
          <div class="pm-info">
            <div class="pm-head-row">
              <h2>${esc(p.name)}</h2>
              <button type="button" class="size-link" data-act="size">${K.icons.ruler} Panduan Ukuran</button>
            </div>
            <div class="meta"><span class="stars">★ ${String(p.rating).replace(".", ",")}</span><span>${p.sold.toLocaleString("id-ID")} terjual</span><span>${stockLine}</span></div>
            <div class="pm-price">${rp(p.price)}</div>
            <p class="pm-desc">${esc(p.desc)}</p>
            ${vars}
            <div class="opt-group">
              <div class="opt-label">Jumlah</div>
              <div class="qty-row">
                <div class="qty">
                  <button type="button" data-qty="-1" aria-label="Kurangi jumlah"${qty <= 1 ? " disabled" : ""}>&minus;</button>
                  <span>${qty}</span>
                  <button type="button" data-qty="1" aria-label="Tambah jumlah"${qty >= maxQty() ? " disabled" : ""}>+</button>
                </div>
                <span class="stock-note">Maksimal ${p.stock} unit</span>
              </div>
            </div>
            <div class="pm-total"><span>Subtotal</span><strong>${rp(p.price * qty)}</strong></div>
            <div class="pm-actions">
              <button class="btn btn-primary" type="button" data-act="add"${out ? " disabled" : ""}>${out ? "Stok habis" : "Tambah ke Keranjang"}</button>
              <button class="btn btn-outline" type="button" data-act="buy"${out ? " disabled" : ""}>Beli Sekarang</button>
            </div>
            <ul class="pm-perks">
              <li>Garansi toko 7 hari untuk cacat produksi</li>
              <li>Dikemas aman dan dikirim dari Yogyakarta</li>
              <li>Pembayaran dikonfirmasi otomatis, 24 jam</li>
            </ul>
          </div>
        </div>`;
    }
    const render = () => { m.el.innerHTML = html(); };

    m.el.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-close]")) { m.close(); return; }
      const v = t.closest("[data-var]");
      if (v) { sel[v.getAttribute("data-var")] = v.getAttribute("data-val"); render(); return; }
      const q = t.closest("[data-qty]");
      if (q) { qty = Math.min(maxQty(), Math.max(1, qty + parseInt(q.getAttribute("data-qty"), 10))); render(); return; }
      const a = t.closest("[data-act]");
      if (!a) return;
      if (a.getAttribute("data-act") === "size") { if (K.openSizeGuide) K.openSizeGuide(); return; }
      if (p.stock <= 0) return;
      const added = K.cart.add(p.id, Object.assign({}, sel), qty);
      if (!added) return;
      m.close();
      if (a.getAttribute("data-act") === "buy") K.openCheckout();
      else { K.toast(p.name + " masuk ke keranjang."); K.openCart(); }
    });
    render();
  };

  /* ---------- Keranjang slide-over ---------- */
  let drawer = null;

  function lineHTML(it) {
    const p = K.byId(it.id);
    return `
      <div class="ci" data-key="${esc(it.key)}">
        <div class="ci-art">${K.media(p, { eager: true })}</div>
        <div class="ci-body">
          <div class="ci-name">${esc(p.name)}</div>
          <div class="ci-var">${esc(K.varText(it.variants))}</div>
          <div class="ci-row">
            <div class="qty sm">
              <button type="button" data-dec aria-label="Kurangi">&minus;</button>
              <span>${it.qty}</span>
              <button type="button" data-inc aria-label="Tambah">+</button>
            </div>
            <strong>${rp(p.price * it.qty)}</strong>
          </div>
        </div>
        <button class="ci-del" type="button" data-del aria-label="Hapus ${esc(p.name)}">${K.icons.trash}</button>
      </div>`;
  }

  function renderPromo(msg, ok) {
    const box = drawer.el.querySelector("#drPromo");
    const code = K.promo.code();
    if (code) {
      box.innerHTML = `<div class="promo-on"><span><strong>${esc(code)}</strong> aktif. ${esc(K.promo.label(code))}</span><button type="button" data-act="promo-off">Hapus</button></div>`;
    } else {
      box.innerHTML = `
        <form class="promo" id="promoForm" novalidate>
          <input id="promoInput" type="text" placeholder="Kode promo, contoh KARSA10" autocomplete="off" aria-label="Kode promo">
          <button class="btn btn-outline" type="submit">Pakai</button>
        </form>
        <p class="promo-msg${ok === false ? " bad" : ""}">${msg ? esc(msg) : ""}</p>`;
    }
  }

  function refresh() {
    const list = K.cart.get();
    const sub = K.cart.subtotal();
    const d = K.promo.discount(sub);
    const code = K.promo.code();
    const el = drawer.el;
    el.querySelector("#drCount").textContent = K.cart.count() ? "(" + K.cart.count() + ")" : "";
    el.querySelector("#drItems").innerHTML = list.length
      ? list.map(lineHTML).join("")
      : `<div class="dr-empty"><strong>Keranjang masih kosong</strong><p>Pilih helm, jaket, atau aksesoris dari katalog, lalu tambahkan ke sini.</p><button class="btn btn-primary" type="button" data-close>Mulai belanja</button></div>`;
    el.querySelector("#drFoot").hidden = !list.length;
    const ship = el.querySelector("#drShip");
    ship.hidden = !list.length;
    const pct = Math.min(100, Math.round((sub / K.FREE_SHIP) * 100));
    ship.innerHTML = sub >= K.FREE_SHIP
      ? `<p>Selamat, Anda mendapat potongan ongkir sampai tarif JNE Reguler.</p><div class="bar"><i style="width:100%"></i></div>`
      : `<p>Belanja ${rp(K.FREE_SHIP - sub)} lagi untuk mendapat potongan ongkir.</p><div class="bar"><i style="width:${pct}%"></i></div>`;
    el.querySelector("#drSum").innerHTML = `
      <div class="row"><span>Subtotal</span><span>${rp(sub)}</span></div>
      ${d ? `<div class="row disc"><span>Diskon ${esc(code)}</span><span>-${rp(d)}</span></div>` : ""}
      <div class="row total"><span>Total belanja</span><strong>${rp(sub - d)}</strong></div>
      <p class="note">Ongkir dihitung otomatis di langkah checkout.</p>`;
  }

  K.openCart = () => {
    if (drawer && drawer.isOpen()) return;
    drawer = K.openModal("drawer", "", { side: true, label: "Keranjang belanja" });
    drawer.el.innerHTML = `
      <div class="dr-head"><h2>Keranjang belanja <span id="drCount"></span></h2><button class="x" type="button" data-close aria-label="Tutup keranjang">${K.icons.x}</button></div>
      <div class="dr-ship" id="drShip"></div>
      <div class="dr-items" id="drItems"></div>
      <div class="dr-foot" id="drFoot">
        <div id="drPromo"></div>
        <div id="drSum"></div>
        <button class="btn btn-primary btn-block btn-lg" type="button" data-act="checkout">Lanjut ke Checkout</button>
      </div>`;
    renderPromo();
    refresh();

    drawer.el.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-close]")) { drawer.close(); return; }
      const row = t.closest(".ci");
      if (row) {
        const key = row.getAttribute("data-key");
        const it = K.cart.get().find((x) => x.key === key);
        if (!it) return;
        if (t.closest("[data-inc]")) K.cart.setQty(key, it.qty + 1);
        else if (t.closest("[data-dec]")) K.cart.setQty(key, it.qty - 1);
        else if (t.closest("[data-del]")) K.cart.remove(key);
        return;
      }
      const act = t.closest("[data-act]");
      if (!act) return;
      if (act.getAttribute("data-act") === "promo-off") { K.promo.clear(); renderPromo(); }
      if (act.getAttribute("data-act") === "checkout") { drawer.close(); K.openCheckout(); }
    });
    drawer.el.addEventListener("submit", (e) => {
      e.preventDefault();
      const r = K.promo.apply(drawer.el.querySelector("#promoInput").value);
      renderPromo(r.msg, r.ok);
      if (r.ok) K.toast(r.msg);
    });
  };

  K.cart.onChange(() => {
    if (drawer && drawer.isOpen()) refresh();
  });
})();
