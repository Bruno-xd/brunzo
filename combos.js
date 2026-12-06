/* Arma tu combo. Árabes y Diseñador: combos con precio fijo. Nicho y Exclusivos: se elige libremente el tamaño de cada perfume y el precio es la suma de sus decants.
   Se elige con foto o escribiendo el nombre. Depende de data.js y common.js */
const PAGE = "combos";

/* Combos de precio fijo: n decants de ml cada uno. Las familias con free:true no tienen precio de combo */
const COMBOS = {
  arabes: [
    { n: 3, ml: 5, price: 59 },
    { n: 3, ml: 10, price: 99 },
    { n: 5, ml: 5, price: 89 },
    { n: 5, ml: 10, price: 149 }
  ],
  disenador: [
    { n: 3, ml: 3, price: 75 },
    { n: 3, ml: 5, price: 105 },
    { n: 3, ml: 10, price: 199 }
  ],
  nicho: { free: true },
  exclusivos: { free: true }
};
/* Perfumes que tienen precio propio y no entran en el combo */
const EXCLUDE = { disenador: ["Sauvage Dior EDP", "Bleu de Chanel EDP"] };
const SIZES = [3, 5, 10];
const DEFAULT_ML = 5;

const isFree = (f) => !!COMBOS[f].free;
const pool = (f) => PRODUCTS.filter((p) => p.cat === f && decantInStock(p) && !(EXCLUDE[f] || []).includes(p.name));
const opts = (f) => (isFree(f) ? [] : COMBOS[f].filter((o) => o.n <= pool(f).length));
const fams = () => Object.keys(COMBOS).filter((f) => (isFree(f) ? pool(f).length >= 1 : opts(f).length));
const byId = (id) => PRODUCTS.find((p) => p.id === id);

let fam = fams().includes("arabes") ? "arabes" : fams()[0];
let optIdx = 0;
let sel = []; /* [{ id, ml }] */
let query = "";
const cur = () => opts(fam)[optIdx];
const hayOf = (p) => norm([p.name, p.notes, catName(p.cat)].concat(p.top || [], p.heart || [], p.base || [], p.flat || []).join(" "));
const lineOf = (s) => byId(s.id)["p" + s.ml];
const total = () => sel.reduce((n, s) => n + lineOf(s), 0);
const has = (id) => sel.some((s) => s.id === id);

function renderTabs() {
  $("#cbFams").innerHTML = fams().map((f) => {
    const from = isFree(f) ? Math.min(...pool(f).map((p) => p.p3)) : Math.min(...opts(f).map((o) => o.price));
    return `<button class="cb-tab" data-fam="${f}" aria-pressed="${f === fam}">${catName(f)}<small>desde ${money(from)}</small></button>`;
  }).join("");
  $("#cbOpts").innerHTML = isFree(fam)
    ? `<p class="cb-note">En ${catName(fam)} no hay combos fijos: elige tus perfumes, escoge 3, 5 o 10 ml para cada uno y el precio es la suma de sus decants.</p>`
    : opts(fam).map((o, i) => `<button class="cb-tab" data-opt="${i}" aria-pressed="${i === optIdx}">${o.n} × ${o.ml} ml<small>${money(o.price)}</small></button>`).join("");
}

function renderGrid() {
  const free = isFree(fam);
  const ml = free ? 0 : cur().ml;
  $("#pkGrid").innerHTML = pool(fam).map((p) => `
    <button class="pk" data-pick="${p.id}" data-hay="${escHtml(hayOf(p))}" style="--h:${p.h}" aria-pressed="${has(p.id)}">
      <span class="pk-art">${productImg(p)}</span>
      <strong>${escHtml(p.name)}</strong>
      ${p.notes ? `<small>${escHtml(p.notes)}</small>` : ""}
      <span class="pk-price">${free ? "desde " + money(p.p3) : ml + " ml · " + money(p["p" + ml])}</span>
      <i class="pk-ck" aria-hidden="true">✓</i>
    </button>`).join("") + `<p class="empty" id="pkNone" hidden>No encontramos ese perfume en esta familia. Prueba con otra nota, como vainilla u oud.</p>`;
  applyFilter();
}

function applyFilter() {
  const words = norm(query).split(/\s+/).filter(Boolean);
  let shown = 0;
  document.querySelectorAll("#pkGrid .pk").forEach((c) => {
    const ok = words.every((w) => c.dataset.hay.includes(w));
    c.hidden = !ok; if (ok) shown++;
  });
  const all = pool(fam).length;
  $("#pkNone").hidden = shown > 0;
  $("#pkCount").textContent = words.length ? `${shown} de ${all} perfumes` : `${all} perfumes de ${catName(fam)}`;
  $("#pkClear").hidden = !words.length;
}

function updateUI() {
  const free = isFree(fam);
  const box = $("#cbSlots");
  box.classList.toggle("free", free);
  if (free) {
    box.innerHTML = sel.length ? sel.map((s, i) => {
      const p = byId(s.id);
      return `<div class="slot on free" style="--h:${p.h}">
        <span class="sl-art">${productImg(p)}</span><span class="sl-name">${escHtml(p.name)}</span>
        <button class="sl-rm" data-slot="${i}" aria-label="Quitar ${escHtml(p.name)}">×</button>
        <div class="sl-szs" role="group" aria-label="Tamaño de ${escHtml(p.name)}">${SIZES.map((z) => `<button class="sl-sz" data-sz="${z}" data-i="${i}" aria-pressed="${s.ml === z}">${z} ml<small>${money(p["p" + z])}</small></button>`).join("")}</div>
      </div>`;
    }).join("") : `<p class="empty">Todavía no elegiste perfumes. Toca uno de la lista de abajo.</p>`;
  } else {
    const o = cur();
    box.innerHTML = Array.from({ length: o.n }, (_, i) => {
      const s = sel[i], p = s && byId(s.id);
      return p
        ? `<button class="slot on" data-slot="${i}" style="--h:${p.h}" aria-label="Quitar ${escHtml(p.name)}"><span class="sl-art">${productImg(p)}</span><span class="sl-name">${escHtml(p.name)}</span><span class="sl-x" aria-hidden="true">×</span></button>`
        : `<div class="slot"><span class="sl-n">${i + 1}</span><span class="sl-name">Elige un perfume</span></div>`;
    }).join("");
  }
  document.querySelectorAll("#pkGrid .pk").forEach((c) => c.setAttribute("aria-pressed", has(+c.dataset.pick)));

  const add = $("#addCombo");
  if (free) {
    const n = sel.length;
    $("#cbPrice").textContent = money(total());
    $("#cbOld").textContent = "";
    $("#cbMsg").textContent = n ? `${n} ${n === 1 ? "decant" : "decants"} · suma de los precios de cada decant` : "Elige al menos un perfume";
    add.disabled = n === 0; add.textContent = "Agregar selección";
  } else {
    const o = cur(), need = o.n - sel.length, old = total();
    $("#cbPrice").textContent = money(o.price);
    $("#cbOld").textContent = need === 0 && old > o.price ? money(old) : "";
    $("#cbMsg").textContent = need > 0
      ? `Elige ${need} ${need === 1 ? "perfume más" : "perfumes más"} (${sel.length} de ${o.n})`
      : old > o.price ? `Combo completo · ahorras ${money(old - o.price)}` : "Combo completo";
    add.disabled = need > 0; add.textContent = need > 0 ? `Faltan ${need}` : "Agregar combo";
  }
}

function resetAll() { renderTabs(); renderGrid(); updateUI(); }

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.fam) { fam = t.dataset.fam; optIdx = 0; sel = []; query = ""; $("#pkQ").value = ""; resetAll(); return; }
  if (t.dataset.opt) { optIdx = +t.dataset.opt; const o = cur(); sel = sel.slice(0, o.n).map((s) => ({ id: s.id, ml: o.ml })); renderTabs(); renderGrid(); updateUI(); return; }
  if (t.dataset.pick) {
    const id = +t.dataset.pick;
    if (has(id)) sel = sel.filter((s) => s.id !== id);
    else if (isFree(fam)) sel.push({ id, ml: DEFAULT_ML });
    else if (sel.length >= cur().n) { toast("Tu combo ya está completo. Quita uno para cambiarlo"); return; }
    else sel.push({ id, ml: cur().ml });
    updateUI(); return;
  }
  if (t.dataset.sz) { sel[+t.dataset.i].ml = +t.dataset.sz; updateUI(); return; }
  if (t.dataset.slot !== undefined) { sel.splice(+t.dataset.slot, 1); updateUI(); return; }
  if (t.id === "pkClear") { query = ""; $("#pkQ").value = ""; applyFilter(); $("#pkQ").focus(); return; }
  if (t.id === "addCombo" && !t.disabled) {
    const key = sel.map((s) => s.id + "_" + s.ml).sort().join("-");
    if (isFree(fam)) {
      addItem({ key: "combo-" + fam + "-" + key, name: "Combo " + catName(fam) + " (" + sel.length + (sel.length === 1 ? " decant)" : " decants)"), detail: sel.map((s) => byId(s.id).name + " " + s.ml + " ml").join(", "), price: total() });
    } else {
      const o = cur();
      addItem({ key: "combo-" + fam + "-" + o.n + "x" + o.ml + "-" + key, name: "Combo " + catName(fam) + " (" + o.n + " decants de " + o.ml + " ml)", detail: sel.map((s) => byId(s.id).name).join(", ") + " · " + o.ml + " ml c/u", price: o.price });
    }
    toast("Combo agregado");
    sel = []; updateUI();
  }
});
$("#pkQ").addEventListener("input", (e) => { query = e.target.value; applyFilter(); });
$("#pkQ").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const first = [...document.querySelectorAll("#pkGrid .pk")].find((c) => !c.hidden && c.getAttribute("aria-pressed") !== "true");
  if (first) first.click();
});

resetAll();
