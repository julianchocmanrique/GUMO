// Each variant holds an ordered set from one manufacturer or photographer.
// A gallery keeps its endpoints. A photographic orbit joins the last image to the first.
export function mountPhotoOrbit(el, doc) {
  if (!document.querySelector("link[data-photo-orbit]")) {
    const styles = document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = new URL("./photo-orbit.css", import.meta.url).href;
    styles.dataset.photoOrbit = "";
    document.head.append(styles);
  }
  const parts = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const wrap = parts("section", "po-viewer");
  wrap.setAttribute("aria-label", doc.title || "Fotografías de la moto");
  const variants = (doc.variants || [])
    .filter((v) => v.frames?.length)
    .map((v) =>
      v.frames[0] === doc.frames?.[0] && !v.labels
        ? { ...v, labels: doc.labels }
        : v,
    );
  // In manifests that include the primary series in variants, retain that order and label.
  if (
    doc.frames?.length &&
    !variants.some((v) => v.frames[0] === doc.frames[0])
  )
    variants.unshift({
      label: doc.label || "Original",
      frames: doc.frames,
      labels: doc.labels,
    });
  if (!variants.length) {
    wrap.textContent = "Fotografías pendientes de carga.";
    el.replaceChildren(wrap);
    return () => {
      wrap.remove();
    };
  }
  const orbit = doc.kind !== "gallery";
  const listeners = new AbortController();
  const listen = (node, type, fn) =>
    node.addEventListener(type, fn, { signal: listeners.signal });
  const stage = parts("div", "po-stage");
  stage.tabIndex = 0;
  stage.setAttribute("role", "group");
  stage.setAttribute(
    "aria-label",
    orbit
      ? "Giro fotográfico. Usa las flechas para girar y los signos más y menos para acercar o alejar."
      : "Galería. Usa las flechas para cambiar de vista y los signos más y menos para acercar o alejar.",
  );
  const layer = parts("div", "po-frame");
  const feedback = parts("span", "po-status", "Cargando fotografía…");
  feedback.setAttribute("role", "status");
  const hint = parts(
    "span",
    "po-hint",
    orbit ? "Arrastra para girar" : "Desliza para cambiar de vista",
  );
  stage.append(layer, feedback, hint);
  const controls = parts("div", "po-controls");
  const position = parts("output", "po-position");
  position.setAttribute("aria-live", "off");
  const variantSelect = parts("select", "po-variant");
  for (const [i, v] of variants.entries())
    variantSelect.add(new Option(v.label || "Acabado " + (i + 1), String(i)));
  if (variants.length > 1) {
    const label = parts("label", "po-field", "Acabado de fábrica");
    label.append(variantSelect);
    controls.append(label);
  }
  const actions = parts("div", "po-actions");
  const button = (name, caption, fn) => {
    const b = parts("button", "po-button", caption);
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.title = name;
    listen(b, "click", fn);
    actions.append(b);
    return b;
  };
  const prev = button(
    orbit ? "Girar a la izquierda" : "Vista anterior",
    "‹",
    () => step(-1),
  );
  const next = button(
    orbit ? "Girar a la derecha" : "Vista siguiente",
    "›",
    () => step(1),
  );
  const minus = button("Alejar", "−", () => zoom(-1)),
    plus = button("Acercar", "+", () => zoom(1));
  controls.append(position, actions);
  wrap.append(stage, controls);
  const credit = parts("div", "po-credit");
  if (doc.note) credit.append(parts("span", "", doc.note));
  if (doc.source) {
    const a = parts("a", "", doc.credit || "Ver fotografía original");
    a.href = doc.source;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    credit.append(a);
  } else if (doc.credit) credit.append(parts("span", "", doc.credit));
  if (credit.childElementCount) wrap.append(credit);
  el.replaceChildren(wrap);
  const images = new Map(),
    bad = new Set(),
    zoomSteps = [1, 1.25, 1.55, 1.9, 2.3];
  let selected = Math.max(
    0,
    variants.findIndex((v) => v.frames[0] === doc.frames?.[0]),
  );
  variantSelect.value = String(selected);
  let current = 0,
    displayed = "",
    zoomIndex = 0,
    sequence = 0,
    alive = true,
    drag = null,
    offsetX = 50,
    offsetY = 50;

  function setZoom() {
    layer.style.transform = "scale(" + zoomSteps[zoomIndex] + ")";
    layer.style.transformOrigin = offsetX + "% " + offsetY + "%";
    minus.disabled = zoomIndex === 0;
    plus.disabled = zoomIndex === zoomSteps.length - 1;
  }
  function zoom(dir) {
    zoomIndex = Math.min(zoomSteps.length - 1, Math.max(0, zoomIndex + dir));
    setZoom();
  }
  function loaded(url) {
    if (images.has(url)) return images.get(url);
    const img = new Image();
    img.decoding = "async";
    img.draggable = false;
    const promise = new Promise((resolve, reject) => {
      img.onload = () => {
        img.onload = img.onerror = null;
        resolve(img);
      };
      img.onerror = () => {
        img.onload = img.onerror = null;
        bad.add(url);
        reject(new Error("image"));
      };
    });
    images.set(url, promise);
    img.src = url;
    return promise;
  }
  function candidate(index, movement) {
    const frames = variants[selected].frames,
      size = frames.length;
    let wanted = index;
    for (let tried = 0; tried < size; tried++, wanted += movement) {
      if (orbit) wanted = ((wanted % size) + size) % size;
      else if (wanted < 0 || wanted >= size) return -1;
      if (!bad.has(frames[wanted])) return wanted;
    }
    return -1;
  }
  function updateControls() {
    const v = variants[selected],
      total = v.frames.length;
    position.textContent =
      (v.labels?.[current] || (orbit ? "Giro fotográfico" : "Vista")) +
      " · " +
      (current + 1) +
      "/" +
      total;
    prev.disabled = total < 2 || candidate(current - 1, -1) < 0;
    next.disabled = total < 2 || candidate(current + 1, 1) < 0;
  }
  async function show(index, direction = 1) {
    const token = ++sequence,
      v = variants[selected],
      url = v.frames[index];
    current = index;
    updateControls();
    if (!displayed) {
      feedback.textContent = "Cargando fotografía…";
      feedback.hidden = false;
    }
    try {
      const img = await loaded(url);
      if (!alive || token !== sequence) return;
      img.alt = [
        doc.title,
        v.label,
        v.labels?.[index] || "Vista " + (index + 1),
      ]
        .filter(Boolean)
        .join(" · ");
      layer.replaceChildren(img);
      displayed = url;
      feedback.hidden = true;
      for (const d of [-1, 1]) {
        const adjacent = candidate(index + d, d);
        if (adjacent !== -1 && !images.has(v.frames[adjacent]))
          loaded(v.frames[adjacent]).catch(() => {});
      }
    } catch {
      if (!alive || token !== sequence) return;
      let available = candidate(index + direction, direction);
      if (available < 0 && !orbit)
        available = candidate(index - direction, -direction);
      if (available >= 0) return show(available, direction);
      layer.replaceChildren();
      displayed = "";
      feedback.hidden = false;
      feedback.textContent =
        "La serie fotográfica no está disponible en este momento.";
      prev.disabled = next.disabled = true;
    }
  }
  function step(amount) {
    const dir = Math.sign(amount);
    if (!dir) return;
    const n = variants[selected].frames.length;
    let end = current + amount;
    if (!orbit) end = Math.max(0, Math.min(n - 1, end));
    let dest = candidate(end, dir);
    if (dest < 0) return;
    if (dest !== current) show(dest, dir);
  }
  listen(variantSelect, "change", () => {
    const old = variants[selected],
      ratio = current / old.frames.length;
    selected = Number(variantSelect.value);
    const frames = variants[selected].frames;
    layer.replaceChildren();
    displayed = "";
    show(Math.min(frames.length - 1, Math.round(ratio * frames.length)));
  });
  listen(stage, "keydown", (e) => {
    switch (e.key) {
      case "ArrowLeft":
        step(-1);
        break;
      case "ArrowRight":
        step(1);
        break;
      case "+":
      case "=":
        zoom(1);
        break;
      case "-":
        zoom(-1);
        break;
      case "Home":
        zoomIndex = 0;
        setZoom();
        show(0);
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  function aim(e) {
    if (zoomIndex && !drag) {
      const box = stage.getBoundingClientRect();
      offsetX = Math.max(
        0,
        Math.min(100, ((e.clientX - box.left) / box.width) * 100),
      );
      offsetY = Math.max(
        0,
        Math.min(100, ((e.clientY - box.top) / box.height) * 100),
      );
      setZoom();
    }
  }
  listen(stage, "pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    aim(e);
    drag = { id: e.pointerId, last: e.clientX };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("is-dragging");
  });
  listen(stage, "pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) {
      aim(e);
      return;
    }
    const threshold = orbit
      ? Math.max(
          8,
          stage.clientWidth / Math.max(12, variants[selected].frames.length),
        )
      : Math.max(45, stage.clientWidth / 5);
    const amount = Math.trunc((drag.last - e.clientX) / threshold);
    if (amount) {
      drag.last -= amount * threshold;
      step(amount);
    }
  });
  function endDrag(e) {
    if (drag?.id === e.pointerId) {
      drag = null;
      stage.classList.remove("is-dragging");
    }
  }
  listen(stage, "pointerup", endDrag);
  listen(stage, "pointercancel", endDrag);
  listen(stage, "lostpointercapture", endDrag);
  setZoom();
  show(0);
  return () => {
    alive = false;
    sequence++;
    listeners.abort();
    images.clear();
    wrap.remove();
  };
}
