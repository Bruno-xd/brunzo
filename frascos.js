/* Página de frascos completos: filtros, rango de precio y orden. Depende de data.js y common.js */
const PAGE = "frascos";

const DEFAULTS = { fam: "all", avail: "all", min: null, max: null, sort: "relevance" };
let st = { ...DEFAULTS };

const inStock = bottleInStock;
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? n : null; };
const cmpName = (a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" });
const order = new Map(FULL.map((p, i) => [p.id, i]));

function sorted(list) {
  const out = list.slice();
  const byRel = (a, b) => order.get(a.id) - order.get(b.id);
  const sorters = {
    relevance: (a, b) => (inStock(b) - inStock(a)) || byRel(a, b),
    sales: (a, b) => ((b.sales || 0) - (a.sales || 0)) || byRel(a, b),
    name: (a, b) => cmpName(a, b),
    "name-desc": (a, b) => cmpName(b, a),
    "price-asc": (a, b) => (inStock(b) - inStock(a)) || (a.price - b.price) || cmpName(a, b),
    "price-desc": (a, b) => (inStock(b) - inStock(a)) || (b.price - a.price) || cmpName(a, b)
  };
  return out.sort(sorters[st.sort] || sorters.relevance);
}

function rangeInvalid() { return st.min !== null && st.max !== null && st.min > st.max; }

function renderFull() {
  const chips = [{ id: "all", name: "Todos" }, ...CATS];
  $("#fchips").innerHTML = chips.map((c) => `<button class="chip" data-fchip="${c.id}" aria-pressed="${c.id === st.fam}">${c.name}</button>`).join("");

  /* los contadores de disponibilidad respetan la familia y el precio elegidos */
  const bad = rangeInvalid();
  const base = FULL.filter((p) => (st.fam === "all" || p.cat === st.fam) && (bad || (st.min === null && st.max === null) || (inStock(p) && (st.min === null || p.price >= st.min) && (st.max === null || p.price <= st.max))));
  const nIn = base.filter(inStock).length, nOut = base.length - nIn;
  $("#fAvail").innerHTML = `<option value="all">Todos (${base.length})</option><option value="in">En existencia (${nIn})</option><option value="out">Agotado (${nOut})</option>`;
  $("#fAvail").value = st.avail;

  const list = sorted(base.filter((p) => st.avail === "all" || (st.avail === "in") === inStock(p)));
  const total = FULL.length;
  $("#fCount").textContent = list.length === total ? `${total} frascos` : `${list.length} de ${total} frascos`;
  $("#fHint").hidden = !bad;
  const dirty = st.fam !== DEFAULTS.fam || st.avail !== DEFAULTS.avail || st.min !== null || st.max !== null || st.sort !== DEFAULTS.sort;
  $("#fClear").hidden = !dirty;

  $("#fgrid").innerHTML = list.length ? list.map((p) => {
    const dec = PRODUCTS.find((x) => x.name === p.name);
    const notes = p.notes || (dec && dec.notes) || "";
    const out = !inStock(p);
    const reserve = waUrl("Hola, me gustaría reservar el frasco completo de " + p.name + " (" + p.ml + " ml) para que lo traigan a pedido.");
    return `
    <article class="card${out ? " out" : ""}" id="f-${p.id}" style="--h:${p.h}">
      <a class="art" href="perfume.html?id=f-${p.id}" aria-label="Ver detalle de ${p.name}">${productImg(p)}</a>
      <div class="cat-row"><span class="cat-l">${catName(p.cat)}</span>${stockTag(!out)}</div>
      <h3><a href="perfume.html?id=f-${p.id}">${p.name}</a></h3>
      ${notes ? `<p class="notes">${notes}</p>` : ""}
      <a class="more" href="perfume.html?id=f-${p.id}">Ver detalle</a>
      <div class="fmeta"><span class="vol">${p.ml} ml</span>${out ? "" : `<span class="fprice">${money(p.price)}</span>`}</div>
      ${out ? `<a class="add reserve" href="${reserve}" target="_blank" rel="noopener">Pedir reserva</a>` : `<button class="add" data-fadd="${p.id}">Agregar frasco</button>`}
    </article>`;
  }).join("") : `<div class="empty">No hay frascos con estos filtros.<br><button class="linklike" data-fclear>Limpiar filtros</button></div>`;
}

function clearFilters() {
  st = { ...DEFAULTS };
  $("#fMin").value = ""; $("#fMax").value = ""; $("#fSort").value = "relevance";
  renderFull();
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.fchip) { st.fam = t.dataset.fchip; renderFull(); return; }
  if (t.id === "fClear" || t.dataset.fclear !== undefined) { clearFilters(); return; }
  if (t.dataset.fadd) {
    const p = FULL.find((x) => x.id === +t.dataset.fadd);
    addItem({ key: "full-" + p.id, name: p.name, detail: "Frasco " + p.ml + " ml · " + catName(p.cat), price: p.price });
    toast(p.name + " agregado");
  }
});
$("#fAvail").addEventListener("change", (e) => { st.avail = e.target.value; renderFull(); });
$("#fSort").addEventListener("change", (e) => { st.sort = e.target.value; renderFull(); });
$("#fMin").addEventListener("input", (e) => { st.min = num(e.target.value); renderFull(); });
$("#fMax").addEventListener("input", (e) => { st.max = num(e.target.value); renderFull(); });

const prices = FULL.filter(inStock).map((p) => p.price);
$("#fMin").placeholder = "Desde " + Math.min(...prices);
$("#fMax").placeholder = "Hasta " + Math.max(...prices);

function revealAll() { clearFilters(); }

renderFull();
if (location.hash) showHit(location.hash.slice(1));
