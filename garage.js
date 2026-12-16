import { comparisonHref, createComparison } from "./comparison.js";
import { icon } from "./icons.js";
import {
  r62006OemCatalogue,
  r62006OemEdition,
  r62006OemOccurrences,
} from "./r6-2006-oem.js";
import {
  paintPreviewKey,
  yamahaR62006,
  yamahaR62014,
} from "./paint-preview-key.js";

const main = document.querySelector("#main");
const modal = document.querySelector("#overlay");
const modalContent = document.querySelector("#dialog-content");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (s) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        s
      ],
  );
const fold = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const compact = (s) => fold(s).replaceAll(" ", "");
const number = (n) => new Intl.NumberFormat("es-CO").format(n);
const link = (url, label, cls = "") =>
  '<a class="' +
  cls +
  '" href="' +
  esc(url) +
  '" target="_blank" rel="noopener noreferrer">' +
  esc(label) +
  "</a>";
const getJson = async (path) => {
  const response = await fetch(path);
  if (!response.ok) throw Error(path);
  return response.json();
};
const tabs = [
  ["ficha", "grid", "Ficha técnica"],
  ["despiece", "layers", "Despiece"],
  ["manuales", "book", "Manuales"],
  ["fallas", "warning", "Fallas y campañas"],
  ["evolucion", "history", "Evolución"],
];
const selectedEditions = new Map();
const defaultId = yamahaR62006;
const kinds = {
  manual: "Manual del fabricante",
  despiece: "Catálogo ilustrado",
  buscador: "Buscador oficial",
  consulta: "Consulta con la marca",
  portal: "Portal oficial",
  documento: "Documento",
};
let partsIndex = {},
  partsLimit = 12,
  partInitial = "",
  ownerReports = {};
let comparison,
  r6,
  annual,
  media,
  catalog,
  library,
  photos = {},
  catalogViews = {},
  posterRevisions = {},
  disposePhotos,
  saved = new Set(),
  current,
  activeTab = "ficha",
  route = "garage",
  tabScroll = 0,
  searchState = {},
  disposeViewer,
  activatePaintViewer,
  studioView,
  viewerTicket = 0;
try {
  saved = new Set(
    JSON.parse(localStorage.getItem("gumo-guardadas-v1") || "[]"),
  );
} catch {}
function studioName(m, short = false) {
  if (m.visualMode !== "documentary") return short ? "3D" : "Ver modelo 3D";
  if (catalogViews[m.id]?.kind === "orbit")
    return short ? "360°" : "Ver fotos en 360°";
  return short ? "Fotos" : "Ver galería";
}
function bikeHref(m, t = "ficha") {
  if (t === "3d" && m.visualMode === "documentary")
    t = catalogViews[m.id]?.kind === "orbit" ? "360" : "galeria";
  return "#/moto/" + encodeURIComponent(m.id) + (t === "ficha" ? "" : "/" + t);
}
const r6id = (y) => "yamaha-r6-" + y;
const r6Years = () => [...r6.years, { year: 2021, parts: [] }];
function buildR6(y) {
  const year = y.year,
    edition = r6.editions.find((x) => x.year === year);
  const generation = r6.generationRanges.find((g) => {
    const [a, b] = g.years.split("–").map(Number);
    return year >= a && year <= b;
  });
  const studioPhotoAvailable =
    (year === 2006 || year === 2014) && photos[r6id(year)];
  const image = studioPhotoAvailable
    ? null
    : media.images.find((x) => x.year === year) ||
      media.images
        .filter(
          (x) =>
            generation &&
            x.year >= Number(generation.years.slice(0, 4)) &&
            x.year <= Number(generation.years.slice(-4)),
        )
        .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))[0];
  const man = r6.manuals
    .filter((x) => x.year === year)
    .map((x) => ({
      label: x.title + " · " + x.code,
      url: x.url,
      kind: "manual",
    }));
  const sources = [
    { label: "Historia de la YZF-R6 · Yamaha Motor", url: r6.source },
  ];
  if (y.specUrl)
    sources.unshift({ label: "Ficha Yamaha · " + year, url: y.specUrl });
  if (year === 2014)
    sources.push({
      label: "Catálogo Yamaha · 2CX7 / 2CX8 y código de pintura 0564",
      url: "https://www.incolmotos-yamaha.com.co/wp-content/uploads/2018/08/R6_2014.pdf",
    });
  if (edition?.source && !sources.some((s) => s.url === edition.source))
    sources.unshift({
      label: "Archivo del fabricante · " + year,
      url: edition.source,
    });
  man.push({
    label: "Buscador de manuales · Yamaha Motor España",
    url: "https://www.yamaha-motor.eu/es/es/service-support/owner-manuals/",
    kind: "buscador",
  });
  const specs = edition ? { ...edition.specs } : { ...(annual[year] || {}) };
  if (!specs.Cilindrada && specs["Cilindrada nominal"])
    specs.Cilindrada = specs["Cilindrada nominal"];
  const parts = y.parts.map((p) => ({
    label: p.title,
    url: p.url,
    kind: "despiece",
    code: p.code,
  }));
  parts.push({
    label: "Catálogo de recambios · Yamaha Motor Europa",
    url: r6.officialParts,
    kind: "buscador",
  });
  const market =
    edition?.market || (annual[year] ? "Europa" : "Según código de variante");
  return {
    id: r6id(year),
    family: "r6",
    brand: "Yamaha",
    model: year === 2021 ? "YZF-R6 RACE" : "YZF-R6",
    year,
    category: "Supersport",
    market,
    generation,
    changes: edition?.description || "",
    summary:
      year === 2006
        ? "La tercera generación de la R6 estrenó acelerador electrónico YCC-T y un cuatro cilindros que entrega 127 CV a 14.500 rpm."
        : year === 2014
          ? "La ficha técnica corresponde a Europa. El visor representa la versión estadounidense 2CX7 en azul y blanco, con el carenado de la revisión de 2008."
          : null,
    specs,
    parts,
    manuals: man,
    sources,
    issues: r6.recalls.filter((i) => i.years.includes(year)),
    oem: r6.parts.filter((p) => p.year === year),
    image: image ? "assets/media/" + image.file : "",
    photoCredit: image,
  };
}

function related() {
  return catalog
    .filter((x) =>
      current.family
        ? x.family === current.family
        : x.brand === current.brand && x.model === current.model,
    )
    .sort((a, b) => a.year - b.year);
}
const studioPoster = (m) =>
  m.visualMode === "documentary"
    ? currentPhoto(m)
    : "assets/studio/catalog/" +
      encodeURIComponent(m.id) +
      ".webp" +
      (posterRevisions[m.id]
        ? "?rev=" + encodeURIComponent(posterRevisions[m.id])
        : "");
function currentPhoto(m) {
  return photos[m.id]?.file || m.image || photos[m.id]?.url || "";
}
function updateCount() {
  document.querySelector("#saved-count").textContent = saved.size
    ? String(saved.size)
    : "";
}
function notice(message) {
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => el.classList.remove("show"), 2200);
}
function bread(...items) {
  return (
    '<div class="crumb"><a href="#/catalogo">Catálogo</a>' +
    items
      .map(
        (v, i) =>
          icon("chev", 10) +
          (i === items.length - 1 ? "<span>" + esc(v) + "</span>" : v),
      )
      .join("") +
    "</div>"
  );
}
function empty(title, body, action = "") {
  return (
    '<div class="empty"><h3>' +
    esc(title) +
    "</h3><p>" +
    esc(body) +
    "</p>" +
    action +
    "</div>"
  );
}
function stage(m) {
  const photo = currentPhoto(m),
    hero = m.id === defaultId && !photos[m.id],
    example = m.photoCredit && m.photoCredit.year !== m.year,
    isRealPhoto = m.photoCredit && !hero && m.photoCredit.year !== 2006;
  const word = m.family === "r6" ? "R6" : m.model.split(" ")[0].slice(0, 6);
  return (
    '<div class="stage ' +
    (isRealPhoto ? "photo" : "") +
    '"><span aria-hidden="true" class="ghost ' +
    (word.length > 3 ? "ghost-small" : "") +
    '">' +
    esc(word) +
    '</span><i class="marker m1"></i><i class="marker m2"></i><i class="marker m3"></i>' +
    (photo
      ? '<img class="' +
        (isRealPhoto ? "hero-photo" : "stage-img") +
        '" data-stage-image alt="' +
        esc(m.brand + " " + m.model + " " + (m.photoCredit?.year || m.year)) +
        '" src="' +
        esc(photo) +
        '">'
      : '<button data-act="viewer" class="no-photo">' +
        icon("cube", 50) +
        "<p>" +
        studioName(m) +
        "</p></button>") +
    '<span class="view-label">' +
    icon(photo ? "camera" : "layers", 14) +
    (hero
      ? "VISTA DE ESTUDIO"
      : example
        ? "VISTA DE LA GENERACIÓN"
        : photo
          ? "VISTA DEL MODELO"
          : "ESQUEMA MECÁNICO") +
    '</span><span class="stage-caption">' +
    (hero
      ? "RECREACIÓN VISUAL"
      : example
        ? "REFERENCIA VISUAL · " + m.photoCredit.year
        : photo
          ? "IMAGEN DE REFERENCIA"
          : "VISTA POR CONJUNTOS") +
    '</span><div class="view-tools">' +
    (photo
      ? '<button class="tool" data-act="photo" title="Ampliar imagen" aria-label="Ampliar imagen">' +
        icon("expand", 16) +
        "</button>"
      : "") +
    "</div></div>"
  );
}
function hero(m) {
  const years = related(),
    yearTag =
      years.length > 1
        ? '<label class="tag year-tag">' +
          icon("calendar", 13) +
          '<select id="bike-year" aria-label="Cambiar año de la moto">' +
          years
            .map(
              (x) =>
                "<option " +
                (x.id === m.id ? "selected " : "") +
                'value="' +
                esc(x.id) +
                '">' +
                x.year +
                "</option>",
            )
            .join("") +
          "</select>" +
          icon("down", 11) +
          "</label>"
        : '<span class="tag">' + icon("calendar", 13) + m.year + "</span>";
  const desc = m.summary || m.changes || "";
  return (
    '<section class="hero model-hero"><div class="identity"><div class="eyebrow">' +
    esc(m.brand) +
    '</div><h1 class="bike-title ' +
    (m.model.length > 12 ? "long" : "") +
    '">' +
    esc(m.model) +
    '</h1><div class="tags">' +
    yearTag +
    '<span class="tag category">' +
    esc(m.category) +
    '</span><span class="tag">' +
    icon("globe", 13) +
    esc(m.market) +
    "</span></div>" +
    (desc ? '<p class="summary">' + esc(desc) + "</p>" : "") +
    '<div class="actions"><button class="btn primary" data-act="viewer">' +
    icon(m.visualMode === "documentary" ? "camera" : "cube", 18) +
    studioName(m) +
    '</button><button class="btn ' +
    (saved.has(m.id) ? "saved" : "") +
    '" data-act="save" aria-pressed="' +
    saved.has(m.id) +
    '">' +
    icon(saved.has(m.id) ? "check" : "bookmark", 16) +
    (saved.has(m.id) ? "En mi garaje" : "Añadir a mi garaje") +
    '</button><button type="button" class="btn" data-act="compare">' +
    icon("compare", 16) +
    "Comparar</button></div></div>" +
    stage(m) +
    "</section>"
  );
}
function paintThumbnail(id) {
  try {
    const src = localStorage.getItem(paintPreviewKey(id));
    return src &&
      src.length <= 80000 &&
      /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(src)
      ? src
      : "";
  } catch {
    return "";
  }
}
window.addEventListener("gumo-paint-preview", () => {
  if (route === "garaje") renderResults();
});
function familyKey(m) {
  return m.brand + "/" + m.model;
}

function card(groups) {
  const selected =
    groups.find((m) => m.id === selectedEditions.get(familyKey(m))) ||
    groups[0];
  const m = selected,
    savedHere = saved.has(m.id);
  const customThumb = route === "garaje" ? paintThumbnail(m.id) : "";
  const inStudio = searchState.vista === "3d" && route === "catalogo";
  const photo = customThumb || (inStudio ? studioPoster(m) : currentPhoto(m));
  const desc = m.brand + " " + m.model + " " + m.year;
  const likeLabel =
    (savedHere ? "Quitar " : "Añadir ") +
    desc +
    (savedHere ? " de mi garaje" : " a mi garaje");
  const years = [...groups].sort((a, b) => b.year - a.year);
  const yearControl =
    years.length === 1
      ? '<span class="edition-date">' +
        icon("calendar", 14) +
        esc(m.year) +
        "</span>"
      : '<label class="card-year">' +
        icon("calendar", 14) +
        '<select data-card-year aria-label="Año de ' +
        esc(m.brand + " " + m.model) +
        '">' +
        years
          .map(
            (x) =>
              '<option value="' +
              esc(x.id) +
              '" ' +
              (x.id === m.id ? "selected" : "") +
              ">" +
              x.year +
              "</option>",
          )
          .join("") +
        "</select>" +
        icon("down", 12) +
        "</label>";
  const cc = String(
    m.specs.Cilindrada || m.specs["Cilindrada nominal"] || "",
  ).replace(/\s*(cm3|cc|cm³)/i, " cm³");
  const art = photo
    ? '<img class="catalog-image" loading="lazy" decoding="async" src="' +
      esc(photo) +
      '" alt="">'
    : '<span class="bike-fallback">' + icon("bike", 40) + "</span>";
  const type =
    (inStudio && m.visualMode !== "documentary") ||
    customThumb ||
    (m.photoCredit && m.photoCredit.year !== 2006) ||
    photos[m.id]?.fullFrame
      ? " archival"
      : "";
  return (
    '<article class="catalog-card' +
    type +
    '" data-card="' +
    esc(m.id) +
    '"><div class="card-visual"><a href="' +
    bikeHref(m, inStudio ? "3d" : "ficha") +
    '" tabindex="-1" aria-hidden="true">' +
    art +
    '</a><a class="card-studio" href="' +
    bikeHref(m, "3d") +
    '" aria-label="' +
    esc(studioName(m) + " · " + desc) +
    '">' +
    icon(m.visualMode === "documentary" ? "camera" : "cube", 14) +
    studioName(m, true) +
    '</a><button type="button" class="card-fave ' +
    (savedHere ? "is-saved" : "") +
    '" data-act="save" data-bike="' +
    esc(m.id) +
    '" aria-label="' +
    esc(likeLabel) +
    '" title="' +
    esc(likeLabel) +
    '" aria-pressed="' +
    savedHere +
    '">' +
    icon("bookmark", 17) +
    '</button></div><div class="card-info"><span class="card-make">' +
    esc(m.brand) +
    '</span><h3><a href="' +
    bikeHref(m) +
    '">' +
    esc(m.model) +
    '</a></h3><div class="card-spec">' +
    esc(m.category) +
    (cc ? " <span>·</span> " + esc(cc) : "") +
    '</div><div class="card-foot">' +
    yearControl +
    '<div class="card-end"><button type="button" class="card-compare" data-act="compare" data-bike="' +
    esc(m.id) +
    '" title="Comparar ' +
    esc(desc) +
    '" aria-label="Comparar ' +
    esc(desc) +
    '">' +
    icon("compare", 16) +
    '</button><a class="card-detail" href="' +
    bikeHref(m) +
    '" aria-label="Ver ficha de ' +
    esc(desc) +
    '">Ver ficha</a></div></div></div></article>'
  );
}

function renderDetail() {
  const m = current;
  const selected = tabs.find((x) => x[0] === activeTab) || tabs[0];
  activeTab = selected[0];
  document.title = m.brand + " " + m.model + " " + m.year + " · GUMO";
  main.innerHTML =
    bread(
      '<a href="#/catalogo?marca=' +
        encodeURIComponent(m.brand) +
        '">' +
        esc(m.brand) +
        "</a>",
      m.model,
    ) +
    '<div id="hero">' +
    hero(m) +
    '</div><nav class="tabs" aria-label="Secciones de la ficha">' +
    tabs
      .map(
        ([id, ic, name]) =>
          '<a class="tab ' +
          (activeTab === id ? "active" : "") +
          '" ' +
          (activeTab === id ? 'aria-current="page" ' : "") +
          'href="' +
          bikeHref(m, id) +
          '">' +
          icon(ic, 17) +
          name +
          "</a>",
      )
      .join("") +
    '</nav><div class="content-layout"><section id="tab-content">' +
    {
      ficha: specPanel,
      despiece: partsPanel,
      manuales: manualPanel,
      fallas: issuesPanel,
      evolucion: historyPanel,
    }[activeTab]() +
    "</section>" +
    "</div>";
  const el = main.querySelector(".tabs");
  el.scrollLeft = tabScroll;
  if (activeTab === "despiece") drawParts();
}
function stats(m) {
  const specs = m.specs || {},
    entries = Object.entries(specs);
  const find = (re) => entries.find(([k]) => re.test(k));
  const defs = [
    ["engine", "Cilindrada", /^Cilindrada/i],
    ["power", "Potencia máxima", /^Potencia/i],
    ["torque", "Par máximo", /^(Par máximo|Torque|Par motor)/i],
    ["weight", "Peso", /^Peso/i],
  ];
  return (
    '<div class="stats">' +
    defs
      .map(([ic, label, re]) => {
        const found = find(re);
        let num = "—",
          unit = "",
          title = "Dato pendiente de documentación";
        if (found) {
          let s = String(found[1]);
          if (ic === "power" && s.match(/\(([\d.,]+)\s*(CV|PS)\)/i))
            s = s
              .match(/\(([\d.,]+)\s*(CV|PS)\)/i)
              .slice(1)
              .join(" ");
          const match = s.match(/([\d]+(?:[.,]\d+)?)\s*([a-záéíóúA-Z³0-9·-]*)/);
          if (match) {
            num = match[1];
            unit = (match[2] || "")
              .replace(/^cm3$/i, "cm³")
              .replace(/^nm$/i, "Nm")
              .replace(/^kg$/i, "kg");
            if (ic === "engine" && !unit) unit = "cm³";
          }
          title = found[0] + " · " + found[1];
          if (ic === "weight")
            label =
              found[0] === "Peso en seco"
                ? "Peso en seco"
                : found[0] === "Peso en orden de marcha"
                  ? "Peso en marcha"
                  : "Peso declarado";
        }
        return (
          '<div class="stat" title="' +
          esc(title) +
          '">' +
          icon(ic, 21) +
          '<div class="stat-val">' +
          esc(num) +
          '<span class="unit">' +
          esc(unit) +
          '</span></div><div class="stat-name">' +
          esc(label) +
          "</div></div>"
        );
      })
      .join("") +
    "</div>"
  );
}
function head(s, meta = "") {
  return (
    '<div class="section-head"><h2>' +
    esc(s) +
    "</h2>" +
    (meta ? "<small>" + esc(meta) + "</small>" : "") +
    "</div>"
  );
}
function belongsToBike(ref, m) {
  return (
    ref.catalogIds?.includes(m.id) ||
    ref.key === m.id ||
    (m.id === r6id(2021) && ref.key === "yamaha-r6-race")
  );
}
function referenceEmbed(ref) {
  if (!ref.embed) return "";
  const url = new URL(ref.embed);
  if (
    url.hostname === "sketchfab.com" ||
    url.hostname.endsWith(".sketchfab.com")
  ) {
    for (const [key, value] of Object.entries({
      autostart: "1",
      preload: "1",
      ui_infos: "0",
      dnt: "1",
    }))
      url.searchParams.set(key, value);
  }
  return url.href;
}
function piecePhotos(m) {
  return (media.detailPhotos?.[m.id] || []).filter(
    (v) => v.file || /\.(?:jpe?g|png|webp|avif)(?:[?#]|$)/i.test(v.source),
  );
}
function pieceGalleryRow(m) {
  const photos = piecePhotos(m);
  if (!photos.length) return "";
  return (
    '<button class="doc-row" data-act="piece-gallery"><span class="tile-icon">' +
    icon("camera", 18) +
    '</span><span class="row-copy"><b>Fotografías de las piezas</b><small>' +
    esc(
      photos.length +
        (photos.length === 1 ? " fotografía" : " fotografías") +
        " · " +
        (photos[0].author || m.brand),
    ) +
    "</small></span>" +
    icon("chev", 14) +
    "</button>"
  );
}
function showPieceGallery() {
  if (!current) return;
  const photos = piecePhotos(current);
  if (!photos.length) return;
  showDialog(
    "Piezas · " + current.brand + " " + current.model + " " + current.year,
    '<div class="piece-browser"><label class="field">Fotografía<select id="piece-photo-select">' +
      photos
        .map(
          (v, i) => '<option value="' + i + '">' + esc(v.title) + "</option>",
        )
        .join("") +
      '</select></label><div class="piece-image"></div><div class="studio-source"></div><p class="piece-evidence"></p></div>',
    true,
  );
  const select = modalContent.querySelector("#piece-photo-select");
  const frame = modalContent.querySelector(".piece-image");
  const credit = modalContent.querySelector(".studio-source");
  function view() {
    const photo = photos[select.selectedIndex];
    const evidence = modalContent.querySelector(".piece-evidence");
    evidence.textContent = photo.note || "";
    const img = document.createElement("img");
    img.alt = photo.title;
    img.referrerPolicy = "strict-origin-when-cross-origin";
    img.addEventListener(
      "error",
      () => {
        if (!frame.contains(img)) return;
        frame.innerHTML =
          "<p>Consulta esta fotografía en su página de origen.</p>" +
          link(
            photo.catalogSource || photo.source,
            "Abrir la fotografía en origen",
            "text-link",
          );
      },
      { once: true },
    );
    frame.replaceChildren(img);
    img.src = photo.file
      ? photo.file.includes("/")
        ? photo.file
        : "assets/media/" + photo.file
      : photo.source;
    credit.innerHTML =
      "<span>" +
      esc(
        select.selectedIndex + 1 + " / " + photos.length + " · " + photo.title,
      ) +
      "</span>" +
      link(
        photo.catalogSource || photo.source,
        [photo.author, photo.year || photo.catalogYear]
          .filter(Boolean)
          .join(" · ") || "Ver fuente",
      ) +
      (photo.license
        ? link(photo.licenseUrl || photo.source, photo.license)
        : "");
  }
  select.addEventListener("change", view);
  view();
}
function visualReferences(m) {
  const models = [...media.models, ...(media.componentModels || [])].filter(
    (v) => belongsToBike(v, m),
  );
  const viewers = [
    media.officialViewers?.[m.id],
    media.externalViewers?.[m.id],
  ].filter(Boolean);
  const details = media.detailPhotos?.[m.id] || [];
  if (!models.length && !viewers.length && !details.length) return "";
  const rows = models.map((v) =>
    v.embed
      ? '<button class="doc-row" data-act="reference" data-ref="' +
        esc(v.key) +
        '"><span class="tile-icon">' +
        icon("cube", 18) +
        '</span><span class="row-copy"><b>' +
        esc(v.title) +
        "</b><small>" +
        esc(v.note) +
        "</small></span></button>"
      : resourceRow({ label: v.title, detail: v.note, url: v.source }, "cube"),
  );
  for (const v of viewers)
    rows.push(
      resourceRow(
        {
          label:
            (v.format || "Vista giratoria") +
            " · " +
            v.model +
            (v.year ? " " + v.year : ""),
          detail: [v.source, v.note].filter(Boolean).join(" · "),
          url: v.url,
        },
        "camera",
      ),
    );
  const gallery = pieceGalleryRow(m);
  if (gallery) rows.push(gallery);
  const shown = new Set(piecePhotos(m));
  for (const v of details.filter((item) => !shown.has(item)))
    rows.push(
      resourceRow(
        {
          label: v.title,
          detail: [v.author, v.year, (v.parts || []).join(", "), v.note]
            .filter(Boolean)
            .join(" · "),
          url: v.source,
        },
        "camera",
      ),
    );
  return (
    '<details class="spec-group ref-group"><summary><span>' +
    icon("camera", 18) +
    "Referencias visuales</span>" +
    icon("down", 15) +
    '</summary><div class="reference-links">' +
    rows.join("") +
    "</div></details>"
  );
}
function showReference(key) {
  const v = [...media.models, ...(media.componentModels || [])].find(
    (x) => x.key === key,
  );
  if (!v?.embed) return;
  showDialog(
    v.title,
    '<iframe class="modal-view" src="' +
      esc(referenceEmbed(v)) +
      '" title="' +
      esc(v.title) +
      '" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><div class="viewer-credit">' +
      esc(v.note) +
      " · " +
      link(
        v.source,
        "Ver en " + (v.provider || "Sketchfab") + " · " + v.artist,
      ) +
      "</div>",
    true,
  );
}

function specPanel() {
  const m = current;
  const groups = [
    {
      title: "Motor y transmisión",
      icon: "engine",
      keys: /motor|cilindr|potencia|torque|par máximo|combusti|aliment|compres|arranque|embrague|transmis|lubric|válvula|encendido|carrera|refriger|carbur|inyecc/i,
    },
    {
      title: "Chasis, frenos y ruedas",
      icon: "wrench",
      keys: /chasis|freno|frenad|rueda|neumático|llanta|suspensión|recorrido|horquilla|bastidor|basculante|pivote/i,
    },
    {
      title: "Medidas y capacidades",
      icon: "weight",
      keys: /peso|masa|alto|altura|largo|longitud|ancho|anchura|dimensi|distancia|depósito|tanque|capacidad/i,
    },
    { title: "Equipamiento y otros datos", icon: "sliders", keys: /.*/ },
  ];
  for (const g of groups) g.rows = [];
  for (const [key, value] of Object.entries(m.specs || {})) {
    if (key === "Cilindrada nominal" && m.specs.Cilindrada) continue;
    // Tank capacity is a chassis dimension even when the label mentions fuel.
    const group = /capacidad|depósito|tanque/i.test(key)
      ? groups[2]
      : groups.find((g) => g.keys.test(key));
    group.rows.push([key, value]);
  }
  const blocks = groups
    .filter((g) => g.rows.length)
    .map(
      (g, i) =>
        '<details class="spec-group" ' +
        (!i ? "open" : "") +
        "><summary><span>" +
        icon(g.icon, 18) +
        esc(g.title) +
        "</span>" +
        icon("down", 15) +
        "</summary><dl>" +
        g.rows
          .map(
            ([k, v]) =>
              '<div class="spec-row"><dt>' +
              esc(k) +
              "</dt><dd>" +
              esc(v) +
              "</dd></div>",
          )
          .join("") +
        "</dl></details>",
    )
    .join("");
  return (
    head("Ficha técnica") +
    stats(m) +
    '<div class="spec-sections">' +
    blocks +
    visualReferences(m) +
    "</div>" +
    sources(m)
  );
}

function sources(m) {
  return (
    '<div class="source-note">Fuentes de la ficha · ' +
    m.sources.map((s) => link(s.url, s.label)).join(" / ") +
    "</div>"
  );
}

function resourceRow(d, ic = "file") {
  return (
    '<a class="doc-row" href="' +
    esc(d.url) +
    '" target="_blank" rel="noopener noreferrer"><span class="tile-icon">' +
    icon(ic, 18) +
    '</span><span class="row-copy"><b>' +
    esc(d.label) +
    "</b><small>" +
    esc(kinds[d.kind] || d.detail || "Fuente de consulta") +
    "</small></span>" +
    icon("chev", 14) +
    "</a>"
  );
}
function partMatches() {
  if (!current || !partsIndex[current.year]) return [];
  const query = document.querySelector("#parts-query")?.value || "",
    figure = document.querySelector("#parts-figure")?.value || "";
  return partsIndex[current.year].items.filter(
    (p) =>
      (!figure || String(p.figure) === figure) &&
      searchText(p.number + " " + p.name, query),
  );
}
function drawParts() {
  const box = document.querySelector("#parts-hits");
  if (!box) return;
  const data = partsIndex[current.year],
    matches = partMatches();
  document.querySelector("#parts-total").textContent =
    number(matches.length) +
    (matches.length === 1 ? " posición" : " posiciones");
  const visible = matches.slice(0, partsLimit);
  const linked =
    current.id === r62006OemEdition && data.code === r62006OemCatalogue;
  box.innerHTML = matches.length
    ? '<table class="part-table"><thead><tr><th>Pieza / referencia OEM</th><th>Cant.</th><th>Lámina</th></tr></thead><tbody>' +
      visible
        .map((p) => {
          const matches3d = linked
            ? r62006OemOccurrences.filter(
                (part) =>
                  part.figure === p.figure &&
                  part.position === p.position &&
                  part.number === p.number,
              )
            : [];
          return (
            '<tr><td><span class="part-name">' +
            esc(p.name.toLocaleLowerCase("es")) +
            "</span><br><code>" +
            esc(p.number) +
            "</code></td><td>" +
            esc(p.quantity ?? "—") +
            "</td><td>" +
            link(
              data.source + "#page=" + p.page,
              "Fig. " + p.figure + " · " + p.position,
              "text-link",
            ) +
            matches3d
              .map(
                (part) =>
                  '<br><a class="text-link" href="' +
                  esc(
                    bikeHref(current, "despiece-3d") +
                      "?conjunto=" +
                      encodeURIComponent(part.componentId),
                  ) +
                  '">' +
                  esc(part.label || "Ver en 3D") +
                  "</a>",
              )
              .join("") +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table>"
    : '<p class="subtle">Sin piezas que coincidan con esta búsqueda.</p>';
  document.querySelector("#more-parts").hidden = matches.length <= partsLimit;
}
function partFinder(m) {
  if (m.family !== "r6") return "";
  const d = partsIndex[m.year];
  if (!d) return "";
  return (
    '<div class="box part-finder"><div class="details-title">' +
    icon("wrench") +
    '<h3>Buscar pieza OEM</h3></div><p class="subtle">Variante ' +
    esc(d.code) +
    " · " +
    esc(d.market) +
    " · " +
    m.year +
    '</p><div class="parts-filters"><label class="field">Nombre o referencia<span class="inputwrap">' +
    icon("search", 15) +
    '<input type="search" id="parts-query" value="' +
    esc(partInitial) +
    '" placeholder="Ej. cigüeñal o 2C0-11411-00"></span></label><label class="field">Conjunto<select id="parts-figure"><option value="">Todos los conjuntos</option>' +
    Object.entries(d.figures)
      .map(
        ([n, label]) =>
          '<option value="' +
          n +
          '">' +
          esc(n + " · " + label.toLocaleLowerCase("es")) +
          "</option>",
      )
      .join("") +
    '</select></label></div><div class="count-line" id="parts-total" aria-live="polite"></div><div id="parts-hits"></div><div class="more"><button class="btn" data-act="more-parts" id="more-parts">Mostrar más piezas</button></div></div>'
  );
}

function partsPanel() {
  const m = current;
  const visual =
    m.visualMode === "documentary"
      ? '<div class="box detail-box"><div class="details-title">' +
        icon("camera") +
        '<h3>Vistas de esta referencia</h3></div><button class="btn" data-act="viewer">' +
        icon("camera", 16) +
        studioName(m) +
        "</button></div>"
      : '<div class="box detail-box"><div class="details-title">' +
        icon("cube") +
        '<h3>Conjuntos mecánicos en 3D</h3></div><p class="panel-desc">Busca un conjunto de esta edición, sepáralo y examínalo desde el visor.</p><button class="btn" data-act="assembly">' +
        icon("layers", 16) +
        "Abrir despiece interactivo</button></div>";
  return (
    head("Despiece y piezas") +
    '<p class="panel-desc">Elige el catálogo que coincida con el año, el mercado y el código de tu moto.</p><div class="doc-list">' +
    m.parts.map((d) => resourceRow(d, "layers")).join("") +
    pieceGalleryRow(m) +
    "</div>" +
    partFinder(m) +
    visual
  );
}
function manualPanel() {
  const m = current;
  return (
    head("Manuales") +
    '<p class="panel-desc">' +
    esc(m.brand + " " + m.model + " · " + m.year + " · " + m.market) +
    '</p><div class="doc-list">' +
    m.manuals.map((d) => resourceRow(d, "book")).join("") +
    "</div>" +
    sources(m)
  );
}
function reportsSection(m) {
  const records = m.family === "r6" ? ownerReports[m.year] || [] : [];
  if (!records.length) return "";
  return (
    '<section class="section-space">' +
    head("Reportes de propietarios") +
    '<p class="panel-desc">Testimonios individuales registrados por la NHTSA en EE. UU. La causa y la frecuencia de estas fallas requieren verificación.</p>' +
    records
      .map(
        (i) =>
          '<article class="box issue"><span class="chip">Reporte ODI ' +
          esc(i.id) +
          '</span><h3 style="margin-top:10px">' +
          esc(i.title) +
          "</h3><p>" +
          esc(i.detail) +
          "</p>" +
          link(i.source, "Consultar registro NHTSA", "text-link") +
          "</article>",
      )
      .join("") +
    "</section>"
  );
}
function issuesPanel() {
  const m = current,
    issues = m.issues || [];
  return (
    head("Fallas y campañas") +
    '<p class="panel-desc">La aplicación de una campaña depende del mercado y del número de bastidor (VIN).</p>' +
    (issues.length
      ? issues
          .map(
            (i) =>
              '<article class="box issue"><div class="inrow"><span class="chip">' +
              esc(i.market || "Campaña documentada") +
              "</span>" +
              (i.id ? '<span class="mono">' + esc(i.id) + "</span>" : "") +
              '</div><h3 style="margin-top:12px">' +
              esc(i.title) +
              "</h3><p>" +
              esc(i.detail || i.summary) +
              "</p>" +
              (i.scope ? '<p class="subtle">' + esc(i.scope) + "</p>" : "") +
              link(
                i.source || i.url,
                "Consultar la campaña original",
                "text-link",
              ) +
              "</article>",
          )
          .join("")
      : empty(
          "Sin campaña registrada en esta ficha",
          "Comprueba el VIN con el fabricante para conocer el estado de tu unidad.",
        )) +
    reportsSection(m) +
    '<div class="box detail-box"><h3>Consultar campañas por mercado</h3><div class="source-note">' +
    link("https://www.nhtsa.gov/recalls", "Estados Unidos · NHTSA") +
    " / " +
    link("https://www.vehiclerecalls.gov.au/", "Australia · Vehicle Recalls") +
    " / " +
    link(
      "https://seguridadproducto.sic.gov.co/",
      "Colombia · Seguridad de Producto, SIC",
    ) +
    "</div></div>"
  );
}
function compareFamily() {
  const family = related();
  if (family.length < 2) return "";
  const other =
    family.find(
      (m) =>
        m.year > current.year && (m.changes || m.year === family.at(-1).year),
    ) ||
    family.findLast((m) => m.year < current.year) ||
    family.at(-1);
  return (
    '<div class="box compare"><div class="details-title">' +
    icon("compare") +
    '<h3>Comparar ediciones</h3></div><a class="btn" href="' +
    comparisonHref([current.id, other.id]) +
    '">Comparar ' +
    esc(current.year + " y " + other.year) +
    "</a></div>"
  );
}
function historyPanel() {
  const m = current;
  if (m.family === "r6")
    return (
      head("Evolución de la YZF-R6") +
      '<p class="panel-desc">Cuatro generaciones de carretera y la edición RACE para circuito.</p>' +
      compareFamily() +
      '<div class="box">' +
      r6.editions
        .map(
          (e) =>
            '<article class="generation"><time>' +
            e.year +
            "</time><div><h3>" +
            esc(e.title) +
            "</h3><p>" +
            esc(e.description) +
            '</p><a class="gen-link" href="' +
            bikeHref({ id: r6id(e.year) }) +
            '">Ficha ' +
            e.year +
            '</a> <span class="subtle">/</span> ' +
            link(e.source, "Fuente Yamaha", "gen-link") +
            "</div></article>",
        )
        .join("") +
      "</div>"
    );
  const family = related();
  return (
    head("Evolución del modelo") +
    compareFamily() +
    (family.length > 1 || m.changes
      ? '<div class="box">' +
        family
          .map(
            (e) =>
              '<article class="generation"><time>' +
              e.year +
              "</time><div><h3>" +
              esc(e.model) +
              "</h3><p>" +
              esc(e.changes || "Versión documentada para " + e.market + ".") +
              '</p><a class="gen-link" href="' +
              bikeHref(e) +
              '">Abrir ficha</a></div></article>',
          )
          .join("") +
        "</div>"
      : empty(
          "Una edición en el catálogo",
          "La edición documentada es la " + m.year + " para " + m.market + ".",
        )) +
    sources(m)
  );
}
function dbSelect(label, key, values, all) {
  return (
    '<label class="field">' +
    label +
    '<select data-filter="' +
    key +
    '"><option value="">' +
    all +
    "</option>" +
    values
      .map(
        (v) =>
          '<option value="' +
          esc(v) +
          '" ' +
          (String(searchState[key] ?? "") === String(v) ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
const unique = (a) =>
  [...new Set(a.filter(Boolean))].sort((a, b) =>
    String(a).localeCompare(String(b), "es", { numeric: true }),
  );
const searchText = (s, q) =>
  fold(q)
    .split(" ")
    .filter(Boolean)
    .every((t) => compact(s).includes(compact(t)));
function bikeTerms(m) {
  return [
    m.brand,
    m.model,
    m.year,
    m.market,
    m.category,
    m.family === "r6" ? "R6 R6R YZFR6" : "",
    ...(m.parts || []).map((p) => p.code || ""),
  ].join(" ");
}
function libraryTerms(d) {
  return [d[0], d[1], d[2], d[3]].join(" ");
}
function libraryResult(d) {
  return (
    '<a class="result" href="' +
    esc(d[4]) +
    '" target="_blank" rel="noopener noreferrer"><span class="key">' +
    esc(d[2] || "S/A") +
    '</span><span class="name"><b>' +
    esc(d[0] + " " + d[1]) +
    "</b><small>" +
    esc(d[3]) +
    '</small></span><span class="lib-tag">' +
    esc(d[5] || (d[0] === "Kawasaki" ? "Kawasaki USA" : "Motoblu")) +
    "</span>" +
    icon("book", 16) +
    "</a>"
  );
}
function catalogGroups(matches) {
  if (route === "garaje") return matches.map((m) => [m]);
  const groups = new Map();
  for (const m of matches) {
    const key = familyKey(m);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  return [...groups.values()];
}

function renderResults() {
  const fav = route === "garaje";
  const {
    q = "",
    marca = "",
    ano = "",
    categoria = "",
    orden = "",
  } = searchState;
  const matches = catalog.filter(
    (m) =>
      (!fav || saved.has(m.id)) &&
      (!marca || m.brand === marca) &&
      (!ano || String(m.year) === ano) &&
      (!categoria || m.category === categoria) &&
      searchText(bikeTerms(m), q),
  );
  const groups = catalogGroups(matches);
  if (orden === "nombre")
    groups.sort((a, b) =>
      (a[0].brand + " " + a[0].model).localeCompare(
        b[0].brand + " " + b[0].model,
        "es",
        { numeric: true },
      ),
    );
  if (orden === "recientes")
    groups.sort(
      (a, b) =>
        Math.max(...b.map((x) => x.year)) - Math.max(...a.map((x) => x.year)),
    );
  const active = [q, marca, ano, categoria].some(Boolean);
  const count = document.querySelector("#match-count");
  count.textContent =
    number(groups.length) +
    (fav
      ? groups.length === 1
        ? " moto"
        : " motos"
      : groups.length === 1
        ? " modelo"
        : " modelos");
  document.querySelector("#clear-filters").hidden = !active;
  const container = document.querySelector("#results");
  if (groups.length) {
    container.innerHTML =
      '<div class="catalog-grid">' + groups.map(card).join("") + "</div>";
  } else if (fav && !saved.size) {
    container.innerHTML =
      '<div class="garage-empty"><div class="empty-bookmark">' +
      icon("bookmark", 26) +
      '</div><h2>Tu primera moto va aquí</h2><p>Marca una moto con el icono de guardar para añadirla a tu garaje.</p><a class="btn primary" href="#/catalogo">' +
      icon("grid", 16) +
      "Explorar catálogo</a></div>";
  } else {
    container.innerHTML = empty(
      "Sin motos para esta búsqueda",
      "Prueba otra referencia o ajusta los filtros.",
      '<button class="btn" data-act="clear-filter">Restablecer búsqueda</button>',
    );
  }
  // Catalogues of spare parts remain findable by model or variant code.
  const docs =
    !fav && compact(q).length >= 3
      ? library.filter(
          (d) =>
            (!marca || marca === d[0]) &&
            (!ano || ano === String(d[2])) &&
            !categoria &&
            searchText(libraryTerms(d), q),
        )
      : [];
  const docsBox = document.querySelector("#matching-parts");
  if (docs.length) {
    docsBox.innerHTML =
      '<details class="other-docs"><summary>' +
      icon("layers", 17) +
      "Despieces relacionados <span>" +
      number(docs.length) +
      '</span></summary><div class="result-list"></div><button class="btn load-docs" data-act="more-docs">Ver más referencias</button></details>';
    docsBox._records = docs;
    docsBox._shown = 0;
    appendDocs();
  } else {
    docsBox.replaceChildren();
    docsBox._records = [];
  }
}

function appendDocs() {
  const el = document.querySelector("#matching-parts");
  const next = el._records.slice(el._shown, el._shown + 15);
  el.querySelector(".result-list").insertAdjacentHTML(
    "beforeend",
    next.map(libraryResult).join(""),
  );
  el._shown += next.length;
  el.querySelector(".load-docs").hidden = el._shown >= el._records.length;
}

function renderDirectory() {
  const fav = route === "garaje";
  const pool = fav ? catalog.filter((m) => saved.has(m.id)) : catalog;
  const brands = unique(pool.map((m) => m.brand));
  const years = unique(
    pool
      .filter((m) => !searchState.marca || m.brand === searchState.marca)
      .map((m) => m.year),
  ).reverse();
  const options =
    '<label class="order-control">' +
    icon("list", 15) +
    '<span>Orden</span><select aria-label="Ordenar motos" data-filter="orden"><option value="">Del catálogo</option><option value="nombre">Marca y modelo</option><option value="recientes">Año más reciente</option></select>' +
    icon("down", 11) +
    "</label>";
  const imageMode = fav
    ? ""
    : '<div class="catalog-image-mode" role="group" aria-label="Imágenes del catálogo">' +
      [
        ["foto", "camera", "Fotos"],
        ["3d", "cube", "Estudio"],
      ]
        .map(
          ([key, glyph, label]) =>
            '<button data-catalog-view="' +
            key +
            '" aria-pressed="' +
            ((searchState.vista === "3d" ? "3d" : "foto") === key) +
            '">' +
            icon(glyph, 15) +
            label +
            "</button>",
        )
        .join("") +
      "</div>";
  const title = fav ? "Mi garaje" : "Catálogo de motos";
  document.title = title + " · GUMO";
  const hero = fav
    ? '<header class="collection-heading"><h1>Mi <em>garaje</em></h1><p>Tus motos favoritas, guardadas en este navegador.</p></header>'
    : '<header class="catalog-cover"><div class="cover-content"><h1>Catálogo<br><em>de motos</em></h1><div class="cover-counts"><span>' +
      icon("grid", 15) +
      number(catalog.length) +
      " ediciones</span><i></i><span>" +
      brands.length +
      " marcas</span></div></div></header>";
  let filters = "";
  if (!fav || saved.size) {
    filters =
      '<div class="catalog-filters"><label class="catalog-search">' +
      icon("search", 20) +
      '<input autocomplete="off" data-filter="q" type="search" aria-label="Buscar motos" placeholder="Buscar marca, modelo o referencia…" value="' +
      esc(searchState.q || "") +
      '"></label><div class="catalog-selects">' +
      dbSelect("Marca", "marca", brands, "Todas las marcas") +
      dbSelect(
        "Categoría",
        "categoria",
        unique(pool.map((m) => m.category)),
        "Todas",
      ) +
      dbSelect("Año", "ano", years, "Todos") +
      "</div></div>";
  }
  main.innerHTML =
    hero +
    filters +
    '<div class="catalog-result-bar" ' +
    (fav && !saved.size ? "hidden" : "") +
    '><div class="result-heading"><h2>' +
    (fav ? "Mis favoritas" : "Motocicletas") +
    '</h2><span id="match-count" aria-live="polite"></span></div><div class="result-controls"><button id="clear-filters" data-act="clear-filter">Limpiar filtros</button>' +
    imageMode +
    options +
    '</div></div><div id="results"></div><div id="matching-parts"></div>';
  main.querySelector("[data-filter=orden]").value = searchState.orden || "";
  renderResults();
}

function routeToPage() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, query] = raw.split("?"),
    parts = path.split("/");
  const previousRoute = route,
    previousId = current?.id,
    previousTop = window.scrollY;
  const prevTabs = main.querySelector(".tabs");
  tabScroll = prevTabs?.scrollLeft || 0;
  if (modal.open) modal.close();
  route =
    parts[0] === "moto"
      ? "moto"
      : parts[0] === "comparar"
        ? "comparar"
        : ["garaje", "guardadas", "garage"].includes(parts[0])
          ? "garaje"
          : "catalogo";
  if (
    parts[0] === "biblioteca" ||
    parts[0] === "guardadas" ||
    parts[0] === "garage"
  )
    history.replaceState(null, "", "#/" + route + (query ? "?" + query : ""));
  document.querySelectorAll("[data-nav]").forEach((el) => {
    const on = el.dataset.nav === (route === "moto" ? "catalogo" : route);
    el.classList.toggle("active", on);
    if (on) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  if (route === "moto") {
    partsLimit = 12;
    partInitial = new URLSearchParams(query).get("pieza") || "";
    current = catalog.find((m) => m.id === parts[1]);
    if (!current) {
      main.innerHTML =
        bread("Referencia") +
        empty(
          "Referencia no encontrada",
          "Encuentra la moto por marca, modelo o año.",
          '<a class="btn" href="#/catalogo">Volver al catálogo</a>',
        );
      return;
    }
    const openStudio = ["3d", "despiece-3d", "360", "galeria"].includes(
      parts[2],
    );
    activeTab = openStudio ? "ficha" : parts[2] || "ficha";
    renderDetail();
    if (openStudio)
      open3D(
        { "3d": "paint", "despiece-3d": "assembly" }[parts[2]] || "angles",
        parts[2] === "despiece-3d"
          ? new URLSearchParams(query).get("conjunto")
          : null,
      );
  } else {
    current = null;
    if (route === "comparar") comparison.open(query);
    else {
      searchState = Object.fromEntries(new URLSearchParams(query));
      renderDirectory();
    }
  }
  window.scrollTo({
    top:
      route === "moto" && previousRoute === "moto" && previousId === current?.id
        ? previousTop
        : 0,
    behavior: "instant",
  });
}

function cleanupViewer() {
  viewerTicket++;
  activatePaintViewer = null;
  studioView = null;
  disposePhotos?.();
  disposePhotos = null;
  if (disposeViewer) {
    disposeViewer();
    disposeViewer = null;
  }
}
function dialogHead(title) {
  return (
    '<div class="dialog-head"><h2 id="dialog-title">' +
    esc(title) +
    '</h2><button class="tool" data-act="close" aria-label="Cerrar">' +
    icon("close", 18) +
    "</button></div>"
  );
}
function showDialog(title, body, wide = false) {
  cleanupViewer();
  modal.classList.remove("paint-dialog");
  modal.classList.toggle("wide", wide);
  modal.setAttribute("aria-labelledby", "dialog-title");
  modalContent.innerHTML = dialogHead(title) + body;
  if (!modal.open) modal.showModal();
  document.body.classList.add("has-modal");
}
modal.addEventListener("close", () => {
  if (modal.open) return;
  document.body.classList.remove("has-modal");
  cleanupViewer();
  modalContent.innerHTML = "";
  if (
    current &&
    [
      bikeHref(current, "3d"),
      bikeHref(current) + "/3d",
      bikeHref(current) + "/despiece-3d",
      bikeHref(current) + "/360",
      bikeHref(current) + "/galeria",
    ].includes(location.hash.split("?")[0])
  ) {
    history.replaceState(null, "", bikeHref(current));
    main.querySelector('[data-act="viewer"]')?.focus({ preventScroll: true });
  }
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.close();
});
function modalSearch(q = "") {
  const matches = catalog
    .filter((m) => searchText(bikeTerms(m), q))
    .slice(0, 8);
  const oem = [];
  if (compact(q).length >= 3) {
    for (const [year, d] of Object.entries(partsIndex)) {
      const p = d.items.find((p) => searchText(p.number + " " + p.name, q));
      if (p) oem.push({ year, p });
      if (oem.length === 4) break;
    }
  }
  const docs = q.trim()
    ? library.filter((d) => searchText(libraryTerms(d), q)).slice(0, 4)
    : [];
  document.querySelector("#modal-hits").innerHTML =
    matches
      .map(
        (m) =>
          '<a class="result" href="' +
          bikeHref(m) +
          '"><span class="key">' +
          m.year +
          '</span><span class="name"><b>' +
          esc(m.brand + " " + m.model) +
          "</b><small>" +
          esc(m.category + " · " + m.market) +
          "</small></span>" +
          icon("chev", 15) +
          "</a>",
      )
      .join("") +
    (docs.length
      ? '<div class="count-line">Referencias de despiece</div>' +
        docs.map(libraryResult).join("")
      : "") +
    (oem.length
      ? '<div class="count-line">Piezas OEM · Yamaha R6</div>' +
        oem
          .map(
            ({ year, p }) =>
              '<a class="result" href="' +
              bikeHref({ id: r6id(year) }, "despiece") +
              "?pieza=" +
              encodeURIComponent(p.number) +
              '"><span class="key">' +
              year +
              '</span><span class="name"><b>' +
              esc(p.number) +
              "</b><small>" +
              esc(p.name) +
              "</small></span>" +
              icon("chev", 14) +
              "</a>",
          )
          .join("")
      : "") +
    (!matches.length && !docs.length && !oem.length
      ? '<p class="subtle">Sin coincidencias para esta búsqueda.</p>'
      : "");
  document.querySelector("#all-results").href =
    "#/catalogo?q=" + encodeURIComponent(q);
}
function openSearch() {
  showDialog(
    "Buscar en GUMO",
    '<div class="dialog-body"><div class="inputwrap">' +
      icon("search") +
      '<input id="query" type="search" aria-label="Marca, modelo, año o código" placeholder="Marca, modelo, año o código…" autocomplete="off"></div><div class="modal-results" id="modal-hits"></div><div class="dialog-foot"><a id="all-results" class="btn" href="#/catalogo">Ver catálogo</a></div></div>',
  );
  modalSearch();
  document.querySelector("#query").focus();
}
function photoModal() {
  const m = current;
  const src = currentPhoto(m);
  if (!src) return;
  const meta = m.photoCredit,
    ref = photos[m.id];
  showDialog(
    m.brand + " " + m.model + " · " + (meta?.year || m.year),
    '<div class="dialog-photo-bg"><img class="big-image" src="' +
      esc(src) +
      '" alt="' +
      esc(m.brand + " " + m.model) +
      '"></div><div class="viewer-credit">' +
      (meta
        ? esc(meta.changes) +
          " " +
          esc(meta.author) +
          " · " +
          link(meta.source, "Imagen de origen") +
          " · " +
          link(meta.licenseUrl || meta.source, meta.license)
        : link(
            ref?.source || m.sources[0].url,
            "Fotografía del fabricante · " + (ref?.credit || m.brand),
          )) +
      "</div>",
    true,
  );
}
function studioPhoto(m) {
  const credit = m.photoCredit;
  if (m.family === "r6" && credit?.year === 2006) {
    return {
      src: "assets/media/r6-2006-original.webp",
      title: "Yamaha YZF-R6 de 2006",
      source: credit.source,
      attribution: "Fotografía de Rritterson · Dominio público",
      year: 2006,
    };
  }
  const ref = photos[m.id];
  const src = currentPhoto(m);
  if (!src || !(credit || ref)) return null;
  const year = credit?.year || m.year;
  return {
    src,
    year,
    title: m.brand + " " + m.model + " " + year,
    source: credit?.source || ref.source,
    attribution: credit ? credit.author + " · " + credit.license : ref.credit,
  };
}
function studioMedia(m) {
  const reference = media.models.find(
    (item) => item.embed && belongsToBike(item, m),
  );
  const turntable =
    media.officialViewers?.[m.id] || media.externalViewers?.[m.id];
  return { reference, photo: studioPhoto(m), turntable };
}
function studioSwitches(m, mode, { reference, photo, turntable }) {
  const options = [
    ["paint", "sliders", "Pintura 3D"],
    ["assembly", "layers", "Despiece 3D"],
  ];
  if (reference) options.push(["scan", "cube", "Referencia 3D"]);
  if (turntable?.embed) options.push(["spin", "rotate", "Foto 360°"]);
  if (catalogViews[m.id])
    options.push([
      "angles",
      "camera",
      catalogViews[m.id].kind === "orbit"
        ? "Fotos 360°"
        : "Fotos de referencia",
    ]);
  if (photo && !catalogViews[m.id])
    options.push([
      "photo",
      "camera",
      photo.year !== m.year ? "Foto " + photo.year : "Fotografía",
    ]);
  return (
    '<div class="studio-modes" role="group" aria-label="Vista del estudio">' +
    options
      .map(
        ([key, glyph, label]) =>
          '<button type="button" data-studio-mode="' +
          key +
          '" aria-controls="viewer-body" aria-pressed="' +
          (key === mode) +
          '">' +
          icon(glyph, 15) +
          esc(label) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function studioSource(title, source, attribution) {
  return (
    '<div class="studio-source"><span>' +
    esc(title) +
    "</span>" +
    link(source, attribution) +
    "</div>"
  );
}
function switchStudioView(mode) {
  const paintPanel = modalContent.querySelector("#studio-paint");
  const referencePanel = modalContent.querySelector("#studio-reference");
  if (!paintPanel || !referencePanel || !current) return;
  studioView = mode;
  const modelMode = mode === "paint" || mode === "assembly";
  const sources = studioMedia(current);
  for (const button of modalContent.querySelectorAll("[data-studio-mode]"))
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.studioMode === mode),
    );
  paintPanel.hidden = !modelMode;
  referencePanel.hidden = modelMode;
  disposePhotos?.();
  disposePhotos = null;
  referencePanel.replaceChildren();
  if (modelMode) {
    activatePaintViewer?.();
    disposeViewer?.setMode(mode);
    return;
  }
  disposeViewer?.setMode("paint");
  if (mode === "angles" && catalogViews[current.id]) {
    mountPhotoReference(referencePanel, catalogViews[current.id]);
    return;
  }
  if (mode === "scan" && sources.reference) {
    const ref = sources.reference;
    referencePanel.innerHTML =
      '<iframe class="studio-scan" src="' +
      esc(referenceEmbed(ref)) +
      '" title="' +
      esc(ref.title) +
      '" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe>' +
      studioSource(
        ref.note,
        ref.source,
        "Ver en " + (ref.provider || "Sketchfab") + " · " + ref.artist,
      );
    return;
  }
  if (mode === "spin" && sources.turntable?.embed) {
    const v = sources.turntable;
    referencePanel.innerHTML =
      '<iframe class="studio-scan" src="' +
      esc(v.embed) +
      '" title="' +
      esc("Vista giratoria de " + v.model) +
      '" allow="fullscreen" allowfullscreen></iframe>' +
      studioSource(v.note || v.model, v.url, v.source || current.brand);
    return;
  }
  if (mode === "photo" && sources.photo) {
    const photo = sources.photo;
    referencePanel.innerHTML =
      '<div class="studio-photo"><img src="' +
      esc(photo.src) +
      '" alt="' +
      esc(photo.title) +
      '"></div>' +
      studioSource(photo.title, photo.source, photo.attribution) +
      (sources.turntable && !sources.turntable.embed
        ? studioSource(
            sources.turntable.note || sources.turntable.model,
            sources.turntable.url,
            (sources.turntable.format || "Ver galería") +
              " · " +
              (sources.turntable.source || current.brand),
          )
        : "");
    return;
  }
}
function mountPhotoReference(host, doc) {
  const frame = document.createElement("div");
  host.append(frame);
  import("./photo-orbit.js")
    .then(({ mountPhotoOrbit }) => {
      if (!frame.isConnected || !modal.open) return;
      disposePhotos = mountPhotoOrbit(frame, doc);
    })
    .catch(() => {
      if (!frame.isConnected) return;
      frame.innerHTML =
        '<div class="studio-photo"><img src="' +
        esc(doc.frames[0]) +
        '" alt="' +
        esc(doc.title) +
        '"></div>' +
        studioSource(doc.title, doc.source, doc.credit);
    });
}
function open3D(mode = "paint", initialComponent = null) {
  const m = current;
  if (!m) return;
  const name = m.brand + " " + m.model + " " + m.year;
  if (m.visualMode === "documentary") {
    const angles = catalogViews[m.id];
    if (!angles) {
      photoModal();
      return;
    }
    const title =
      (angles.kind === "orbit" ? "Vistas 360° · " : "Galería · ") + name;
    const modes = angles.gallery
      ? '<div class="studio-modes" role="group" aria-label="Serie fotográfica"><button type="button" data-series="giro" aria-pressed="true">Giro de fábrica</button><button type="button" data-series="galeria" aria-pressed="false">Fotos de Colombia</button></div>'
      : "";
    showDialog(title, modes + '<div id="viewer-body"></div>', true);
    const host = modalContent.querySelector("#viewer-body");
    mountPhotoReference(host, angles);
    const seriesButtons = modalContent.querySelectorAll("[data-series]");
    for (const button of seriesButtons) {
      button.onclick = () => {
        if (button.getAttribute("aria-pressed") === "true") return;
        disposePhotos?.();
        disposePhotos = null;
        host.replaceChildren();
        for (const option of seriesButtons)
          option.setAttribute("aria-pressed", String(button === option));
        mountPhotoReference(
          host,
          button.dataset.series === "giro" ? angles : angles.gallery,
        );
      };
    }
    return;
  }
  const loading =
    '<div class="viewer-loading" role="status">Preparando la moto…</div>';
  showDialog(
    "Estudio 3D · " + name,
    studioSwitches(m, mode, studioMedia(m)) +
      '<div id="viewer-body"><div id="studio-paint" class="studio-preview" style="--studio-poster:url(&quot;' +
      esc(studioPoster(m)) +
      '&quot;)">' +
      loading +
      '</div><div id="studio-reference" hidden></div></div>',
    true,
  );
  const box = modalContent.querySelector("#studio-paint"),
    ticket = viewerTicket;
  modal.classList.add("paint-dialog");
  const mount = () => {
    activatePaintViewer = null;
    import("./configurator.js")
      .then((viewer) => {
        if (ticket !== viewerTicket || !modal.open) return;
        box.replaceChildren();
        disposeViewer = viewer.mountConfigurator(box, m, {
          initialMode: studioView === "assembly" ? "assembly" : "paint",
          initialComponent,
          openReference: catalogViews[m.id]
            ? () => switchStudioView("angles")
            : studioPhoto(m)
              ? () => switchStudioView("photo")
              : undefined,
        });
      })
      .catch(() => {
        if (ticket !== viewerTicket) return;
        box.innerHTML =
          '<div class="dialog-body">' +
          empty(
            "El visor no pudo abrirse",
            "Vuelve a cargar el modelo para iniciar el visor 3D.",
            '<button class="btn" data-act="' +
              (studioView === "assembly" ? "assembly" : "viewer") +
              '">Volver a intentar</button>',
          ) +
          "</div>";
      });
  };
  activatePaintViewer = mount;
  switchStudioView(mode === "angles" && !catalogViews[m.id] ? "paint" : mode);
}

function credits() {
  const images = media.images;
  showDialog(
    "Fuentes y créditos",
    '<div class="dialog-body prose"><h3>Documentación de las motos</h3><p>Las fichas citan al fabricante, al distribuidor o al organismo que publicó cada dato. Los catálogos identifican su mercado y sus variantes cuando la fuente lo indica.</p><p>' +
      link(r6.source, "Historia de la R6 · Yamaha") +
      " / " +
      link(
        "https://www.kawasaki.com/en-us/owner-center/parts",
        "Kawasaki Owner Center",
      ) +
      " / " +
      link(
        "https://motoblu.co/catalogo-de-partes/",
        "Catálogos Yamaha · Motoblu",
      ) +
      " / " +
      link(
        "https://blog.auteco.com.co/manuales-de-partes-de-vehiculos-y-propietarios",
        "Auteco Colombia",
      ) +
      '</p><h3>Imágenes de la Yamaha R6</h3><ul class="credit-list">' +
      images
        .map(
          (i) =>
            "<li>" +
            i.year +
            " · " +
            link(i.source, i.author) +
            " · " +
            link(i.licenseUrl || i.source, i.license) +
            "<br>" +
            esc(i.changes) +
            "</li>",
        )
        .join("") +
      "</ul><h3>Visores y fotografías</h3><p>Fotografía del freno en el comparador · " +
      link(
        "https://commons.wikimedia.org/wiki/File:2007_Yamaha_R6_front_closeup_low.jpg",
        "Glen MacLarty",
      ) +
      " · " +
      link("https://creativecommons.org/licenses/by/2.0/", "CC BY 2.0") +
      ". Recortada y en blanco y negro.</p><p>La portada es una ilustración de taller creada para GUMO con ImageGen. Las fichas enlazan las fuentes de las imágenes. El configurador y el despiece interactivo utilizan " +
      link("https://threejs.org/", "three.js") +
      ". La iluminación del estudio procede de " +
      link(
        "https://polyhaven.com/a/studio_small_09",
        "Studio Small 09 · Sergej Majboroda",
      ) +
      '. <a href="assets/models/creditos.txt" target="_blank" rel="noopener">Créditos de los modelos y las luces</a>.</p><details class="disclosure"><summary>Portada del catálogo · ImageGen</summary><p>' +
      esc(
        "Extremely wide cinematic banner photograph for the GUMO motorcycle catalogue: a racetrack garage at dusk, an unbranded satin graphite and sharp acid-lime green supersport motorcycle in the right half, front three-quarter near side, front wheel points slightly left, both wheels in frame. High-end motorsport magazine photography with defined sculpted lime fairings, detailed tires, brake and gold fork. Shadowy pit wall and dark open bays extending to the left, narrow diagonal workshop strip lighting and concrete floor, subtle warm reflections and depth. Left half mostly dark negative space with natural shadow, no text or graphics anywhere. Composed for center cropping to an ultra-wide 4:1 header. No people, logos, captions, watermark or UI.",
      ) +
      '</p><a class="text-link" href="assets/media/portada-catalogo.webp" target="_blank" rel="noopener">Abrir imagen</a></details></div>',
  );
}
function save(el) {
  const id = el.dataset.bike || current?.id;
  const bike = catalog.find((m) => m.id === id);
  if (!bike) return;
  const adding = !saved.has(id);
  if (adding) saved.add(id);
  else saved.delete(id);
  let persistent = true;
  try {
    localStorage.setItem("gumo-guardadas-v1", JSON.stringify([...saved]));
  } catch {
    persistent = false;
  }
  updateCount();
  if (route === "garaje") {
    renderDirectory();
    const next = main.querySelector(".card-fave, .garage-empty a");
    next?.focus({ preventScroll: true });
  } else {
    el.setAttribute("aria-pressed", String(adding));
    if (el.classList.contains("card-fave")) {
      const label =
        (adding ? "Quitar " : "Añadir ") +
        bike.brand +
        " " +
        bike.model +
        " " +
        bike.year +
        (adding ? " de mi garaje" : " a mi garaje");
      el.classList.toggle("is-saved", adding);
      el.title = label;
      el.setAttribute("aria-label", label);
    } else {
      el.classList.toggle("saved", adding);
      el.innerHTML =
        icon(adding ? "check" : "bookmark", 16) +
        (adding ? "En mi garaje" : "Añadir a mi garaje");
    }
  }
  notice(
    persistent
      ? adding
        ? "Moto añadida a mi garaje"
        : "Moto retirada de mi garaje"
      : "Selección guardada durante esta sesión",
  );
}
window.addEventListener("storage", (e) => {
  if ((e.key !== null && e.key !== "gumo-guardadas-v1") || !catalog) return;
  try {
    const value = JSON.parse(localStorage.getItem("gumo-guardadas-v1") || "[]");
    if (!Array.isArray(value)) return;
    saved = new Set(value.filter((id) => catalog.some((m) => m.id === id)));
    updateCount();
    if (route === "moto") renderDetail();
    else if (route !== "comparar") renderDirectory();
  } catch {}
});

document.addEventListener("click", (e) => {
  if (modal.open && e.target.closest('a[href^="#"]')) modal.close();
  const catalogView = e.target.closest("[data-catalog-view]");
  if (catalogView && route === "catalogo") {
    const mode = catalogView.dataset.catalogView;
    if (mode === "3d") searchState.vista = mode;
    else delete searchState.vista;
    const params = new URLSearchParams(
      Object.entries(searchState).filter(([, v]) => v),
    );
    history.replaceState(
      null,
      "",
      "#/catalogo" + (params.size ? "?" + params : ""),
    );
    catalogView.parentElement
      .querySelectorAll("button")
      .forEach((button) =>
        button.setAttribute("aria-pressed", String(button === catalogView)),
      );
    renderResults();
    return;
  }
  const studioMode = e.target.closest("[data-studio-mode]");
  if (studioMode && modal.open) {
    if (studioMode.getAttribute("aria-pressed") !== "true")
      switchStudioView(studioMode.dataset.studioMode);
    return;
  }
  const el = e.target.closest("[data-act]");
  if (!el) return;
  ({
    "more-parts": () => {
      partsLimit += 25;
      drawParts();
    },
    close: () => modal.close(),
    viewer: () => open3D(),
    reference: () => showReference(el.dataset.ref),
    "piece-gallery": showPieceGallery,
    assembly: () => open3D("assembly"),
    photo: photoModal,
    save: () => save(el),
    compare: () => comparison.fromBike(el.dataset.bike || current?.id),
    "more-docs": appendDocs,
    "clear-filter": () => {
      searchState =
        searchState.vista === "3d" && route === "catalogo"
          ? { vista: "3d" }
          : {};
      history.replaceState(
        null,
        "",
        "#/" + route + (searchState.vista ? "?vista=3d" : ""),
      );
      renderDirectory();
    },
  })[el.dataset.act]?.();
});
function changeFilter(el) {
  const key = el.dataset.filter;
  searchState[key] = el.value;
  if (key === "marca") searchState.ano = "";
  const params = new URLSearchParams(
    Object.entries(searchState).filter(([, v]) => v),
  );
  history.replaceState(
    null,
    "",
    "#/" + route + (params.size ? "?" + params : ""),
  );

  if (key === "marca") renderDirectory();
  else renderResults();
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.matches("[data-card-year]")) {
    const bike = catalog.find((m) => m.id === t.value);
    if (!bike) return;
    selectedEditions.set(familyKey(bike), bike.id);
    renderResults();
    main
      .querySelector('[data-card="' + bike.id + '"] [data-card-year]')
      ?.focus({ preventScroll: true });
    return;
  }
  if (t.id === "parts-figure") {
    partsLimit = 12;
    drawParts();
    return;
  }
  if (t.id === "bike-year") {
    location.hash = bikeHref({ id: t.value }, activeTab);
    return;
  }
  if (t.matches("select[data-filter]")) changeFilter(t);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "parts-query") {
    partsLimit = 12;
    drawParts();
    return;
  }
  if (e.target.id === "query") modalSearch(e.target.value);
  if (e.target.matches("input[data-filter]")) changeFilter(e.target);
});
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (catalog) openSearch();
  }
});
document.querySelector("#search-open").onclick = () => {
  if (catalog) openSearch();
};
document.querySelector("#credits").onclick = () => {
  if (media) credits();
};
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.classList.contains("catalog-image")) {
      const sym = document.createElement("span");
      sym.className = "bike-fallback";
      sym.innerHTML = icon("bike", 48);
      img.replaceWith(sym);
    } else if (img.hasAttribute("data-stage-image")) {
      const stage = img.parentElement;
      stage.querySelector(".view-tools")?.remove();
      stage.querySelector(".view-label")?.remove();
      stage.querySelector(".stage-caption")?.remove();
      img.outerHTML =
        '<button class="no-photo" data-act="viewer">' +
        icon("cube", 44) +
        "<p>" +
        (current ? studioName(current) : "Abrir visor") +
        "</p></button>";
    }
  },
  true,
);
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon, 17)));
async function start() {
  let base;
  [r6, annual, media, base, library, partsIndex, ownerReports, catalogViews] =
    await Promise.all([
      getJson("r6.json"),
      getJson("r6-anual.json"),
      getJson("assets/media/media.json"),
      getJson("catalogo.json"),
      getJson("biblioteca.json"),
      getJson("piezas-r6.json"),
      getJson("reportes-r6.json"),
      getJson("assets/media/catalog-views.json"),
    ]);
  [photos, posterRevisions] = await Promise.all([
    getJson("assets/media/catalog-photos.json").catch(() => ({})),
    getJson("assets/studio/catalog-revisions.json").catch(() => ({})),
  ]);
  const editions = r6Years().map(buildR6),
    front = editions.find((m) => m.id === defaultId);
  const opening = [
    "kawasaki-ninja-500-abs-2025-estados-unidos",
    "honda-cbr500r-2025-estados-unidos",
    "suzuki-v-strom-800-de-2026-co",
  ];
  const first = opening
    .map((id) => base.find((m) => m.id === id))
    .filter(Boolean);
  catalog = [
    front,
    ...first,
    ...base.filter((m) => !opening.includes(m.id)),
    ...editions.filter((x) => x !== front),
  ];
  saved = new Set([...saved].filter((id) => catalog.some((m) => m.id === id)));

  library.sort(
    (a, b) =>
      (Number(b[2]) || 0) - (Number(a[2]) || 0) ||
      a[0].localeCompare(b[0]) ||
      a[1].localeCompare(b[1]),
  );
  comparison = createComparison({
    catalog,
    main,
    modal,
    photo: currentPhoto,
    photoYear: (m) => m.photoCredit?.year,
    saved: (id) => saved.has(id),
    matches: (m, q) => searchText(bikeTerms(m), q),
    escape: esc,
    bikeHref,
    showDialog,
    notice,
  });
  updateCount();
  routeToPage();
  window.addEventListener("hashchange", routeToPage);
}
start().catch(() => {
  main.innerHTML = empty(
    "No se pudo abrir el catálogo",
    "Revisa tu conexión y vuelve a cargar el garaje.",
  );
});
