import { icon } from "./icons.js";
import { comparisonGroups } from "./comparison-data.js";

const maxBikes = 3;
const storageKey = "gumo:comparador:v1";
const colors = ["#c5f653", "#7ddbed", "#f9ae73"];
const presets = [
  {
    title: "Deportivas de 450",
    ids: ["qjmotor-srk-450-rr-2027-co", "kove-450rr-2027-co"],
  },
  {
    title: "Deportivas de media cilindrada",
    ids: [
      "kawasaki-ninja-500-abs-2025-estados-unidos",
      "honda-cbr500r-2025-estados-unidos",
    ],
  },
  {
    title: "Dos generaciones de la R6",
    ids: ["yamaha-r6-2006", "yamaha-r6-2017"],
  },
  {
    title: "Aventura en Colombia",
    ids: ["qjmotor-srt-800-rx-2027-co", "kove-800x-2027-co"],
  },
];
const metricOrder = [
  "power",
  "torque",
  "displacement",
  "wetWeight",
  "dryWeight",
  "seat",
  "tank",
];

export function comparisonHref(ids) {
  const params = new URLSearchParams();
  for (const id of ids.length ? ids : [""]) params.append("moto", id);
  return "#/comparar?" + params;
}

export function createComparison({
  catalog,
  main,
  photo,
  photoYear,
  saved,
  matches,
  escape,
  bikeHref,
  showDialog,
  modal,
  notice,
}) {
  const byId = new Map(catalog.map((m) => [m.id, m]));
  const brandList = [...new Set(catalog.map((m) => m.brand))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  let selected = [];
  let hasSelection = false;
  let differences = false;
  let originalValues = false;
  const normalizeIds = (ids) =>
    [...new Set(ids.filter((id) => byId.has(id)))].slice(0, maxBikes);

  function previousIds(fallback = presets[0].ids) {
    if (hasSelection) return selected.slice();
    try {
      const savedIds = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(savedIds)) return normalizeIds(savedIds);
    } catch {}
    return fallback;
  }

  function persist() {
    hasSelection = true;
    try {
      localStorage.setItem(storageKey, JSON.stringify(selected));
    } catch {}
  }

  function open(query) {
    const params = new URLSearchParams(query);
    document.title = "Comparador de motos · GUMO";
    selected = params.has("moto")
      ? normalizeIds(params.getAll("moto"))
      : previousIds();
    differences = false;
    originalValues = false;
    persist();
    render();
  }

  function fromBike(id) {
    if (!byId.has(id)) return;
    const ids = previousIds([]);
    if (ids.includes(id) || ids.length < maxBikes) {
      location.hash = comparisonHref(ids.includes(id) ? ids : [...ids, id]);
      return;
    }
    const options = ids
      .map((old, i) => {
        const m = byId.get(old);
        const next = ids.map((value, index) => (index === i ? id : value));
        return (
          '<li><a class="btn" href="' +
          comparisonHref(next) +
          '">' +
          escape(m.brand + " " + m.model + " · " + m.year) +
          "</a></li>"
        );
      })
      .join("");
    showDialog(
      "Elige qué moto cambiar",
      '<div class="cmp-picker"><p>Ya elegiste tres motos. Selecciona la que quieres sustituir.</p><ul class="cmp-replace">' +
        options +
        "</ul></div>",
    );
  }

  function renderSelection(ids, focus) {
    selected = normalizeIds(ids);
    persist();
    history.replaceState(null, "", comparisonHref(selected));
    render();
    main
      .querySelector(focus || ".cmp-lineup .cmp-add")
      ?.focus({ preventScroll: true });
  }

  function image(m, className = "") {
    const src = photo(m);
    return src
      ? '<img class="' +
          className +
          '" src="' +
          escape(src) +
          '" alt="" loading="lazy" decoding="async">'
      : icon("bike", 36);
  }

  function lineup(bikes) {
    const cards = bikes.map((m, i) => {
      const imageYear = photoYear(m);
      return (
        '<article class="cmp-bike" style="--bike-color:' +
        colors[i] +
        '">' +
        '<div class="cmp-bike-art"><a href="' +
        bikeHref(m) +
        '" aria-label="Ficha de ' +
        escape(m.brand + " " + m.model + " " + m.year) +
        '">' +
        image(m) +
        '</a><button type="button" class="cmp-remove" data-cmp-remove="' +
        i +
        '" aria-label="Quitar ' +
        escape(m.brand + " " + m.model + " " + m.year) +
        '" title="Quitar del comparador">' +
        icon("close", 16) +
        "</button></div>" +
        '<div class="cmp-bike-meta"><div class="cmp-bike-make">' +
        escape(m.brand) +
        '</div><h2 class="cmp-bike-heading"><a href="' +
        bikeHref(m) +
        '">' +
        escape(m.model) +
        "</a></h2><p>" +
        escape(m.year + " · " + m.market) +
        "</p>" +
        (imageYear && imageYear !== m.year
          ? '<span class="cmp-photo-note">Foto de referencia · ' +
            escape(imageYear) +
            "</span>"
          : "") +
        '<div class="cmp-bike-actions"><button type="button" data-cmp-pick="' +
        i +
        '" aria-label="Cambiar ' +
        escape(m.brand + " " + m.model) +
        '">' +
        icon("sliders", 15) +
        'Cambiar</button><a href="' +
        bikeHref(m) +
        '">Ver ficha</a></div></div></article>'
      );
    });
    const minimum = Math.max(2, cards.length);
    for (let i = cards.length; i < minimum; i++)
      cards.push(
        '<button type="button" class="cmp-add" data-cmp-pick="' +
          i +
          '">' +
          icon("plus", 26) +
          "<b>Añadir moto</b><span>Busca por marca, referencia o año</span></button>",
      );
    return (
      '<div class="cmp-lineup" style="--compare-count:' +
      minimum +
      '">' +
      cards.join("") +
      "</div>"
    );
  }

  function highlights(groups, bikes) {
    const available = groups.flatMap((g) => g.rows);
    const rows = metricOrder
      .map((id) => available.find((r) => r.id === id))
      .filter((r) => r?.metric?.values.filter(Number.isFinite).length >= 2)
      .slice(0, 6);
    if (!rows.length) return "";
    return (
      '<section class="cmp-section" aria-labelledby="cmp-metrics-title"><div class="cmp-section-head"><h2 id="cmp-metrics-title">Cifras clave</h2></div><div class="cmp-metrics">' +
      rows
        .map((row) => {
          const { values, unit, digits } = row.metric;
          const max = Math.max(...values.filter(Number.isFinite));
          const format = new Intl.NumberFormat("es-CO", {
            maximumFractionDigits: digits,
          });
          const bars = bikes
            .map((m, i) => {
              const v = values[i];
              const shown = Number.isFinite(v);
              const percent =
                shown && max > 0 ? Math.max(0, (v / max) * 100) : 0;
              return (
                '<div class="cmp-bar-row" style="--bike-color:' +
                colors[i] +
                '"><span class="cmp-short" title="' +
                escape(m.brand + " " + m.model + " " + m.year) +
                '">' +
                escape(
                  m.model +
                    (bikes.some(
                      (other, n) => i !== n && other.model === m.model,
                    )
                      ? " " + m.year
                      : ""),
                ) +
                '</span><span class="cmp-track" aria-hidden="true"><span class="cmp-fill" style="width:' +
                percent.toFixed(2) +
                '%"></span></span><b class="cmp-value">' +
                (shown ? escape(format.format(v) + " " + unit) : "—") +
                "</b></div>"
              );
            })
            .join("");
          return (
            '<article class="cmp-metric"><h3 class="cmp-metric-label">' +
            escape(row.label) +
            "</h3>" +
            bars +
            "</article>"
          );
        })
        .join("") +
      "</div></section>"
    );
  }

  function technical(groups, bikes) {
    return (
      '<section class="cmp-section" aria-labelledby="cmp-table-title"><div class="cmp-section-head"><h2 id="cmp-table-title">Ficha frente a ficha</h2><div class="cmp-toolbar">' +
      '<label><input type="checkbox" data-cmp-differences> Solo diferencias</label><label><input type="checkbox" data-cmp-original> Cifras de origen</label></div></div>' +
      '<p class="cmp-method">El verde destaca más potencia, más par o menos peso entre mediciones comparables. El guion indica que la ficha no publica el dato.</p>' +
      '<nav class="cmp-jump" aria-label="Secciones del comparador">' +
      groups
        .map(
          (g) =>
            '<button type="button" data-cmp-jump="' +
            escape(g.id) +
            '">' +
            icon(g.icon, 15) +
            escape(g.title) +
            "</button>",
        )
        .join("") +
      '</nav><div id="cmp-table" style="--compare-count:' +
      bikes.length +
      '"></div></section>'
    );
  }

  function metricDifference(row, index) {
    const { values, unit, digits, direction } = row.metric;
    const lower = direction === "lower";
    if (values.length !== 2) return lower ? "Menor valor" : "Mayor valor";
    const difference = Math.abs(values[index] - values[1 - index]);
    const format = new Intl.NumberFormat("es-CO", {
      maximumFractionDigits: digits,
    });
    return (lower ? "−" : "+") + format.format(difference) + " " + unit;
  }

  function comparisonTable(groups, bikes) {
    const table = main.querySelector("#cmp-table");
    const usable = groups
      .map((g) => ({
        ...g,
        rows: differences ? g.rows.filter((r) => r.differs) : g.rows,
      }))
      .filter((g) => g.rows.length);
    for (const btn of main.querySelectorAll("[data-cmp-jump]")) {
      btn.hidden = !usable.some((g) => g.id === btn.dataset.cmpJump);
    }
    const count = usable.reduce((total, group) => total + group.rows.length, 0);
    if (!count) {
      table.innerHTML =
        '<p class="cmp-status" role="status">Las fichas no contienen diferencias comparables con este filtro.</p>';
      return;
    }
    const headers = bikes
      .map(
        (m, i) =>
          '<th role="columnheader" scope="col" style="--bike-color:' +
          colors[i] +
          '"><span>' +
          escape(m.brand) +
          "</span><strong>" +
          escape(m.model) +
          "</strong><small>" +
          escape(m.year) +
          "</small></th>",
      )
      .join("");
    const contents = usable
      .map(
        (g) =>
          '<tbody role="rowgroup" id="cmp-sec-' +
          escape(g.id) +
          '"><tr role="row" class="cmp-group"><th role="rowheader" colspan="' +
          (bikes.length + 1) +
          '" scope="rowgroup">' +
          icon(g.icon, 17) +
          escape(g.title) +
          "</th></tr>" +
          g.rows
            .map(
              (row) =>
                '<tr role="row" class="cmp-spec"><th role="rowheader" scope="row">' +
                escape(row.label) +
                "</th>" +
                row.values
                  .map((v, i) => {
                    if (v == null || v === "")
                      return '<td role="cell" class="cmp-missing"><span aria-label="Sin dato">—</span></td>';
                    const best = row.best?.includes(i);
                    const sourceValue = originalValues
                      ? (row.originals?.[i] ?? v)
                      : v;
                    return (
                      '<td role="cell"' +
                      (best ? ' class="cmp-best"' : "") +
                      ">" +
                      escape(sourceValue) +
                      (best
                        ? '<small class="cmp-delta">' +
                          icon("check", 13) +
                          escape(metricDifference(row, i)) +
                          "</small>"
                        : "") +
                      "</td>"
                    );
                  })
                  .join("") +
                "</tr>",
            )
            .join("") +
          "</tbody>",
      )
      .join("");
    table.innerHTML =
      '<p class="cmp-table-count" role="status">' +
      count +
      " características" +
      (differences ? " con diferencias" : "") +
      '</p><div class="cmp-table-wrap"><table class="cmp-table" role="table" aria-label="Especificaciones de las motocicletas seleccionadas"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Característica</th>' +
      headers +
      "</tr></thead>" +
      contents +
      "</table></div>";
  }

  function sourceList(bikes) {
    return (
      '<section class="cmp-section" aria-labelledby="cmp-source-title"><div class="cmp-section-head"><h2 id="cmp-source-title">Fuentes y documentación</h2></div>' +
      '<div class="cmp-source-list" style="--compare-count:' +
      bikes.length +
      '">' +
      bikes
        .map((m, i) => {
          const items = (m.sources || [])
            .map(
              (s) =>
                '<li><a href="' +
                escape(s.url) +
                '" target="_blank" rel="noopener noreferrer">' +
                escape(s.label) +
                "</a></li>",
            )
            .join("");
          return (
            '<article style="--bike-color:' +
            colors[i] +
            '"><h3>' +
            escape(m.brand + " " + m.model) +
            "</h3><p>" +
            escape(m.year + " · " + m.market) +
            "</p><ul>" +
            items +
            '</ul><div class="cmp-doc-links"><a href="' +
            bikeHref(m, "manuales") +
            '">Manuales</a><a href="' +
            bikeHref(m, "despiece") +
            '">Despiece</a><a href="' +
            bikeHref(m, "fallas") +
            '">Campañas</a></div></article>'
          );
        })
        .join("") +
      "</div></section>"
    );
  }

  function similarBikes() {
    if (selected.length !== 1) return [];
    const m = byId.get(selected[0]);
    const cc = (bike) =>
      comparisonGroups([bike])
        .find((group) => group.id === "motor")
        ?.rows.find((row) => row.id === "displacement")?.metric?.values[0];
    const base = cc(m);
    const candidates = catalog.filter(
      (other) =>
        other.id !== m.id &&
        ((other.family && other.family === m.family) ||
          other.category === m.category),
    );
    return candidates
      .map((other) => {
        const displacement = cc(other);
        const gap =
          Number.isFinite(base) && Number.isFinite(displacement)
            ? Math.abs(base - displacement)
            : Infinity;
        return { other, gap };
      })
      .sort(
        (a, b) =>
          Number(b.other.market === m.market) -
            Number(a.other.market === m.market) ||
          (a.gap === b.gap
            ? Math.abs(a.other.year - m.year) - Math.abs(b.other.year - m.year)
            : a.gap - b.gap),
      )
      .slice(0, 2)
      .map(({ other }) => ({
        title: other.brand + " " + other.model + " · " + other.year,
        ids: [m.id, other.id],
      }));
  }

  function suggestions() {
    const contextual = similarBikes();
    const entries = [
      ...contextual,
      ...presets.filter(
        ({ ids }) =>
          ids.every((id) => byId.has(id)) &&
          !(
            selected.length === ids.length &&
            ids.every((id) => selected.includes(id))
          ) &&
          !contextual.some((pair) => ids.every((id) => pair.ids.includes(id))),
      ),
    ].slice(0, 4);
    return (
      '<section class="cmp-section cmp-suggestions" aria-labelledby="cmp-presets-title"><div class="cmp-section-head"><h2 id="cmp-presets-title">Comparaciones sugeridas</h2></div><div class="cmp-pairs">' +
      entries
        .map(({ title, ids }) => {
          const pair = ids.map((id) => byId.get(id));
          return (
            '<a class="cmp-pair" href="' +
            comparisonHref(ids) +
            '"><div class="cmp-pair-photos">' +
            pair.map((m) => "<span>" + image(m) + "</span>").join("") +
            '</div><div class="cmp-pair-meta"><h3>' +
            escape(title) +
            "</h3><p>" +
            escape(
              pair
                .map(
                  (m) =>
                    m.model +
                    (pair[0].model === pair[1].model ? " " + m.year : ""),
                )
                .join(" vs. "),
            ) +
            "</p></div></a>"
          );
        })
        .join("") +
      "</div></section>"
    );
  }

  function render() {
    const bikes = selected.map((id) => byId.get(id));
    const groups = bikes.length > 1 ? comparisonGroups(bikes) : [];
    main.innerHTML =
      '<div class="cmp-page"><section class="cmp-hero"><div><div class="cmp-eyebrow">' +
      icon("compare", 17) +
      " Comparador GUMO</div>" +
      "<h1>Motos frente a frente</h1><p>Compara hasta tres motos por referencia, año y mercado.</p></div>" +
      '<div class="cmp-hero-mark" aria-hidden="true"><span>VS</span></div></section>' +
      '<div class="cmp-actions"><div><strong>Tu selección</strong><span class="cmp-rate">' +
      bikes.length +
      " de " +
      maxBikes +
      "</span></div><div>" +
      (bikes.length > 0
        ? '<button type="button" class="btn" data-cmp-copy>' +
          icon("share", 16) +
          'Copiar enlace</button><button type="button" class="cmp-clear" data-cmp-clear>Limpiar</button>'
        : "") +
      "</div></div>" +
      lineup(bikes) +
      (bikes.length === 2
        ? '<button type="button" class="btn cmp-third" data-cmp-pick="2">' +
          icon("plus", 16) +
          "Añadir tercera moto</button>"
        : "") +
      (bikes.length < 2
        ? '<p class="cmp-status">Elige al menos dos motos para ver sus fichas lado a lado.</p>'
        : highlights(groups, bikes) +
          technical(groups, bikes) +
          sourceList(bikes)) +
      suggestions() +
      "</div>";
    if (bikes.length > 1) {
      const onlyDifferences = main.querySelector("[data-cmp-differences]");
      const fromSource = main.querySelector("[data-cmp-original]");
      onlyDifferences.checked = differences;
      fromSource.checked = originalValues;
      comparisonTable(groups, bikes);
      onlyDifferences.onchange = () => {
        differences = onlyDifferences.checked;
        comparisonTable(groups, bikes);
      };
      fromSource.onchange = () => {
        originalValues = fromSource.checked;
        comparisonTable(groups, bikes);
      };
    }
    main.querySelector(".cmp-page").onclick = onClick;
  }

  function picker(index) {
    const replace = selected[index];
    showDialog(
      replace ? "Cambiar motocicleta" : "Añadir al comparador",
      '<div class="cmp-picker"><div class="cmp-picker-filters"><label class="field">Buscar<input autofocus type="search" data-cmp-query placeholder="Ej. R6 2006, KOVE 450 o QJMOTOR" autocomplete="off"></label>' +
        '<label class="field">Marca<select data-cmp-brand><option value="">Todas</option>' +
        brandList.map((s) => "<option>" + escape(s) + "</option>").join("") +
        '</select></label><label class="field">Año<select data-cmp-year><option value="">Todos</option></select></label></div>' +
        '<div class="cmp-picker-controls"><p class="cmp-picker-note" role="status"></p><label><input type="checkbox" data-cmp-saved> Mi garaje</label></div>' +
        '<ul class="cmp-picker-results" aria-label="Motocicletas encontradas"></ul></div>',
    );
    const el = modal.querySelector(".cmp-picker");
    const query = el.querySelector("[data-cmp-query]");
    const brand = el.querySelector("[data-cmp-brand]");
    const year = el.querySelector("[data-cmp-year]");
    const fromSaved = el.querySelector("[data-cmp-saved]");
    const results = el.querySelector(".cmp-picker-results");
    const note = el.querySelector(".cmp-picker-note");

    function years() {
      const previous = year.value;
      const options = [
        ...new Set(
          catalog
            .filter((m) => !brand.value || m.brand === brand.value)
            .map((m) => m.year),
        ),
      ].sort((a, b) => b - a);
      year.replaceChildren(
        new Option("Todos", ""),
        ...options.map((n) => new Option(n, n)),
      );
      if (options.includes(Number(previous))) year.value = previous;
    }

    function update() {
      const found = catalog.filter(
        (m) =>
          (!brand.value || brand.value === m.brand) &&
          (!year.value || Number(year.value) === m.year) &&
          (!fromSaved.checked || saved(m.id)) &&
          matches(m, query.value.trim()),
      );
      found.sort(
        (a, b) =>
          a.brand.localeCompare(b.brand, "es") ||
          a.model.localeCompare(b.model, "es") ||
          b.year - a.year,
      );
      note.textContent =
        found.length === 1 ? "1 edición" : found.length + " ediciones";
      results.innerHTML = found.length
        ? found
            .map((m) => {
              const used = selected.includes(m.id);
              return (
                '<li><button type="button" class="cmp-result" data-cmp-choice="' +
                escape(m.id) +
                '"' +
                (used ? " disabled" : "") +
                '><span class="cmp-result-photo">' +
                image(m) +
                "</span><span><strong>" +
                escape(m.brand + " " + m.model) +
                "</strong><small>" +
                escape(m.year + " · " + m.market + " · " + m.category) +
                '</small></span><span class="cmp-picked">' +
                (used ? "<span>En comparación</span>" : icon("plus", 18)) +
                "</span></button></li>"
              );
            })
            .join("")
        : '<li class="cmp-status">No hay motos que coincidan con tu búsqueda.</li>';
      results.scrollTop = 0;
    }

    brand.onchange = () => {
      years();
      update();
    };
    year.onchange = fromSaved.onchange = query.oninput = update;
    query.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        results.querySelector("button:not(:disabled)")?.click();
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        results.querySelector("button:not(:disabled)")?.focus();
      }
    };
    results.onclick = (e) => {
      const value = e.target.closest("[data-cmp-choice]")?.dataset.cmpChoice;
      if (!value) return;
      const ids = selected.slice();
      ids.splice(index, 1, value);
      modal.close();
      renderSelection(ids, '[data-cmp-pick="' + index + '"]');
    };
    years();
    update();
    query.focus();
  }

  async function copy() {
    const url = new URL(comparisonHref(selected), location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      notice("Enlace de la comparación copiado");
    } catch {
      showDialog(
        "Enlace de la comparación",
        '<div class="cmp-picker"><label class="field">Copia esta dirección<input readonly value="' +
          escape(url) +
          '"></label></div>',
      );
      modal.querySelector("input").select();
    }
  }

  function onClick(e) {
    const button = e.target.closest("button");
    if (!button) return;
    const { cmpPick, cmpRemove, cmpJump, cmpCopy, cmpClear } = button.dataset;
    if (cmpPick !== undefined) picker(Number(cmpPick));
    else if (cmpRemove !== undefined) {
      const index = Number(cmpRemove);
      const remaining = selected.filter((_, i) => i !== index);
      renderSelection(
        remaining,
        '[data-cmp-pick="' +
          Math.min(index, remaining.length) +
          '"], .cmp-clear',
      );
    } else if (cmpJump)
      main
        .querySelector("#cmp-sec-" + CSS.escape(cmpJump))
        ?.scrollIntoView({ block: "start" });
    else if (cmpCopy !== undefined) copy();
    else if (cmpClear !== undefined) renderSelection([]);
  }

  return { open, fromBike };
}
