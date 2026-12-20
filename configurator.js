import * as THREE from "./vendor/three.module.js";
import {
  ninja500Us2025,
  paintPreviewKey,
  yamahaR62006,
  yamahaR62014,
} from "./paint-preview-key.js";
import { OrbitControls } from "./vendor/orbit.js";
import { createPaintableBike } from "./motorcycle-model.js";

const palette = [
  ["Gris titanio", "#78848b"],
  ["Blanco perla", "#f1f0e9"],
  ["Negro grafito", "#262b30"],
  ["Plata", "#bfc7c9"],
  ["Azul cobalto", "#235ce0"],
  ["Rojo competición", "#df312a"],
  ["Naranja", "#f08230"],
  ["Verde lima", "#b7e845"],
  ["Verde bosque", "#357257"],
  ["Turquesa", "#37a6ab"],
  ["Violeta", "#8261cb"],
  ["Burdeos", "#8c3453"],
  ["Azul noche", "#152743"],
  ["Marfil", "#ddd3b8"],
  ["Bronce", "#a46d46"],
  ["Azul petróleo", "#1c5363"],
];
const finishes = new Map([
  ["original", { label: "Inicial" }],
  ["matte", { label: "Mate", roughness: 0.89, metal: 0.35, reflection: 0.68 }],
  ["satin", { label: "Satinado", roughness: 0.44, metal: 0.82, reflection: 1 }],
  [
    "lacquer",
    {
      label: "Laca brillante",
      roughness: 0.145,
      metal: 1.05,
      reflection: 1.25,
    },
  ],
]);
const paths = {
  expand: '<path d="M8.5 4H4v4.5m11-4.5h5v5m0 6v5h-5M4 15v5h5"/>',
  collapse: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5M9 20v-5H4"/>',
  rotate: '<path d="M3 11a9 9 0 1 0 2.5-5.7L3 8m0-5v5h5"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  left: '<path d="m13.5 5-7 7 7 7"/>',
  right: '<path d="m10.5 5 7 7-7 7"/>',
  cursor: '<path d="m4 3 5 17 3.1-7 7-3.2L4 3Z"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5M3 7l9 5v10"/>',
  check: '<path d="m5 12 4.1 4.1L19 6.5"/>',
  play: '<path d="m8 5 11 7-11 7Z"/>',
  pause: '<path d="M8.5 5v14m7-14v14"/>',
  drop: '<path d="M12 2s-6.5 7.2-6.5 12.2a6.5 6.5 0 1 0 13 0C18.5 9.2 12 2 12 2Z"/>',
};
function mark(name) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    "</svg>"
  );
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function iconButton(label, iconName, className) {
  const button = element("button", className);
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = mark(iconName);
  return button;
}
const colorHex = (material) =>
  "#" + material.color.getHexString().toLowerCase();
const validColor = (value) =>
  typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
function readPaint(key) {
  if (!key) return {};
  try {
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}
function savePaint(key, changed) {
  if (!key) return false;
  try {
    if (changed && Object.keys(changed).length)
      localStorage.setItem(key, JSON.stringify(changed));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
const previewLimit = 40 * 1024;
function validPreview(value) {
  if (
    typeof value !== "string" ||
    value.length < 80 ||
    value.length > previewLimit
  )
    return false;
  const prefix = "data:image/webp;base64,";
  if (!value.startsWith(prefix)) return false;
  const data = value.slice(prefix.length);
  if (data.length % 4 || !/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(data))
    return false;
  try {
    const head = atob(data.slice(0, 32));
    const binarySize =
      (data.length * 3) / 4 -
      (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
    const uint32 = (offset) =>
      head.charCodeAt(offset) +
      head.charCodeAt(offset + 1) * 256 +
      head.charCodeAt(offset + 2) * 65536 +
      head.charCodeAt(offset + 3) * 16777216;
    const firstChunkSize = uint32(16);
    return (
      head.startsWith("RIFF") &&
      head.slice(8, 12) === "WEBP" &&
      uint32(4) + 8 === binarySize &&
      ["VP8 ", "VP8L", "VP8X"].includes(head.slice(12, 16)) &&
      firstChunkSize > 0 &&
      firstChunkSize + 20 <= binarySize
    );
  } catch {
    return false;
  }
}
export function readPaintPreview(id) {
  if (!id) return null;
  try {
    const image = localStorage.getItem(paintPreviewKey(id));
    return validPreview(image) ? image : null;
  } catch {
    return null;
  }
}
function setPreview(id, image) {
  try {
    if (image) localStorage.setItem(paintPreviewKey(id), image);
    else localStorage.removeItem(paintPreviewKey(id));
    window.dispatchEvent(
      new CustomEvent("gumo-paint-preview", { detail: { id } }),
    );
  } catch {
    /* The original paint record remains usable if thumbnail storage is full. */
  }
}
function capturePreview(
  renderer,
  scene,
  camera,
  root,
  center,
  direction,
  renderStudio,
) {
  if (renderer.getContext?.().isContextLost()) return null;
  const result = document.createElement("canvas");
  result.width = 440;
  result.height = 286;
  const ctx = result.getContext("2d");
  if (!ctx) return null;
  const originalSize = renderer.getSize(new THREE.Vector2());
  const ratio = renderer.getPixelRatio();
  const oldTarget = renderer.getRenderTarget?.();
  const shot = camera.clone();
  shot.aspect = result.width / result.height;
  shot.updateProjectionMatrix();
  shot.position
    .copy(center)
    .addScaledVector(direction, containDistance(root, center, direction, shot));
  shot.lookAt(center);
  const background = ctx.createRadialGradient(208, 102, 5, 220, 110, 272);
  background.addColorStop(0, "#85929a");
  background.addColorStop(0.52, "#616e77");
  background.addColorStop(1, "#39444c");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, result.width, result.height);
  try {
    renderer.setRenderTarget?.(null);
    renderer.setPixelRatio(1);
    renderer.setSize(result.width, result.height, false);
    renderStudio(shot);
    ctx.drawImage(renderer.domElement, 0, 0);
  } finally {
    renderer.setPixelRatio(ratio);
    renderer.setSize(originalSize.x, originalSize.y, false);
    renderer.setRenderTarget?.(oldTarget);
  }
  for (const quality of [0.76, 0.57, 0.38]) {
    const encoded = result.toDataURL("image/webp", quality);
    if (validPreview(encoded)) return encoded;
  }
  return null;
}
let fallbackAtlas;
function studioEnvironment() {
  // A small painted cube atlas gives metals a softbox reflection on frame one.
  // Its layout matches the photographed cube, so upgrading it reuses the same shaders.
  if (!fallbackAtlas) {
    fallbackAtlas = document.createElement("canvas");
    fallbackAtlas.width = 384;
    fallbackAtlas.height = 512;
    const ctx = fallbackAtlas.getContext("2d");
    const faces = [
      ["#394652", "#b5c1c7"],
      ["#909ca6", "#d4dce3"],
      ["#535c65", "#969f9f"],
      ["#2e363e", "#838d97"],
      ["#454a48", "#606568"],
      ["#404c58", "#b7c6d4"],
    ];
    for (let level = 7; level >= -2; level--) {
      const size = 2 ** Math.max(level, 4);
      for (const [face, tones] of faces.entries()) {
        const x = (face % 3) * size + Math.max(4 - level, 0) * 48;
        const y = (face > 2 ? size : 0) + 4 * (128 - size);
        const gradient = ctx.createLinearGradient(
          x,
          y,
          x + size * 0.55,
          y + size,
        );
        gradient.addColorStop(0, tones[0]);
        gradient.addColorStop(1, tones[1]);
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, size, size);
        if (face === 4) continue;
        ctx.fillStyle =
          "rgba(255,255,255," +
          Math.max(0.04, Math.min(0.84, (level + 2) / 10)) +
          ")";
        ctx.fillRect(
          x + size * 0.15,
          y + size * 0.18,
          size * 0.45,
          size * 0.11,
        );
        ctx.fillRect(x + size * 0.8, y + size * 0.47, size * 0.1, size * 0.4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(
    fallbackAtlas,
    THREE.CubeUVReflectionMapping,
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  return tex;
}
// The floor samples a small render of the bike from its reflected camera.
// Studio surfaces live on layer 1 so the mirror never reflects its own surface.
function createFloorReflection(scene, center, floorY, length) {
  const target = new THREE.WebGLRenderTarget(384, 256, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  const mirror = new THREE.PerspectiveCamera();
  const uniforms = {
    reflection: { value: target.texture },
    mirrorProjection: { value: new THREE.Matrix4() },
    texel: { value: new THREE.Vector2(1 / 384, 1 / 256) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      uniform mat4 mirrorProjection;
      varying vec4 reflectedPosition;
      varying vec2 floorUv;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.0);
        reflectedPosition = mirrorProjection * world;
        floorUv = uv - .5;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D reflection;
      uniform vec2 texel;
      varying vec4 reflectedPosition;
      varying vec2 floorUv;
      void main() {
        vec2 uv = reflectedPosition.xy / reflectedPosition.w * .5 + .5;
        if (any(lessThan(uv,vec2(0.0))) || any(greaterThan(uv,vec2(1.0)))) discard;
        vec2 blur = texel * (1.3 + 13.0 * length(floorUv));
        vec4 sampleColor = texture2D(reflection,uv)*.24;
        sampleColor += .13 * (texture2D(reflection,uv+vec2(blur.x,0.0)) + texture2D(reflection,uv-vec2(blur.x,0.0)));
        sampleColor += .13 * (texture2D(reflection,uv+vec2(0.0,blur.y)) + texture2D(reflection,uv-vec2(0.0,blur.y)));
        sampleColor += .06 * (texture2D(reflection,uv+blur)+texture2D(reflection,uv-blur)+texture2D(reflection,uv+vec2(blur.x,-blur.y))+texture2D(reflection,uv+vec2(-blur.x,blur.y)));
        float fade = 1.0 - smoothstep(.23,.49,length(floorUv));
        gl_FragColor = vec4(sampleColor.rgb, sampleColor.a * fade * .115);
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new THREE.PlaneGeometry(length * 1.58, length * 1.58);
  const surface = new THREE.Mesh(geometry, material);
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(center.x, floorY + length * 0.0007, center.z);
  surface.layers.set(1);
  surface.renderOrder = 2;
  scene.add(surface);
  const forward = new THREE.Vector3();
  function render(renderer, camera, interactive) {
    surface.visible = !interactive;
    if (interactive || renderer.getContext().isContextLost()) return;
    const w = 384,
      h = Math.max(96, Math.min(384, Math.round(w / camera.aspect)));
    if (target.height !== h) {
      target.setSize(w, h);
      uniforms.texel.value.set(1 / w, 1 / h);
    }
    mirror.copy(camera, false);
    mirror.layers.set(0);
    mirror.position.y = 2 * floorY - camera.position.y;
    camera.getWorldDirection(forward);
    forward.y *= -1;
    mirror.up.copy(camera.up);
    mirror.up.y *= -1;
    mirror.lookAt(forward.add(mirror.position));
    mirror.updateMatrixWorld(true);
    uniforms.mirrorProjection.value.multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    );
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try {
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  return {
    render,
    dispose() {
      target.dispose();
      material.dispose();
      geometry.dispose();
    },
  };
}

function containDistance(root, target, direction, camera) {
  const right = new THREE.Vector3()
    .crossVectors(camera.up, direction)
    .normalize();
  const up = new THREE.Vector3().crossVectors(direction, right).normalize();
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const point = new THREE.Vector3();
  let left = 0,
    rightEdge = 0,
    top = 0,
    bottom = 0;
  function includePoint(matrix) {
    point.applyMatrix4(matrix).sub(target);
    const depth = point.dot(direction);
    const horizontal = point.dot(right) / (tan * camera.aspect);
    const vertical = point.dot(up) / tan;
    rightEdge = Math.max(rightEdge, depth + horizontal);
    left = Math.max(left, depth - horizontal);
    top = Math.max(top, depth + vertical);
    bottom = Math.max(bottom, depth - vertical);
  }
  // Frame actual surfaces: a whole-bike bounding box overestimates empty air around the wheels.
  root.traverse((obj) => {
    const vertices = obj.isMesh && obj.geometry?.attributes.position;
    if (!vertices || !obj.visible) return;
    if (obj.isInstancedMesh) {
      // The unit mesh used by each instance can be much larger than its mounted shape.
      if (!obj.boundingBox) obj.computeBoundingBox();
      const { min, max } = obj.boundingBox;
      for (const x of [min.x, max.x])
        for (const y of [min.y, max.y])
          for (const z of [min.z, max.z]) {
            point.set(x, y, z);
            includePoint(obj.matrixWorld);
          }
      return;
    }
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i);
      includePoint(obj.matrixWorld);
    }
  });
  const distance = Math.max(left, rightEdge, top, bottom) * 1.095;
  // An off-axis lens centers the visible silhouette while orbiting around its physical center.
  camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8] = THREE.MathUtils.clamp(
    (rightEdge - left) / (2 * distance),
    -0.16,
    0.16,
  );
  camera.projectionMatrix.elements[9] = THREE.MathUtils.clamp(
    (top - bottom) / (2 * distance),
    -0.12,
    0.12,
  );
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return distance;
}

function createWebGLStudioRenderer() {
  for (const [powerPreference, antialias] of [
    ["default", true],
    ["low-power", false],
  ]) {
    const canvas = document.createElement("canvas");
    let context;
    let reason;
    canvas.addEventListener(
      "webglcontextcreationerror",
      (event) => {
        reason = event.statusMessage;
      },
      { once: true },
    );
    try {
      context = canvas.getContext("webgl2", {
        alpha: true,
        antialias,
        powerPreference,
      });
      if (context)
        return new THREE.WebGLRenderer({
          canvas,
          context,
          alpha: true,
          antialias,
        });
    } catch (error) {
      context?.getExtension("WEBGL_lose_context")?.loseContext();
      reason = error.message;
    }
    console.info("GUMO: no se pudo iniciar WebGL2", {
      powerPreference,
      antialias,
      reason,
    });
  }
  return null;
}

function startStudio(
  root,
  moto,
  resources,
  renderer,
  software,
  renderFailed,
  preparedBike,
  paintSuffix,
  takeInitialComponent,
) {
  resources.push(() => preparedBike.dispose());
  const listen = new AbortController();
  resources.push(() => listen.abort());
  const on = (target, type, handler) =>
    target.addEventListener(type, handler, { signal: listen.signal });
  const frame = element("div", "gpaint-layout");
  const stage = element("div", "gpaint-stage");
  const panel = element("div", "gpaint-panel");
  const sidePanel = element("div", "gpaint-side");
  const mechanicalPanel = element("div", "gpaint-mechanical");
  mechanicalPanel.hidden = true;
  sidePanel.append(mechanicalPanel, panel);
  const workspace = element("div", "gpaint-workspace");
  const rail = element("div", "gpaint-rail");
  workspace.append(stage, rail);
  frame.append(workspace, sidePanel);
  root.append(frame);
  resources.push(() => {
    renderer.dispose();
    renderer.forceContextLoss?.();
  });
  const gl = renderer.getContext?.();
  const gpu = gl?.getExtension("WEBGL_debug_renderer_info");
  const softwareGpu =
    software ||
    Boolean(
      gpu &&
        /swiftshader|llvmpipe|software rasterizer|basic render driver/i.test(
          gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),
        ),
    );
  const canvas = renderer.domElement;
  canvas.className = "gpaint-canvas";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    "Modelo 3D de " +
      [moto.brand, moto.model, moto.year].filter(Boolean).join(" ") +
      ". Usa las flechas para girar, más o menos para acercar y alejar, y 0 para restablecer la vista.",
  );
  stage.append(canvas);
  const scene = new THREE.Scene();
  if (!software) {
    renderer.debug.onShaderError = (context, program) => {
      throw new Error(
        context.getProgramInfoLog(program) ||
          "No se pudo preparar el material 3D.",
      );
    };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !softwareGpu;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    scene.environment = studioEnvironment();
    resources.push(() => scene.environment?.dispose());
  }
  renderer.setPixelRatio(
    Math.min(
      window.devicePixelRatio || 1,
      software ? 2 : softwareGpu ? 1 : 1.8,
    ),
  );
  const bike = preparedBike;
  const neutralStudio = bike.studioLighting === "neutral";
  stage.classList.toggle("gpaint-neutral", neutralStudio);
  scene.add(bike.root);
  const parts = new Map(bike.parts.map((part) => [part.id, part]));
  if (!parts.size) throw Error("El modelo carece de piezas pintables.");
  const originals = new Map(
    bike.parts.map((part) => [part.id, colorHex(part.material)]),
  );
  const key = moto.id
    ? "gumo:paint:v1:" + encodeURIComponent(String(moto.id)) + paintSuffix
    : null;
  const finishKey = key ? key + ":finish" : null;
  const finishIds = new Map();
  const originalFinishes = new Map(
    bike.parts.map(({ id, material }) => [
      id,
      {
        roughness: material.roughness,
        metalness: material.metalness,
        envMapIntensity: material.envMapIntensity,
        clearcoat: material.clearcoat,
        clearcoatRoughness: material.clearcoatRoughness,
      },
    ]),
  );
  function applyFinish(part, id) {
    const f = finishes.get(id);
    if (!f) return;
    const mat = part.material,
      initial = originalFinishes.get(part.id);
    finishIds.set(part.id, id);
    mat.roughness = f.roughness ?? initial.roughness;
    mat.metalness =
      f.metal === undefined
        ? initial.metalness
        : Math.min(1, initial.metalness * f.metal);
    mat.envMapIntensity = (f.reflection ?? 1) * initial.envMapIntensity;
    if (mat.isMeshPhysicalMaterial) {
      mat.clearcoat =
        id === "lacquer"
          ? 0.95
          : id === "matte"
            ? 0
            : id === "satin"
              ? 0.15
              : initial.clearcoat;
      mat.clearcoatRoughness =
        id === "lacquer"
          ? 0.09
          : id === "satin"
            ? 0.37
            : initial.clearcoatRoughness;
    }
  }
  const savedFinishes = readPaint(finishKey);
  for (const part of bike.parts)
    applyFinish(
      part,
      finishes.has(savedFinishes[part.id])
        ? savedFinishes[part.id]
        : "original",
    );
  const primaryPaint = Boolean(key && !paintSuffix);
  let paintChanged = false;
  const paints = readPaint(key);
  for (const part of bike.parts) {
    if (validColor(paints[part.id])) part.material.color.set(paints[part.id]);
  }
  bike.root.traverse((obj) => {
    if (obj.isMesh && !obj.material?.transparent) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  bike.root.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(bike.root);
  if (box.isEmpty()) throw Error("Geometría vacía.");
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const length = Math.max(size.x, size.y, size.z, 0.01);
  if (software && neutralStudio) {
    scene.userData.studioGround = {
      y: box.min.y - 0.001,
      x: center.x,
      z: center.z,
      length: size.x,
      width: size.z,
    };
  }
  const camera = new THREE.PerspectiveCamera(34, 1, length / 150, length * 32);
  camera.layers.enable(1);
  const orbit = new OrbitControls(camera, canvas);
  resources.push(() => orbit.dispose());
  orbit.enablePan = false;
  orbit.enableDamping = false;
  orbit.minPolarAngle = 0.19;
  orbit.maxPolarAngle = Math.PI * 0.492;
  orbit.rotateSpeed = 0.82;
  orbit.zoomSpeed = 0.9;
  orbit.target.copy(center);

  scene.add(new THREE.HemisphereLight(0xdce8f2, 0x504b46, 0.85));
  const main = new THREE.DirectionalLight(0xfff3e4, 2.15);
  main.position
    .copy(center)
    .add(new THREE.Vector3(0.78 * length, 1.8 * length, 0.9 * length));
  main.target.position.copy(center);
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  Object.assign(main.shadow.camera, {
    left: -length,
    right: length,
    top: length,
    bottom: -length,
    near: length * 0.1,
    far: length * 6,
  });
  main.shadow.normalBias = length * 0.002;
  main.shadow.bias = -0.00035;
  main.shadow.radius = 3.5;
  scene.add(main, main.target);
  resources.push(() => main.shadow.dispose());
  const rim = new THREE.DirectionalLight(0xb5d6fe, 2.7);
  rim.position
    .copy(center)
    .add(new THREE.Vector3(-length, length * 0.9, -length));
  rim.target.position.copy(center);
  scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight(0xe9f0ff, 0.72);
  fill.position
    .copy(center)
    .add(new THREE.Vector3(-length, 0.36 * length, 1.6 * length));
  fill.target.position.copy(center);
  scene.add(fill, fill.target);
  let reflection;
  const groundShadows = [];
  if (!software) {
    const floorY = box.min.y - length * 0.0008;
    // The matte catches the same physical shadows at every camera angle. Its transparent
    // surroundings join the soft studio sweep without a visible ground edge or horizon.
    const plane = new THREE.PlaneGeometry(length * 12, length * 12);
    const floorMaterial = new THREE.ShadowMaterial({
      color: 0x10151a,
      opacity: 0.23,
      depthWrite: false,
    });
    const floor = new THREE.Mesh(plane, floorMaterial);
    floor.layers.set(1);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(center.x, floorY, center.z);
    floor.receiveShadow = true;
    scene.add(floor);
    groundShadows.push(floor);
    reflection =
      softwareGpu || neutralStudio
        ? null
        : createFloorReflection(scene, center, floorY, length);
    resources.push(() => {
      reflection?.dispose();
      floorMaterial.dispose();
      plane.dispose();
    });
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 96;
    shadowCanvas.height = 96;
    const ctx = shadowCanvas.getContext("2d");
    const contact = ctx.createRadialGradient(48, 48, 3, 48, 48, 48);
    contact.addColorStop(0, "rgba(4,8,10,.70)");
    contact.addColorStop(0.54, "rgba(4,8,10,.38)");
    contact.addColorStop(1, "rgba(9,13,14,0)");
    ctx.fillStyle = contact;
    ctx.fillRect(0, 0, 96, 96);
    const contactMap = new THREE.CanvasTexture(shadowCanvas);
    const contactPlane = new THREE.PlaneGeometry(
      size.x * 1.19,
      Math.max(size.z * 1.8, length * 0.39),
    );
    const contactMaterial = new THREE.MeshBasicMaterial({
      map: contactMap,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const contactShadow = new THREE.Mesh(contactPlane, contactMaterial);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.copy(floor.position);
    contactShadow.position.y = floorY + length * 0.0011;
    contactShadow.layers.set(1);
    contactShadow.renderOrder = 1;
    scene.add(contactShadow);
    groundShadows.push(contactShadow);
    // The two tire contact patches anchor the small area where each wheel actually meets the surface.
    const patchGeometry = new THREE.PlaneGeometry(
      length * 0.173,
      length * 0.105,
    );
    const wheelPoints = [new THREE.Vector3(), new THREE.Vector3()];
    const wheelCount = [0, 0];
    const vertex = new THREE.Vector3();
    bike.root.traverse((obj) => {
      const verts =
        obj.isMesh && !obj.isInstancedMesh && obj.geometry?.attributes.position;
      if (!verts) return;
      for (let i = 0; i < verts.count; i++) {
        vertex.fromBufferAttribute(verts, i).applyMatrix4(obj.matrixWorld);
        if (vertex.y > floorY + length * 0.013) continue;
        const side = vertex.x > center.x ? 1 : 0;
        wheelPoints[side].add(vertex);
        wheelCount[side]++;
      }
    });
    wheelPoints.forEach((point, i) => {
      if (!wheelCount[i]) return;
      point.divideScalar(wheelCount[i]);
      const patch = new THREE.Mesh(patchGeometry, contactMaterial);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(point.x, floorY + length * 0.00125, point.z);
      patch.layers.set(1);
      patch.renderOrder = 3;
      scene.add(patch);
      groundShadows.push(patch);
    });
    resources.push(() => {
      patchGeometry.dispose();
      contactMap.dispose();
      contactPlane.dispose();
      contactMaterial.dispose();
    });
  }
  let raf = 0;
  let refineTimer = 0;
  let dragging = false;
  let spinFrame = 0;
  let spinning = false;
  let lastSpinTime = 0;
  let spinButton;
  let dead = false;
  let explorer,
    mode = "paint",
    explorerRequest = 0,
    explorerRetry = 0;
  const studioGround = scene.userData.studioGround;
  let groundState;
  const stageCam = new THREE.Vector3();
  const markerPoint = new THREE.Vector3();
  const projectedPoint = new THREE.Vector3();
  let markerActive = false;
  const marker = element("span", "gpaint-marker");
  marker.hidden = true;
  stage.append(marker);
  function renderStudio(viewCamera, interactive = false) {
    const showGround =
      !stage.dataset.mechanicalIsolated && !stage.dataset.mechanicalOverview;
    const state = showGround ? stage.dataset.mechanicalState : "without-ground";
    if (groundState !== state) {
      groundState = state;
      for (const ground of groundShadows) ground.visible = showGround;
      if (software)
        scene.userData.studioGround = showGround ? studioGround : undefined;
      if (!software) renderer.shadowMap.needsUpdate = true;
    }
    if (showGround) reflection?.render(renderer, viewCamera, interactive);
    if (software) renderer.render(scene, viewCamera, interactive);
    else renderer.render(scene, viewCamera);
  }
  function drawFrame(interactive) {
    if (dead || !stage.getClientRects().length) return;
    if (markerActive) {
      projectedPoint.copy(markerPoint).project(camera);
      marker.hidden =
        projectedPoint.z > 1 ||
        projectedPoint.z < -1 ||
        Math.abs(projectedPoint.x) > 0.95 ||
        Math.abs(projectedPoint.y) > 0.92 ||
        dragging;
      marker.style.left = (projectedPoint.x * 0.5 + 0.5) * 100 + "%";
      marker.style.top = (0.5 - projectedPoint.y * 0.5) * 100 + "%";
    }
    try {
      renderStudio(camera, interactive);
    } catch (error) {
      dead = true;
      renderFailed(error);
    }
  }
  function draw() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        drawFrame(software || dragging || spinning);
      });
    if (!software) return;
    clearTimeout(refineTimer);
    if (!dragging && !spinning) {
      refineTimer = setTimeout(() => {
        // A throttled tab may still have a preview frame queued.
        cancelAnimationFrame(raf);
        raf = 0;
        drawFrame(false);
      }, 140);
    }
  }
  resources.push(() => {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(spinFrame);
    clearTimeout(refineTimer);
  });
  let disposeLightUpgrade;
  if (software) on(window, "gumo:studio-texture-ready", draw);
  else
    import("./studio-light.js")
      .then(({ upgradeStudioReflections }) => {
        if (!dead)
          disposeLightUpgrade = upgradeStudioReflections(renderer, scene, draw);
      })
      .catch(() => {
        /* Procedural softboxes are already illuminating the model. */
      });
  resources.push(() => {
    dead = true;
    disposeLightUpgrade?.();
  });
  function stopSpin() {
    if (!spinning) return;
    spinning = false;
    orbit.autoRotate = false;
    cancelAnimationFrame(spinFrame);
    spinButton.innerHTML = mark("play") + "<span>Giro 360°</span>";
    spinButton.title = "Reproducir giro 360°";
    spinButton.setAttribute("aria-pressed", "false");
    draw();
  }
  function spin(now) {
    if (!spinning || dead) return;
    if (document.hidden || !canvas.getClientRects().length) {
      stopSpin();
      return;
    }
    const seconds = lastSpinTime
      ? Math.min((now - lastSpinTime) / 1000, 0.12)
      : 0;
    lastSpinTime = now;
    if (seconds > 0) orbit.update(seconds);
    spinFrame = requestAnimationFrame(spin);
  }
  const dragStart = () => {
      dragging = true;
      stopSpin();
      clearTimeout(refineTimer);
    },
    dragEnd = () => {
      dragging = false;
      draw();
    };
  orbit.addEventListener("start", dragStart);
  orbit.addEventListener("end", dragEnd);
  resources.push(() => {
    orbit.removeEventListener("start", dragStart);
    orbit.removeEventListener("end", dragEnd);
  });
  orbit.addEventListener("change", draw);
  resources.push(() => orbit.removeEventListener("change", draw));
  const isR6Studio =
    moto.brand === "Yamaha" &&
    /YZF.?R6|^R6\b/i.test(moto.model || "") &&
    [2006, 2007].includes(Number(moto.year));
  const isNinja500 = moto.id === ninja500Us2025;
  const isR62006 = moto.id === yamahaR62006;
  const isR62014 = moto.id === yamahaR62014;
  const threeQuarter = isR62006
    ? new THREE.Vector3(-0.52, 0.23, -1)
    : isNinja500
      ? new THREE.Vector3(0.88, 0.17, 1)
      : isR62014
        ? new THREE.Vector3(0.72, 0.19, 1)
        : isR6Studio
          ? new THREE.Vector3(0.98, 0.285, 1)
          : new THREE.Vector3(0.55, 0.235, 1);
  const presets = [
    ["Tres cuartos", "3/4", threeQuarter.normalize()],
    [
      "Perfil derecho",
      "Perfil der.",
      new THREE.Vector3(0, 0.026, 1).normalize(),
    ],
    [
      "Perfil izquierdo",
      "Perfil izq.",
      new THREE.Vector3(0, 0.026, -1).normalize(),
    ],
    ["Frontal", "Frente", new THREE.Vector3(1, 0.115, 0.002).normalize()],
    ["Vista trasera", "Trasera", new THREE.Vector3(-1, 0.115, 0).normalize()],
  ];
  const openingView = presets[0][2];
  let currentPreset = 0,
    referenceDistance = 0;
  const presetGroup = element("div", "gpaint-presets");
  presetGroup.setAttribute("role", "group");
  presetGroup.setAttribute("aria-label", "Vistas de cámara");
  rail.append(presetGroup);
  const presetButtons = [];
  function showActivePreset() {
    for (const [idx, b] of presetButtons.entries())
      b.setAttribute("aria-pressed", String(idx === currentPreset));
  }
  function switchView(index) {
    explorer?.cancelCamera();
    stopSpin();
    currentPreset = index;
    showActivePreset();
    const direction = presets[index][2];
    orbit.target.copy(center);
    referenceDistance = containDistance(bike.root, center, direction, camera);
    camera.position.copy(center).addScaledVector(direction, referenceDistance);
    orbit.update();
    draw();
  }
  for (const [index, preset] of presets.entries()) {
    const b = element("button", "gpaint-view", preset[1]);
    b.type = "button";
    b.title = preset[0];
    b.setAttribute("aria-label", preset[0]);
    presetButtons.push(b);
    presetGroup.append(b);
    on(b, "click", () => switchView(index));
  }
  function syncPreset() {
    if (!referenceDistance) return;
    stageCam.copy(camera.position).sub(orbit.target).normalize();
    const next = presets.findIndex((p) => stageCam.dot(p[2]) > 0.9999);
    if (next !== currentPreset) {
      currentPreset = next;
      showActivePreset();
    }
  }
  orbit.addEventListener("change", syncPreset);
  resources.push(() => orbit.removeEventListener("change", syncPreset));
  const resetView = () => switchView(0);
  let previousWidth = 0,
    previousHeight = 0,
    previousScale = 0;
  function resize() {
    const width = Math.round(stage.clientWidth),
      height = Math.round(stage.clientHeight);
    if (!width || !height) {
      stopSpin();
      return;
    }
    const scale = software
      ? Math.min(window.devicePixelRatio || 1, 2)
      : renderer.getPixelRatio();
    if (
      width === previousWidth &&
      height === previousHeight &&
      scale === previousScale
    )
      return;
    previousWidth = width;
    previousHeight = height;
    previousScale = scale;
    if (software) renderer.setPixelRatio(scale);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (mode === "assembly" && referenceDistance) {
      orbit.update();
      draw();
      return;
    }
    const direction = referenceDistance
      ? camera.position.clone().sub(orbit.target).normalize()
      : openingView;
    const nextDistance = containDistance(bike.root, center, direction, camera);
    orbit.minDistance = length * 0.32;
    orbit.maxDistance = Math.max(nextDistance * 2.5, length * 4);
    if (referenceDistance) {
      const offset = camera.position
        .clone()
        .sub(orbit.target)
        .multiplyScalar(nextDistance / referenceDistance);
      camera.position.copy(orbit.target).add(offset);
      orbit.update();
      referenceDistance = nextDistance;
    } else resetView();
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  if (software) on(window, "resize", resize);
  resources.push(() => observer.disconnect());

  const hint = element("span", "gpaint-hint");
  hint.innerHTML = mark("cursor");
  hint.append(document.createTextNode("Arrastra para girar · Toca una pieza"));
  stage.append(hint);
  if (software) {
    stage.append(element("span", "gpaint-compatible", "Modo compatible"));
  }
  const expand = iconButton("Ampliar vista", "expand", "gpaint-expand");
  expand.setAttribute("aria-expanded", "false");
  stage.append(expand);
  let expanded = false;
  function expandStage(active) {
    expanded = active;
    frame.dataset.expanded = String(active);
    panel.hidden = active;
    const label = active ? "Volver a pintura" : "Ampliar vista";
    expand.setAttribute("aria-label", label);
    expand.setAttribute("aria-expanded", String(active));
    expand.title = label;
    expand.innerHTML = mark(active ? "collapse" : "expand");
    hint.lastChild.textContent = active
      ? window.matchMedia("(pointer: coarse)").matches
        ? "Arrastra para girar · Pellizca para acercar"
        : "Arrastra para girar · Rueda para acercar"
      : "Arrastra para girar · Toca una pieza";
  }
  on(expand, "click", () => expandStage(!expanded));
  const dialog = root.closest("dialog");
  if (dialog)
    on(dialog, "cancel", (e) => {
      if (!expanded) return;
      e.preventDefault();
      expandStage(false);
      expand.focus({ preventScroll: true });
    });
  const cameraBar = element("div", "gpaint-camera");
  cameraBar.setAttribute("role", "group");
  cameraBar.setAttribute("aria-label", "Cámara del modelo");
  rail.append(cameraBar);
  function turn(dx, dy) {
    explorer?.cancelCamera();
    stopSpin();
    const sph = new THREE.Spherical().setFromVector3(
      camera.position.clone().sub(orbit.target),
    );
    sph.theta += dx;
    sph.phi = THREE.MathUtils.clamp(
      sph.phi + dy,
      orbit.minPolarAngle,
      orbit.maxPolarAngle,
    );
    camera.position
      .copy(orbit.target)
      .add(new THREE.Vector3().setFromSpherical(sph));
    orbit.update();
  }
  function zoom(multiplier) {
    explorer?.cancelCamera();
    stopSpin();
    const offset = camera.position.clone().sub(orbit.target);
    const dist = THREE.MathUtils.clamp(
      offset.length() * multiplier,
      orbit.minDistance,
      orbit.maxDistance,
    );
    camera.position
      .copy(orbit.target)
      .addScaledVector(offset.normalize(), dist);
    orbit.update();
  }
  for (const [label, icon, action] of [
    ["Girar a la izquierda", "left", () => turn(-Math.PI / 9, 0)],
    ["Girar a la derecha", "right", () => turn(Math.PI / 9, 0)],
    ["Alejar", "minus", () => zoom(1.21)],
    ["Acercar", "plus", () => zoom(1 / 1.21)],
    ["Restablecer vista", "rotate", resetView],
  ]) {
    const b = iconButton(label, icon, "gpaint-tool");
    cameraBar.append(b);
    on(b, "click", action);
  }
  if (bike.turntable !== false) {
    spinButton = iconButton(
      "Giro automático 360°",
      "play",
      "gpaint-tool gpaint-spin",
    );
    spinButton.title = "Reproducir giro 360°";
    spinButton.append(element("span", "", "Giro 360°"));
    spinButton.setAttribute("aria-pressed", "false");
    cameraBar.prepend(spinButton);
    on(spinButton, "click", () => {
      if (spinning) {
        stopSpin();
        return;
      }
      spinning = true;
      orbit.autoRotate = true;
      orbit.autoRotateSpeed = 4;
      lastSpinTime = 0;
      clearTimeout(refineTimer);
      spinButton.innerHTML = mark("pause") + "<span>Pausar</span>";
      spinButton.title = "Pausar giro 360°";
      spinButton.setAttribute("aria-pressed", "true");
      spinFrame = requestAnimationFrame(spin);
    });
    on(document, "visibilitychange", () => {
      if (document.hidden) stopSpin();
    });
  }
  on(canvas, "keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case "ArrowLeft":
        turn(-0.13, 0);
        break;
      case "ArrowRight":
        turn(0.13, 0);
        break;
      case "ArrowUp":
        turn(0, -0.1);
        break;
      case "ArrowDown":
        turn(0, 0.1);
        break;
      case "+":
      case "=":
        zoom(1 / 1.15);
        break;
      case "-":
      case "_":
        zoom(1.15);
        break;
      case "0":
      case "Home":
        resetView();
        break;
      default:
        return;
    }
    e.preventDefault();
  });

  const panelHead = element("div", "gpaint-panel-head");
  const paintIcon = element("span", "gpaint-panel-icon");
  paintIcon.innerHTML = mark("drop");
  panelHead.append(
    paintIcon,
    element("h3", "gpaint-title", "Pintura por pieza"),
  );
  panel.append(panelHead);
  const selectLabel = element("label", "gpaint-field", "Pieza");
  const select = element("select", "gpaint-select");
  for (const part of bike.parts) select.add(new Option(part.label, part.id));
  const initial = parts.has("tank") ? "tank" : bike.parts[0].id;
  select.value = initial;
  selectLabel.append(select);
  panel.append(selectLabel);
  const group = element("fieldset", "gpaint-colors");
  const legend = element("legend", "gpaint-label", "Color de la pieza");
  const nameChip = element("output", "gpaint-color-name");
  legend.append(nameChip);
  group.append(legend);
  const swatches = element("div", "gpaint-swatches");
  group.append(swatches);
  panel.append(group);
  const customLabel = element("label", "gpaint-custom");
  const input = element("input");
  input.type = "color";
  input.setAttribute(
    "aria-label",
    "Elegir un color personalizado para la pieza",
  );
  const text = element("span", "", "Color personalizado");
  const hex = element("span", "gpaint-hex");
  customLabel.append(input, text, hex);
  panel.append(customLabel);
  const finishLabel = element("label", "gpaint-finish", "Acabado");
  const finishSelect = element("select", "gpaint-finish-select");
  for (const [id, f] of finishes) finishSelect.add(new Option(f.label, id));
  finishLabel.append(finishSelect);
  panel.append(finishLabel);
  const reset = element("button", "gpaint-reset");
  reset.title =
    "Restaurar los colores y acabados iniciales de todas las piezas";
  reset.type = "button";
  reset.innerHTML = mark("rotate");
  reset.append(document.createTextNode("Restaurar colores iniciales"));
  panel.append(reset);
  const live = element("p", "gpaint-live");
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  panel.append(live);
  const description = element(
    "p",
    "gpaint-description",
    bike.description ||
      "Modelo 3D ilustrativo de esta familia de motocicletas.",
  );
  if (!bike.credit && moto.sources?.[0]?.url) {
    const source = element("a", "gpaint-source-link", "Ver fuente de la ficha");
    source.href = moto.sources[0].url;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    description.append(" ", source);
  }
  if (bike.download) {
    const download = element(
      "a",
      "gpaint-source-link",
      "Descargar modelo 3D animado",
    );
    download.href = bike.download;
    download.download = "";
    description.append(" · ", download);
  }
  root.append(description);
  if (software)
    root.append(
      element(
        "p",
        "gpaint-description",
        "El modo compatible usa iluminación simplificada. Puedes girar la moto y pintar las piezas.",
      ),
    );
  if (bike.credit) {
    const {
      author,
      title,
      license,
      licenseUrl,
      source,
      download,
      changes,
      creditsUrl,
    } = bike.credit;
    const credits = element("p", "gpaint-credit");
    function creditLink(label, url) {
      if (!label) return;
      if (credits.childNodes.length)
        credits.append(document.createTextNode(" · "));
      if (!url) {
        credits.append(document.createTextNode(label));
        return;
      }
      const a = element("a", "", label);
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      credits.append(a);
    }
    creditLink([title, author].filter(Boolean).join(" — "), source);
    creditLink(license, licenseUrl);
    if (download) creditLink("Descargar modelo", download);
    if (creditsUrl) creditLink("Créditos completos", creditsUrl);
    if (changes) creditLink(changes);
    root.append(credits);
  }
  function refreshColors() {
    const selectedColor = colorHex(parts.get(select.value).material);
    input.value = selectedColor;
    nameChip.textContent =
      palette.find((p) => p[1] === selectedColor)?.[0] ||
      (selectedColor === originals.get(select.value)
        ? "Inicial"
        : "Personalizado");
    hex.textContent = selectedColor.toUpperCase();
    for (const b of swatches.children)
      b.setAttribute("aria-pressed", String(b.dataset.hex === selectedColor));
    finishSelect.value = finishIds.get(select.value);
    reset.disabled = bike.parts.every(
      (p) =>
        colorHex(p.material) === originals.get(p.id) &&
        finishIds.get(p.id) === "original",
    );
  }
  function paint(color, commit) {
    const part = parts.get(select.value);
    if (!part || !validColor(color)) return;
    part.material.color.set(color);
    refreshColors();
    draw();
    if (!commit) return;
    const now = readPaint(key);
    if (colorHex(part.material) === originals.get(part.id)) delete now[part.id];
    else now[part.id] = colorHex(part.material);
    const stored = savePaint(key, now);
    if (stored) paintChanged = true;
    if (primaryPaint && reset.disabled && readPaintPreview(moto.id))
      setPreview(moto.id, null);
    const label =
      palette.find((p) => p[1] === color.toLowerCase())?.[0] ||
      color.toUpperCase();
    live.textContent =
      part.label +
      " · " +
      label +
      (stored ? " · Guardado" : " · Aplicado en esta vista");
  }
  for (const [label, color] of palette) {
    const b = iconButton(label, "check", "gpaint-swatch");
    b.dataset.hex = color;
    b.querySelector("svg").classList.add("gpaint-swatch-check");
    b.style.setProperty("--swatch", color);
    const c = new THREE.Color(color);
    if (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722 > 0.42)
      b.style.setProperty("--tick", "#151a19");
    swatches.append(b);
    on(b, "click", () => paint(color, true));
  }
  let highlightTimer;
  let undoHighlight = () => {};
  let markerTimer;
  const boundsByPart = new Map();
  function selectPart(id, hitPoint) {
    const part = parts.get(id);
    if (!part) return;
    select.value = id;
    refreshColors();
    live.textContent = "Pieza seleccionada · " + part.label;
    if (hitPoint) markerPoint.copy(hitPoint);
    else {
      if (!boundsByPart.has(id)) {
        const bounds = new THREE.Box3();
        bike.root.traverse((o) => {
          if (!o.isMesh || o.userData.paintId !== id) return;
          o.geometry.computeBoundingBox();
          bounds.union(
            o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),
          );
        });
        if (!bounds.isEmpty())
          boundsByPart.set(id, bounds.getCenter(new THREE.Vector3()));
      }
      markerPoint.copy(boundsByPart.get(id) || center);
    }
    marker.textContent = part.label;
    markerActive = true;
    clearTimeout(markerTimer);
    markerTimer = setTimeout(() => {
      markerActive = false;
      marker.hidden = true;
    }, 1900);
    clearTimeout(highlightTimer);
    undoHighlight();
    const mat = part.material;
    if (
      mat.emissive &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const original = mat.emissive.clone(),
        strength = mat.emissiveIntensity;
      mat.emissive.setRGB(0.12, 0.18, 0.025);
      mat.emissiveIntensity = 0.55;
      undoHighlight = () => {
        mat.emissive.copy(original);
        mat.emissiveIntensity = strength;
      };
      highlightTimer = setTimeout(() => {
        undoHighlight();
        undoHighlight = () => {};
        draw();
      }, 380);
    }
    draw();
  }
  resources.push(() => {
    clearTimeout(highlightTimer);
    clearTimeout(markerTimer);
    undoHighlight();
  });
  on(select, "change", () => selectPart(select.value));
  on(finishSelect, "change", () => {
    const part = parts.get(select.value);
    const finish = finishSelect.value;
    if (!part || !finishes.has(finish)) return;
    applyFinish(part, finish);
    const record = readPaint(finishKey);
    if (finish === "original") delete record[part.id];
    else record[part.id] = finish;
    const saved = savePaint(finishKey, record);
    if (saved) paintChanged = true;
    refreshColors();
    if (primaryPaint && reset.disabled && readPaintPreview(moto.id))
      setPreview(moto.id, null);
    live.textContent =
      part.label +
      " · " +
      finishes.get(finish).label +
      (saved ? " · Guardado" : " · Aplicado en esta vista");
    draw();
  });
  on(input, "input", () => paint(input.value, false));
  on(input, "change", () => paint(input.value, true));
  on(reset, "click", () => {
    for (const p of bike.parts) {
      p.material.color.set(originals.get(p.id));
      applyFinish(p, "original");
    }
    savePaint(key, null);
    savePaint(finishKey, null);
    paintChanged = false;
    if (primaryPaint) setPreview(moto.id, null);
    refreshColors();
    draw();
    live.textContent = "Colores y acabados iniciales restaurados";
  });

  // Decorative grooves are line segments. Raycast the solid surfaces so a
  // brake-disc marking cannot intercept a tap on the fairing behind it.
  const pickSurfaces = [];
  bike.root.traverse((obj) => {
    if (obj.isMesh && obj.visible) pickSurfaces.push(obj);
  });
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  const fingers = new Set();
  on(canvas, "pointerdown", (e) => {
    fingers.add(e.pointerId);
    down =
      fingers.size === 1 && e.button === 0
        ? { id: e.pointerId, x: e.clientX, y: e.clientY }
        : null;
  });
  on(canvas, "pointermove", (e) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5)
      down = null;
  });
  on(canvas, "pointercancel", (e) => {
    fingers.delete(e.pointerId);
    down = null;
  });
  on(canvas, "pointerup", (e) => {
    fingers.delete(e.pointerId);
    const pick =
      down &&
      down.id === e.pointerId &&
      Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 5;
    down = null;
    if (!pick) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(
      pickSurfaces.filter((mesh) => {
        for (let node = mesh; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      }),
      false,
    );
    if (mode === "assembly") {
      if (hit) explorer?.selectMesh(hit.object);
      return;
    }
    let obj = hit?.object;
    while (obj && obj !== bike.root) {
      if (parts.has(obj.userData.paintId)) {
        selectPart(obj.userData.paintId, hit.point);
        break;
      }
      obj = obj.parent;
    }
  });
  if (!software)
    on(canvas, "webglcontextlost", (e) => {
      e.preventDefault();
      renderFailed(new Error("Contexto WebGL2 perdido"));
    });
  refreshColors();
  resize();
  if (primaryPaint)
    resources.push(() => {
      // Capture while the geometry and context still exist. Store only the persistent, primary finish.
      explorer?.dispose();
      explorer = null;
      const saved = readPaint(key);
      const recordedFinishes = readPaint(finishKey);
      const changed = bike.parts.some(
        (p) =>
          (validColor(saved[p.id]) &&
            saved[p.id].toLowerCase() !== originals.get(p.id)) ||
          (finishes.has(recordedFinishes[p.id]) &&
            recordedFinishes[p.id] !== "original"),
      );
      if (!changed || (!paintChanged && readPaintPreview(moto.id))) return;
      if (
        bike.parts.some(
          (p) =>
            finishIds.get(p.id) !==
              (finishes.has(recordedFinishes[p.id])
                ? recordedFinishes[p.id]
                : "original") ||
            colorHex(p.material) !==
              (validColor(saved[p.id])
                ? saved[p.id].toLowerCase()
                : originals.get(p.id)),
        )
      )
        return;
      clearTimeout(highlightTimer);
      undoHighlight();
      try {
        const preview = capturePreview(
          renderer,
          scene,
          camera,
          bike.root,
          center,
          openingView,
          renderStudio,
        );
        if (preview) setPreview(moto.id, preview);
      } catch {
        /* Painting and closing continue when the browser cannot capture the canvas. */
      }
    });
  resources.push(() => {
    explorer?.dispose();
    explorer = null;
    explorerRequest++;
  });
  on(canvas, "pointerdown", () => explorer?.cancelCamera());
  on(canvas, "wheel", () => explorer?.cancelCamera());
  return {
    setMode(next) {
      if (mode === next) return;
      mode = next;
      const request = ++explorerRequest;
      stopSpin();
      markerActive = false;
      marker.hidden = true;
      clearTimeout(highlightTimer);
      undoHighlight();
      undoHighlight = () => {};
      const exploring = mode === "assembly";
      mechanicalPanel.hidden = !exploring;
      panel.hidden = exploring || expanded;
      if (!exploring) {
        explorer?.deactivate();
        draw();
        return;
      }
      if (explorer) {
        explorer.activate();
        return;
      }
      const status = element(
        "p",
        "gpaint-description",
        "Preparando los conjuntos de esta edición…",
      );
      status.setAttribute("role", "status");
      mechanicalPanel.replaceChildren(status);
      const module = new URL("./mechanical-explorer.js", import.meta.url);
      if (explorerRetry) module.searchParams.set("retry", explorerRetry);
      import(module.href)
        .then(({ mountMechanicalExplorer }) => {
          if (dead || request !== explorerRequest) return;
          mechanicalPanel.replaceChildren();
          explorer = mountMechanicalExplorer({
            panel: mechanicalPanel,
            bike,
            moto,
            orbit,
            camera,
            draw,
            stage,
            software,
            reducedMotion: window.matchMedia(
              "(prefers-reduced-motion: reduce)",
            ),
            onSelection() {
              if (mode === "assembly") panel.hidden = true;
            },
            onPaintPart(id) {
              panel.hidden = false;
              boundsByPart.clear();
              selectPart(id);
              select.focus();
            },
          });
          explorer.activate();
          const id = takeInitialComponent();
          if (id) explorer.inspectComponent(id);
        })
        .catch(() => {
          if (dead || request !== explorerRequest) return;
          status.textContent = "No se pudo abrir el despiece de esta edición.";
          const retry = element("button", "gpaint-retry", "Volver a intentar");
          retry.type = "button";
          retry.onclick = () => {
            explorerRetry++;
            mode = "paint";
            this.setMode("assembly");
          };
          mechanicalPanel.replaceChildren(status, retry);
        });
    },
  };
}

export function mountConfigurator(
  container,
  moto,
  { openReference, initialMode = "paint", initialComponent = null } = {},
) {
  const root = element("section", "gpaint");
  root.setAttribute("aria-label", "Configurador de pintura 3D");
  const host = element("div", "gpaint-host");
  root.append(host);
  container.append(root);
  let variant;
  let controlled,
    mode = initialMode;
  function takeInitialComponent() {
    const id = initialComponent;
    initialComponent = null;
    return id;
  }
  function offerVariants(alternative) {
    if (variant) return;
    const label = element("label", "gpaint-variants", "Modelo en el visor");
    variant = element("select", "gpaint-variant-select");
    variant.add(new Option("Reconstrucción de " + moto.year, "current"));
    variant.add(new Option(alternative, "previous"));
    variant.onchange = () => start();
    label.hidden = mode === "assembly";
    label.append(variant);
    root.prepend(label);
  }
  let resources = [];
  let closed = false;
  let sequence = 0;
  function clear() {
    controlled = null;
    const jobs = resources;
    resources = [];
    for (const dispose of jobs.reverse()) {
      try {
        dispose();
      } catch {}
    }
    host.replaceChildren();
  }
  function fallback(error, loadingModel = false) {
    if (closed) return;
    if (error)
      console.warn(
        loadingModel
          ? "GUMO: falló la carga de la geometría"
          : "GUMO: falló el visor compatible",
        error,
      );
    clear();
    const box = element("div", "gpaint-fallback");
    const preview = element("div", "gpaint-fallback-preview");
    preview.setAttribute("aria-hidden", "true");
    const title = element("h3", "", "No se pudo activar el visor 3D");
    const detail = element(
      "p",
      "",
      loadingModel
        ? "La geometría de esta edición no pudo cargarse. Puedes volver a intentar o abrir las fotografías disponibles."
        : "En Chrome puedes activar la aceleración gráfica en Configuración → Sistema y reiniciar el navegador.",
    );
    const actions = element("div", "gpaint-fallback-actions");
    const retry = element("button", "gpaint-retry", "Volver a intentar");
    retry.type = "button";
    retry.onclick = () => start();
    actions.append(retry);
    if (openReference) {
      const photos = element("button", "gpaint-alternative", "Ver fotografías");
      photos.type = "button";
      photos.onclick = openReference;
      actions.append(photos);
    }
    box.append(preview, title, detail, actions);
    host.append(box);
  }
  async function start(forceSoftware = false) {
    if (closed) return;
    const token = ++sequence;
    clear();
    const loading = element(
      "div",
      "gpaint-loading",
      forceSoftware ? "Cargando modo compatible…" : "Cargando modelo 3D…",
    );
    loading.setAttribute("role", "status");
    host.append(loading);
    let prepared;
    try {
      const {
        supportsLicensedBike,
        createLicensedBike,
        hasOptionalLicensedBike,
        licensedVariantTitle,
      } = await import("./exact-bike.js");
      if (closed || token !== sequence) return;
      if (hasOptionalLicensedBike?.(moto))
        offerVariants(licensedVariantTitle(moto));
      if (
        mode !== "assembly" &&
        (supportsLicensedBike(moto) || variant?.value === "previous")
      )
        prepared = await createLicensedBike(moto);
    } catch {
      /* The local procedural model is available for every record. */
    }
    if (closed || token !== sequence) {
      prepared?.dispose();
      return;
    }
    const optionalWasChosen = variant?.value === "previous";
    const useOptional = optionalWasChosen && Boolean(prepared);
    try {
      prepared ??= await createPaintableBike(moto);
    } catch (error) {
      if (token === sequence) fallback(error, true);
      return;
    }
    if (closed || token !== sequence) {
      prepared.dispose();
      return;
    }
    let renderer;
    let software = forceSoftware;
    try {
      renderer = software ? null : createWebGLStudioRenderer();
      if (!renderer) {
        software = true;
        loading.textContent = "Cargando modo compatible…";
        const { createSoftwareStudioRenderer } = await import(
          "./studio-software.js"
        );
        if (closed || token !== sequence) {
          prepared?.dispose();
          return;
        }
        renderer = createSoftwareStudioRenderer();
      }
    } catch (error) {
      prepared?.dispose();
      if (token === sequence) fallback(error);
      return;
    }
    const handleFailure = (error) => {
      if (closed || token !== sequence) return;
      if (software) fallback(error);
      else {
        console.info("GUMO: se activa el modo compatible", error);
        start(true);
      }
    };
    loading.remove();
    try {
      if (optionalWasChosen && !useOptional) variant.value = "current";
      controlled = startStudio(
        host,
        moto,
        resources,
        renderer,
        software,
        handleFailure,
        prepared,
        useOptional ? ":previous" : "",
        takeInitialComponent,
      );
      controlled.setMode(mode);
      if (optionalWasChosen && !useOptional)
        host.querySelector(".gpaint-live").textContent =
          "Se abrió la reconstrucción de " +
          moto.year +
          ". No se pudo cargar la malla de referencia.";
    } catch (error) {
      handleFailure(error);
    }
  }
  start();
  const dispose = () => {
    closed = true;
    sequence++;
    clear();
    root.remove();
  };
  dispose.setMode = (next) => {
    if (mode === next) return;
    mode = next;
    if (variant) {
      variant.parentElement.hidden = mode === "assembly";
      if (mode === "assembly" && variant.value === "previous") {
        variant.value = "current";
        start();
        return;
      }
    }
    controlled?.setMode(next);
  };
  return dispose;
}
