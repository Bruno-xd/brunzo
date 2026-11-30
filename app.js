/* Página principal: decants y combos. Depende de data.js y common.js */
const PAGE = "home";
/* Precio del combo (3 decants de 5 ml) según la familia */
const COMBOS = { arabes: 55, disenador: 69, nicho: 99 };

let filter = "all";
let avail = "all";
let comboCat = "arabes";

function renderStatic() {
  $("#heroArt").innerHTML = `<img src="img/hero.jpg" alt="" data-n="hero" data-x="jpg,png,webp,jpeg" data-i="0" data-fb="hero">`;
  $("#promoArt").innerHTML = `<img src="img/promo-frascos.jpg" alt="" data-n="promo-frascos" data-x="jpg,png,webp,jpeg" data-i="0" data-fb="promo">`;
  $("#cats").innerHTML = CATS.map((c) => `<button class="cat" style="--h:${c.h}" data-cat="${c.id}"><i></i><div><strong>${c.name}</strong><br><span>${c.desc}</span></div></button>`).join("");
  const chips = [{ id: "all", name: "Todos" }, ...CATS];
  $("#chips").innerHTML = chips.map((c) => `<button class="chip" data-chip="${c.id}" aria-pressed="${c.id === filter}">${c.name}</button>`).join("");
  renderCombo();
}

function renderGrid() {
  /* los contadores respetan la familia elegida */
  const base = PRODUCTS.filter((p) => filter === "all" || p.cat === filter);
  const nIn = base.filter(decantInStock).length, nOut = base.length - nIn;
  $("#dAvail").innerHTML = `<option value="all">Todos (${base.length})</option><option value="in">En existencia (${nIn})</option><option value="out">Agotado (${nOut})</option>`;
  $("#dAvail").value = avail;
  const list = base.filter((p) => avail === "all" || (avail === "in") === decantInStock(p))
    .map((p, i) => ({ p, i })).sort((x, y) => (decantInStock(y.p) - decantInStock(x.p)) || (x.i - y.i)).map((x) => x.p);
  $("#dCount").textContent = list.length === PRODUCTS.length ? `${PRODUCTS.length} perfumes` : `${list.length} de ${PRODUCTS.length} perfumes`;
  $("#dClear").hidden = filter === "all" && avail === "all";
  $("#grid").innerHTML = list.length ? list.map((p) => {
    const out = !decantInStock(p);
    return `
    <article class="card${out ? " out" : ""}" id="d-${p.id}" data-id="${p.id}" data-size="5" style="--h:${p.h}">
      <a class="art" href="perfume.html?id=d-${p.id}" aria-label="Ver detalle de ${p.name}">${productImg(p)}</a>
      <div class="cat-row"><span class="cat-l">${catName(p.cat)}</span>${stockTag(!out)}</div>
      <h3><a href="perfume.html?id=d-${p.id}">${p.name}</a></h3>
      ${p.notes ? `<p class="notes">${p.notes}</p>` : ""}
      <a class="more" href="perfume.html?id=d-${p.id}">Ver detalle</a>
      <div class="sizes">
        <button class="size" data-size="3" aria-pressed="false"${out ? " disabled" : ""}>3 ml<small class="price">${money(p.p3)}</small></button>
        <button class="size" data-size="5" aria-pressed="true"${out ? " disabled" : ""}>5 ml<small class="price">${money(p.p5)}</small></button>
        <button class="size" data-size="10" aria-pressed="false"${out ? " disabled" : ""}>10 ml<small class="price">${money(p.p10)}</small></button>
      </div>
      ${out ? `<a class="add ask" href="${waUrl("Hola, quiero saber cuándo habrá decant de " + p.name)}" target="_blank" rel="noopener">Consultar por WhatsApp</a>` : `<button class="add" data-add="${p.id}">Agregar al carrito</button>`}
    </article>`;
  }).join("") : `<div class="empty">No hay perfumes con estos filtros.<br><button class="linklike" data-dclear>Limpiar filtros</button></div>`;
  document.querySelectorAll("#chips .chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.chip === filter));
}

function renderCombo() {
  const avl = (id) => PRODUCTS.filter((p) => p.cat === id && decantInStock(p));
  $("#comboTabs").innerHTML = Object.keys(COMBOS).filter((id) => avl(id).length >= CONFIG.comboCount).map((id) => `<button class="tab" data-combo="${id}" aria-pressed="${id === comboCat}">${catName(id)}<small>${money(COMBOS[id])}</small></button>`).join("");
  const opts = avl(comboCat).map((p) => `<option value="${p.id}">${p.name}</option>`).join("");
  const n = avl(comboCat).length;
  for (let i = 0; i < CONFIG.comboCount; i++) { const s = $("#slot" + i); s.innerHTML = opts; s.selectedIndex = i % n; }
  updateCombo();
}

function updateCombo() {
  const price = COMBOS[comboCat];
  const ids = [];
  for (let i = 0; i < CONFIG.comboCount; i++) ids.push(+$("#slot" + i).value);
  const old = ids.reduce((s, id) => s + PRODUCTS.find((p) => p.id === id).p5, 0);
  $("#comboPrice").textContent = money(price);
  $("#comboOld").textContent = old > price ? money(old) : "";
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.cat) { filter = t.dataset.cat; renderGrid(); $("#catalogo").scrollIntoView({ behavior: "smooth" }); return; }
  if (t.dataset.chip) { filter = t.dataset.chip; renderGrid(); return; }
  if (t.id === "dClear" || t.dataset.dclear !== undefined) { filter = "all"; avail = "all"; renderGrid(); return; }
  if (t.classList.contains("size")) {
    const card = t.closest(".card"); card.dataset.size = t.dataset.size;
    card.querySelectorAll(".size").forEach((b) => b.setAttribute("aria-pressed", b === t));
    return;
  }
  if (t.dataset.add) {
    const card = t.closest(".card"); const p = PRODUCTS.find((x) => x.id === +t.dataset.add);
    const size = card.dataset.size; const price = p["p" + size];
    addItem({ key: p.id + "-" + size, name: p.name, detail: size + " ml · " + catName(p.cat), price });
    toast(p.name + " agregado");
    return;
  }
  if (t.dataset.combo) { comboCat = t.dataset.combo; renderCombo(); return; }
  if (t.id === "addCombo") {
    const ids = []; for (let i = 0; i < CONFIG.comboCount; i++) ids.push(+$("#slot" + i).value);
    const names = ids.map((id) => PRODUCTS.find((p) => p.id === id).name);
    addItem({ key: "combo-" + comboCat + "-" + ids.slice().sort().join("-"), name: "Combo " + catName(comboCat) + " (" + CONFIG.comboCount + " decants)", detail: names.join(", ") + " · 5 ml c/u", price: COMBOS[comboCat] });
    toast("Combo agregado");
  }
});
document.addEventListener("change", (e) => {
  if (e.target.matches(".slots select")) updateCombo();
  if (e.target.id === "dAvail") { avail = e.target.value; renderGrid(); }
});

function revealAll() { filter = "all"; avail = "all"; renderGrid(); }

renderStatic(); renderGrid();
if (location.hash) showHit(location.hash.slice(1));
