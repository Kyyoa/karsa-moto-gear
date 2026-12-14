(function () {
  "use strict";

  var PRODUCTS = window.KARSA_PRODUCTS;
  var PAYMENTS = window.KARSA_PAYMENTS;
  var LOOKBOOK = window.KARSA_LOOKBOOK || [];
  var CATEGORIES = ["Semua", "Helm", "Apparel", "Aksesoris", "Keamanan"];

  var state = { category: "Semua", query: "", sort: "popular" };

  var $ = function (id) { return document.getElementById(id); };
  var rupiah = function (n) { return "Rp " + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var K = window.Karsa;
  function addToCart(id) { K.cart.add(id, null, 1); }

  /* ---------- Lookbook ---------- */
  function renderLookbook() {
    var box = $("lookbookGrid");
    if (!box || !LOOKBOOK.length) return;
    box.innerHTML = LOOKBOOK.map(function (it) {
      return (
        '<button type="button" class="look-card" data-look-cat="' + esc(it.category) + '">' +
          '<div class="look-img"><img src="' + esc(it.img) + '" alt="' + esc(it.title) + '" width="960" height="600" loading="lazy" decoding="async"></div>' +
          '<div class="look-copy">' +
            '<span class="look-tag">' + esc(it.tag) + "</span>" +
            "<h3>" + esc(it.title) + "</h3>" +
            "<p>" + esc(it.desc) + "</p>" +
            '<span class="look-cta">Lihat paket ' + esc(it.category) + ' <span aria-hidden="true">-></span></span>' +
          "</div>" +
        "</button>"
      );
    }).join("");
  }

  /* ---------- Katalog ---------- */
  function visibleProducts() {
    var q = state.query.trim().toLowerCase();
    var list = PRODUCTS.filter(function (p) {
      var okCat = state.category === "Semua" || p.category === state.category;
      var okQ = !q || (p.name + " " + p.category + " " + p.desc).toLowerCase().indexOf(q) !== -1;
      return okCat && okQ;
    });
    list.sort(function (a, b) {
      if (state.sort === "cheap") return a.price - b.price;
      if (state.sort === "expensive") return b.price - a.price;
      return b.sold - a.sold;
    });
    return list;
  }

  function renderGrid() {
    var list = visibleProducts();
    var grid = $("productGrid");
    grid.innerHTML = list.map(function (p, i) {
      var low = p.stock <= 0 ? '<span class="tag low">Habis</span>' : p.stock <= 20 ? '<span class="tag low">Sisa ' + p.stock + "</span>" : "";
      return (
        '<article class="card" tabindex="0" data-id="' + p.id + '">' +
          '<div class="card-art"><span class="tag">' + esc(p.category) + "</span>" + low + K.media(p, { eager: i < 8 }) + "</div>" +
          '<div class="card-body">' +
            '<h3 class="card-title">' + esc(p.name) + "</h3>" +
            '<div class="meta"><span class="stars">★ ' + p.rating.toString().replace(".", ",") + "</span><span>·</span><span>" + p.sold.toLocaleString("id-ID") + " terjual</span></div>" +
            '<div class="price">' + rupiah(p.price) + "</div>" +
            '<div class="card-actions">' +
              '<button class="btn btn-add" type="button" data-add="' + p.id + '"' + (p.stock <= 0 ? ' disabled' : '') + '>' + (p.stock <= 0 ? 'Stok habis' : '+ Keranjang') + '</button>' +
            "</div>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    $("emptyState").hidden = list.length > 0;
    grid.hidden = list.length === 0;
    var info = list.length + " produk";
    if (state.category !== "Semua") info += " di kategori " + state.category;
    if (state.query.trim()) info += ' untuk "' + state.query.trim() + '"';
    $("resultInfo").textContent = info;
  }

  function renderFilters() {
    var html = CATEGORIES.map(function (c) {
      return '<button type="button" class="chip' + (c === state.category ? " active" : "") + '" data-cat="' + c + '">' + c + "</button>";
    }).join("");
    $("filters").innerHTML = html;
    $("quickCats").innerHTML = CATEGORIES.map(function (c) {
      return '<button type="button"' + (c === state.category ? ' class="active"' : "") + ' data-cat="' + c + '">' + c + "</button>";
    }).join("");
  }

  function setCategory(cat, scroll) {
    state.category = cat;
    renderFilters();
    renderGrid();
    if (scroll) $("katalog").scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- Badge payment ---------- */
  function renderPayments() {
    var gw = PAYMENTS.filter(function (p) { return p.group === "Gateway"; });
    var channels = PAYMENTS.filter(function (p) { return p.group !== "Gateway"; });
    if ($("payGateway") && gw.length) {
      $("payGateway").innerHTML =
        '<span class="pg-label">Diproses otomatis 24 jam lewat</span>' +
        K.payTile(gw[0]) +
        '<span class="pg-meta">Verifikasi real-time &amp; struk instan</span>';
    }
    $("payGrid").innerHTML = channels.map(function (p) { return K.payTile(p); }).join("");
  }

  /* ---------- Panduan ukuran ---------- */
  K.openSizeGuide = function () {
    var m = K.openModal("size-modal", "", { label: "Panduan ukuran helm, jaket, dan sepatu" });
    m.el.innerHTML =
      '<button class="x" type="button" data-close aria-label="Tutup">' + K.icons.x + '</button>' +
      '<div class="sg-wrap">' +
        '<h2>Panduan Ukuran Berkendara</h2>' +
        '<p class="sg-sub">Ukur lingkar kepala 2 cm di atas alis untuk helm dan lebar dada untuk jaket agar pas saat dipakai touring.</p>' +
        '<div class="sg-grid">' +
          '<section class="sg-box"><h3>Helm Full-Face & Half-Face</h3><table class="tbl small"><thead><tr><th>Size</th><th>Lingkar Kepala</th><th>Keterangan</th></tr></thead><tbody>' +
            '<tr><td><strong>M</strong></td><td>57 - 58 cm</td><td>Pas untuk wajah tirus/sedang</td></tr>' +
            '<tr><td><strong>L</strong></td><td>59 - 60 cm</td><td>Ukuran paling umum harian</td></tr>' +
            '<tr><td><strong>XL</strong></td><td>61 - 62 cm</td><td>Ruang pipi dan dagu lega</td></tr>' +
          '</tbody></table></section>' +
          '<section class="sg-box"><h3>Jaket Touring & Jas Hujan</h3><table class="tbl small"><thead><tr><th>Size</th><th>Berat Badan</th><th>Lingkar Dada</th></tr></thead><tbody>' +
            '<tr><td><strong>M</strong></td><td>55 - 65 kg</td><td>100 - 104 cm</td></tr>' +
            '<tr><td><strong>L</strong></td><td>66 - 76 kg</td><td>106 - 110 cm</td></tr>' +
            '<tr><td><strong>XL</strong></td><td>77 - 88 kg</td><td>112 - 118 cm</td></tr>' +
            '<tr><td><strong>XXL</strong></td><td>89 - 102 kg</td><td>120 - 126 cm</td></tr>' +
          '</tbody></table></section>' +
        '</div>' +
        '<div class="sg-foot"><span>Tukar ukuran gratis maksimal 7 hari selama tag produk masih utuh.</span><button type="button" class="btn btn-primary sm" data-close>Tutup Panduan</button></div>' +
      '</div>';
    m.el.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) m.close(); });
  };

  /* ---------- Event ---------- */
  function bind() {
    $("searchInput").addEventListener("input", function (e) {
      state.query = e.target.value;
      renderGrid();
    });
    $("sortSelect").addEventListener("change", function (e) {
      state.sort = e.target.value;
      renderGrid();
    });
    $("resetBtn").addEventListener("click", function () {
      state.query = ""; state.category = "Semua";
      $("searchInput").value = "";
      renderFilters(); renderGrid();
    });
    $("filters").addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]");
      if (b) setCategory(b.getAttribute("data-cat"), false);
    });
    $("quickCats").addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]");
      if (b) setCategory(b.getAttribute("data-cat"), true);
    });
    var lookBox = $("lookbookGrid");
    if (lookBox) {
      lookBox.addEventListener("click", function (e) {
        var c = e.target.closest("[data-look-cat]");
        if (c) setCategory(c.getAttribute("data-look-cat"), true);
      });
    }
    $("productGrid").addEventListener("click", function (e) {
      var add = e.target.closest("[data-add]");
      if (add) { e.stopPropagation(); addToCart(parseInt(add.getAttribute("data-add"), 10)); return; }
      var card = e.target.closest(".card");
      if (card) K.openProduct(parseInt(card.getAttribute("data-id"), 10));
    });
    $("productGrid").addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var card = e.target.closest(".card");
      if (card && e.target === card) { e.preventDefault(); K.openProduct(parseInt(card.getAttribute("data-id"), 10)); }
    });
    $("cartBtn").addEventListener("click", function () { K.openCart(); });
    $("adminBtn").addEventListener("click", function () { K.toggleAdmin(); });
    var trackBtn = $("trackBtn");
    if (trackBtn) trackBtn.addEventListener("click", function () { K.openTracking(); });
    var footerTrack = $("footerTrackBtn");
    if (footerTrack) footerTrack.addEventListener("click", function (e) { e.preventDefault(); K.openTracking(); });
    var sizeBtn = $("sizeBtn");
    if (sizeBtn) sizeBtn.addEventListener("click", function () { K.openSizeGuide(); });
  }

  K.renderGrid = renderGrid;
  renderLookbook();
  renderFilters();
  renderGrid();
  renderPayments();
  bind();
})();
