/* Página de frascos completos. Depende de data.js y common.js */
const PAGE = "frascos";

let fFilter = "all";

function renderFull() {
  const chips = [{ id: "all", name: "Todos" }, ...CATS];
  $("#fchips").innerHTML = chips.map((c) => `<button class="chip" data-fchip="${c.id}" aria-pressed="${c.id === fFilter}">${c.name}</button>`).join("");
  const list = FULL.filter((p) => fFilter === "all" || p.cat === fFilter);
  $("#fgrid").innerHTML = list.length ? list.map((p) => `
    <article class="card" id="f-${p.id}" style="--h:${p.h}">
      <a class="art" href="perfume.html?id=f-${p.id}" aria-label="Ver detalle de ${p.name}">${productImg(p)}</a>
      <span class="cat-l">${catName(p.cat)}</span>
      <h3><a href="perfume.html?id=f-${p.id}">${p.name}</a></h3>
      <p class="notes">${p.notes}</p>
      <a class="more" href="perfume.html?id=f-${p.id}">Ver detalle</a>
      <div class="fmeta"><span class="vol">Frasco ${p.ml} ml</span><span class="fprice">${money(p.price)}</span></div>
      <button class="add" data-fadd="${p.id}">Agregar frasco</button>
    </article>`).join("") : `<p class="empty">Pronto habrá frascos en esta familia.</p>`;
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.fchip) { fFilter = t.dataset.fchip; renderFull(); return; }
  if (t.dataset.fadd) {
    const p = FULL.find((x) => x.id === +t.dataset.fadd);
    addItem({ key: "full-" + p.id, name: p.name, detail: "Frasco " + p.ml + " ml · " + catName(p.cat), price: p.price });
    toast(p.name + " agregado");
  }
});

function revealAll() { fFilter = "all"; renderFull(); }

renderFull();
if (location.hash) showHit(location.hash.slice(1));
