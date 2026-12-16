import * as THREE from "./vendor/three.module.js";
import {
  r6Edition,
  generationTailAndTank,
  generationFairings,
  generationFace,
  generationMuffler,
} from "./r6-generations.js";
import { makeR6Wheel } from "./r6-studio-wheels.js";
import { applyR62006Livery } from "./r6-2006-livery.js";
import { applyR62006RunningDetails } from "./r6-2006-running-details.js";
import { buildR62006Engine } from "./r6-2006-engine.js";
import { buildR62006Front } from "./r6-2006-front.js";
import { r62006MechanicalSources } from "./r6-2006-oem.js";
import { addR62006Cockpit } from "./r6-2006-cockpit.js";
import { lengthInMillimetres } from "./motorcycle-routing.js";
import { mechanicalTags } from "./mechanical-tags.js";
import {
  coolingFan,
  coolingMaterials,
  radiatorCore,
} from "./studio-cooling.js";

// Longitudinal stations are proportional to the 1,380 mm wheelbase. The drawing plane is X/Y; +Z is the rider's right.
const UNIT = 1.38 / 590,
  PI = Math.PI,
  TAU = Math.PI * 2;
const V = (x, y, z = 0) =>
  new THREE.Vector3((x - 460) * UNIT, (515 - y) * UNIT, z * UNIT);
const P = (a) => V(...a);
const mirror = (p, s) => [p[0], p[1], p[2] * s];
const blend = (a, b, f) => a.clone().lerp(b, f);
const clamp = THREE.MathUtils.clamp;
export function studioBuilder() {
  const root = new THREE.Group(),
    parts = [],
    mats = {},
    geometries = new Set(),
    textures = new Set(),
    paintIds = new Set();
  let disposed = false;
  const { tag, mechanic } = mechanicalTags(root);
  function material(key, color, metalness, roughness, opts = {}) {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: THREE.DoubleSide,
      ...opts,
    });
    m.name = key;
    mats[key] = m;
    return m;
  }
  function paint(id, label, color, options = {}) {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.215,
      metalness: 0.54,
      clearcoat: 0.91,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
      ...options,
    });
    m.name = id;
    mats[id] = m;
    parts.push({ id, label, material: m });
    paintIds.add(id);
    return m;
  }
  function add(key, g, owner = key) {
    geometries.add(g);
    const mesh = new THREE.Mesh(g, mats[key]);
    mesh.name = key;
    if (paintIds.has(owner)) mesh.userData.paintId = owner;
    tag(mesh);
    root.add(mesh);
    return mesh;
  }
  function pointMesh(key, g, at, owner = key) {
    const o = add(key, g, owner);
    o.position.copy(P(at));
    return o;
  }
  function rod(key, a, b, r, t = r, segments = 20) {
    const from = P(a),
      to = P(b),
      delta = to.clone().sub(from);
    const o = add(
      key,
      new THREE.CylinderGeometry(t * UNIT, r * UNIT, delta.length(), segments),
    );
    o.position.copy(from).lerp(to, 0.5);
    o.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.normalize(),
    );
    return o;
  }
  function cyl(key, x, y, z, r, depth, seg = 24) {
    return rod(key, [x, y, z - depth / 2], [x, y, z + depth / 2], r, r, seg);
  }
  function ball(key, at, r, rot = [0, 0, 0], owner = key) {
    const o = pointMesh(key, new THREE.SphereGeometry(1, 32, 18), at, owner);
    o.scale.set(...r.map((v) => v * UNIT));
    o.rotation.set(...rot);
    return o;
  }
  function box(key, at, size, rz = 0) {
    const o = pointMesh(
      key,
      new THREE.BoxGeometry(...size.map((n) => n * UNIT)),
      at,
    );
    o.rotation.z = rz;
    return o;
  }
  function tube(key, path, r, segments = 24, owner = key) {
    const curve = new THREE.CatmullRomCurve3(path.map(P), false, "centripetal");
    return add(
      key,
      new THREE.TubeGeometry(curve, segments, r * UNIT, 8, false),
      owner,
    );
  }
  function grid(
    key,
    fun,
    nu = 28,
    nv = 12,
    { owner = key, flipU = false } = {},
  ) {
    const pos = [],
      uv = [],
      index = [];
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu,
          v = j / nv,
          p = fun(u, v);
        pos.push(p.x, p.y, p.z);
        uv.push(flipU ? 1 - u : u, 1 - v);
      }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j;
        index.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    if (key === "r6Ink" || key === "yamahaInk") {
      if (!flipU) {
        for (let i = 0; i < index.length; i += 3) {
          [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
        }
      }
    }
    g.setIndex(index);
    g.computeVertexNormals();
    add(key, g, owner);
    return fun;
  }
  function panel(key, rows, side = 1, nu = 32, nv = 11) {
    const curves = rows.map(
      (row) =>
        new THREE.CatmullRomCurve3(
          row.map((p) => P(mirror(p, side))),
          false,
          "centripetal",
        ),
    );
    const vrow = curves.map(() => new THREE.Vector3());
    const fun = (u, v) => {
      for (let i = 0; i < curves.length; i++) curves[i].getPoint(u, vrow[i]);
      const ribbon = new THREE.CatmullRomCurve3(vrow, false, "centripetal");
      return ribbon.getPoint(v);
    };
    return grid(key, fun, nu, nv);
  }
  function overlay(key, surface, u1, u2, v1, v2, side, owner, depth = 0.44) {
    return grid(
      key,
      (a, b) => {
        const p = surface(u1 + (u2 - u1) * a, v1 + (v2 - v1) * b);
        p.z += side * depth * UNIT;
        return p;
      },
      18,
      8,
      { owner, flipU: side < 0 && key !== "opticsPhoto" },
    );
  }
  // Non-circular horizontal sections use separate flank, shoulder and lower curves.
  function loft(key, sections, shape = 0.8) {
    const top = new THREE.CatmullRomCurve3(
      sections.map(([x, t, b, w]) => new THREE.Vector3(x, t, w)),
      false,
      "centripetal",
    );
    const bottom = new THREE.CatmullRomCurve3(
      sections.map(([x, t, b, w]) => new THREE.Vector3(x, b, w)),
      false,
      "centripetal",
    );
    return grid(
      key,
      (u, v) => {
        const a = top.getPoint(u),
          b = bottom.getPoint(u),
          theta = v * TAU,
          c = Math.cos(theta),
          s = Math.sin(theta),
          y =
            (a.y + b.y) / 2 -
            ((b.y - a.y) / 2) * Math.sign(c) * Math.pow(Math.abs(c), shape);
        return V(a.x, y, a.z * Math.sign(s) * Math.pow(Math.abs(s), shape));
      },
      Math.max(34, sections.length * 6),
      40,
    );
  }
  function decal(id, text, style, color = "#f3f4f4") {
    if (typeof document === "undefined") {
      return material(id, color, 0.09, 0.4);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 160;
    const c = canvas.getContext("2d");
    c.font = style;
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.translate(384, 85);
    c.scale(Math.min(3.6, 700 / c.measureText(text).width), 1);
    c.fillText(text, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    textures.add(tex);
    return material(id, 0xffffff, 0.15, 0.37, {
      map: tex,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  }
  function reflectorPhoto(material) {
    if (typeof document === "undefined") return;
    const url = new URL("./assets/studio/r6-headlight.webp", import.meta.url)
      .href;
    const tex = new THREE.TextureLoader().load(url, (loaded) => {
      if (disposed) {
        loaded.dispose();
        return;
      }
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 8;
      material.map = loaded;
      material.color.setHex(0x929dac);
      material.needsUpdate = true;
      window.dispatchEvent(new Event("gumo:studio-texture-ready"));
    });
    textures.add(tex);
  }
  function grain(material, repeatX, repeatY, scale) {
    // A light, deterministic grain gives molded rubber and seat vinyl a different response from paint.
    const side = 128,
      data = new Uint8Array(side * side);
    let random = 98273;
    for (let j = 0; j < data.length; j++) {
      random = (1664525 * random + 1013904223) >>> 0;
      data[j] = 90 + (random >>> 25);
    }
    const map = new THREE.DataTexture(data, side, side, THREE.RedFormat);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    material.bumpMap = map;
    material.bumpScale = scale;
    textures.add(map);
  }
  function finish() {
    // Combine opaque objects of the same material. This keeps the machined details inexpensive to orbit.
    const buckets = new Map();
    for (const obj of [...root.children]) {
      if (!obj.isMesh || obj.material.transparent) continue;
      const id = [
        obj.material.uuid,
        obj.userData.paintId,
        obj.userData.mechanicalId,
      ].join(" ");
      if (!buckets.has(id)) buckets.set(id, []);
      buckets.get(id).push(obj);
    }
    for (const group of buckets.values()) {
      if (group.length < 2) continue;
      let n = 0,
        ni = 0;
      for (const o of group) {
        n += o.geometry.attributes.position.count;
        ni += o.geometry.index?.count ?? o.geometry.attributes.position.count;
      }
      const pos = new Float32Array(n * 3),
        norm = new Float32Array(n * 3),
        uv = new Float32Array(n * 2),
        index = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let iv = 0,
        k = 0;
      for (const o of group) {
        o.updateMatrix();
        const g = o.geometry;
        g.applyMatrix4(o.matrix);
        pos.set(g.attributes.position.array, iv * 3);
        norm.set(g.attributes.normal.array, iv * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, iv * 2);
        const count = g.index?.count ?? g.attributes.position.count;
        for (let j = 0; j < count; j++)
          index[k++] = (g.index ? g.index.getX(j) : j) + iv;
        iv += g.attributes.position.count;
        g.dispose();
        geometries.delete(g);
        root.remove(o);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(index, 1));
      const source = group[0],
        mesh = new THREE.Mesh(g, source.material);
      mesh.name = source.name;
      Object.assign(mesh.userData, source.userData);
      geometries.add(g);
      root.add(mesh);
    }
    root.updateMatrixWorld(true);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const material of Object.values(mats)) {
      for (const value of Object.values(material))
        if (value?.isTexture) textures.add(value);
    }
    const materials = new Set(Object.values(mats));
    root.traverse((o) => {
      if (!o.geometry || !o.material) return;
      if (o.isInstancedMesh) o.dispose();
      geometries.add(o.geometry);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        materials.add(m);
        for (const value of Object.values(m))
          if (value?.isTexture) textures.add(value);
      }
    });
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    root.clear();
  }
  return {
    root,
    parts,
    mats,
    paint,
    material,
    mechanic,
    add,
    rod,
    cyl,
    ball,
    box,
    tube,
    grid,
    panel,
    overlay,
    loft,
    decal,
    grain,
    reflectorPhoto,
    finish,
    dispose,
  };
}
function resources(b, e) {
  const blue = e.color;
  b.paint("tank", "Depósito", blue);
  b.paint("left-panel", "Carenado izquierdo", blue);
  b.paint("right-panel", "Carenado derecho", blue);
  b.paint("nose", "Cúpula frontal", blue);
  b.paint("tail", "Colín", blue);
  b.paint("fender", "Guardabarros delantero", blue);
  b.paint("belly", "Quilla inferior", e.lower, {
    clearcoat: 0.1,
    roughness: 0.47,
    metalness: 0.21,
    specularIntensity: 0.34,
  });
  b.paint("front-rim", "Rin delantero", e.rim, {
    metalness: 0.68,
    roughness: 0.31,
    clearcoat: 0.41,
  });
  b.paint("rear-rim", "Rin trasero", e.rim, {
    metalness: 0.68,
    roughness: 0.31,
    clearcoat: 0.41,
  });
  b.paint("seat", "Tapizado del asiento", 0x25262a, {
    clearcoat: 0,
    roughness: 0.85,
    metalness: 0,
    specularIntensity: 0.22,
  });
  b.paint("muffler", "Silenciador de escape", 0xa8aaad, {
    metalness: 0.87,
    roughness: 0.31,
    clearcoat: 0.13,
  });
  for (const [k, col, metal, rough] of [
    ["frame", 0x3d4147, 0.79, 0.28],
    ["frameDark", 0x252930, 0.58, 0.38],
    ["rubber", 0x151719, 0.02, 0.77],
    ["knee", 0x22262b, 0.11, 0.67],
    ["stitch", 0x414349, 0.05, 0.68],
    ["engine", 0x303237, 0.71, 0.39],
    ["cast", 0x43474a, 0.81, 0.41],
    ["black", 0x161b20, 0.38, 0.34],
    ["blackGloss", 0x1a1c21, 0.47, 0.18],
    ["alu", 0xa4abaf, 0.84, 0.26],
    ["brushed", 0x84898c, 0.86, 0.34],
    ["chrome", 0xd1d5d7, 0.96, 0.14],
    ["bronze", 0x96815c, 0.8, 0.34],
    ["gold", 0xb8802d, 0.75, 0.24],
    ["rotorGold", 0xd6a443, 0.76, 0.25],
    ["red", 0x862126, 0.35, 0.28],
    ["amber", 0xeb7510, 0.32, 0.2],
    ["reflector", 0xd4d7d8, 0.9, 0.18],
    ["reflectDark", 0x686e75, 0.87, 0.25],
    ["white", 0xe0e2e5, 0.36, 0.29],
    ["silverInk", 0xa0acbf, 0.61, 0.29],
    ["display", 0x53646a, 0.27, 0.24],
  ])
    b.material(k, col, metal, rough);
  b.material("windscreen", 0xa7bbcd, 0.055, 0.11, {
    transparent: true,
    opacity: 0.145,
    depthWrite: false,
  });
  b.material("windrim", 0xaab8c5, 0.24, 0.22, {
    transparent: true,
    opacity: 0.57,
  });
  b.material("clearLens", 0x839eae, 0.13, 0.12, {
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
  });
  b.material("innerCowl", 0x161a20, 0.1, 0.72);
  b.material("intake", 0x111822, 0.16, 0.49);
  b.material("projector", 0x435362, 0.43, 0.19);
  const optical = b.material("opticsPhoto", 0x526477, 0.24, 0.31);
  if (!["BN6", "2C0"].includes(e.body) && !e.periodBody)
    b.reflectorPhoto(optical);
  if (e.body !== "2C0") {
    b.material("editionStripe", e.ink, 0.27, 0.32);
    b.material("tailLens", 0x9a1a28, 0.14, 0.22);
    b.material("positionLight", 0xe6f4ff, 0.1, 0.16, {
      emissive: 0x95bfd9,
      emissiveIntensity: 0.64,
    });
    if (e.body === "rounded") {
      b.mats.frame.color.setHex(0xb7bbbf);
      b.mats.frameDark.color.setHex(0x73787f);
    }
  }
  b.grain(b.mats.seat, 5, 3, 0.00011);
  b.grain(b.mats.knee, 6, 3, 0.00009);
  b.decal("yamahaInk", "YAMAHA", "bold 135px Arial");
  b.decal("r6Ink", "R6", "italic bold 139px Arial");
}
function addWheels(b, e, along) {
  for (const [front, x, y, r, w] of [
    [false, 168, 515 - 0.315 / UNIT, 0.315 / UNIT, 0.18],
    [
      true,
      758,
      515 - (e.frontRadius || 0.3) / UNIT,
      (e.frontRadius || 0.3) / UNIT,
      0.12,
    ],
  ]) {
    const wheel = makeR6Wheel({
      front,
      radius: r * UNIT,
      width: w,
      paint: b.mats[front ? "front-rim" : "rear-rim"],
      spokes: e.spokes,
      tyreMarking: front ? e.frontMarking : undefined,
      frontRotor: e.rotor,
    });
    if (front && e.pistonCap)
      wheel.traverse((node) => {
        if (node.name === "Tapa de pistón")
          node.material.color.setHex(e.pistonCap);
      });
    wheel.userData.mechanicalId = front ? "front-wheel" : "rear-wheel";
    wheel.position.copy(V(x, y, 0));
    wheel.scale.x = 1 / along;
    b.root.add(wheel);
  }
}
function tankAndTail(b) {
  b.mechanic("tank", () => {
    const metalTank = b.loft(
      "tank",
      [
        [379, 160, 168, 3],
        [386, 140, 177, 30],
        [400, 126, 177, 46],
        [429, 110, 171, 63],
        [463, 98, 166, 76],
        [492, 95, 157, 79],
        [526, 99, 154, 76],
        [563, 106, 152, 66],
        [594, 114, 148, 48],
        [615, 126, 145, 23],
        [616, 138, 141, 2],
      ],
      0.94,
    );
    // A textured knee insert wraps over the bottom of each tank flank, including its underside return.
    for (const s of [-1, 1]) {
      b.grid(
        "knee",
        (u, v) => {
          const a = 0.016 + 0.963 * u;
          const top = 0.227 + 0.044 * u + 0.055 * Math.sin(u * PI);
          const vpos = top + (0.508 - top) * v;
          const p = metalTank(a, s > 0 ? vpos : 1 - vpos);
          p.z += s * (0.8 + 1.2 * Math.sin(v * PI)) * UNIT;
          p.y -= 0.2 * UNIT;
          return p;
        },
        48,
        16,
      );
      b.panel(
        "knee",
        [
          [
            [375, 178, 22],
            [404, 173, 52],
            [461, 158, 70],
            [518, 149, 79],
            [567, 148, 66],
            [601, 147, 41],
          ],
          [
            [385, 189, 37],
            [415, 184, 60],
            [468, 169, 73],
            [523, 158, 77],
            [568, 153, 63],
            [598, 151, 41],
          ],
          [
            [395, 202, 40],
            [430, 197, 58],
            [481, 181, 64],
            [528, 169, 63],
            [568, 158, 55],
            [583, 155, 39],
          ],
        ],
        s,
        34,
        11,
      );
    }
    // A round flush filler cap sits on the crown, while the knee indents form a separate matte flank.
    b.rod("brushed", [508, 99, 0], [508, 95.8, 0], 18, 18, 56);
    b.rod("black", [508, 95.7, 0], [508, 95.0, 0], 13, 13, 40);
    b.rod("brushed", [508, 94.9, 0], [508, 94.2, 0], 11.5, 11.5, 36);
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7;
      b.ball(
        "chrome",
        [508 + 15 * Math.cos(a), 95.13, 15 * Math.sin(a)],
        [1.05, 0.6, 1.05],
      );
    }
    for (const s of [-1, 1]) {
      const knee = b.panel(
        "knee",
        [
          [
            [372, 184, 22],
            [416, 173, 47],
            [466, 155, 61],
            [519, 150, 72],
            [562, 148, 61],
            [592, 147, 41],
          ],
          [
            [393, 198, 37],
            [423, 186, 57],
            [475, 171, 70],
            [523, 162, 75],
            [560, 155, 63],
            [588, 150, 44],
          ],
          [
            [407, 213, 44],
            [447, 202, 54],
            [487, 183, 61],
            [530, 168, 63],
            [568, 157, 55],
            [584, 153, 42],
          ],
        ],
        s,
      );
      b.tube(
        "black",
        [
          [403, 175, 49],
          [455, 163, 59],
          [509, 151, 71],
          [543, 148, 70],
          [577, 149, 50],
        ].map((a) => mirror(a, s)),
        1.4,
        20,
      );
      b.tube(
        "silverInk",
        [
          [393, 144, 36],
          [405, 150, 51],
          [424, 159, 55],
        ].map((a) => mirror(a, s)),
        1.5,
        12,
      );
    }
  });
  b.loft(
    "tail",
    [
      [73, 79, 82, 2],
      [91, 83, 96, 18],
      [127, 91, 112, 34],
      [155, 101, 132, 38],
      [189, 113, 149, 39],
      [216, 125, 161, 43],
      [255, 148, 185, 46],
      [295, 165, 203, 40],
      [326, 186, 210, 27],
      [341, 200, 209, 5],
    ],
    0.72,
  );
  b.loft(
    "seat",
    [
      [109, 84, 86, 2],
      [121, 85, 94, 23],
      [149, 90, 106, 38],
      [184, 95, 118, 44],
      [204, 100, 127, 39],
      [218, 110, 136, 23],
      [224, 124, 134, 4],
    ],
    0.77,
  );
  b.loft(
    "seat",
    [
      [231, 147, 152, 4],
      [239, 136, 160, 26],
      [260, 138, 164, 41],
      [294, 148, 175, 51],
      [330, 154, 187, 51],
      [363, 160, 192, 46],
      [386, 158, 188, 37],
      [400, 163, 179, 24],
      [403, 168, 173, 5],
    ],
    0.75,
  );
  for (const s of [-1, 1]) {
    b.panel(
      "tail",
      [
        [
          [76, 81, 4],
          [110, 93, 26],
          [143, 114, 39],
          [189, 141, 46],
          [251, 174, 49],
          [298, 190, 43],
          [334, 204, 30],
        ],
        [
          [79, 86, 8],
          [116, 101, 29],
          [146, 123, 43],
          [191, 150, 49],
          [244, 181, 54],
          [290, 198, 48],
          [335, 207, 29],
        ],
        [
          [93, 96, 9],
          [124, 109, 20],
          [152, 130, 38],
          [199, 159, 43],
          [247, 188, 47],
          [293, 204, 42],
          [332, 210, 24],
        ],
      ],
      s,
      35,
      7,
    );
    b.mechanic("seat", () =>
      b.tube(
        "stitch",
        [
          [241, 143, 24],
          [265, 147, 40],
          [300, 157, 49],
          [335, 163, 51],
          [369, 168, 46],
          [390, 166, 33],
        ].map((a) => mirror(a, s)),
        0.65,
        20,
      ),
    );
    b.mechanic("seat", () =>
      b.tube(
        "stitch",
        [
          [159, 92, 36],
          [182, 96, 40],
          [200, 102, 37],
          [209, 114, 34],
          [211, 123, 28],
        ].map((a) => mirror(a, s)),
        0.65,
        14,
      ),
    );
  }
  b.mechanic("tail", () => {
    b.loft(
      "red",
      [
        [82, 88, 90, 3],
        [106, 95, 104, 18],
        [129, 103, 115, 25],
        [154, 117, 126, 20],
        [169, 125, 130, 4],
      ],
      0.64,
    );
    b.loft(
      "black",
      [
        [108, 101, 102, 2],
        [146, 116, 131, 23],
        [217, 151, 172, 31],
        [279, 182, 200, 32],
        [348, 197, 233, 34],
        [386, 204, 246, 42],
        [409, 202, 238, 46],
      ],
      0.7,
    );
  });
}
function addPanelInterior(b, surface, side, owner) {
  const inner = (u, v, depth = 1) => {
    const p = surface(u, v);
    p.z -= side * depth * (1.15 + 0.65 * Math.sin(Math.PI * u)) * UNIT;
    return p;
  };
  b.grid("innerCowl", (u, v) => inner(u, 1 - v), 34, 12, { owner });
  for (const edge of [0, 1]) {
    b.grid("innerCowl", (u, v) => inner(u, edge, v), 35, 3, { owner });
    b.grid("innerCowl", (u, v) => inner(edge, u, v), 14, 3, { owner });
  }
  for (const v of [0.24, 0.58]) {
    const ridge = [];
    for (let i = 0; i < 10; i++) {
      const p = inner(0.17 + i * 0.074, v, 1.38);
      ridge.push([p.x / UNIT + 460, 515 - p.y / UNIT, p.z / UNIT]);
    }
    b.tube("innerCowl", ridge, 0.65, 14, owner);
  }
}
function fairings(b, e) {
  // Dark inner moldings close the lower cowling. A solid undertray sits above both exterior returns.
  b.mechanic("belly", () => {
    b.loft(
      "innerCowl",
      [
        [306, 447, 451, 2],
        [340, 421, 453, 27],
        [397, 409, 455, 45],
        [460, 400, 455, 52],
        [522, 389, 455, 57],
        [572, 360, 454, 53],
        [609, 322, 452, 38],
        [629, 310, 445, 24],
        [635, 346, 438, 6],
      ],
      0.54,
    );
  });
  for (const s of [-1, 1]) {
    const k = s > 0 ? "right-panel" : "left-panel";
    b.mechanic(k, () => {
      // Tensioned upper lip, open extract duct and separate diagonal side blade.
      b.panel(
        "blackGloss",
        [
          [
            [448, 247, 38],
            [493, 233, 49],
            [555, 215, 70],
            [635, 199, 74],
            [721, 197, 72],
            [784, 211, 42],
          ],
          [
            [460, 253, 42],
            [519, 250, 64],
            [576, 233, 75],
            [643, 219, 78],
            [720, 215, 76],
            [788, 219, 42],
          ],
          [
            [479, 265, 44],
            [529, 256, 65],
            [589, 239, 71],
            [651, 225, 75],
            [737, 218, 73],
            [786, 219, 43],
          ],
        ],
        s,
      );
      const upper = b.panel(
        k,
        [
          [
            [449, 244, 46],
            [490, 222, 61],
            [554, 192, 74],
            [606, 179, 78],
            [662, 176, 72],
            [716, 173, 78],
            [744, 158, 76],
            [755, 154, 61],
          ],
          [
            [453, 246, 48],
            [503, 223, 72],
            [569, 199, 84],
            [617, 186, 88],
            [671, 184, 84],
            [716, 183, 91],
            [752, 194, 92],
            [789, 211, 45],
          ],
          [
            [459, 248, 49],
            [514, 227, 73],
            [578, 204, 82],
            [626, 195, 85],
            [680, 192, 87],
            [726, 191, 92],
            [765, 205, 81],
            [793, 217, 43],
          ],
          [
            [473, 248, 46],
            [527, 228, 67],
            [590, 211, 75],
            [636, 204, 79],
            [689, 202, 83],
            [736, 202, 86],
            [774, 210, 72],
            [792, 219, 43],
          ],
        ],
        s,
        48,
        14,
      );
      const blade = b.panel(
        k,
        [
          [
            [398, 390, 53],
            [445, 313, 62],
            [474, 272, 65],
            [511, 257, 68],
            [550, 243, 78],
            [600, 224, 86],
            [656, 215, 93],
            [718, 211, 90],
            [761, 213, 74],
            [791, 218, 47],
          ],
          [
            [402, 394, 57],
            [459, 324, 67],
            [495, 288, 75],
            [529, 272, 82],
            [568, 252, 89],
            [615, 233, 94],
            [672, 222, 100],
            [729, 216, 96],
            [768, 215, 78],
            [793, 219, 46],
          ],
          [
            [405, 398, 48],
            [465, 353, 60],
            [508, 327, 63],
            [550, 304, 69],
            [590, 283, 76],
            [634, 266, 83],
            [684, 248, 87],
            [736, 233, 80],
            [772, 224, 62],
            [792, 220, 46],
          ],
        ],
        s,
        62,
        16,
      );
      b.panel(
        "innerCowl",
        [
          [
            [446, 246, 19],
            [497, 225, 43],
            [561, 204, 63],
            [622, 197, 69],
            [702, 192, 68],
            [775, 207, 41],
          ],
          [
            [467, 265, 34],
            [509, 251, 50],
            [570, 235, 68],
            [629, 221, 78],
            [706, 214, 74],
            [782, 217, 42],
          ],
          [
            [477, 273, 27],
            [526, 258, 45],
            [586, 239, 61],
            [648, 223, 63],
            [716, 217, 59],
            [776, 226, 28],
          ],
        ],
        s,
        36,
        10,
      );
      // Curved lower radiator shrouds fill the side opening and roll inward ahead of the radiator.
      b.panel(
        "frameDark",
        [
          [
            [502, 350, 49],
            [548, 310, 63],
            [592, 285, 70],
            [632, 262, 71],
            [680, 246, 68],
            [715, 235, 59],
          ],
          [
            [522, 355, 60],
            [565, 324, 72],
            [609, 296, 80],
            [647, 273, 77],
            [681, 254, 69],
            [708, 244, 54],
          ],
          [
            [536, 376, 52],
            [576, 347, 62],
            [613, 319, 62],
            [642, 292, 61],
            [664, 276, 52],
            [683, 261, 39],
          ],
        ],
        s,
        37,
        12,
      );
      b.panel(
        "innerCowl",
        [
          [
            [532, 379, 47],
            [565, 344, 54],
            [606, 307, 63],
            [642, 283, 57],
            [677, 266, 37],
          ],
          [
            [553, 392, 42],
            [578, 356, 49],
            [612, 328, 51],
            [638, 306, 43],
            [662, 290, 25],
          ],
          [
            [572, 404, 23],
            [593, 362, 22],
            [614, 332, 27],
            [636, 312, 22],
            [646, 299, 10],
          ],
        ],
        s,
        32,
        10,
      );
      // Uncoated edges inside the moulding separate the blue blade from the lower black air guide.
      b.panel(
        "black",
        [
          [
            [405, 399, 46],
            [464, 357, 58],
            [525, 318, 62],
            [573, 291, 73],
            [655, 257, 81],
            [736, 230, 76],
            [790, 220, 44],
          ],
          [
            [406, 403, 44],
            [468, 361, 55],
            [526, 323, 58],
            [578, 298, 69],
            [656, 263, 75],
            [737, 233, 71],
            [789, 223, 42],
          ],
        ],
        s,
        34,
        4,
      );
      if (e?.stock2C0) {
        // The 2007 blue side blade carries a single long silver flash with a narrow lower keyline.
        b.grid(
          "silverInk",
          (u, v) => {
            const start = 0.19 + 0.68 * u,
              mid = 0.29 + 0.13 * u + 0.13 * (1 - u) * (1 - u);
            const point = blade(
              start,
              mid + (v - 0.5) * (0.47 * Math.sin(Math.PI * u) ** 0.72 + 0.012),
            );
            point.z += s * 0.0016;
            return point;
          },
          44,
          8,
          { owner: k },
        );
        b.grid(
          "white",
          (u, v) => {
            const point = blade(
              0.33 + 0.56 * u,
              0.65 - 0.13 * u + v * (0.028 + 0.04 * Math.sin(Math.PI * u)),
            );
            point.z += s * 0.0017;
            return point;
          },
          27,
          3,
          { owner: k },
        );
      } else
        // Four diagonal graphic strips follow the actual curved fairing instead of a flat billboard.
        for (const [u0, u1, v0, v1, ink, lean] of [
          [0.356, 0.412, 0.012, 0.965, "silverInk", 0.085],
          [0.416, 0.463, 0.025, 0.975, "white", 0.095],
          [0.477, 0.503, 0.092, 0.92, "white", 0.08],
          [0.51, 0.529, 0.15, 0.86, "white", 0.065],
        ]) {
          b.grid(
            ink,
            (u, v) => {
              const pos = blade(
                u0 + (u1 - u0) * u + lean * v,
                v0 + (v1 - v0) * v,
              );
              pos.z += s * 0.47 * UNIT;
              return pos;
            },
            12,
            14,
            { owner: k },
          );
        }
      if (e?.stock2C0)
        b.overlay("r6Ink", blade, 0.3, 0.48, 0.42, 0.87, s, k, 0.58);
      else b.overlay("r6Ink", blade, 0.635, 0.83, 0.47, 0.89, s, k, 0.58);
      b.grid(
        "white",
        (u, v) => {
          const p = upper(0.135 + 0.069 * u + 0.043 * v, 0.14 + 0.82 * v);
          p.z += s * 0.45 * UNIT;
          return p;
        },
        12,
        8,
        { owner: k },
      );
      const lower = b.panel(
        "belly",
        [
          [
            [303, 452, 31],
            [332, 416, 52],
            [388, 405, 56],
            [447, 403, 60],
            [502, 398, 67],
            [533, 380, 68],
            [574, 334, 64],
            [611, 314, 60],
            [639, 305, 53],
          ],
          [
            [306, 453, 40],
            [351, 428, 63],
            [406, 417, 68],
            [461, 416, 73],
            [513, 410, 79],
            [551, 388, 79],
            [582, 348, 70],
            [611, 325, 63],
            [637, 314, 55],
          ],
          [
            [308, 455, 37],
            [357, 451, 62],
            [413, 450, 68],
            [462, 451, 76],
            [516, 452, 79],
            [559, 453, 77],
            [590, 454, 70],
            [614, 455, 60],
            [639, 455, 42],
          ],
        ],
        s,
        50,
        17,
      );
      addPanelInterior(b, blade, s, k);
      addPanelInterior(b, lower, s, "belly");
      b.overlay("yamahaInk", lower, 0.155, 0.448, 0.57, 0.96, s, "belly", 0.58);
      b.mechanic("belly", () =>
        b.panel(
          "innerCowl",
          [
            [
              [308, 455, 37],
              [365, 452, 64],
              [449, 451, 74],
              [516, 453, 79],
              [587, 455, 71],
              [639, 455, 42],
            ],
            [
              [316, 455, 23],
              [366, 458, 34],
              [453, 458, 41],
              [516, 458, 42],
              [583, 458, 37],
              [638, 455, 25],
            ],
            [
              [323, 454, 0],
              [372, 457, 0],
              [447, 457, 0],
              [516, 458, 0],
              [586, 457, 0],
              [636, 453, 0],
            ],
          ],
          s,
          30,
          6,
        ),
      );
      // Dark vanes on the upper quilla leave the crankcase and frame pivot exposed.
      for (const [x, y, sc] of [
        [588, 330, 1],
        [566, 361, 0.9],
      ]) {
        b.mechanic("belly", () =>
          b.panel(
            "frameDark",
            [
              [
                [x - 42 * sc, y - 3, 62],
                [x - 17 * sc, y - 8, 69],
                [x + 4 * sc, y - 6, 71],
                [x + 30 * sc, y + 1, 60],
              ],
              [
                [x - 39 * sc, y + 1, 64],
                [x - 14 * sc, y - 2, 73],
                [x + 6 * sc, y, 75],
                [x + 32 * sc, y + 7, 61],
              ],
              [
                [x - 36 * sc, y + 3, 59],
                [x - 11 * sc, y + 5, 66],
                [x + 10 * sc, y + 7, 67],
                [x + 29 * sc, y + 8, 60],
              ],
            ],
            s,
            21,
            5,
          ),
        );
      }
      for (const [u, v] of [
        [0.16, 0.8],
        [0.735, 0.12],
        [0.878, 0.2],
        [0.041, 0.82],
      ]) {
        const a = blade(u, v),
          x = a.x / UNIT + 460,
          y = 515 - a.y / UNIT,
          z = a.z / UNIT;
        b.cyl("brushed", x, y, z + s * 0.7, 2.2, 1.8, 20);
        b.cyl("black", x, y, z + s * 1.7, 0.71, 0.4, 6);
      }
      for (const [u, v] of [
        [0.54, 0.71],
        [0.09, 0.37],
      ]) {
        const a = lower(u, v);
        b.mechanic("belly", () =>
          b.cyl(
            "brushed",
            a.x / UNIT + 460,
            515 - a.y / UNIT,
            a.z / UNIT + s * 0.8,
            2.25,
            1.6,
            20,
          ),
        );
      }
      const sig = [676, 286, 85 * s];
      b.rod("black", [672, 285, s * 71], [674, 286, s * 85], 4, 3);
      b.ball("black", sig, [11.8, 7.4, 6.3], [0, -s * 0.19, 0]);
      b.ball("amber", [677, 286, s * 89], [10.1, 6.0, 4.7], [0, -s * 0.19, 0]);
    });
  }
}
function face(b) {
  b.mechanic("nose", () => {
    // Continuous inner nose: the cheek shells and central ram-air dimple have a closed backing.
    const base = b.loft(
      "nose",
      [
        [665, 123, 178, 5],
        [682, 111, 190, 39],
        [703, 117, 199, 57],
        [729, 131, 208, 66],
        [750, 145, 215, 69],
        [776, 168, 219, 50],
        [796, 189, 217, 30],
        [806, 202, 214, 15],
        [810, 209, 212, 2],
      ],
      0.79,
    );
    for (const s of [-1, 1]) {
      // Closed painted patches border a separate optical assembly, making its opening visible at grazing angles.
      b.panel(
        "nose",
        [
          [
            [661, 116, 6],
            [681, 109, 18],
            [707, 111, 35],
            [730, 122, 52],
            [747, 135, 57],
          ],
          [
            [670, 131, 16],
            [697, 120, 29],
            [716, 121, 43],
            [730, 130, 58],
            [747, 137, 61],
          ],
          [
            [678, 155, 25],
            [695, 144, 37],
            [716, 136, 54],
            [727, 132, 72],
            [731, 132, 78],
          ],
        ],
        s,
        28,
        9,
      );
      const brow = b.panel(
        "nose",
        [
          [
            [725, 124, 58],
            [743, 128, 54],
            [760, 138, 42],
            [778, 153, 28],
            [795, 166, 13],
            [804, 183, 7],
          ],
          [
            [730, 127, 70],
            [747, 134, 63],
            [761, 142, 51],
            [780, 158, 36],
            [796, 175, 20],
            [808, 194, 10],
          ],
          [
            [732, 132, 78],
            [749, 140, 65],
            [763, 148, 53],
            [781, 163, 38],
            [797, 182, 20],
            [808, 199, 11],
          ],
        ],
        s,
        36,
        8,
      );
      b.panel(
        "nose",
        [
          [
            [715, 173, 79],
            [727, 153, 82],
            [731, 132, 78],
          ],
          [
            [725, 185, 92],
            [738, 162, 92],
            [733, 137, 78],
          ],
          [
            [762, 203, 89],
            [746, 175, 94],
            [733, 138, 79],
          ],
        ],
        s,
        21,
        10,
      );
      b.panel(
        "nose",
        [
          [
            [746, 174, 93],
            [759, 181, 87],
            [776, 190, 67],
            [789, 198, 49],
            [801, 203, 30],
          ],
          [
            [750, 187, 98],
            [765, 197, 90],
            [782, 204, 74],
            [795, 210, 54],
            [806, 210, 27],
          ],
          [
            [755, 203, 89],
            [773, 209, 79],
            [788, 216, 65],
            [801, 216, 47],
            [809, 211, 18],
          ],
        ],
        s,
        35,
        10,
      );
      b.panel(
        "nose",
        [
          [
            [799, 180, 18],
            [805, 191, 12],
            [809, 202, 9],
            [810, 210, 9],
          ],
          [
            [796, 182, 24],
            [800, 193, 22],
            [801, 202, 30],
            [804, 210, 26],
          ],
          [
            [795, 185, 24],
            [798, 195, 24],
            [801, 204, 30],
            [807, 213, 22],
          ],
        ],
        s,
        22,
        7,
      );
      // Short dark intake under the tip and central ram-air aperture in front of the windscreen.
      b.grid(
        "intake",
        (u, v) => {
          const a = 0.027 + u * 0.846,
            span = 0.108 * (1 - u * 0.77);
          const p = base(a, s > 0 ? span * v : 1 - span * v);
          p.y += 0.85 * UNIT;
          p.z += s * 0.38 * UNIT;
          return p;
        },
        40,
        12,
        { owner: "nose" },
      );
      b.panel(
        "black",
        [
          [
            [744, 207, 82],
            [764, 212, 74],
            [785, 218, 56],
            [804, 214, 24],
            [810, 211, 6],
          ],
          [
            [735, 221, 70],
            [760, 221, 63],
            [781, 224, 48],
            [804, 218, 19],
            [808, 214, 0],
          ],
        ],
        s,
        23,
        5,
      );
      const top = [
          [732, 132, 78],
          [748, 138, 66],
          [763, 148, 55],
          [780, 163, 40],
          [795, 179, 24],
          [802, 197, 22],
        ],
        bottom = [
          [732, 133, 78],
          [738, 151, 90],
          [746, 170, 93],
          [760, 182, 83],
          [782, 193, 58],
          [802, 201, 26],
        ];
      const optics = b.panel("black", [top, bottom], s, 36, 14);
      b.overlay(
        "opticsPhoto",
        optics,
        0.02,
        0.986,
        0.058,
        0.91,
        s,
        "nose",
        0.5,
      );
      // Faceted reflector ribs and projector bulbs sit below a clear lens following the aperture curvature.
      for (let j = 0; j < 6; j++) {
        const start = 0.12 + j * 0.135;
        const pts = [];
        for (let n = 0; n < 7; n++) {
          const v = n / 6,
            l = optics(
              clamp(start + 0.025 * Math.sin(v * PI), 0, 1),
              0.16 + 0.65 * v,
            );
          pts.push([l.x / UNIT + 460, 515 - l.y / UNIT, l.z / UNIT + s * 0.79]);
        }
        b.tube("reflectDark", pts, 0.18, 8, "nose");
      }
      for (const u of [0.29, 0.59]) {
        const a = optics(u, 0.48);
        const xx = a.x / UNIT + 460,
          yy = 515 - a.y / UNIT,
          zz = a.z / UNIT;
        b.ball(
          "blackGloss",
          [xx, yy, zz + s * 0.85],
          [4.7, 4.4, 2.5],
          [0, 0, -0.48],
          "nose",
        );
        b.ball(
          "projector",
          [xx + 0.68, yy - 0.02, zz + s * 2.1],
          [3.1, 3.2, 1.9],
          [0, 0, -0.48],
          "nose",
        );
        b.ball(
          "reflectDark",
          [xx + 1.1, yy - 0.7, zz + s * 2.73],
          [1.05, 0.78, 0.83],
          [0, 0, 0],
          "nose",
        );
      }

      b.grid(
        "clearLens",
        (u, v) => {
          const a = optics(u, v),
            gloss = 1 + 3 * Math.sin(u * PI) * Math.sin(v * PI);
          a.z += s * gloss * UNIT;
          a.x += gloss * 0.55 * UNIT;
          return a;
        },
        32,
        12,
        { owner: "nose" },
      );
    }
  });
  screenAndMirrors(b);
}
function screenAndMirrors(b, e = {}) {
  for (const s of [-1, 1]) {
    // Clear bubble rises above the dash and narrows at the crown.
    b.mechanic("windscreen", () => {
      b.panel(
        "windscreen",
        [
          [
            [670, 49, 0],
            [692, 60, 0],
            [723, 88, 0],
            [751, 118, 0],
            [778, 149, 0],
          ],
          [
            [675, 54, 25],
            [696, 68, 30],
            [725, 94, 27],
            [748, 121, 22],
            [771, 145, 10],
          ],
          [
            [680, 67, 48],
            [700, 81, 48],
            [722, 102, 42],
            [743, 123, 33],
            [763, 140, 21],
          ],
          [
            [674, 84, 60],
            [696, 96, 60],
            [716, 109, 53],
            [737, 124, 43],
            [752, 135, 32],
          ],
        ],
        s,
        36,
        14,
      );
      b.tube(
        "windrim",
        [
          [670, 49, 0],
          [672, 50, 14],
          [676, 54, 26],
          [680, 67, 48],
          [674, 84, 60],
        ].map((a) => mirror(a, s)),
        0.65,
        18,
      );
    });
    b.mechanic("nose", () => {
      b.tube(
        "black",
        [
          [674, 84, 60],
          [696, 96, 60],
          [716, 109, 53],
          [737, 124, 43],
          [753, 136, 32],
        ].map((a) => mirror(a, s)),
        1.55,
        20,
      );
      if (e.race) return;
      if (e.body === "BN6")
        b.ball(
          "amber",
          [706, 56, 125 * s],
          [9.1, 2.6, 16.5],
          [s * 0.23, 0, -0.4],
          "nose",
        );
      // Rubber-mounted mirrors use tapered stalks and oval, forward-swept housings.
      b.ball("black", [708, 112, s * 61], [8.5, 6.2, 8.9]);
      b.rod("black", [708, 111, s * 64], [697, 77, s * 91], 3.9, 2.8, 14);
      b.rod("black", [697, 77, s * 91], [697, 63, s * 112], 2.8, 4.6, 14);
      b.ball(
        "blackGloss",
        [700, 56, s * 121],
        [15.5, 11.4, 20.8],
        [s * 0.26, -s * 0.13, -0.64],
      );
      b.ball(
        "brushed",
        [695, 54, s * 122],
        [8.9, 7.5, 17.0],
        [s * 0.21, -s * 0.22, -0.59],
      );
    });
  }
}
function chassis(b, detailed2006) {
  for (const s of [-1, 1]) {
    b.panel(
      "frame",
      [
        [
          [394, 286, 49],
          [414, 246, 51],
          [457, 219, 53],
          [505, 192, 53],
          [565, 167, 44],
          [608, 150, 29],
          [639, 145, 14],
        ],
        [
          [396, 302, 59],
          [427, 253, 62],
          [474, 220, 67],
          [523, 195, 64],
          [581, 166, 52],
          [620, 150, 38],
          [638, 145, 17],
        ],
        [
          [394, 330, 63],
          [444, 275, 60],
          [485, 239, 63],
          [535, 204, 64],
          [579, 178, 53],
          [620, 160, 36],
          [638, 150, 15],
        ],
      ],
      s,
      35,
      11,
    );
    b.panel(
      "frameDark",
      [
        [
          [395, 329, 60],
          [403, 278, 61],
          [428, 257, 60],
          [455, 245, 59],
        ],
        [
          [386, 350, 60],
          [399, 312, 69],
          [427, 284, 68],
          [452, 263, 62],
        ],
        [
          [395, 367, 54],
          [414, 350, 67],
          [436, 321, 63],
          [448, 279, 57],
        ],
      ],
      s,
      25,
      10,
    );
    b.panel(
      "frameDark",
      [
        [
          [315, 186, 30],
          [350, 191, 41],
          [381, 189, 49],
          [414, 191, 50],
        ],
        [
          [329, 203, 33],
          [360, 210, 42],
          [386, 213, 52],
          [418, 202, 55],
        ],
        [
          [346, 222, 33],
          [369, 230, 39],
          [393, 240, 44],
          [419, 208, 49],
        ],
      ],
      s,
      24,
      8,
    );
    b.rod("frameDark", [395, 306, s * 43], [247, 177, s * 37], 8, 5, 14);
    b.rod("frameDark", [376, 225, s * 39], [161, 115, s * 24], 6.0, 3.8, 14);
    b.cyl("brushed", 408, 330, s * 68, 11.4, 4.4, 30);
    b.cyl("black", 408, 330, s * 70.3, 8.4, 2.1, 20);
    b.cyl("brushed", 408, 330, s * 72, 4.1, 1.4, 6);
    // Asymmetric box-section swingarm. The drive-side rail and chain remain separated from the rear tyre.
    b.mechanic("swingarm", () => {
      const outer = (rt) => rt * (s > 0 ? 1 : 1.04);
      if (!detailed2006 || s > 0) {
        b.panel(
          "frameDark",
          [
            [
              [159, 375, outer(41)],
              [232, 332, outer(45)],
              [287, 278, outer(42)],
              [317, 262, outer(43)],
              [383, 301, outer(43)],
              [411, 322, outer(45)],
            ],
            [
              [158, 382, outer(48)],
              [241, 341, outer(54)],
              [290, 293, outer(55)],
              [322, 282, outer(54)],
              [381, 308, outer(55)],
              [411, 328, outer(52)],
            ],
            [
              [158, 398, outer(42)],
              [228, 378, outer(46)],
              [293, 349, outer(48)],
              [339, 332, outer(48)],
              [369, 329, outer(46)],
              [410, 336, outer(45)],
            ],
          ],
          s,
          37,
          12,
        );
      }
      b.cyl("brushed", 168, 380, s * 48, 11.3, 3.6, 6);
      b.cyl("black", 168, 380, s * 50, 5.3, 1.6, 12);
    });
    // Cast rider rearset and drilled passenger/heel plates are independent of the painted body.
    b.tube(
      "alu",
      [
        [401, 337, s * 53],
        [377, 345, s * 62],
        [339, 348, s * 72],
        [322, 342, s * 68],
      ].map((a) => a),
      3.1,
      16,
    );
    b.rod("alu", [372, 328, s * 59], [339, 348, s * 72], 4.0, 3.0);
    b.rod("brushed", [340, 347, s * 68], [333, 348, s * 88], 3.7, 4.1, 14);
    for (let i = 0; i < 6; i++)
      b.rod(
        "alu",
        [339 - i * 0.77, 347 + i * 0.11, s * (69 + 3 * i)],
        [338.6 - i * 0.77, 347.1 + i * 0.11, s * (70 + 3 * i)],
        4.3,
        4.3,
        10,
      );
    b.panel(
      "alu",
      [
        [
          [293, 295, 48],
          [304, 292, 49],
          [326, 305, 53],
          [342, 317, 55],
        ],
        [
          [295, 301, 49],
          [311, 304, 56],
          [324, 316, 58],
          [339, 323, 54],
        ],
        [
          [299, 314, 47],
          [315, 332, 52],
          [329, 331, 54],
          [341, 323, 53],
        ],
      ],
      s,
      18,
      7,
    );
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3 - i; j++)
        b.ball(
          "black",
          [
            302 + i * 6 + j * 6,
            300 + i * 6 + j * 1.1,
            s * (52 + i * 0.5 + j * 1.2),
          ],
          [2.2, 1.35, 0.85],
          [0, 0, -0.49],
        );
    b.rod("alu", [234, 174, s * 40], [220, 234, s * 68], 3.4, 2.8);
    b.rod("alu", [268, 185, s * 40], [220, 234, s * 68], 3.6, 2.9);
    b.rod("brushed", [220, 234, s * 66], [210, 230, s * 82], 3.6, 3.5);
    b.cyl("chrome", 222, 231, s * 68, 3.0, 2.8, 6);
  }
  b.mechanic("rear-suspension", () => {
    const a = [289, 316, 0],
      d = [366, 229, 0],
      v = b.rod("chrome", a, d, 4.4, 4.7);
    const spring = [];
    for (let j = 0; j <= 98; j++) {
      const t = j / 98,
        tau = t * TAU * 8.5,
        rad = 8.4;
      spring.push([
        a[0] + (d[0] - a[0]) * t + rad * 0.72 * Math.cos(tau),
        a[1] + (d[1] - a[1]) * t + rad * 0.68 * Math.cos(tau),
        rad * Math.sin(tau),
      ]);
    }
    b.tube(detailed2006 ? "red" : "bronze", spring, 1.8, 108);
  });
  if (!detailed2006) {
    b.mechanic("drivetrain", () => {
      // Two chain runs and the rear loop are aligned with the sprocket on the left side.
      const z = -0.103 / UNIT,
        chain = [];
      for (let i = 0; i <= 30; i++) {
        const t = PI / 2 + (i * PI) / 30;
        chain.push([168 + 46 * Math.cos(t), 380 - 46 * Math.sin(t), z]);
      }
      for (let i = 0; i <= 22; i++) {
        const t = -PI / 2 + (i * PI) / 22;
        chain.push([415 + 16 * Math.cos(t), 319 - 16 * Math.sin(t), z]);
      }
      chain.push(chain[0]);
      for (let i = 1; i < chain.length; i++)
        b.rod("brushed", chain[i - 1], chain[i], 1.7, 1.7, 6);
      for (const sg of [-1, 1]) {
        const aa = [168, 380 + sg * 46, z],
          bb = [415, 319 + sg * 16, z];
        for (let i = 0; i <= 34; i++) {
          const t = i / 34;
          b.ball(
            "cast",
            [aa[0] + (bb[0] - aa[0]) * t, aa[1] + (bb[1] - aa[1]) * t, z - 1.2],
            [2.05, 1.8, 0.76],
          );
        }
      }
    });
  }
  b.rod("black", [617, 143, 0], [644, 191, 0], 10.3, 10.3, 22);
}
function engineAndExhaust(b, e) {
  if (e.body === "2C0") buildR62006Engine(b);
  else buildSharedEngine(b);
  if (e.body === "2C0") buildR62006Cooling(b);
  else buildR6Cooling(b);
  buildR6Exhaust(b, e);
}

function buildSharedEngine(b) {
  b.mechanic("engine", () => {
    b.loft(
      "engine",
      [
        [406, 289, 355, 8],
        [429, 267, 378, 43],
        [463, 261, 387, 56],
        [499, 273, 397, 55],
        [528, 286, 384, 47],
        [548, 301, 360, 25],
        [545, 328, 350, 6],
      ],
      0.55,
    );
    b.box("cast", [491, 270, 0], [70, 66, 85], 0.48);
    b.mechanic("engine-head", () => {
      b.box("engine", [504, 241, 0], [80, 20, 102], 0.38);
      b.box("black", [510, 232, 0], [76, 11, 101], 0.35);
    });
    for (let q = 0; q < 4; q++) {
      const z = -36 + q * 24;
      b.mechanic("intake", () =>
        b.rod("rubber", [498, 236, z], [492, 218, z], 6.3, 5.4),
      );
      b.mechanic("engine-head", () =>
        b.rod("cast", [527, 250, z], [543, 258, z], 7.0, 7.0),
      );
    }
    b.mechanic("engine-cover", () => {
      for (const s of [-1, 1]) {
        b.cyl("cast", 471, 340, s * 44, 34.8, 13, 44);
        b.cyl("engine", 471, 340, s * 54, 30.5, 11, 42);
        b.cyl("frameDark", 471, 341, s * 61, 25.5, 4.1, 48);
        b.cyl("engine", 505, 363, s * 45, 24, 9, 36);
        b.cyl("cast", 505, 363, s * 52, 16, 3, 32);
        b.cyl("cast", 447, 308, s * 43, 17, 8, 24);
        b.cyl("black", 447, 308, s * 49, 12, 3.5, 32);
        for (let j = 0; j < 10; j++) {
          const t = (TAU * j) / 10,
            r = j % 2 ? 30 : 33;
          b.cyl(
            "brushed",
            471 + r * Math.cos(t),
            340 + r * Math.sin(t),
            s * 59,
            2.55,
            2.9,
            6,
          );
        }
        for (const [xx, yy] of [
          [514, 354],
          [510, 379],
          [486, 383],
          [448, 293],
          [483, 304],
          [425, 330],
        ])
          b.cyl("alu", xx, yy, s * 53, 2.5, 3, 6);
      }
    });
  });
}

function buildR62006Cooling(b) {
  coolingMaterials(b);
  const core = (depth, down, side) => [
    616 + depth - 0.27 * down + 8.7 * (side / 54) ** 2,
    302 + down,
    side,
  ];
  b.mechanic("radiator", () => {
    radiatorCore(b, {
      at: (d, y, z) => P(core(d, y, z)),
      width: 107,
      height: 70,
      depth: 9,
      rows: 36,
    });
    for (const side of [-1, 1]) {
      const z = 55 * side;
      b.rod("cool-rail", core(-0.8, -33, z), core(-0.8, 33, z), 4, 3.3, 16);
      for (const y of [-29, 28]) {
        const a = core(-2, y, z);
        b.rod("black", a, core(-3, y, z + 4.3 * side), 4.2, 3.3);
        b.rod("brushed", a, core(-2, y, z + 5.7 * side), 1.6, 1.6, 8);
      }
    }
    b.rod("cool-rail", core(0, -31, 48), core(0, -40, 48), 4);
    b.rod("brushed", core(0, -39, 48), core(0, -41, 48), 5.2, 5, 16);
  });
  for (const side of [-1, 1]) {
    const at = (d, y, z) =>
      core(d - 6, y + (side < 0 ? -2 : 2), z + side * 26.1);
    b.mechanic(side < 0 ? "left-cooling-fan" : "right-cooling-fan", () => {
      coolingFan(b, {
        at: (d, y, z) => P(at(d, y, z)),
        rod: (key, a, end, r) => b.rod(key, at(...a), at(...end), r, r, 12),
        radius: side < 0 ? 22.7 : 23.7,
        blades: 7,
      });
      b.tube(
        "rubber",
        [at(-8, 5, 0), at(-12, 19, side * 13), at(-13, 26, side * 21)],
        0.6,
        10,
      );
    });
  }
  b.mechanic("coolant-hoses", () => {
    const inlet = [
      [630, 283, -57],
      [622, 284, -65],
      [603, 281, -68],
      [581, 289, -57],
      [555, 298, -47],
    ];
    const outlet = [
      [613, 329, 57],
      [602, 338, 60],
      [586, 355, 57],
      [559, 353, 51],
      [543, 339, 44],
    ];
    for (const route of [inlet, outlet]) {
      b.tube("rubber", route, 3.7, 22);
      for (const [a, end] of [
        [route[0], route[1]],
        [route.at(-1), route.at(-2)],
      ]) {
        const band = a.map((v, i) => v + 0.16 * (end[i] - v));
        b.rod("brushed", a, band, 4.1, 4.1, 14);
      }
    }
  });
}

function buildR6Cooling(b) {
  b.mechanic("cooling", () => {
    // Finned radiator and hoses visible through the opening behind the front wheel.
    b.mechanic("radiator", () => {
      b.box("black", [616, 300, 0], [12, 78, 111], -0.29);
      for (let i = 0; i < 33; i++) {
        b.box(
          i % 7 === 0 ? "brushed" : "cast",
          [626 - i * 0.67, 268 + i * 2.18, 0],
          [2, 1.0, 104],
          -0.28,
        );
      }
      for (const s of [-1, 1])
        b.rod("frameDark", [628, 267, s * 54], [607, 339, s * 54], 3, 3.2);
    });
    for (const s of [-1, 1]) {
      b.tube(
        "rubber",
        [
          [609, 329, s * 48],
          [591, 340, s * 50],
          [570, 329, s * 48],
          [551, 311, s * 44],
        ],
        3.7,
        14,
      );
    }
  });
}

function buildR6Exhaust(b, e) {
  b.mechanic("exhaust", () => {
    b.mechanic("headers", () => {
      const twoC0 = e.body === "2C0";
      for (let q = 0; q < 4; q++) {
        const z = twoC0 ? -42 + q * 28 : -36 + q * 24;
        const endZ = twoC0
          ? Math.sign(z) * (q === 0 || q === 3 ? 23 : 10)
          : z * 0.4;
        const start = twoC0 ? [546, 263, z] : [536, 254, z];
        b.tube(
          "bronze",
          [
            start,
            [555, 258, z],
            [574, 280, z],
            [579, 320, z],
            [565, 367, z],
            [546, 400, z],
            [510, 423, z * 0.75],
            [475, 424, endZ],
          ],
          6.8,
          25,
        );
        if (twoC0) {
          b.rod("brushed", start, [550, 261, z], 9.6, 8.5, 16);
          for (const side of [-1, 1])
            b.rod(
              "cast",
              [546, 263, z + side * 9],
              [550, 262, z + side * 9],
              1.7,
              1.8,
              8,
            );
        }
      }
      if (twoC0) {
        for (const side of [-1, 1])
          b.rod(
            "bronze",
            [477, 424, side * 16.5],
            [458, 424, side * 16.5],
            11.4,
            10.2,
            18,
          );
        b.loft(
          "brushed",
          [
            [396, 421, 434, 12],
            [409, 411, 443, 29],
            [443, 411, 443, 29],
            [465, 415, 437, 26],
            [474, 420, 432, 19],
          ],
          0.65,
        );
        for (const side of [-1, 1])
          b.tube(
            "cast",
            [
              [405, 429, side * 24],
              [420, 431, side * 29],
              [446, 431, side * 29],
              [465, 429, side * 24],
            ],
            0.95,
            15,
          );
        b.rod("alu", [447, 415, 22], [449, 409, 24], 2.8, 2.3, 8);
      }
      b.tube(
        "bronze",
        [
          e.body === "2C0" ? [441, 427, 12] : [492, 422, 0],
          twoC0 ? [431, 427, 16] : [445, 427, 12],
          [408, 420, 31],
          [378, 405, 50],
          [350, 389, 56],
        ],
        10,
        21,
      );
    });
    if (e.mufflerBody) e.mufflerBody(b, e);
    else if (e.body !== "2C0") generationMuffler(b, e);
    else {
      b.rod("blackGloss", [389, 405, 54], [323, 376, 64], 14, 24, 36);
      b.rod("muffler", [323, 377, 62], [208, 342, 59], 23.0, 23.0, 48);
      b.rod("brushed", [320, 376, 62], [315, 374.5, 62], 23.5, 23.5, 48);
      b.rod("muffler", [208, 342, 59], [203, 340, 59], 23, 21, 48);
      b.rod("black", [204, 339.6, 59], [201, 338.8, 59], 14.0, 13.7, 38);
      b.rod("cast", [203, 339, 59], [200.5, 338.3, 59], 9.6, 9.5, 32);
      b.rod("alu", [327, 338, 63], [309, 361, 64], 3.4, 3.7);
      b.cyl("chrome", 327, 338, 65, 3, 5, 6);
    }
  });
  b.mechanic("controls", () => {
    b.tube(
      "steelHose",
      [
        [361, 345, 60],
        [358, 323, 60],
        [369, 307, 53],
        [373, 288, 47],
      ],
      2.2,
      16,
    );
    b.rod("brushed", [380, 367, 62], [364, 373, 66], 2.1);
    b.rod("rubber", [364, 373, 65], [364, 373, 75], 2.4, 2.5, 12);
  });
}
function suspension(b, e) {
  b.mechanic("front-suspension", () => {
    // Both tubes follow the same steering axis; the polished sliding section stays visible between the gold slider and axle lug.
    for (const s of [-1, 1]) {
      const z = s * 39,
        start = [758, 387, z],
        top = [642, 140, z];
      const station = (t) => start.map((v, i) => v + (top[i] - v) * t);
      if (e.conventional) {
        b.rod("brushed", station(0), station(0.46), 11.5, 9.5, 32);
        b.rod("black", station(0.44), station(0.469), 10.1, 10.3, 24);
        b.rod("chrome", station(0.467), station(0.99), 7.3, 7.3, 32);
      } else {
        b.rod("frameDark", station(0), station(0.182), 9, 8.6, 28);
        b.rod("chrome", station(0.167), station(0.38), 6.7, 6.6, 32);
        b.rod("black", station(0.36), station(0.396), 10.8, 10.8, 30);
        b.rod("gold", station(0.385), station(0.986), 10.1, 11.1, 36);
        for (const t of [0.393, 0.465, 0.685, 0.888, 0.954])
          b.rod(
            t > 0.88 ? "black" : "gold",
            station(t),
            station(t + 0.014),
            10.5,
            10.7,
            30,
          );
      }
      b.rod("alu", station(0.984), station(1.009), 10.7, 9.8, 32);
      b.rod("rotorGold", station(1.007), station(1.021), 6.9, 6.7, 8);
      b.cyl("frameDark", 758, 387, z, 12, 14.2, 32);
      b.cyl("brushed", 758, 387, z + s * 8, 7.5, 3.7, 24);
      b.cyl("black", 758, 387, z + s * 10, 4.4, 1.1, 12);
      b.rod("frameDark", [746, 367, z], [721, 385, z], 6.0, 4, 12);
      b.rod("frameDark", [737, 350, z], [712, 371, z], 5, 4, 12);
      b.tube(
        "rubber",
        [
          [708, 369, s * 38],
          [705, 343, s * 38],
          [707, 308, s * 36],
          [684, 244, s * 42],
          [669, 171, s * 40],
          [651, 126, s * 63],
        ],
        1.6,
        26,
      );
      if (!e.periodBody || !e.race) {
        b.box("amber", [733, 344, s * 47], [6.2, 19, 2.8], 0.39);
        b.box("black", [731.5, 344, s * 44], [8.8, 21, 2.4], 0.39);
      }
    }
    b.box("frameDark", [667, 195, 0], [21, 13, 88], 0.43);
    b.box("frame", [643, 143, 0], [23, 9.5, 91], 0.43);
    b.rod("chrome", [758, 387, -48], [758, 387, 48], 4.1, 4.1, 24);
  });
  const zinc = e.frontRadius ? (0.3 - e.frontRadius) / UNIT : 0;
  b.mechanic("fender", () => {
    // Deep front fender: crown, painted side flares, and the separate matte rear extension.
    b.grid(
      "fender",
      (u, v) => {
        const a = 1.07 + u * 1.53,
          z = (v - 0.5) * 2,
          rad = 132.4 + 6.8 * Math.sqrt(Math.max(0, 1 - z * z));
        return V(
          758 + Math.cos(a) * rad,
          387 + zinc * 1.35 - Math.sin(a) * rad,
          29.6 * z * (0.89 + 0.11 * Math.sin(u * PI)),
        );
      },
      46,
      18,
    );
    for (const s of [-1, 1]) {
      b.panel(
        "fender",
        [
          [
            [676, 310, 18],
            [700, 279, 26],
            [733, 260, 25],
            [776, 254, 24],
            [818, 264, 12],
          ],
          [
            [680, 315, 26],
            [709, 282, 32],
            [741, 267, 32],
            [777, 259, 26],
            [821, 265, 12],
          ],
          [
            [688, 321, 28],
            [715, 298, 41],
            [745, 281, 35],
            [781, 264, 24],
            [821, 265, 12],
          ],
        ],
        s,
        37,
        11,
      );
      b.panel(
        "fender",
        [
          [
            [709, 284, 30],
            [725, 274, 30],
            [743, 270, 31],
            [751, 274, 31],
          ],
          [
            [720, 310, 44],
            [732, 302, 47],
            [746, 299, 47],
            [759, 295, 40],
          ],
          [
            [733, 331, 45],
            [739, 340, 47],
            [749, 343, 49],
            [764, 335, 42],
          ],
          [
            [739, 338, 42],
            [744, 344, 43],
            [752, 345, 45],
            [761, 336, 41],
          ],
        ],
        s,
        18,
        14,
      );
      b.cyl("brushed", 751, 336, s * 47, 2.8, 2.0, 16);
    }
    b.grid(
      "black",
      (u, v) => {
        const a = 2.26 + u * 0.67,
          z = (v - 0.5) * 2,
          rad = 133 + 5 * (1 - z * z);
        return V(
          758 + Math.cos(a) * rad,
          387 + zinc * 1.35 - Math.sin(a) * rad,
          z * 30,
        );
      },
      18,
      8,
    );
  });
}
function controlsAndEquipment(b, e, detailed2006) {
  b.mechanic("controls", () => {
    // Clip-ons, brake reservoir, clamps, control pods, levers and the instruments share the steering head.
    for (const s of [-1, 1]) {
      b.rod("brushed", [649, 144, s * 42], [618, 137, s * 78], 4.7, 4.5, 22);
      b.rod("rubber", [620, 137, s * 75], [582, 137, s * 132], 5.7, 5.9, 22);
      const a = [620, 137, s * 75],
        d = [582, 137, s * 132],
        at = (t) => a.map((v, i) => v + (d[i] - v) * t);
      for (let n = 0; n < 14; n++) {
        const u = n / 14;
        b.rod("black", at(u), at(u + 0.024), 5.9, 5.9, 18);
      }
      b.rod("blackGloss", at(0.99), [579, 137, s * 137], 6.3, 5.3, 20);
      b.ball("black", [617, 134, s * 79], [8, 10, 10]);
      b.box(s > 0 ? "red" : "black", [616, 128, s * 80], [5.2, 3.2, 8]);
      b.tube(
        "alu",
        [
          [630, 137, s * 69],
          [631, 131, s * 84],
          [620, 128, s * 97],
          [603, 130, s * 120],
          [593, 132, s * 130],
        ],
        2.0,
        18,
      );
      b.ball("chrome", [593, 132, s * 130], [3.5, 3.0, 3.2]);
      b.tube(
        "rubber",
        [
          [616, 140, s * 73],
          [628, 157, s * 45],
          [666, 150, s * 23],
          [673, 171, s * 23],
        ],
        1.45,
        14,
      );
    }
    b.rod("black", [646, 135, 67], [647, 103, 65], 2.6, 2.8, 14);
    b.rod("brushed", [647, 103, 65], [647, 94, 65], 5.0, 5.1, 20);
    b.rod("reservoir", [647, 100, 65], [647, 82, 65], 7.8, 8.7, 24);
    b.rod("black", [647, 83, 65], [647, 79, 65], 9.0, 9, 28);
    if (detailed2006) addR62006Cockpit(b);
    else if (!e.periodBody) {
      b.box("black", [677, 134, 0], [20, 24, 62], -0.46);
      b.ball("black", [673, 126, 7], [11, 15, 27], [0, 0, 0.3]);
      b.ball("display", [667, 122, 7], [6.3, 9.9, 21], [0, 0, 0.3]);
    }
    b.tube(
      "rubber",
      [
        [645, 144, 6],
        [621, 162, 17],
        [605, 176, 37],
        [568, 190, 51],
      ],
      1.8,
    );
    for (const [x, y] of [
      [626, 144],
      [654, 146],
    ])
      b.cyl("chrome", x, y, 34, 2.8, 3.7, 6);
  });
  // Compact black rear hugger, registration bracket, rear signals and reflector.
  b.mechanic("rear-fender", () => {
    b.grid(
      "black",
      (u, v) => {
        const a = 0.42 + u * 1.18,
          z = (v - 0.5) * 2,
          rr = 135 + 3.4 * (1 - z * z);
        return V(168 + rr * Math.cos(a), 380 - rr * Math.sin(a), z * 43);
      },
      29,
      12,
    );
  });
  if (!e.race && !e.periodBody) {
    b.mechanic("tail", () => {
      for (const s of [-1, 1]) {
        b.tube(
          "alu",
          [
            [187, 139, s * 24],
            [155, 160, s * 23],
            [101, 180, s * 15],
          ].map((a) => a),
          3.0,
          14,
        );
        b.rod("alu", [155, 155, s * 25], [126, 161, s * 22], 2.6);
        b.rod("black", [95, 177, s * 12], [81, 180, s * 57], 3.0, 2.6);
        b.ball("black", [80, 180, s * 58], [11.3, 5.1, 6.6]);
        b.ball("amber", [76, 181, s * 61], [6.7, 3.3, 4.4]);
      }
      b.loft(
        "black",
        [
          [29, 164, 169, 3],
          [47, 161, 176, 15],
          [83, 170, 183, 29],
          [107, 172, 183, 26],
          [115, 171, 177, 5],
        ],
        0.63,
      );
      b.rod("black", [92, 178, -17], [45, 233, -17], 3.3);
      b.rod("black", [92, 178, 17], [45, 233, 17], 3.3);
      b.box("black", [55, 213, 0], [5, 30, 61], -0.65);
      b.box("brushed", [52, 213, 0], [2, 23, 51], -0.65);
      b.box("red", [59, 204, 0], [4, 5, 32], -0.65);
    });
  }
  b.mechanic("controls", () => {
    b.rod("alu", [490, 318, 53], [470, 366, 62], 1.8);
    b.rod("silverInk", [469, 366, 62], [449, 369, 65], 1.5);
    b.rod("reservoir", [380, 273, 35], [380, 255, 35], 5, 6.8, 24);
    b.rod("black", [380, 256, 35], [380, 253, 35], 7.0, 7.0, 24);
  });
  if (e.periodBody) return;
  b.mechanic("tank", () => {
    // Tank badges follow the curved flank. Their small raised rings and three tuning forks catch the studio light.
    for (const s of [-1, 1]) {
      const x = 497,
        y = 119,
        z = 76.3 * s;
      b.cyl("brushed", x, y, z, 7.1, 1.3, 34);
      b.cyl("blackGloss", x, y, z + s * 0.85, 6.45, 0.72, 34);
      for (let q = 0; q < 3; q++) {
        const a = (q * TAU) / 3,
          local = (dx, dy) => [
            x + dx * Math.cos(a) - dy * Math.sin(a),
            y + dx * Math.sin(a) + dy * Math.cos(a),
            z + s * 1.4,
          ];
        b.rod("alu", local(0, 3.2), local(0, -1.0), 0.45, 0.46, 7);
        for (const d of [-1, 1])
          b.tube(
            "alu",
            [local(0, -0.8), local(d * 1.25, -2), local(d * 1.3, -4.3)],
            0.38,
            7,
          );
      }
    }
  });
}
export function createR6StudioBike(m, study) {
  const b = studioBuilder();
  const e = { ...r6Edition(Number(m.year)), ...study };
  const detailed2006 = Number(m.year) === 2006;
  const mm =
    e.wheelbase || lengthInMillimetres(m.specs?.["Distancia entre ejes"]);
  const along = mm >= 1300 && mm <= 1450 ? mm / 1380 : 1;
  resources(b, e);
  b.material("steelHose", 0x454749, 0.51, 0.46);
  b.material("reservoir", 0xc4baa0, 0.09, 0.43);
  if (e.configure) e.configure(b, e);
  addWheels(b, e, along);
  b.mechanic("frame", () => chassis(b, detailed2006 || e.stock2C0));
  engineAndExhaust(b, e);
  suspension(b, e);
  if (e.periodBody) e.periodBody(b, e);
  else if (e.body === "2C0") {
    tankAndTail(b);
    fairings(b, e);
    buildR62006Front(b);
    screenAndMirrors(b, e);
  } else {
    generationTailAndTank(b, e);
    generationFairings(b, e);
    if (e.body === "13S") face(b);
    else b.mechanic("nose", () => generationFace(b, e, screenAndMirrors));
  }
  controlsAndEquipment(b, e, detailed2006 || e.stock2C0);
  if (e.stock2C0) applyR62006RunningDetails(b, { stock: true });
  if (detailed2006) {
    applyR62006RunningDetails(b);
    applyR62006Livery(b);
  }
  if (e.finalize) e.finalize(b, e);
  b.finish();
  b.root.scale.x = along;
  b.root.name = `Yamaha YZF-R6 ${m.year} · ${e.name}`;
  return {
    root: b.root,
    parts: b.parts,
    mechanicalSources: detailed2006 ? r62006MechanicalSources : undefined,
    studioLighting: detailed2006 ? "neutral" : undefined,
    description: detailed2006
      ? "Yamaha YZF-R6 2006 · Blanco y rojo. Reconstrucción de la 2C0 con ópticas, toma central, carenado y conjunto exterior del motor de cuatro cilindros. El filete de los rines y la cadena dorada forman parte del acabado personalizado."
      : e.body === "2C0"
        ? `Reconstrucción exterior de la Yamaha YZF-R6 ${m.year}, familia 2C0, basada en fotografías de la generación y en su batalla de 1.380 mm.`
        : `Yamaha ${m.model} ${m.year} · Reconstrucción de la ${e.name}. La decoración es orientativa.`,
    dispose: b.dispose,
  };
}
