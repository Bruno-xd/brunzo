/* Detalle de un perfume. Son dos páginas distintas: perfume.html?id=d-5 (decant) y perfume.html?id=f-1005 (frasco completo). Depende de data.js y common.js */
const PAGE = "detalle";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const rawId = new URLSearchParams(location.search).get("id") || "";
const MODE = rawId.startsWith("f-") ? "frasco" : "decant";
let dec = null, full = null;
if (MODE === "decant") dec = PRODUCTS.find((p) => p.id === +rawId.slice(2)) || null;
else full = FULL.find((p) => p.id === +rawId.slice(2)) || null;
/* La otra versión del mismo perfume se une por el nombre y se usa para el enlace cruzado y la ficha */
const other = MODE === "decant" ? (dec && FULL.find((p) => p.name === dec.name)) || null : (full && PRODUCTS.find((p) => p.name === full.name)) || null;
const base = dec || full;
const pick = (k) => (base && base[k]) || (other && other[k]) || null;
const list = (k) => { const v = pick(k); return Array.isArray(v) ? v.filter(Boolean) : []; };

function chips(arr) { return arr.map((x) => `<li>${esc(x)}</li>`).join(""); }

function render() {
  const main = $("#detail");
  if (!base) {
    const nr = document.createElement("meta"); nr.name = "robots"; nr.content = "noindex"; document.head.appendChild(nr);
    main.innerHTML = `<div class="page-head"><h1>No encontramos este perfume</h1><p class="lead">Puede que ya no esté disponible. Mira el <a href="index.html#catalogo">catálogo de decants</a> o los <a href="frascos.html">frascos completos</a>.</p></div>`;
    return;
  }
  const cat = CATS.find((c) => c.id === base.cat) || {};
  const isDec = MODE === "decant";
  const crumbs = `<nav class="crumbs" aria-label="Ubicación"><a href="index.html">Inicio</a> › <a href="${isDec ? "index.html#catalogo" : "frascos.html"}">${isDec ? "Decants" : "Frascos completos"}</a> › <span>${esc(base.name)}</span></nav>`;
  document.title = base.name + (isDec ? " (decant)" : " (frasco completo)") + " · " + CONFIG.brand;

  let buy = "", status = false, cross = "";
  if (isDec) {
    status = decantInStock(dec);
    buy = status ? `
    <div class="buy" id="decBox" data-size="5">
      <div class="buy-h"><strong>Decant</strong><span>Prueba el perfume en formato pequeño</span></div>
      <div class="sizes">
        ${[3, 5, 10].map((s) => `<button class="size" data-size="${s}" aria-pressed="${s === 5}">${s} ml<small class="price">${money(dec["p" + s])}</small></button>`).join("")}
      </div>
      <button class="add" id="addDec">Agregar decant</button>
    </div>` : `
    <div class="buy">
      <div class="buy-h"><strong>Decant</strong><span>Ahora mismo no hay decants de este perfume</span></div>
      <div class="sizes">
        ${[3, 5, 10].map((s) => `<button class="size" disabled>${s} ml<small class="price">${money(dec["p" + s])}</small></button>`).join("")}
      </div>
      <a class="add ask" href="${waUrl("Hola, quiero saber cuándo habrá decant de " + dec.name)}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
    </div>`;
    if (other) cross = `<a class="cross" href="perfume.html?id=f-${other.id}"><span><strong>¿Prefieres el frasco completo?</strong><small>Frasco de ${other.ml} ml · ${bottleInStock(other) ? money(other.price) : "agotado"}</small></span><i aria-hidden="true">›</i></a>`;
  } else {
    status = bottleInStock(full);
    buy = status ? `
    <div class="buy">
      <div class="buy-h"><strong>Frasco completo</strong><span>Frasco cerrado de ${full.ml} ml</span></div>
      <div class="fmeta"><span class="vol">${full.ml} ml</span><span class="fprice">${money(full.price)}</span></div>
      <button class="add" id="addFull">Agregar frasco</button>
    </div>` : `
    <div class="buy">
      <div class="buy-h"><strong>Frasco completo</strong><span>Frasco de ${full.ml} ml · Agotado</span></div>
      <p class="reserve-note">Este frasco no está en existencia. Pídelo en reserva: nos escribes y lo traemos a pedido.</p>
      <a class="add" href="${waUrl("Hola, me gustaría reservar el frasco completo de " + full.name + " (" + full.ml + " ml) para que lo traigan a pedido.")}" target="_blank" rel="noopener">Pedir reserva</a>
    </div>`;
    if (other) cross = `<a class="cross" href="perfume.html?id=d-${other.id}"><span><strong>¿Quieres probarlo primero?</strong><small>Decant desde ${money(other.p3)} · ${decantInStock(other) ? "en existencia" : "agotado"}</small></span><i aria-hidden="true">›</i></a>`;
  }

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

  const others = isDec ? PRODUCTS.filter((x) => inCat(x, base.cat) && x.name !== base.name && decantInStock(x)).slice(0, 4) : FULL.filter((x) => inCat(x, base.cat) && x.name !== base.name && bottleInStock(x)).slice(0, 4);
  const related = others.length ? `<section class="d-sec"><h2>Más de ${esc(catName(base.cat))}</h2><div class="rel">${others.map((x) => `<a class="rel-card" href="perfume.html?id=${isDec ? "d" : "f"}-${x.id}" style="--h:${x.h}"><i></i><span><strong>${esc(x.name)}</strong><small>${isDec ? "desde " + money(x.p3) : money(x.price)}</small></span></a>`).join("")}</div></section>` : "";


  main.innerHTML = `${crumbs}
    <div class="d-top">
      <div class="d-art" style="--h:${base.h}">${productImg(base)}</div>
      <div class="d-info">
        <div class="cat-row"><span class="cat-l">${esc(catLabel(base))} · ${isDec ? "Decant" : "Frasco completo"}</span>${stockTag(status)}</div>
        <h1>${esc(base.name)}</h1>
        <p class="d-desc">${esc(pick("desc") || "Familia " + (cat.name || "") + (cat.desc ? ". " + cat.desc + "." : ""))}</p>
        <div class="buys">${buy}</div>
        ${cross}
      </div>
    </div>
    ${pending}${notes}${occasions}${ficha}${hasInfo ? `<p class="disclaimer">Información referencial tomada de fuentes públicas. Las notas, la duración y la proyección pueden variar según la piel y el clima.</p>` : ""}${related}`;
  /* SEO: descripción y datos estructurados de esta página (los lee Google) */
  const kind = isDec ? "Decant de 3, 5 y 10 ml" : "Frasco completo de " + full.ml + " ml";
  let lead = pick("desc") ? String(pick("desc")).split(". ").slice(0, 2).join(". ") : "Perfume de la familia " + (catName(base.cat) || "");
  if (lead && !/[.!?]$/.test(lead)) lead += ".";
  let metaDesc = (kind + " de " + base.name + ". " + lead + " Envíos a todo el Perú.").replace(/\s+/g, " ").trim();
  if (metaDesc.length > 158) metaDesc = metaDesc.slice(0, 155).replace(/\s+\S*$/, "") + "...";
  const setMeta = (attr, key, val) => { let m = document.querySelector("meta[" + attr + "=\"" + key + "\"]"); if (!m) { m = document.createElement("meta"); m.setAttribute(attr, key); document.head.appendChild(m); } m.content = val; };
  const pageImg = CONFIG.site + "/" + imgFirst(imgKeyOf(base), slug(base.name), "jpg");
  setMeta("name", "description", metaDesc); setMeta("property", "og:title", document.title); setMeta("property", "og:description", metaDesc);
  setMeta("property", "og:url", CONFIG.site + location.pathname + "?id=" + encodeURIComponent(rawId)); setMeta("property", "og:image", pageImg);
  const avail = (status ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");
  const offers = isDec ? { "@type": "AggregateOffer", priceCurrency: "PEN", lowPrice: dec.p3, highPrice: dec.p10, offerCount: 3, availability: avail }
    : full.price > 0 ? { "@type": "Offer", priceCurrency: "PEN", price: full.price, availability: avail } : null;
  if (offers) {
    const ld = document.createElement("script"); ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: base.name + (isDec ? " (decant)" : " (frasco completo)"), image: [pageImg], description: metaDesc, category: catName(base.cat), offers });
    document.head.appendChild(ld);
  }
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
  if (t.id === "addDec" && dec) {
    const size = $("#decBox").dataset.size;
    addItem({ key: dec.id + "-" + size, name: dec.name, detail: size + " ml · " + catName(dec.cat), price: dec["p" + size] });
    toast(dec.name + " agregado");
  }
  if (t.id === "addFull" && full) {
    addItem({ key: "full-" + full.id, name: full.name, detail: "Frasco " + full.ml + " ml · " + catName(full.cat), price: full.price });
    toast(full.name + " agregado");
  }
});

render();
