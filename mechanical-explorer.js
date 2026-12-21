import * as THREE from "./vendor/three.module.js";
import { buildMechanicalGraph } from "./mechanical-graph.js";
import { assemblyViews } from "./mechanical-overview.js";

const availability = {
  modeled: "Disponible en 3D",
  exterior: "Conjunto exterior en 3D",
  documented: "Documentación",
};
const identity = new THREE.Vector3();
let panelCount = 0;

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function action(text, name, handler) {
  const button = element("button", "gme-button", text);
  button.type = "button";
  button.dataset.mechanicalAction = name;
  if (handler) button.addEventListener("click", handler);
  return button;
}

function normalize(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function oneEdit(a, b) {
  if (a === b || a.length < 4 || Math.abs(a.length - b.length) > 1)
    return false;
  if (b.length < a.length) [a, b] = [b, a];
  let at = 0;
  while (at < a.length && a[at] === b[at]) at++;
  if (a.length !== b.length) return a.slice(at) === b.slice(at + 1);
  return (
    a.slice(at + 1) === b.slice(at + 1) ||
    (a[at] === b[at + 1] &&
      a[at + 1] === b[at] &&
      a.slice(at + 2) === b.slice(at + 2))
  );
}

function matchesFor(raw, index) {
  const query = normalize(raw);
  if (!query) return [];
  const tokens = query.split(" ");
  const results = [];
  for (const entry of index) {
    const { label, aliases, path, words } = entry;
    let score;
    if (label === query) score = 0;
    else if (aliases.includes(query)) score = 1;
    else if (label.startsWith(query + " ")) score = 2;
    else if (tokens.every((token) => path.includes(token))) score = 3;
    else {
      const unknown = tokens.filter((token) => !words.includes(token));
      if (
        unknown.length === 1 &&
        words.some((word) => oneEdit(unknown[0], word))
      )
        score = 4;
    }
    if (score !== undefined)
      results.push({ component: entry.component, score });
  }
  return results.sort(
    (a, b) =>
      a.score - b.score ||
      Number(a.component.status === "documented") -
        Number(b.component.status === "documented") ||
      a.component.label.localeCompare(b.component.label, "es"),
  );
}

function sourceLink(source) {
  const raw = typeof source === "string" ? source : source?.url;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    const link = element(
      "a",
      "gme-source",
      source?.label || "Consultar fuente",
    );
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  } catch {
    return null;
  }
}

function stylesheet() {
  if (document.querySelector("link[data-mechanical-explorer]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./mechanical-explorer.css", import.meta.url).href;
  link.dataset.mechanicalExplorer = "";
  document.head.append(link);
}

function cameraView(camera, orbit) {
  return {
    position: camera.position.clone(),
    target: orbit.target.clone(),
    min: orbit.minDistance,
    max: orbit.maxDistance,
    near: camera.near,
    far: camera.far,
  };
}

function applyCamera(camera, orbit, view) {
  orbit.maxDistance = view.max;
  orbit.minDistance = view.min;
  camera.near = view.near;
  camera.far = view.far;
  camera.updateProjectionMatrix();
  camera.position.copy(view.position);
  orbit.target.copy(view.target);
  orbit.update();
}

const smooth = (t) => t * t * (3 - 2 * t);
const corners = (bounds) =>
  [bounds.min.x, bounds.max.x].flatMap((x) =>
    [bounds.min.y, bounds.max.y].flatMap((y) =>
      [bounds.min.z, bounds.max.z].map((z) => new THREE.Vector3(x, y, z)),
    ),
  );

export function mountMechanicalExplorer({
  panel,
  bike,
  moto,
  orbit,
  camera,
  draw,
  stage,
  reducedMotion,
  software,
  onPaintPart,
  onSelection,
}) {
  stylesheet();
  const graph = buildMechanicalGraph(bike, moto);
  const { components, groups } = graph;
  const sequence = ++panelCount;
  const panelId = `gme-${sequence}`;
  const byParent = new Map();
  const paths = new Map();
  for (const component of components.values()) {
    const key = components.has(component.parent) ? component.parent : null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(component);
  }
  function pathFor(component) {
    if (paths.has(component.id)) return paths.get(component.id);
    const labels = [component.label];
    let parent = components.get(component.parent);
    while (parent && labels.length <= components.size) {
      labels.unshift(parent.label);
      parent = components.get(parent.parent);
    }
    const path = labels.join(" › ");
    paths.set(component.id, path);
    return path;
  }
  const searchIndex = Array.from(components.values(), (component) => {
    const label = normalize(component.label);
    const aliases = (component.aliases || []).map(normalize).filter(Boolean);
    const path = [normalize(pathFor(component)), ...aliases].join(" ");
    return { component, label, aliases, path, words: path.split(" ") };
  });
  const groupNodes = new Set(groups.values());
  const ungrouped = bike.root.children.filter((node) => !groupNodes.has(node));
  const baseline = new Map(
    [...groupNodes, ...ungrouped].map((node) => [
      node,
      {
        position: node.position.clone(),
        quaternion: node.quaternion.clone(),
        scale: node.scale.clone(),
        visible: node.visible,
      },
    ]),
  );
  const bounds = new THREE.Box3()
    .setFromObject(bike.root)
    .getSize(new THREE.Vector3());
  const length = Math.max(0.01, bounds.length());
  const views = assemblyViews(groups, bounds, moto.category);
  const overview = { id: "overview", nodes: [...baseline.keys()] };
  const initialPan = orbit.enablePan;
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compactQuery = window.matchMedia("(max-width: 700px)");
  const preferInstant = () =>
    software ||
    (typeof reducedMotion === "function"
      ? reducedMotion()
      : (reducedMotion?.matches ?? reducedMotion ?? motionQuery.matches));
  const listen = new AbortController();
  const on = (target, type, handler) =>
    target.addEventListener(type, handler, { signal: listen.signal });

  let state = "mounted";
  let active = false;
  let disposed = false;
  let selection = null;
  let exposureId = null;
  let isolatedId = null;
  let completedExposure = null;
  let completedIsolation = null;
  let priorCamera = null;
  let intent = 0;
  let motion = null;
  let raf = 0;
  let highlightUntil = 0;
  let highlightTimer = 0;
  let overviewActive = false;
  const hidden = new Set();
  const namedSlots = new Map();
  const updates = new Set();

  const headingRow = element("div", "gme-head");
  const heading = element("h3", "gpaint-title", "Despiece 3D");
  const toggle = action("Buscar piezas", "toggle-search");
  const browser = element("div", "gme-browser");
  browser.id = panelId + "-browser";
  toggle.setAttribute("aria-controls", browser.id);
  headingRow.append(heading, toggle);
  const label = element("label", "gme-label", "Buscar una pieza");
  const field = element("div", "gme-field");
  const input = element("input", "gme-search");
  input.type = "search";
  input.id = panelId + "-search";
  input.placeholder = "Motor, radiador, depósito…";
  input.autocomplete = "off";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", panelId + "-results");
  input.setAttribute("aria-expanded", "false");
  label.htmlFor = input.id;
  const clear = action("Limpiar", "clear-search");
  clear.hidden = true;
  field.append(input, clear);
  const message = element("p", "gme-message");
  message.hidden = true;
  const results = element("ul", "gme-results");
  results.id = panelId + "-results";
  results.setAttribute("role", "listbox");
  results.setAttribute("aria-label", "Resultados de piezas");
  results.hidden = true;
  const tree = element("div", "gme-tree");
  const treeTitle = element("h4", "gme-tree-title", "Conjuntos de la moto");
  tree.setAttribute("aria-labelledby", panelId + "-tree-title");
  treeTitle.id = panelId + "-tree-title";
  tree.append(treeTitle);
  browser.append(label, field, message, results, tree);
  const detail = element("section", "gme-detail");
  detail.hidden = true;
  detail.setAttribute("aria-label", "Pieza seleccionada");
  const currentPath = element("p", "gme-path");
  const currentTitle = element("h4", "gme-current");
  currentTitle.tabIndex = -1;
  const currentStatus = element("p", "gme-availability");
  const currentDescription = element("p", "gme-description");
  const movedParts = element("p", "gme-description gme-moved");
  const source = element("div", "gme-detail-source");
  const detailActions = element("div", "gme-actions");
  detail.append(
    currentPath,
    currentTitle,
    currentStatus,
    currentDescription,
    movedParts,
    source,
    detailActions,
  );
  const focus = action("Enfocar pieza", "focus", () =>
    focusComponent(selection),
  );
  const isolate = action("Aislar", "isolate", () =>
    isolateComponent(selection),
  );
  const context = action("Ver en la moto", "show-context", () =>
    inspectComponent(selection),
  );
  const motor = action("Explorar motor", "inspect-engine", () =>
    inspectComponent("engine"),
  );
  const paint = action("Pintar pieza", "paint", () => {
    const ids = [...(components.get(selection)?.paintIds || [])];
    if (ids.length) onPaintPart?.(ids.find((id) => id === selection) ?? ids[0]);
  });
  detailActions.append(focus, isolate, context, paint, motor);
  const stableActions = element("div", "gme-stable-actions");
  const viewAssembly = action("Vista de ensamble", "overview", showOverview);
  const separation = element("div", "gme-separation");
  const systems = element("select", "gme-systems");
  systems.id = panelId + "-systems";
  const systemsLabel = element("label", "gme-label", "Conjunto a separar");
  systemsLabel.htmlFor = systems.id;
  for (const [id, view] of views) systems.add(new Option(view.label, id));
  const assemblyParts = element("div", "gme-assembly-parts");
  assemblyParts.setAttribute("role", "group");
  assemblyParts.setAttribute("aria-label", "Piezas que se separan");
  on(assemblyParts, "click", (event) => {
    const id = event.target.closest("button")?.dataset.mechanicalAssemblyPart;
    if (id) confirm(id);
  });
  on(systems, "change", () => {
    if (!overviewActive) return;
    selection = null;
    onSelection?.();
    hideHighlight();
    moveOverview();
  });
  const separationLabel = element("label", "gme-label", "Separación de piezas");
  const range = element("input");
  range.id = panelId + "-separation";
  range.type = "range";
  range.min = "0";
  range.max = "100";
  range.value = "84";
  range.step = "1";
  separationLabel.htmlFor = range.id;
  const separationValue = element("output");
  separationValue.setAttribute("for", range.id);
  const overviewFrame = action("Reencuadrar conjunto", "overview-frame", () => {
    const view = fit(overview, overviewTargets(1), true);
    if (view) transition({ cameraEnd: view, time: 330 });
  });
  separation.append(
    systemsLabel,
    systems,
    separationLabel,
    separationValue,
    range,
    assemblyParts,
    overviewFrame,
  );
  on(range, "input", () => {
    if (!overviewActive || range.disabled) return;
    cancelTransition();
    for (const [node, target] of overviewTargets(range.valueAsNumber / 100))
      node.position.copy(target);
    publish();
    draw();
  });
  const restore = action("Volver a montar", "restore", () => restoreAssembly());
  const prior = action(
    "Recuperar vista anterior",
    "previous-view",
    restoreView,
  );
  stableActions.append(viewAssembly, restore, prior);
  const live = element("p", "gme-live");
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  const overlay = element("span", "gme-highlight");
  overlay.hidden = true;
  overlay.setAttribute("aria-hidden", "true");
  stage.append(overlay);
  panel.classList.add("gme-panel");
  panel.replaceChildren(
    headingRow,
    stableActions,
    separation,
    browser,
    detail,
    live,
  );

  function getState() {
    return {
      active,
      phase: state,
      edition: moto.id,
      selectedId: selection,
      exposedId: exposureId,
      isolatedId,
      overviewActive,
      assemblyView: overviewActive ? systems.value : null,
      hiddenIds: Array.from(hidden),
    };
  }

  function publish(announcement = "") {
    const selected = components.get(selection);
    const availableInStudio = physical(selected);
    panel.dataset.mechanicalState = state;
    panel.dataset.mechanicalEdition = moto.id;
    panel.dataset.mechanicalSelected = selection ?? "";
    panel.dataset.mechanicalIsolated = isolatedId ?? "";
    stage.dataset.mechanicalState = active ? state : "mounted";
    stage.dataset.mechanicalIsolated = isolatedId ?? "";
    stage.dataset.mechanicalOverview = active && overviewActive ? "true" : "";
    viewAssembly.hidden = !views.size;
    viewAssembly.setAttribute("aria-pressed", String(overviewActive));
    separation.hidden = !overviewActive;
    range.disabled = state === "opening-overview";
    overviewFrame.disabled = range.disabled;
    separationValue.textContent = `${range.value} %`;
    for (const item of assemblyParts.children)
      item.setAttribute(
        "aria-pressed",
        String(item.dataset.mechanicalAssemblyPart === selection),
      );
    detail.hidden = !selected;
    if (selected) {
      currentPath.textContent = pathFor(selected);
      currentPath.hidden = !selected.parent;
      currentTitle.textContent = selected.label;
      currentStatus.textContent =
        state === "preparing"
          ? "Preparando pieza…"
          : availability[selected.status] || "Disponible en 3D";
      currentDescription.textContent = selected.description || "";
      currentDescription.hidden = !selected.description;
      const moved =
        !overviewActive && !isolatedId && exposureId === selection
          ? [...graph.exposure(selection).keys()]
              .map((id) => components.get(id)?.label)
              .filter(Boolean)
          : [];
      movedParts.hidden = !moved.length;
      movedParts.textContent = moved.length
        ? `Piezas apartadas · ${moved.join(", ")}`
        : "";
      const link = sourceLink(selected.source);
      source.replaceChildren(...(link ? [link] : []));
      source.hidden = !link;
    }
    focus.hidden = !availableInStudio;
    isolate.hidden = !availableInStudio || isolatedId === selection;
    context.hidden = !availableInStudio || isolatedId !== selection;
    paint.hidden =
      !availableInStudio ||
      !onPaintPart ||
      !Array.from(selected.paintIds || []).length;
    motor.hidden =
      !selected ||
      selected.status !== "documented" ||
      !components.get("engine")?.nodes.length;
    restore.disabled = state === "mounted" && !selection && !hidden.size;
    prior.disabled = !priorCamera;
    for (const [id, { choose, visibility }] of namedSlots) {
      choose.setAttribute("aria-pressed", String(selection === id));
      if (!visibility) continue;
      const isHidden = hidden.has(id);
      const name = components.get(id).label;
      visibility.setAttribute(
        "aria-label",
        `${isHidden ? "Mostrar" : "Ocultar"} ${name}`,
      );
      visibility.setAttribute("aria-pressed", String(isHidden));
      visibility.textContent = isHidden ? "Mostrar" : "Ocultar";
      visibility.title = visibility.getAttribute("aria-label");
    }
    if (announcement) live.textContent = announcement;
    const next = getState();
    for (const update of updates) update(next);
  }

  function buildBranch(parentId = null, trail = new Set()) {
    const list = element("ul", parentId ? "gme-children" : "gme-roots");
    for (const component of byParent.get(parentId) || []) {
      if (trail.has(component.id)) continue;
      const row = element("li", "gme-node");
      const content = element("div", "gme-node-row");
      const choose = action(component.label, "select", () =>
        confirm(component.id),
      );
      choose.dataset.mechanicalId = component.id;
      choose.classList.add("gme-node-pick");
      choose.setAttribute("aria-pressed", "false");
      if (component.status === "documented")
        choose.append(element("span", "gme-node-meta", "Documentación"));
      let visibility;
      if (component.nodes.length && component.status !== "documented") {
        visibility = action("Ocultar", "visibility", () =>
          toggleHidden(component.id),
        );
        visibility.dataset.mechanicalVisibility = component.id;
        visibility.classList.add("gme-visibility");
      }
      if (byParent.has(component.id)) {
        const branch = buildBranch(
          component.id,
          new Set([...trail, component.id]),
        );
        branch.hidden = true;
        branch.id = `${panelId}-tree-${namedSlots.size}`;
        const expand = action("▸", "expand-branch", () => {
          branch.hidden = !branch.hidden;
          expand.textContent = branch.hidden ? "▸" : "▾";
          expand.setAttribute("aria-expanded", String(!branch.hidden));
        });
        expand.classList.add("gme-expand");
        expand.setAttribute("aria-controls", branch.id);
        expand.setAttribute("aria-expanded", "false");
        expand.setAttribute("aria-label", `Subconjuntos de ${component.label}`);
        content.append(expand);
        row.append(content, branch);
      } else row.append(content);
      content.append(choose);
      if (visibility) content.append(visibility);
      namedSlots.set(component.id, { choose, visibility });
      list.append(row);
    }
    return list;
  }
  tree.append(buildBranch());

  let hits = [];
  let resultIndex = -1;
  function highlightResult(next, scroll = true) {
    resultIndex = next;
    for (const [index, row] of Array.from(results.children).entries())
      row.setAttribute("aria-selected", String(resultIndex === index));
    if (resultIndex === -1) input.removeAttribute("aria-activedescendant");
    else {
      const row = results.children[resultIndex];
      input.setAttribute("aria-activedescendant", row.id);
      if (scroll) row.scrollIntoView({ block: "nearest" });
    }
  }

  function renderResults() {
    const hasQuery = Boolean(normalize(input.value));
    hits = matchesFor(input.value, searchIndex);
    results.replaceChildren();
    for (const { component } of hits) {
      const row = element("li", "gme-result");
      row.id = `${panelId}-result-${results.children.length}`;
      row.dataset.mechanicalId = component.id;
      row.setAttribute("role", "option");
      row.append(element("strong", "gme-result-name", component.label));
      if (component.parent)
        row.append(element("span", "gme-result-path", pathFor(component)));
      row.append(
        element(
          "span",
          "gme-result-status",
          availability[component.status] || "Disponible en 3D",
        ),
      );
      results.append(row);
    }
    clear.hidden = !input.value;
    results.hidden = !hits.length;
    tree.hidden = hasQuery;
    message.hidden = !hasQuery || Boolean(hits.length);
    message.textContent =
      "No encontré esa pieza. Puedes limpiar la búsqueda para ver los conjuntos.";
    input.setAttribute("aria-expanded", String(Boolean(hits.length)));
    const unambiguous =
      hits.length && (hits.length === 1 || hits[0].score < hits[1].score);
    highlightResult(unambiguous ? 0 : -1, false);
  }

  function expandBrowser(open) {
    browser.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Plegar búsqueda" : "Buscar piezas";
    if (!open) input.setAttribute("aria-expanded", "false");
    else input.setAttribute("aria-expanded", String(Boolean(hits.length)));
  }
  expandBrowser(true);
  on(toggle, "click", () => {
    const open = browser.hidden;
    expandBrowser(open);
    if (open) input.focus({ preventScroll: true });
  });
  on(clear, "click", () => {
    input.value = "";
    renderResults();
    input.focus({ preventScroll: true });
  });
  on(input, "input", renderResults);
  on(input, "search", renderResults);
  on(input, "keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape" && input.value) {
      event.preventDefault();
      event.stopPropagation();
      input.value = "";
      renderResults();
    } else if (hits.length && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === "ArrowDown"
          ? Math.min(hits.length - 1, resultIndex + 1)
          : resultIndex <= 0
            ? hits.length - 1
            : resultIndex - 1;
      highlightResult(next);
    } else if (event.key === "Enter" && hits.length) {
      event.preventDefault();
      if (resultIndex < 0) highlightResult(0);
      else confirm(hits[resultIndex].component.id);
    }
  });
  on(results, "click", (event) => {
    const option = event.target.closest("[data-mechanical-id]");
    if (option) confirm(option.dataset.mechanicalId);
  });

  function confirm(id) {
    const result = inspectComponent(id);
    if (compactQuery.matches) {
      expandBrowser(false);
      if (!detail.hidden) currentTitle.focus({ preventScroll: true });
      else toggle.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (active && browser.hidden)
          stage.scrollIntoView({ block: "nearest" });
      });
    }
    return result;
  }

  function relatedHidden(component) {
    const nodes = new Set(component.nodes);
    for (const id of hidden)
      if (components.get(id).nodes.some((node) => nodes.has(node)))
        hidden.delete(id);
  }
  function syncVisibility() {
    const only = new Set(components.get(isolatedId)?.nodes ?? []);
    const suppressed = new Set();
    for (const id of hidden)
      for (const node of components.get(id).nodes) suppressed.add(node);
    for (const [node, saved] of baseline)
      node.visible =
        saved.visible &&
        !suppressed.has(node) &&
        (!isolatedId || only.has(node));
  }
  function toggleHidden(id) {
    if (hidden.has(id)) hidden.delete(id);
    else {
      hidden.add(id);
      const isolateNodes = components.get(isolatedId)?.nodes || [];
      if (
        isolateNodes.some((node) => components.get(id).nodes.includes(node))
      ) {
        isolatedId = null;
        completedIsolation = null;
        const targets = posesFor(exposureId);
        syncVisibility();
        transition({
          targets,
          time: 350,
          finalState: exposureId ? "exposed" : "mounted",
          after: () => publish(components.get(id).label + " oculto"),
        });
        publish();
        return;
      }
    }
    syncVisibility();
    publish(
      components.get(id).label + (hidden.has(id) ? " oculto" : " visible"),
    );
    updateHighlight();
    draw();
  }

  function visibleBounds(component, targets) {
    const boxes = [];
    bike.root.updateWorldMatrix(true, true);
    for (const node of component.nodes) {
      if (!node.visible) continue;
      const piece = new THREE.Box3().setFromObject(node);
      const end = targets?.get(node);
      if (end && node.parent) {
        const shift = node.parent
          .localToWorld(end.clone())
          .sub(node.parent.localToWorld(node.position.clone()));
        piece.translate(shift);
      }
      if (!piece.isEmpty()) boxes.push(piece);
    }
    return boxes;
  }

  function boundsFor(component, targets) {
    return visibleBounds(component, targets).reduce(
      (bounds, piece) => bounds.union(piece),
      new THREE.Box3(),
    );
  }

  function fit(component, targets, standardAngle) {
    const fullAssembly = component === overview;
    const pieces = visibleBounds(component, targets);
    const bounds = pieces.reduce(
      (box, piece) => box.union(piece),
      new THREE.Box3(),
    );
    if (bounds.isEmpty()) return null;
    const target = bounds.getCenter(new THREE.Vector3());
    const radius = Math.max(
      bounds.getSize(new THREE.Vector3()).length() / 2,
      length * 0.003,
    );
    const direction = (
      fullAssembly
        ? views.get(systems.value).direction.clone()
        : standardAngle
          ? (graph.view(component.id)?.clone() ??
            new THREE.Vector3(0.35, 0.25, 1))
          : camera.position.clone().sub(orbit.target)
    ).normalize();
    const spherical = new THREE.Spherical().setFromVector3(direction);
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi,
      orbit.minPolarAngle + 0.005,
      orbit.maxPolarAngle - 0.005,
    );
    direction.setFromSpherical(spherical);
    const right = new THREE.Vector3()
      .crossVectors(camera.up, direction)
      .normalize();
    const up = new THREE.Vector3().crossVectors(direction, right).normalize();
    const vertical =
      Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2) /
      (fullAssembly ? 1.1 : 1.19);
    const horizontal = vertical * Math.max(camera.aspect, 0.14);
    let distance = 0;
    const points = fullAssembly ? pieces.flatMap(corners) : corners(bounds);
    for (const point of points) {
      point.sub(target);
      distance = Math.max(
        distance,
        point.dot(direction) +
          Math.max(
            Math.abs(point.dot(right)) / horizontal,
            Math.abs(point.dot(up)) / vertical,
          ),
      );
    }
    distance = Math.max(distance, radius * (fullAssembly ? 1 : 1.32));
    return {
      target,
      position: target.clone().addScaledVector(direction, distance),
      near: Math.min(camera.near, radius / 50),
      far: Math.max(camera.far, distance * 8),
      min: Math.max(length * 0.016, radius * 0.7),
      max: Math.max(orbit.maxDistance, distance * 4),
    };
  }

  function hideHighlight() {
    highlightUntil = 0;
    overlay.hidden = true;
    clearTimeout(highlightTimer);
  }
  function startHighlight() {
    hideHighlight();
    highlightUntil = performance.now() + 1500;
    updateHighlight();
    highlightTimer = setTimeout(hideHighlight, 1500);
  }
  function updateHighlight() {
    if (!active || !highlightUntil || performance.now() >= highlightUntil)
      return;
    const component = components.get(selection);
    if (!component?.nodes.length) return;
    const box = boundsFor(component);
    if (box.isEmpty()) {
      overlay.hidden = true;
      return;
    }
    const center = box.getCenter(new THREE.Vector3()).project(camera);
    let width = 0;
    let height = 0;
    for (const vertex of corners(box)) {
      vertex.project(camera);
      width = Math.max(width, Math.abs(vertex.x - center.x));
      height = Math.max(height, Math.abs(vertex.y - center.y));
    }
    overlay.hidden =
      center.z <= -1 ||
      center.z >= 1 ||
      Math.abs(center.x) > 0.99 ||
      Math.abs(center.y) > 0.99;
    if (!overlay.hidden) {
      overlay.style.left = `${(center.x + 1) * 50}%`;
      overlay.style.top = `${(1 - center.y) * 50}%`;
      overlay.style.width = `${Math.max(4, Math.min(94, width * 105))}%`;
      overlay.style.height = `${Math.max(5, Math.min(91, height * 108))}%`;
    }
  }
  orbit.addEventListener("change", updateHighlight);
  orbit.addEventListener("start", cancelCamera);

  function cancelTransition() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (motion) motion.resolve({ status: "cancelled" });
    motion = null;
  }
  function cancelCamera() {
    if (motion) motion.camera = null;
  }
  function restorePose() {
    for (const [node, saved] of baseline) {
      node.position.copy(saved.position);
      node.quaternion.copy(saved.quaternion);
      node.scale.copy(saved.scale);
      node.visible = saved.visible;
    }
    bike.root.updateWorldMatrix(true, true);
  }
  function posesFromOffsets(offset, strength = 1) {
    const targets = new Map();
    for (const [key, node] of groups) {
      const base = baseline.get(node).position;
      targets.set(
        node,
        base.clone().addScaledVector(offset?.get(key) || identity, strength),
      );
    }
    return targets;
  }
  const posesFor = (id) => posesFromOffsets(id ? graph.exposure(id) : null);
  const overviewTargets = (strength) =>
    posesFromOffsets(views.get(systems.value).offsets, strength);

  function transition({
    targets = new Map(),
    cameraEnd = null,
    time = 490,
    finalState = state,
    after,
  }) {
    cancelTransition();
    return new Promise((resolve) => {
      const begin = performance.now();
      const animated = [...targets]
        .filter(([node, end]) => node.position.distanceToSquared(end) > 1e-14)
        .map(([node, end]) => [node, node.position.clone(), end]);
      const duration = preferInstant() ? 0 : time;
      const view = cameraEnd
        ? {
            from: cameraView(camera, orbit),
            to: cameraEnd,
            start: animated.length ? 0.18 : 0,
          }
        : null;
      const cameraPose = {
        position: new THREE.Vector3(),
        target: new THREE.Vector3(),
      };
      const job = { resolve, camera: view, progress: 0 };
      motion = job;
      function advance(now) {
        if (disposed || motion !== job) return;
        const t = duration
          ? Math.min(1, Math.max(0, (now - begin) / duration))
          : 1;
        job.progress = t;
        const poseT = smooth(Math.min(t * 1.16, 1));
        for (const [node, start, end] of animated)
          node.position.lerpVectors(start, end, poseT);
        if (job.camera) {
          const { from, to, start } = job.camera;
          const rate = smooth(Math.max(0, (t - start) / (1 - start)));
          // Ease the angle around the target so opposite views never cross through the model.
          const a = new THREE.Vector3().subVectors(from.position, from.target);
          const b = new THREE.Vector3().subVectors(to.position, to.target);
          const offset = new THREE.Spherical().setFromVector3(a);
          const end = new THREE.Spherical().setFromVector3(b);
          const angle = Math.atan2(
            Math.sin(end.theta - offset.theta),
            Math.cos(end.theta - offset.theta),
          );
          offset.theta += rate * angle;
          offset.phi = THREE.MathUtils.lerp(offset.phi, end.phi, rate);
          offset.radius = THREE.MathUtils.lerp(offset.radius, end.radius, rate);
          cameraPose.target.lerpVectors(from.target, to.target, rate);
          cameraPose.position.setFromSpherical(offset).add(cameraPose.target);
          if (t === 1) applyCamera(camera, orbit, to);
          else
            applyCamera(camera, orbit, {
              ...cameraPose,
              min: Math.min(from.min, to.min),
              max: Math.max(from.max, to.max),
              near: Math.min(from.near, to.near),
              far: Math.max(from.far, to.far),
            });
        }
        draw();
        if (t === 1) {
          raf = 0;
          motion = null;
          state = finalState;
          after?.();
          job.resolve({ status: "completed" });
        } else raf = requestAnimationFrame(advance);
      }
      if (duration) raf = requestAnimationFrame(advance);
      else advance(begin);
    });
  }

  function rememberCamera() {
    if (!priorCamera) priorCamera = cameraView(camera, orbit);
  }
  function physical(component) {
    return Boolean(
      component?.nodes.length && component.status !== "documented",
    );
  }

  async function inspectComponent(id) {
    if (!active || disposed || !components.has(id))
      return { status: "unavailable" };
    const component = components.get(id);
    const request = ++intent;
    hideHighlight();
    if (selection !== id) onSelection?.();
    selection = id;
    if (!physical(component)) {
      if (state === "opening" || state === "preparing") {
        cancelTransition();
        exposureId = completedExposure;
        isolatedId = completedIsolation;
        state = isolatedId ? "isolated" : exposureId ? "exposed" : "mounted";
        for (const [node, next] of posesFor(isolatedId ? null : exposureId))
          node.position.copy(next);
        syncVisibility();
        if (!exposureId && priorCamera) applyCamera(camera, orbit, priorCamera);
        draw();
      }
      publish(`${component.label}. El interior sigue pendiente en 3D.`);
      return { status: "documented" };
    }
    if (overviewActive && state === "overview") {
      relatedHidden(component);
      syncVisibility();
      publish(component.label + " seleccionado");
      return focusInOverview(component);
    }
    if (graph.ensureComponent) {
      state = "preparing";
      publish("Preparando " + component.label);
      try {
        await graph.ensureComponent(id);
      } catch {
        if (request !== intent) return { status: "cancelled" };
        state = isolatedId ? "isolated" : exposureId ? "exposed" : "mounted";
        publish(
          "No se pudo preparar la pieza. Vuelve a seleccionarla para reintentar.",
        );
        return { status: "failed" };
      }
      if (request !== intent || !active) return { status: "cancelled" };
    }
    overviewActive = false;
    rememberCamera();
    const savedHidden = Array.from(hidden);
    const savedIsolation = isolatedId;
    relatedHidden(component);
    isolatedId = null;
    syncVisibility();
    const targets = posesFor(id);
    const cameraEnd = fit(component, targets, true);
    if (!cameraEnd) {
      isolatedId = savedIsolation;
      hidden.clear();
      for (const key of savedHidden) hidden.add(key);
      syncVisibility();
      state = isolatedId ? "isolated" : exposureId ? "exposed" : "mounted";
      publish("La pieza no está disponible en esta edición.");
      draw();
      return { status: "unavailable" };
    }
    exposureId = id;
    state = "opening";
    publish();
    return transition({
      targets,
      cameraEnd,
      finalState: "exposed",
      after: () => {
        completedExposure = id;
        completedIsolation = null;
        if (selection === id) startHighlight();
        publish(selection === id ? component.label + " seleccionado" : "");
      },
    });
  }

  function focusComponent(id) {
    const part = components.get(id);
    if (!active || !physical(part))
      return Promise.resolve({ status: "unavailable" });
    if (overviewActive && state === "overview") return focusInOverview(part);
    if (state === "assembling" || exposureId !== id)
      return inspectComponent(id);
    const targets = motion ? posesFor(isolatedId ? null : id) : null;
    const view = fit(part, targets, false);
    if (!view) return inspectComponent(id);
    rememberCamera();
    hideHighlight();
    if (motion) return retargetCamera(view);
    return transition({
      cameraEnd: view,
      time: 320,
      after: () => {
        startHighlight();
        publish(part.label + " enfocado");
      },
    });
  }
  function focusInOverview(part) {
    const view = fit(part, null, false);
    if (!view) return Promise.resolve({ status: "unavailable" });
    return transition({
      cameraEnd: view,
      time: 330,
      after: () => {
        startHighlight();
        publish(part.label + " enfocado");
      },
    });
  }
  function isolateComponent(id) {
    const part = components.get(id);
    if (!active || !physical(part))
      return Promise.resolve({ status: "unavailable" });
    ++intent;
    overviewActive = false;
    rememberCamera();
    hideHighlight();
    if (selection !== id) onSelection?.();
    selection = id;
    isolatedId = id;
    exposureId = id;
    relatedHidden(part);
    syncVisibility();
    const targets = posesFor(null);
    const cameraEnd = fit(part, targets, true);
    state = "opening";
    publish();
    return transition({
      targets,
      cameraEnd,
      time: 320,
      finalState: "isolated",
      after: () => {
        completedExposure = id;
        completedIsolation = isolatedId;
        if (isolatedId === id) startHighlight();
        publish(isolatedId === id ? part.label + " aislado" : "");
      },
    });
  }

  function restoreView() {
    if (!priorCamera) return;
    hideHighlight();
    // Keep an opening in progress and change only the camera destination.
    if (motion) {
      publish("Recuperando vista anterior");
      return retargetCamera(priorCamera);
    }
    return transition({
      cameraEnd: priorCamera,
      time: 320,
      after: () => publish("Vista anterior recuperada"),
    });
  }

  function retargetCamera(view) {
    const job = motion;
    job.camera = {
      from: cameraView(camera, orbit),
      to: view,
      start: Math.min(0.995, job.progress),
    };
    return new Promise((resolve) => {
      const first = job.resolve;
      job.resolve = (result) => {
        first(result);
        resolve(result);
      };
    });
  }

  function restoreAssembly() {
    if (!active || disposed) return Promise.resolve({ status: "cancelled" });
    ++intent;
    overviewActive = false;
    onSelection?.();
    selection = null;
    exposureId = null;
    isolatedId = null;
    hidden.clear();
    hideHighlight();
    syncVisibility();
    const cameraEnd = priorCamera;
    state = "assembling";
    publish();
    return transition({
      targets: posesFor(null),
      cameraEnd,
      time: 420,
      finalState: "mounted",
      after: () => {
        restorePose();
        completedExposure = completedIsolation = null;
        priorCamera = null;
        publish("Montaje restaurado");
      },
    });
  }

  function showOverview() {
    if (!active || disposed) return;
    if (overviewActive) return restoreAssembly();
    ++intent;
    rememberCamera();
    onSelection?.();
    hideHighlight();
    overviewActive = true;
    selection = exposureId = isolatedId = null;
    completedExposure = completedIsolation = null;
    hidden.clear();
    syncVisibility();
    if (compactQuery.matches) expandBrowser(false);
    return moveOverview();
  }

  function moveOverview() {
    const selectedView = views.get(systems.value);
    overview.nodes = ["front", "rear"].includes(systems.value)
      ? Array.from(selectedView.offsets.keys(), (id) => groups.get(id))
      : [...baseline.keys()];
    assemblyParts.replaceChildren();
    if (systems.value !== "all")
      for (const id of selectedView.offsets.keys()) {
        if (
          ["front-wheel", "rear-wheel"].includes(id) &&
          selectedView.offsets.has(id.replace("wheel", "rim"))
        )
          continue;
        const item = action(components.get(id).label, "assembly-part");
        item.dataset.mechanicalAssemblyPart = id;
        assemblyParts.append(item);
      }
    assemblyParts.hidden = !assemblyParts.children.length;
    state = "opening-overview";
    publish(selectedView.label + " · Vista de ensamble");
    return transition({
      targets: overviewTargets(range.valueAsNumber / 100),
      cameraEnd: fit(overview, overviewTargets(1), true),
      time: 560,
      finalState: "overview",
      after: () => publish(),
    });
  }

  function activate() {
    if (disposed || active) return;
    active = true;
    orbit.enablePan = true;
    publish();
  }
  function deactivate() {
    if (!active) return;
    ++intent;
    overviewActive = false;
    onSelection?.();
    cancelTransition();
    hideHighlight();
    restorePose();
    if (priorCamera) applyCamera(camera, orbit, priorCamera);
    priorCamera = null;
    active = false;
    if (orbit.enablePan) orbit.enablePan = initialPan;
    state = "mounted";
    selection = exposureId = isolatedId = null;
    completedExposure = completedIsolation = null;
    hidden.clear();
    publish();
    draw();
  }
  function selectMesh(mesh) {
    if (!active || !mesh) return false;
    const id = graph.primaryId(mesh);
    if (!physical(components.get(id))) return false;
    confirm(id);
    return true;
  }
  function dispose() {
    if (disposed) return;
    deactivate();
    disposed = true;
    listen.abort();
    orbit.removeEventListener("change", updateHighlight);
    orbit.removeEventListener("start", cancelCamera);
    updates.clear();
    overlay.remove();
    panel.replaceChildren();
  }

  publish();
  return {
    activate,
    deactivate,
    selectMesh,
    inspectComponent,
    focusComponent,
    isolateComponent,
    restoreAssembly,
    getState,
    subscribe(update) {
      updates.add(update);
      return () => updates.delete(update);
    },
    cancelCamera,
    dispose,
  };
}
