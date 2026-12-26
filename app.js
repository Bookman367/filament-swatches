const app = document.getElementById("app");

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function text(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeId(raw) {
  const s = text(raw).replace(/^#/, "");
  if (!s) return "";
  if (/^\d+$/.test(s)) return String(Number(s));
  return s;
}

function requestedId() {
  const hash = normalizeId(location.hash);
  if (hash) return hash;
  const q = new URLSearchParams(location.search).get("id");
  return normalizeId(q || "");
}

function diameterLabel(sw) {
  const d = sw.diameterMm;
  if (d === null || d === undefined || d === "") return "";
  const tol = sw.diameterToleranceMm;
  const base = typeof d === "number" ? d.toFixed(2).replace(/\.00$/, "") : String(d);
  if (tol === null || tol === undefined || tol === "") return base + " mm";
  return base + " ± " + tol + " mm";
}

function row(label, value) {
  const v = text(value);
  if (!v) return "";
  return '<div class="pair"><dt>' + esc(label) + '</dt><dd>' + esc(v) + '</dd></div>';
}

function swatchStyle(sw) {
  const hex = text(sw.swatchHex);
  return hex ? ' style="--swatch:' + esc(hex) + '"' : "";
}

function titleOf(sw) {
  return [text(sw.color), text(sw.material)].filter(Boolean).join(" ") || ("Swatch #" + sw.id);
}

let cache = null;

async function loadSwatches() {
  const res = await fetch("/swatches.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("Could not load swatches.json (" + res.status + ")");
  const data = await res.json();
  const list = Array.isArray(data) ? data : (data.swatches || []);
  cache = list;
  return list;
}

function findSwatch(list, id) {
  return list.find((sw) => normalizeId(sw.id) === id);
}

function renderLibrary(list) {
  document.title = "Filament Swatch Library";
  const materials = [...new Set(list.map((sw) => text(sw.material)).filter(Boolean))].sort();
  app.innerHTML =
    '<div class="toolbar">' +
      '<label class="sr" for="q" hidden>Search swatches</label>' +
      '<input id="q" type="search" placeholder="Search brand, color, material, ID" autocomplete="off">' +
      '<div class="filters" id="filters">' +
        '<button type="button" data-mat="" aria-pressed="true">All</button>' +
        materials.map((m) => '<button type="button" data-mat="' + esc(m) + '" aria-pressed="false">' + esc(m) + '</button>').join("") +
      '</div>' +
    '</div>' +
    '<div class="list" id="list"></div>';

  const q = document.getElementById("q");
  const filters = document.getElementById("filters");
  let material = "";

  function draw() {
    const needle = q.value.trim().toLowerCase();
    const shown = list.filter((sw) => {
      if (material && text(sw.material) !== material) return false;
      if (!needle) return true;
      const blob = [sw.id, sw.brand, sw.material, sw.color, sw.finish, sw.vendor, sw.notes, sw.weight]
        .map(text).join(" ").toLowerCase();
      return blob.includes(needle);
    });
    const listEl = document.getElementById("list");
    if (!shown.length) {
      listEl.innerHTML = '<p class="empty">No swatches match.</p>';
      return;
    }
    listEl.innerHTML = shown.map((sw) => {
      const id = normalizeId(sw.id);
      const bits = [text(sw.brand), text(sw.material), text(sw.finish)].filter(Boolean).join(" · ");
      return '<a class="row" href="/#' + encodeURIComponent(id) + '">' +
        '<span class="dot"' + swatchStyle(sw) + ' aria-hidden="true"></span>' +
        '<span><h2>' + esc(titleOf(sw)) + '</h2><p class="meta">' + esc(bits) + '</p></span>' +
        '<span class="idtag">#' + esc(id) + '</span>' +
      '</a>';
    }).join("");
  }

  q.addEventListener("input", draw);
  filters.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-mat]");
    if (!btn) return;
    material = btn.getAttribute("data-mat") || "";
    for (const b of filters.querySelectorAll("button")) b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    draw();
  });
  draw();
}

function renderCard(sw) {
  const id = normalizeId(sw.id);
  document.title = "#" + id + " · " + titleOf(sw);
  const p = sw.p1sSettings || {};
  const reorder = text(sw.reorderUrl);
  const colorFinish = [text(sw.color), text(sw.finish)].filter(Boolean).join(" · ");
  const link = location.origin + "/#" + encodeURIComponent(id);
  app.innerHTML =
    '<article class="card">' +
      '<div class="hero">' +
        '<span class="hero-dot"' + swatchStyle(sw) + ' aria-hidden="true"></span>' +
        '<div><p class="kicker">Swatch #' + esc(id) + '</p><h1>' + esc(titleOf(sw)) + '</h1></div>' +
      '</div>' +
      '<dl>' +
        row("ID", "#" + id) +
        row("Brand", sw.brand) +
        row("Material", sw.material) +
        row("Color / finish", colorFinish) +
        row("Diameter", diameterLabel(sw)) +
        row("Weight", sw.weight) +
        row("Mfr nozzle temp", sw.manufacturerNozzleTemp) +
        row("Mfr bed temp", sw.manufacturerBedTemp) +
        row("P1S nozzle", p.nozzleTemp) +
        row("P1S bed", p.bedTemp) +
        row("Plate", p.plate) +
        row("AMS slot", p.amsSlot) +
        row("Profile", p.profile) +
        row("P1S notes", p.notes) +
        row("Vendor", sw.vendor) +
        row("Notes", sw.notes) +
      '</dl>' +
      '<div class="actions">' +
        (reorder ? '<a class="btn primary" href="' + esc(reorder) + '" rel="noopener noreferrer">Reorder</a>' : "") +
        '<button class="btn" type="button" id="copy">Copy link</button>' +
        '<a class="btn" href="/">All Swatches</a>' +
      '</div>' +
    '</article>';
  const copy = document.getElementById("copy");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(link);
      copy.textContent = "Copied";
    } catch {
      copy.textContent = link;
    }
  });
}

function renderMissing(id) {
  document.title = "Swatch not found";
  app.innerHTML =
    '<article class="card"><p class="kicker">Swatch #' + esc(id) + '</p>' +
    '<h1>Not in the library</h1>' +
    '<p class="note">No swatch uses this ID yet.</p>' +
    '<div class="actions"><a class="btn" href="/">All Swatches</a></div></article>';
}

async function route() {
  try {
    const list = await loadSwatches();
    const id = requestedId();
    if (!id) {
      renderLibrary(list);
      return;
    }
    const sw = findSwatch(list, id);
    if (!sw) renderMissing(id);
    else renderCard(sw);
  } catch (err) {
    app.innerHTML = '<p class="status">Could not load the swatch library.</p>';
    console.error(err);
  }
}

window.addEventListener("hashchange", route);
window.addEventListener("popstate", route);
route();
