/* Demo Panel Admin: KPI, grafik omzet 7 hari, status pesanan, daftar pesanan, stok. Murni frontend. */
(function () {
  "use strict";
  const K = window.Karsa, esc = K.esc, rp = K.rupiah;
  const PAID = ["Dibayar", "Diproses", "Dikirim", "Selesai"];
  const FLOW = ["Dibayar", "Diproses", "Dikirim", "Selesai"];
  const NEXT = { Dibayar: "Proses pesanan", Diproses: "Tandai dikirim", Dikirim: "Tandai selesai" };
  const STATUSES = ["Menunggu Pembayaran", "Dibayar", "Diproses", "Dikirim", "Selesai", "Kedaluwarsa"];
  const SCLS = { "Menunggu Pembayaran": "wait", Dibayar: "paid", Diproses: "proc", Dikirim: "ship", Selesai: "done", Kedaluwarsa: "exp" };
  const badge = (s) => `<span class="st st-${SCLS[s]}"><i></i>${esc(s)}</span>`;

  const view = document.createElement("section");
  view.id = "adminView";
  view.className = "admin";
  view.hidden = true;
  document.querySelector("main").insertAdjacentElement("beforebegin", view);

  const state = { q: "", status: "Semua", table: false };

  /* ---------- Hitung ringkasan ---------- */
  function stats() {
    const all = K.orders.all();
    const paid = all.filter((o) => PAID.includes(o.status));
    const omzet = paid.reduce((s, o) => s + o.total, 0);
    return {
      all, paid, omzet,
      pending: all.filter((o) => o.status === "Menunggu Pembayaran").length,
      units: paid.reduce((s, o) => s + o.lines.reduce((a, l) => a + l.qty, 0), 0),
      aov: paid.length ? omzet / paid.length : 0
    };
  }
  function chartData(paid) {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const s = d.getTime(), e = s + 86400000;
      const list = paid.filter((o) => { const t = o.paidAt || o.createdAt; return t >= s && t < e; });
      days.push({
        label: d.toLocaleDateString("id-ID", { weekday: "short" }),
        full: d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" }),
        value: list.reduce((a, o) => a + o.total, 0), count: list.length
      });
    }
    return days;
  }
  const short = (v) => (v === 0 ? "0" : v >= 1e6 ? (v / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt" : Math.round(v / 1e3) + " rb");
  function niceStep(x) {
    const p = Math.pow(10, Math.floor(Math.log10(x)));
    const n = x / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }

  function chartSVG(days) {
    const W = 640, H = 260, L = 48, R = 10, T = 26, B = 30;
    const max = Math.max(...days.map((d) => d.value), 1);
    const step = niceStep(max / 4), top = Math.ceil(max / step) * step;
    const ih = H - T - B, iw = W - L - R, gap = iw / days.length, bw = 34;
    let grid = "";
    for (let v = 0; v <= top + 1; v += step) {
      const y = T + ih - (v / top) * ih;
      grid += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text class="ax" x="${L - 8}" y="${y + 4}" text-anchor="end">${short(v)}</text>`;
    }
    const best = days.reduce((bi, d, i) => (d.value > days[bi].value ? i : bi), 0);
    let bars = "", hits = "", labels = "";
    days.forEach((d, i) => {
      const x = L + gap * i + (gap - bw) / 2;
      const h = (d.value / top) * ih, y = T + ih - h, r = Math.min(4, h);
      if (d.value > 0) bars += `<path class="bar" d="M${x} ${T + ih}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${T + ih}Z"/>`;
      if (i === best && d.value > 0) labels += `<text class="vl" x="${x + bw / 2}" y="${y - 7}" text-anchor="middle">${short(d.value)}</text>`;
      labels += `<text class="ax" x="${x + bw / 2}" y="${H - 9}" text-anchor="middle">${esc(d.label)}</text>`;
      hits += `<rect class="hit" tabindex="0" data-i="${i}" x="${L + gap * i}" y="${T}" width="${gap}" height="${ih + B}" aria-label="${esc(d.full)}: ${rp(d.value)}, ${d.count} pesanan"/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik omzet 7 hari terakhir">${grid}${bars}${labels}${hits}</svg>`;
  }

  /* ---------- Render halaman ---------- */
  function build() {
    view.innerHTML = `
      <div class="container">
        <div class="ad-head">
          <div>
            <h1>Dashboard toko <span class="demo-chip">Mode demo</span></h1>
            <p>Data tersimpan di browser ini. Pesanan baru dari toko langsung muncul di sini.</p>
          </div>
          <div class="ad-actions">
            <button class="btn btn-ghost" type="button" data-act="back">Kembali ke toko</button>
            <button class="btn btn-outline" type="button" data-act="reset">Reset data demo</button>
          </div>
        </div>
        <div class="kpis" id="adKpis"></div>
        <div class="ad-grid">
          <section class="ad-card">
            <div class="ad-card-head"><h2>Omzet 7 hari terakhir</h2><button class="link-btn" type="button" data-act="toggle-table" id="tblBtn">Lihat sebagai tabel</button></div>
            <div class="chart-wrap" id="adChart"></div>
          </section>
          <section class="ad-card">
            <div class="ad-card-head"><h2>Status pesanan</h2></div>
            <div id="adStatus"></div>
          </section>
        </div>
        <section class="ad-card">
          <div class="ad-card-head wrap">
            <h2>Daftar pesanan <span class="count" id="adCount"></span></h2>
            <div class="ad-tools">
              <input id="adSearch" type="search" placeholder="Cari nomor, nama, atau kota" aria-label="Cari pesanan">
              <select id="adFilter" aria-label="Filter status"><option>Semua</option>${STATUSES.map((s) => `<option>${s}</option>`).join("")}</select>
            </div>
          </div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>Pesanan</th><th>Pelanggan</th><th>Metode</th><th class="r">Total</th><th>Status</th><th class="r">Aksi</th></tr></thead>
            <tbody id="adRows"></tbody>
          </table></div>
        </section>
        <section class="ad-card">
          <div class="ad-card-head"><h2>Stok produk</h2></div>
          <div id="adStock"></div>
        </section>
      </div>`;
    view.querySelector("#adSearch").addEventListener("input", (e) => { state.q = e.target.value; renderRows(); });
    view.querySelector("#adFilter").addEventListener("change", (e) => { state.status = e.target.value; renderRows(); });
    bindChart();
  }

  function renderKpis(s) {
    const items = [
      ["Total omzet", rp(s.omzet), "Dari " + s.paid.length + " pesanan yang sudah dibayar"],
      ["Total pesanan", String(s.all.length), s.pending + " menunggu pembayaran"],
      ["Produk terjual", String(s.units), "Unit dari pesanan dibayar"],
      ["Rata-rata nilai pesanan", rp(s.aov), "Per pesanan yang dibayar"]
    ];
    view.querySelector("#adKpis").innerHTML = items.map((k) => `
      <div class="kpi"><span>${k[0]}</span><strong>${k[1]}</strong><small>${k[2]}</small></div>`).join("");
  }

  function renderChart(s) {
    const days = chartData(s.paid);
    view.__days = days;
    const box = view.querySelector("#adChart");
    if (state.table) {
      box.innerHTML = `<table class="tbl small"><thead><tr><th>Hari</th><th class="r">Pesanan</th><th class="r">Omzet</th></tr></thead><tbody>${days.map((d) => `<tr><td>${esc(d.full)}</td><td class="r">${d.count}</td><td class="r">${rp(d.value)}</td></tr>`).join("")}</tbody></table>`;
    } else {
      box.innerHTML = chartSVG(days) + '<div class="tip" id="adTip" hidden></div>';
    }
    view.querySelector("#tblBtn").textContent = state.table ? "Lihat sebagai grafik" : "Lihat sebagai tabel";
  }
  function bindChart() {
    const box = view.querySelector("#adChart");
    const show = (el) => {
      const tip = view.querySelector("#adTip");
      if (!tip) return;
      const i = parseInt(el.getAttribute("data-i"), 10), d = view.__days[i];
      const W = 640, H = 260, L = 48, R = 10, T = 26, B = 30, gap = (W - L - R) / 7;
      const max = Math.max(...view.__days.map((x) => x.value), 1);
      const step = niceStep(max / 4), top = Math.ceil(max / step) * step;
      const y = T + (H - T - B) - (d.value / top) * (H - T - B);
      tip.hidden = false;
      tip.style.left = ((L + gap * i + gap / 2) / W) * 100 + "%";
      tip.style.top = (y / H) * 100 + "%";
      tip.innerHTML = `<strong>${esc(d.full)}</strong><span>${rp(d.value)}</span><small>${d.count} pesanan dibayar</small>`;
    };
    const hide = () => { const t = view.querySelector("#adTip"); if (t) t.hidden = true; };
    box.addEventListener("mouseover", (e) => { const h = e.target.closest(".hit"); if (h) show(h); });
    box.addEventListener("mouseleave", hide);
    box.addEventListener("focusin", (e) => { const h = e.target.closest(".hit"); if (h) show(h); });
    box.addEventListener("focusout", hide);
  }

  function renderStatus(s) {
    const total = Math.max(1, s.all.length);
    view.querySelector("#adStatus").innerHTML = STATUSES.map((st) => {
      const n = s.all.filter((o) => o.status === st).length;
      return `<div class="sb"><div class="sb-top">${badge(st)}<strong>${n}</strong></div><div class="sb-bar"><i class="bg-${SCLS[st]}" style="width:${(n / total) * 100}%"></i></div></div>`;
    }).join("");
  }

  function renderRows() {
    const q = state.q.trim().toLowerCase();
    const list = K.orders.all().filter((o) =>
      (state.status === "Semua" || o.status === state.status) &&
      (!q || (o.no + " " + o.customer.name + " " + o.customer.city).toLowerCase().includes(q)));
    view.querySelector("#adCount").textContent = "(" + list.length + ")";
    view.querySelector("#adRows").innerHTML = list.length ? list.map((o) => `
      <tr data-no="${esc(o.no)}">
        <td><strong>${esc(o.no)}</strong><small>${K.fmtDate(o.createdAt)}</small></td>
        <td><strong>${esc(o.customer.name)}</strong><small>${esc(o.customer.city)}, ${o.lines.reduce((a, l) => a + l.qty, 0)} item</small></td>
        <td>${o.method ? esc(o.method.type === o.method.name ? o.method.name : o.method.name + " (" + o.method.type + ")") : "-"}</td>
        <td class="r"><strong>${rp(o.total)}</strong></td>
        <td>${badge(o.status)}</td>
        <td class="r"><div class="row-act"><button class="btn btn-ghost sm" type="button" data-detail>Detail</button>${NEXT[o.status] ? `<button class="btn btn-primary sm" type="button" data-next>${NEXT[o.status]}</button>` : ""}</div></td>
      </tr>`).join("") : `<tr><td colspan="6" class="none">Belum ada pesanan yang cocok. Coba ubah pencarian atau filter status.</td></tr>`;
  }

  function renderStock() {
    view.querySelector("#adStock").innerHTML = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Produk</th><th>Kategori</th><th class="r">Harga</th><th>Stok</th><th class="r">Aksi</th></tr></thead><tbody>${
      K.PRODUCTS.map((p) => {
        const cap = Math.max(p.baseStock, p.stock, 1);
        const low = p.stock <= 10;
        return `<tr data-pid="${p.id}"><td><strong>${esc(p.name)}</strong></td><td>${esc(p.category)}</td><td class="r">${rp(p.price)}</td>
          <td><div class="stk"><div class="sb-bar"><i class="${low ? "bg-wait" : "bg-done"}" style="width:${(p.stock / cap) * 100}%"></i></div><span>${p.stock} unit${low ? ", hampir habis" : ""}</span></div></td>
          <td class="r"><button class="btn btn-ghost sm" type="button" data-restock>Tambah 10</button></td></tr>`;
      }).join("")}</tbody></table></div>`;
  }

  function render() {
    if (!view.querySelector("#adKpis")) build();
    const s = stats();
    renderKpis(s); renderChart(s); renderStatus(s); renderRows(); renderStock();
  }

  /* ---------- Detail pesanan ---------- */
  function openDetail(no) {
    const o = K.orders.get(no);
    if (!o) return;
    const idx = FLOW.indexOf(o.status);
    const steps = FLOW.map((s, i) => `<li class="${idx >= i ? "on" : ""}${idx === i ? " now" : ""}"><i></i>${s}</li>`).join("");
    const m = K.openModal("admin-detail", "", { label: "Detail pesanan " + o.no });
    m.el.innerHTML = `
      <button class="x" type="button" data-close aria-label="Tutup">${K.icons.x}</button>
      <div class="ad-detail"><div class="ad-detail-top"><h2>Detail pesanan</h2>${badge(o.status)}</div>
        <ol class="tl">${steps}</ol>
        <div class="receipt-wrap">${K.receiptHTML(o)}</div>
        <div class="ok-actions"><button class="btn btn-primary" type="button" data-print>Cetak struk</button><button class="btn btn-ghost" type="button" data-close>Tutup</button></div>
      </div>`;
    m.el.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) m.close();
      if (e.target.closest("[data-print]")) K.printReceipt(o);
    });
  }

  /* ---------- Event ---------- */
  view.addEventListener("click", (e) => {
    const t = e.target;
    const act = t.closest("[data-act]");
    if (act) {
      const a = act.getAttribute("data-act");
      if (a === "back") K.setAdmin(false);
      if (a === "toggle-table") { state.table = !state.table; renderChart(stats()); }
      if (a === "reset") {
        if (!window.confirm("Reset semua data demo? Pesanan, stok, dan keranjang akan kembali ke kondisi awal.")) return;
        K.orders.reset(); K.resetStock(); K.cart.clear(); K.promo.clear(); K.seedDemo();
        if (K.renderGrid) K.renderGrid();
        render();
        K.toast("Data demo dikembalikan ke kondisi awal.");
      }
      return;
    }
    const tr = t.closest("tr[data-no]");
    if (tr && t.closest("[data-detail]")) { openDetail(tr.getAttribute("data-no")); return; }
    if (tr && t.closest("[data-next]")) {
      const no = tr.getAttribute("data-no"), o = K.orders.get(no);
      const next = FLOW[FLOW.indexOf(o.status) + 1];
      if (next) { K.orders.update(no, { status: next }); render(); K.toast("Pesanan " + no + " kini berstatus " + next + "."); }
      return;
    }
    const pr = t.closest("tr[data-pid]");
    if (pr && t.closest("[data-restock]")) {
      const p = K.byId(parseInt(pr.getAttribute("data-pid"), 10));
      K.setStock(p.id, p.stock + 10);
      if (K.renderGrid) K.renderGrid();
      renderStock();
      K.toast("Stok " + p.name + " ditambah 10 unit.");
    }
  });

  /* ---------- Toggle mode admin ---------- */
  const btn = K.$("adminBtn");
  K.setAdmin = (on) => {
    if (on) { K.seedDemo(); render(); }
    document.body.classList.toggle("admin-mode", on);
    view.hidden = !on;
    if (btn) btn.textContent = on ? "Kembali ke Toko" : "Demo Panel Admin";
    window.scrollTo({ top: 0 });
  };
  K.toggleAdmin = () => K.setAdmin(!document.body.classList.contains("admin-mode"));
})();
