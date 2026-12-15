/* Compartido por todas las páginas. Edita aquí los datos del negocio */
const CONFIG = { brand: "Brünzo", site: "https://brunzoparfums.com", whatsapp: "51997835443", freeFrom: 150, comboCount: 3 };
const CATS = [
  { id: "arabes", name: "Árabes", desc: "Oud, ámbar y especias", h: 38 },
  { id: "disenador", name: "Diseñador", desc: "Clásicos de uso diario", h: 200 },
  { id: "nicho", name: "Nicho", desc: "Casas pequeñas, perfiles únicos", h: 350 },
  { id: "exclusivos", name: "Exclusivos", desc: "Ediciones de lujo y casas de culto", h: 45 },
  { id: "damas", name: "Damas", desc: "Florales, dulces y frescos", h: 320 }
];

const $ = (s) => document.querySelector(s);
const money = (n) => "S/ " + n.toFixed(2);
const catName = (id) => (CATS.find((c) => c.id === id) || {}).name || "";
const catsOf = (p) => p.cats || [p.cat];
const inCat = (p, id) => catsOf(p).includes(id);
const catLabel = (p) => catsOf(p).map(catName).join(" · ");

/* Existencias. qty es interno (data.js) y el cliente no lo ve:
   decant en existencia con qty 1 o más; frasco completo con qty 2 o más (la última unidad se usa para decants) */
const qtyOf = (p) => (p.qty === undefined ? 99 : p.qty);
const decantInStock = (p) => qtyOf(p) >= 1;
const bottleInStock = (f) => { const p = PRODUCTS.find((x) => x.name === f.name); return (p ? qtyOf(p) : qtyOf(f)) >= 2; };
const waUrl = (msg) => "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(msg);
const stockTag = (inStock) => `<span class="stock ${inStock ? "in" : "out"}">${inStock ? "En existencia" : "Agotado"}</span>`;

/* El carrito se guarda en el navegador y se comparte entre páginas */
let cart = [];
try { cart = JSON.parse(localStorage.getItem("brunzo-cart") || "[]"); if (!Array.isArray(cart)) cart = []; } catch (e) { cart = []; }

function bottle(h) {
  const id = "g" + Math.random().toString(36).slice(2, 7);
  return `<svg viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 62%)"/><stop offset="1" stop-color="hsl(${h} 75% 38%)"/></linearGradient></defs>
    <rect x="40" y="6" width="20" height="14" rx="3" fill="#2a2f2d"/>
    <rect x="44" y="20" width="12" height="10" fill="#8b928f"/>
    <rect x="14" y="30" width="72" height="124" rx="14" fill="rgba(255,255,255,.35)" stroke="hsl(${h} 25% 45%)" stroke-width="2"/>
    <rect x="20" y="62" width="60" height="86" rx="9" fill="url(#${id})"/>
    <rect x="28" y="40" width="8" height="100" rx="4" fill="#fff" opacity=".35"/>
  </svg>`;
}

function save() { try { localStorage.setItem("brunzo-cart", JSON.stringify(cart)); } catch (e) {} }
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 1800);
}

function addItem(item) {
  const found = cart.find((l) => l.key === item.key);
  if (found) found.qty += 1; else cart.push({ ...item, qty: 1 });
  save(); renderCart();
}

function renderCart() {
  const n = cart.reduce((s, l) => s + l.qty, 0);
  const sub = cart.reduce((s, l) => s + l.qty * l.price, 0);
  $("#count").textContent = n;
  $("#subtotal").textContent = money(sub);
  $("#lines").innerHTML = cart.length ? cart.map((l, i) => `
    <div class="line">
      <b>${l.name}</b><span class="price">${money(l.price * l.qty)}</span>
      <small>${l.detail}</small>
      <span class="qty"><button data-dec="${i}" aria-label="Quitar uno">−</button><span>${l.qty}</span><button data-inc="${i}" aria-label="Agregar uno">+</button></span>
      <button class="rm" data-rm="${i}">Quitar</button>
    </div>`).join("") : `<p class="empty">Tu carrito está vacío.<br>Agrega un decant para empezar.</p>`;
  const left = CONFIG.freeFrom - sub;
  $("#shipTxt").textContent = sub === 0 ? `Envío gratis desde ${money(CONFIG.freeFrom)}` : left > 0 ? `Te faltan ${money(left)} para el envío gratis` : "Tu pedido tiene envío gratis";
  $("#meter").style.width = Math.min(100, (sub / CONFIG.freeFrom) * 100) + "%";
  const lines = cart.map((l) => `• ${l.qty} × ${l.name} (${l.detail}) – ${money(l.price * l.qty)}`);
  const msg = `Hola, quiero hacer este pedido en ${CONFIG.brand}:\n${lines.join("\n")}\nSubtotal: ${money(sub)}`;
  const wa = $("#wa");
  wa.href = cart.length ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}` : "#";
  wa.style.opacity = cart.length ? 1 : .5;
  wa.style.pointerEvents = cart.length ? "auto" : "none";
}

function openCart(open) { $("#drawer").hidden = !open; $("#scrim").hidden = !open; }

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.inc !== undefined) { cart[+t.dataset.inc].qty++; save(); renderCart(); return; }
  if (t.dataset.dec !== undefined) { const l = cart[+t.dataset.dec]; l.qty--; if (l.qty <= 0) cart.splice(+t.dataset.dec, 1); save(); renderCart(); return; }
  if (t.dataset.rm !== undefined) { cart.splice(+t.dataset.rm, 1); save(); renderCart(); return; }
  if (t.id === "openCart") openCart(true);
  if (t.id === "closeCart") openCart(false);
});
$("#scrim").addEventListener("click", () => openCart(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") openCart(false); });

/* Imágenes: cada perfume va en la subcarpeta de su familia dentro de img/, y lo demás de la página en img/comun/.
   Si cambias el nombre de una carpeta, cámbialo aquí. Si falta un archivo se muestra el dibujo de respaldo */
const DIRS = { arabes: ["arabe"], disenador: ["disenador"], nicho: ["nicho"], exclusivos: ["exclusivo"], comun: ["comun"] };
const imgKeyOf = (p) => (DIRS[p.cat] ? p.cat : "");
const imgPath = (d, n, ext) => "img/" + (d ? d + "/" : "") + n + "." + ext;
const imgFirst = (key, n, ext) => imgPath((DIRS[key] || [""])[0], n, ext);
/* Rutas que se prueban: su carpeta con cada extensión (jpg, png, webp, jpeg) */
function imgCandidates(key, n, xs) {
  const out = [];
  (DIRS[key] || [""]).forEach((d) => xs.forEach((x) => out.push(imgPath(d, n, x))));
  return out;
}
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const PRODUCT_EXT = "jpg,png,webp,jpeg";
const FALLBACK = {
  logo: () => `<span class="logo-txt">${escHtml(CONFIG.brand)}<span>.</span></span>`,
  hero: () => bottle(28) + bottle(200) + bottle(330),
  promo: () => bottle(345) + bottle(260)
};
function productImg(p) {
  const n = slug(p.name), d = imgKeyOf(p);
  return `<img src="${imgFirst(d, n, "jpg")}" alt="${escHtml(p.name)}" data-n="${n}" data-d="${d}" data-x="${PRODUCT_EXT}" data-i="0" data-fb="bottle" data-h="${p.h}" loading="lazy">`;
}
function thumbImg(p) {
  const n = slug(p.name), d = imgKeyOf(p);
  return `<img class="th" src="${imgFirst(d, n, "jpg")}" alt="" data-n="${n}" data-d="${d}" data-x="${PRODUCT_EXT}" data-i="0" data-fb="thumb" data-h="${p.h}" loading="lazy">`;
}
function imgNext(el) {
  const list = imgCandidates(el.dataset.d || "", el.dataset.n, el.dataset.x.split(",")); const i = +el.dataset.i + 1;
  if (i < list.length) { el.dataset.i = i; el.src = list[i]; return; }
  const k = el.dataset.fb;
  el.outerHTML = k === "bottle" ? bottle(+el.dataset.h) : k === "thumb" ? `<i style="--h:${el.dataset.h}"></i>` : (FALLBACK[k] ? FALLBACK[k]() : "");
}
document.addEventListener("error", (e) => { if (e.target.tagName === "IMG" && e.target.dataset.n) imgNext(e.target); }, true);
document.querySelectorAll("img[data-n]").forEach((im) => { if (im.complete && im.naturalWidth === 0) imgNext(im); });

/* Buscador: decants y frascos, por nombre, notas o familia */
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/* Una fila por perfume, con enlace a su página de decant y a la de frasco completo */
function searchItems() {
  const byName = new Map();
  PRODUCTS.forEach((p) => byName.set(p.name, { dec: p, full: null }));
  FULL.forEach((p) => { const e = byName.get(p.name); if (e) e.full = p; else byName.set(p.name, { dec: null, full: p }); });
  return [...byName.values()].map(({ dec, full }) => {
    const base = dec || full;
    const extra = [].concat(...["top", "heart", "base", "flat"].map((k) => base[k] || (dec && dec[k]) || (full && full[k]) || []));
    return {
      name: base.name, cat: base.cat, label: catLabel(base), h: base.h, thumb: thumbImg(base),
      decUrl: dec ? "perfume.html?id=d-" + dec.id : null,
      fullUrl: full ? "perfume.html?id=f-" + full.id : null,
      decLabel: dec ? (decantInStock(dec) ? "Decant · desde " + money(dec.p3) : "Decant · Agotado") : null,
      fullLabel: full ? (bottleInStock(full) ? "Frasco · " + money(full.price) : "Frasco · Agotado") : null,
      decOff: dec ? !decantInStock(dec) : false, fullOff: full ? !bottleInStock(full) : false,
      hay: [base.name, base.notes, catLabel(base), dec ? "decant" : "", full ? "frasco" : "", extra.join(" ")].join(" ")
    };
  });
}
function runSearch(q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  return searchItems().filter((it) => {
    const hay = norm(it.hay);
    return words.every((w) => hay.includes(w));
  });
}
function renderResults() {
  const box = $("#results"); const q = $("#q").value;
  const list = runSearch(q);
  if (list === null) { box.hidden = true; box.innerHTML = ""; return; }
  box.hidden = false;
  box.innerHTML = list.length ? list.slice(0, 8).map((it) => `
    <div class="res-item" style="--h:${it.h}">
      <a class="res" href="${it.decUrl || it.fullUrl}">${it.thumb}<span><strong>${it.name}</strong><small>${it.label}</small></span></a>
      <div class="res-links">
        ${it.decUrl ? `<a class="pill${it.decOff ? " off" : ""}" href="${it.decUrl}">${it.decLabel}</a>` : ""}
        ${it.fullUrl ? `<a class="pill${it.fullOff ? " off" : ""}" href="${it.fullUrl}">${it.fullLabel}</a>` : ""}
      </div>
    </div>`).join("") + (list.length > 8 ? `<p class="res-more">Hay ${list.length - 8} resultados más. Afina tu búsqueda.</p>` : "")
    : `<p class="res-none">No encontramos "${q.replace(/</g, "&lt;")}". Prueba con otra nota, como vainilla u oud, o con una familia.</p>`;
}
function closeResults() { $("#results").hidden = true; }
function showHit(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("hit");
  setTimeout(() => el.classList.remove("hit"), 2600);
}
$("#q").addEventListener("input", renderResults);
$("#q").addEventListener("focus", renderResults);
$("#q").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { const first = $("#results a.res"); if (first) first.click(); }
});
document.addEventListener("click", (e) => {
  const r = e.target.closest("a.res, a.pill");
  if (r) {
    $("#q").value = ""; closeResults();
    return;
  }
  if (!e.target.closest(".search") && !e.target.closest("#results")) closeResults();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeResults(); });

$("#freeFrom").textContent = CONFIG.freeFrom;
$("#waShow").innerHTML = `<a href="${waUrl("Hola, quiero hacer una consulta")}" target="_blank" rel="noopener">${CONFIG.whatsapp.replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, "+$1 $2 $3 $4")}</a>`;
renderCart();

/* SEO: dirección canónica de cada página (siempre con el dominio principal, CONFIG.site). Evita duplicados como /index.html y /, www y sin www, o direcciones con parámetros extra */
(function () {
  if (location.protocol === "file:") return;
  let url = CONFIG.site + location.pathname.replace(/index\.html$/, "");
  if (/\/perfume(\.html)?$/.test(location.pathname)) {
    const id = new URLSearchParams(location.search).get("id");
    if (id) url += "?id=" + encodeURIComponent(id);
  }
  let l = document.querySelector("link[rel=canonical]");
  if (!l) { l = document.createElement("link"); l.rel = "canonical"; document.head.appendChild(l); }
  l.href = url;
})();
