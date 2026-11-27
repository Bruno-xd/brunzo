/* Página de detalle de un perfume: perfume.html?id=d-5 (decant) o ?id=f-105 (frasco). Depende de data.js y common.js */
const PAGE = "detalle";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const rawId = new URLSearchParams(location.search).get("id") || "";
let dec = null, full = null;
if (rawId.startsWith("d-")) dec = PRODUCTS.find((p) => p.id === +rawId.slice(2)) || null;
if (rawId.startsWith("f-")) full = FULL.find((p) => p.id === +rawId.slice(2)) || null;
/* El mismo perfume en decant y en frasco se une por el nombre */
if (dec && !full) full = FULL.find((p) => p.name === dec.name) || null;
if (full && !dec) dec = PRODUCTS.find((p) => p.name === full.name) || null;
const base = dec || full;
const pick = (k) => (dec && dec[k]) || (full && full[k]) || null;
const list = (k) => { const v = pick(k); return Array.isArray(v) ? v.filter(Boolean) : []; };

function chips(arr) { return arr.map((x) => `<li>${esc(x)}</li>`).join(""); }

function render() {
  const main = $("#detail");
  if (!base) {
    main.innerHTML = `<div class="page-head"><h1>No encontramos este perfume</h1><p class="lead">Puede que ya no esté disponible. Mira el <a href="index.html#catalogo">catálogo de decants</a> o los <a href="frascos.html">frascos completos</a>.</p></div>`;
    return;
  }
  document.title = base.name + " · " + CONFIG.brand;
  const cat = CATS.find((c) => c.id === base.cat) || {};
  const crumbs = `<nav class="crumbs" aria-label="Ubicación"><a href="index.html">Inicio</a> › <a href="${dec ? "index.html#catalogo" : "frascos.html"}">${dec ? "Decants" : "Frascos completos"}</a> › <span>${esc(base.name)}</span></nav>`;

  const decBox = dec ? `
    <div class="buy" id="decBox" data-size="5">
      <div class="buy-h"><strong>Decant</strong><span>Prueba el perfume en formato pequeño</span></div>
      <div class="sizes">
        ${[3, 5, 10].map((s) => `<button class="size" data-size="${s}" aria-pressed="${s === 5}">${s} ml<small class="price">${money(dec["p" + s])}</small></button>`).join("")}
      </div>
      <button class="add" id="addDec">Agregar decant</button>
    </div>` : "";
  const fullBox = full ? `
    <div class="buy">
      <div class="buy-h"><strong>Frasco completo</strong><span>Frasco de ${full.ml} ml</span></div>
      <div class="fmeta"><span class="vol">${full.ml} ml</span><span class="fprice">${money(full.price)}</span></div>
      <button class="add" id="addFull">Agregar frasco</button>
    </div>` : "";

  const top = list("top"), heart = list("heart"), bas = list("base"), flat = list("flat");
  const notes = flat.length ? `<section class="d-sec"><h2>Notas</h2><ul class="tags">${chips(flat)}</ul></section>` : (top.length || heart.length || bas.length) ? `
    <section class="d-sec"><h2>Notas</h2>
      <div class="pyr">
        ${top.length ? `<div><span class="eyebrow">Salida</span><ul class="tags">${chips(top)}</ul></div>` : ""}
        ${heart.length ? `<div><span class="eyebrow">Corazón</span><ul class="tags">${chips(heart)}</ul></div>` : ""}
        ${bas.length ? `<div><span class="eyebrow">Fondo</span><ul class="tags">${chips(bas)}</ul></div>` : ""}
      </div></section>` : "";
  const occ = list("occasions");
  const occasions = occ.length ? `<section class="d-sec"><h2>Cuándo usarlo</h2><ul class="tags">${chips(occ)}</ul></section>` : "";
  const facts = [["Temporada", pick("season")], ["Duración", pick("longevity")], ["Estela", pick("sillage")]].filter((x) => x[1]);
  const ficha = facts.length ? `<section class="d-sec"><h2>Ficha</h2><dl class="facts">${facts.map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join("")}</dl></section>` : "";
  const hasInfo = pick("desc") || flat.length || top.length || heart.length || bas.length || occ.length || facts.length;
  const pending = hasInfo ? "" : `<section class="d-sec pending"><h2>Ficha en preparación</h2><p>Estamos preparando la descripción, las notas y las ocasiones de uso de este perfume. Si quieres saber más antes de comprar, escríbenos por WhatsApp y te asesoramos.</p><a class="btn ghost" id="waAsk" href="#" target="_blank" rel="noopener">Preguntar por WhatsApp</a></section>`;

  const others = PRODUCTS.filter((p) => p.cat === base.cat && p.name !== base.name).slice(0, 4);
  const related = others.length ? `<section class="d-sec"><h2>Más de ${esc(catName(base.cat))}</h2><div class="rel">${others.map((p) => `<a class="rel-card" href="perfume.html?id=d-${p.id}" style="--h:${p.h}"><i></i><span><strong>${esc(p.name)}</strong><small>desde ${money(p.p3)}</small></span></a>`).join("")}</div></section>` : "";

  main.innerHTML = `${crumbs}
    <div class="d-top">
      <div class="d-art" style="--h:${base.h}">${productImg(base)}</div>
      <div class="d-info">
        <span class="cat-l">${esc(catName(base.cat))}</span>
        <h1>${esc(base.name)}</h1>
        <p class="d-desc">${esc(pick("desc") || "Familia " + (cat.name || "") + (cat.desc ? ". " + cat.desc + "." : ""))}</p>
        <div class="buys">${decBox}${fullBox}</div>
      </div>
    </div>
    ${pending}${notes}${occasions}${ficha}${hasInfo ? `<p class="disclaimer">Información referencial tomada de fuentes públicas. Las notas, la duración y la proyección pueden variar según la piel y el clima.</p>` : ""}${related}`;
  const ask = $("#waAsk");
  if (ask) ask.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hola, quiero saber más sobre " + base.name)}`;
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.classList.contains("size")) {
    const box = t.closest(".buy"); box.dataset.size = t.dataset.size;
    box.querySelectorAll(".size").forEach((b) => b.setAttribute("aria-pressed", b === t));
    return;
  }
  if (t.id === "addDec") {
    const size = $("#decBox").dataset.size;
    addItem({ key: dec.id + "-" + size, name: dec.name, detail: size + " ml · " + catName(dec.cat), price: dec["p" + size] });
    toast(dec.name + " agregado");
  }
  if (t.id === "addFull") {
    addItem({ key: "full-" + full.id, name: full.name, detail: "Frasco " + full.ml + " ml · " + catName(full.cat), price: full.price });
    toast(full.name + " agregado");
  }
});

render();
