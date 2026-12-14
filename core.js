/* Inti aplikasi: utilitas, media produk, stok, keranjang, promo, pesanan, modal, dan logo pembayaran.
   Semua state demo tersimpan lokal di browser lewat localStorage. */
(function () {
  "use strict";
  const K = (window.Karsa = window.Karsa || {});
  const $ = (id) => document.getElementById(id);
  K.$ = $;
  K.FREE_SHIP = 1500000;

  K.rupiah = (n) => "Rp " + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  K.esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  K.load = (key, fallback) => {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  };
  K.save = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* abaikan */ } };
  K.varText = (v) => Object.keys(v || {}).map((k) => v[k]).join(", ");
  K.fmtDate = (t) =>
    new Date(t).toLocaleString("id-ID", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  K.icons = {
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    ruler: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 6H3v12h18V6z"/><path d="M7 6v4M11 6v3M15 6v4M19 6v3"/></svg>'
  };

  /* ---------- Toast ---------- */
  let toastTimer;
  K.toast = (msg) => {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  };

  /* ---------- Produk, foto studio, dan stok ---------- */
  K.PRODUCTS = window.KARSA_PRODUCTS || [];
  K.byId = (id) => K.PRODUCTS.find((p) => p.id === id);
  K.media = (p, opts) => {
    opts = opts || {};
    if (!p || !p.img) return "";
    const loading = opts.eager ? "eager" : "lazy";
    const cls = opts.cls ? ' class="' + K.esc(opts.cls) + '"' : "";
    return '<img' + cls + ' src="' + K.esc(p.img) + '" alt="' + K.esc(p.name + " - " + p.category) + '" width="640" height="480" loading="' + loading + '" decoding="sync">';
  };

  const STOCK_KEY = "karsa_stock_v1";
  let stockMap = K.load(STOCK_KEY, {});
  K.PRODUCTS.forEach((p) => {
    p.baseStock = p.stock;
    if (stockMap[p.id] != null) p.stock = stockMap[p.id];
  });
  K.setStock = (id, n) => {
    const p = K.byId(id);
    if (!p) return;
    p.stock = Math.max(0, n);
    stockMap[id] = p.stock;
    K.save(STOCK_KEY, stockMap);
  };
  K.resetStock = () => {
    stockMap = {};
    K.save(STOCK_KEY, stockMap);
    K.PRODUCTS.forEach((p) => { p.stock = p.baseStock; });
  };

  /* ---------- Badge payment resmi ---------- */
  K.PAYMENTS = window.KARSA_PAYMENTS || [];
  K.payBrand = (name) => K.PAYMENTS.find((p) => p.name === name);
  K.payTile = (p, cls) => {
    const logo = p.logo
      ? `<img src="${K.esc(p.logo)}" alt="Logo pembayaran ${K.esc(p.name)}" width="96" height="30" loading="lazy" decoding="async">`
      : `<span class="pb">${K.esc(p.name)}</span>`;
    return `<div class="pay-tile ${cls || ""}" title="${K.esc(p.name)}">${logo}</div>`;
  };

  /* ---------- Keranjang ---------- */
  const CART_KEY = "karsa_cart_v2";
  const PROMO_KEY = "karsa_promo_v1";
  let items = K.load(CART_KEY, []).filter((it) => K.byId(it.id));
  const listeners = [];

  function badge(bump) {
    const el = $("cartBadge");
    if (!el) return;
    el.textContent = items.reduce((s, it) => s + it.qty, 0);
    if (bump) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  }
  function emit(bump) {
    K.save(CART_KEY, items);
    badge(bump);
    listeners.forEach((fn) => fn());
  }
  const defaults = (p) => {
    const v = {};
    Object.keys(p.variants || {}).forEach((k) => { v[k] = p.variants[k][0]; });
    return v;
  };
  const keyOf = (id, v) => id + "|" + Object.keys(v).sort().map((k) => k + "=" + v[k]).join("&");
  const inCart = (id, exceptKey) =>
    items.reduce((s, it) => s + (it.id === id && it.key !== exceptKey ? it.qty : 0), 0);

  K.cart = {
    get: () => items,
    onChange: (fn) => listeners.push(fn),
    emit,
    count: () => items.reduce((s, it) => s + it.qty, 0),
    subtotal: () => items.reduce((s, it) => s + (K.byId(it.id) ? K.byId(it.id).price : 0) * it.qty, 0),
    add(id, variants, qty) {
      const p = K.byId(id);
      if (!p) return 0;
      const v = variants || defaults(p);
      const key = keyOf(id, v);
      const room = p.stock - inCart(id, null);
      if (room <= 0) { K.toast("Stok " + p.name + " tidak mencukupi."); return 0; }
      const n = Math.min(qty || 1, room);
      const found = items.find((it) => it.key === key);
      if (found) found.qty += n; else items.push({ key, id, variants: v, qty: n });
      emit(true);
      return n;
    },
    setQty(key, q) {
      const it = items.find((x) => x.key === key);
      if (!it) return;
      const p = K.byId(it.id);
      const max = p.stock - inCart(it.id, key);
      if (q > max) { K.toast("Stok tersisa " + p.stock + " unit."); q = max; }
      if (q <= 0) items = items.filter((x) => x.key !== key); else it.qty = q;
      emit(false);
    },
    remove(key) { items = items.filter((x) => x.key !== key); emit(false); },
    clear() { items = []; emit(false); }
  };

  /* ---------- Kode promo ---------- */
  const CODES = { KARSA10: { pct: 10, label: "Diskon 10%" } };
  K.promo = {
    code: () => K.load(PROMO_KEY, null),
    label: (c) => (CODES[c] ? CODES[c].label : ""),
    calc: (code, sub) => (CODES[code] ? Math.round((sub * CODES[code].pct) / 100) : 0),
    discount(sub) { const c = K.promo.code(); return c ? K.promo.calc(c, sub) : 0; },
    apply(raw) {
      const c = String(raw || "").trim().toUpperCase();
      if (!c) return { ok: false, msg: "Masukkan kode promo terlebih dahulu." };
      if (!CODES[c]) return { ok: false, msg: "Kode promo tidak ditemukan atau sudah tidak berlaku." };
      K.save(PROMO_KEY, c);
      emit(false);
      return { ok: true, msg: "Kode " + c + " dipakai. " + CODES[c].label + " sudah masuk ke total." };
    },
    clear() { try { localStorage.removeItem(PROMO_KEY); } catch (e) { /* abaikan */ } emit(false); }
  };

  /* ---------- Pesanan ---------- */
  const ORD_KEY = "karsa_orders_v1";
  K.orders = {
    all: () => K.load(ORD_KEY, []),
    saveAll: (l) => K.save(ORD_KEY, l),
    add(o) { const l = K.orders.all(); l.unshift(o); K.orders.saveAll(l); },
    get: (no) => K.orders.all().find((o) => o.no === no),
    getByAny(q) {
      const s = String(q || "").trim().toUpperCase();
      if (!s) return null;
      return K.orders.all().find((o) => o.no.toUpperCase() === s || (o.resi && o.resi.toUpperCase() === s));
    },
    update(no, patch) {
      const l = K.orders.all();
      l.forEach((o) => { if (o.no === no) Object.assign(o, patch); });
      K.orders.saveAll(l);
      return K.orders.get(no);
    },
    reset() {
      K.save(ORD_KEY, []);
      K.save("karsa_seeded", false);
      try { localStorage.removeItem("karsa_last_order"); } catch (e) { /* abaikan */ }
    }
  };

  /* ---------- Modal dan drawer ---------- */
  let stack = [];
  K.openModal = (cls, html, opts) => {
    opts = opts || {};
    const root = document.createElement("div");
    root.className = "overlay" + (opts.side ? " side" : "");
    const el = document.createElement("div");
    el.className = "dialog " + (cls || "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    if (opts.label) el.setAttribute("aria-label", opts.label);
    el.tabIndex = -1;
    el.innerHTML = html || "";
    root.appendChild(el);
    document.body.appendChild(root);
    document.body.classList.add("no-scroll");
    let closed = false;
    const api = {
      el, root, onClose: null,
      isOpen: () => !closed,
      close() {
        if (closed) return;
        closed = true;
        stack = stack.filter((x) => x !== api);
        root.classList.remove("open");
        if (!stack.length) document.body.classList.remove("no-scroll");
        setTimeout(() => { if (root.parentNode) root.parentNode.removeChild(root); }, 280);
        if (api.onClose) api.onClose();
      }
    };
    root.addEventListener("mousedown", (e) => { if (e.target === root) api.close(); });
    stack.push(api);
    requestAnimationFrame(() => { root.classList.add("open"); el.focus({ preventScroll: true }); });
    return api;
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stack.length) stack[stack.length - 1].close();
  });

  badge(false);
})();
