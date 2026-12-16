import {
  ninja500Us2025,
  yamahaR62006,
  yamahaR62014,
} from "./paint-preview-key.js";
import { addRunningGear } from "./motorcycle-running-gear.js";
import { lengthInMillimetres, motorcycleFamily } from "./motorcycle-routing.js";
import { mechanicalTags } from "./mechanical-tags.js";
import * as THREE from "./vendor/three.module.js";

// An original, configurable exterior study. Dimensions are used when the catalogue supplies them.
const TAU = Math.PI * 2;
const numbers = (text) =>
  String(text ?? "")
    .replace(/(\d)\.(?=\d{3}\b)/g, "$1")
    .replace(",", ".")
    .match(/\d+(?:\.\d+)?/)?.[0];
const clamp = THREE.MathUtils.clamp;
const vec = (p) => new THREE.Vector3(...p);
const vertical = new THREE.Vector3(0, 1, 0);
const familyLabels = {
  sport: "deportiva con carenado integral",
  hyper: "deportiva de gran turismo",
  naked: "naked de motor expuesto",
  retro: "roadster de líneas clásicas",
  adventure: "moto de aventura",
  dirt: "doble propósito",
  enduro: "moto de enduro",
  rally: "moto de rally",
  motard: "supermotard",
  tour: "turismo deportivo",
  scooter: "scooter de plataforma baja",
  maxi: "scooter de turismo",
  underbone: "urbana de bastidor bajo",
  standard: "utilitaria de carretera",
  cruiser: "utilitaria de estilo clásico",
};
function profile(m) {
  const name = String(m.model ?? "").toUpperCase(),
    brand = m.brand,
    s = m.specs || {};
  const r6 = /YZF.?R6|^R6\b/.test(name),
    year = Number(m.year) || 2020;
  const f = motorcycleFamily(m);
  const gen = r6
    ? year < 2003
      ? 1
      : year < 2006
        ? 2
        : year < 2017
          ? 3
          : 4
    : 0;
  const largeScoot = f === "maxi",
    smallScoot = f === "scooter",
    step = largeScoot || smallScoot || f === "underbone";
  const adv = f === "adventure" || f === "rally",
    dirt = ["dirt", "motard", "enduro", "rally"].includes(f),
    classic = f === "standard" || f === "cruiser",
    sport = f === "sport" || f === "hyper";
  const cc =
    Number(numbers(s.Cilindrada || s["Cilindrada nominal"])) ||
    (r6 ? 599 : 250);
  const wheelbase =
    lengthInMillimetres(s["Distancia entre ejes"]) ||
    {
      adventure: 1530,
      hyper: 1480,
      tour: 1480,
      dirt: 1370,
      enduro: 1430,
      rally: 1490,
      motard: 1465,
      scooter: 1260,
      maxi: 1370,
      underbone: 1220,
      standard: 1270,
      cruiser: 1320,
      retro: 1440,
      naked: 1390,
      sport: r6 ? 1380 : 1430,
    }[f];
  const seatMM = lengthInMillimetres(s["Altura del asiento"]);
  const seat = clamp(
    (seatMM ||
      {
        adventure: 855,
        dirt: 875,
        enduro: 900,
        rally: 930,
        motard: 870,
        cruiser: 735,
        standard: 780,
        hyper: 800,
        maxi: 770,
        scooter: 765,
        underbone: 752,
      }[f] ||
      815) * 0.002,
    1.4,
    1.91,
  );
  const detail = String(s.Motor || "").toLowerCase(),
    cylinders = /bóxer|bicil|2 cilindros|doble cilindro|en v a 90/.test(detail)
      ? 2
      : /cuatro cilindros|4 cilindro|v4/.test(detail) || r6
        ? 4
        : /monocil|1 cilindro/.test(detail)
          ? 1
          : cc > 900
            ? 4
            : cc > 470
              ? 2
              : 1;
  const primary =
    brand === "Ducati"
      ? 0xd42228
      : brand === "KTM"
        ? 0xf77519
        : brand === "Kawasaki"
          ? 0x85ca32
          : brand === "BMW"
            ? 0xe6e3d7
            : brand === "Honda"
              ? 0xc82d32
              : brand === "AKT"
                ? 0x38607e
                : brand === "Yamaha"
                  ? r6
                    ? 0x2458b4
                    : /MT-07/.test(name)
                      ? 0x36434d
                      : 0x2b5aa0
                  : {
                      cruiser: 0x71383d,
                      standard: 0x812e3b,
                      dirt: 0xe7ba32,
                      motard: 0xced8db,
                      adventure: 0xb5a541,
                      tour: 0x486f9a,
                      scooter: 0x527475,
                      maxi: 0x4c6170,
                      underbone: 0x9b2433,
                      retro: 0x62898b,
                    }[f] || 0x365c9e;
  const trim =
    brand === "BMW"
      ? 0x20528f
      : brand === "KTM"
        ? 0x292d32
        : brand === "Kawasaki"
          ? 0x22282c
          : brand === "Ducati"
            ? 0x83161d
            : brand === "Honda"
              ? 0xf0e7d8
              : r6 && gen === 4
                ? 0x292e3a
                : 0xcbd2d5;
  return {
    name,
    brand,
    year,
    f,
    gen,
    cc,
    seat,
    step,
    largeScoot,
    smallScoot,
    adv,
    dirt,
    classic,
    sport,
    primary,
    trim,
    cylinders,
    frontX: wheelbase * 0.001,
    rearX: -wheelbase * 0.001,
    specs: s,
    wide: f === "hyper" || (f === "adventure" && cc > 700),
  };
}
function tyre(raw, front, p) {
  const defRim = p.step
    ? p.f === "underbone"
      ? 17
      : p.largeScoot
        ? 13
        : 12
    : p.dirt
      ? front && p.f !== "motard"
        ? 21
        : 17
      : p.adv
        ? front
          ? 19
          : 17
        : 17;
  const stdWidth = p.step
    ? front
      ? 98
      : 118
    : p.dirt || p.classic
      ? front
        ? 89
        : 113
      : p.cc < 300
        ? front
          ? 100
          : 135
        : front
          ? 120
          : 180;
  let width = stdWidth,
    ratio = p.dirt ? 0.88 : front ? 0.72 : 0.64,
    rim = defRim;
  const value = String(raw || "").toUpperCase();
  const metric = value.match(
      /(\d{2,3})\s*\/\s*(\d{2})\s*(?:Z\s*)?(?:R\s*)?[-/]?\s*(\d{2})/,
    ),
    inch = value.match(/(\d\.\d+)\s*-\s*(\d{2})/);
  if (metric && Number(metric[1]) >= 65) {
    width = +metric[1];
    ratio = +metric[2] / 100;
    rim = +metric[3];
  } else if (inch) {
    width = +inch[1] * 25.4;
    ratio = 0.98;
    rim = +inch[2];
  }
  return {
    rim: rim * 0.0254,
    r: rim * 0.0254 + 2 * width * 0.001 * ratio,
    w: width * 0.001,
  };
}
function makeBuilder() {
  const root = new THREE.Group(),
    materials = new Map(),
    parts = [];
  const gl = new Map();
  const { tag, mechanic } = mechanicalTags(root);
  const paintIds = new Set();
  function mat(key, color, metalness = 0.45, roughness = 0.29, settings = {}) {
    const material = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      ...settings,
    });
    material.name = key;
    materials.set(key, material);
    return material;
  }
  function part(id, label, color, metalness = 0.48, roughness = 0.24) {
    const isUpholstery = id === "seat" || id === "center";
    const hardware =
      id === "muffler" || id.endsWith("-rim") || id === "chassis";
    const material = new THREE.MeshPhysicalMaterial({
      color,
      metalness: isUpholstery ? 0.04 : metalness,
      roughness: isUpholstery ? Math.max(roughness, 0.65) : roughness,
      clearcoat: isUpholstery ? 0 : hardware ? 0.25 : 0.82,
      clearcoatRoughness: hardware ? 0.22 : 0.14,
      side: THREE.DoubleSide,
    });
    material.name = id;
    materials.set(id, material);
    parts.push({ id, label, material });
    paintIds.add(id);
    return id;
  }
  function add(key, g, at = [0, 0, 0]) {
    const m = new THREE.Mesh(g, materials.get(key));
    m.name = key;
    if (paintIds.has(key)) m.userData.paintId = key;
    tag(m);
    const batch = key + " " + (m.userData.mechanicalId || "");
    if (!gl.has(batch)) gl.set(batch, []);
    m.position.set(...at);
    gl.get(batch).push(m);
    return m;
  }
  function rod(key, a, b, r, rt = r, n = 12) {
    const v = vec(b).sub(vec(a));
    const m = add(key, new THREE.CylinderGeometry(rt, r, v.length(), n));
    m.position.copy(vec(a)).lerp(vec(b), 0.5);
    m.quaternion.setFromUnitVectors(vertical, v.normalize());
    return m;
  }
  function box(key, p, size, angle = 0) {
    const m = add(key, new THREE.BoxGeometry(...size), p);
    m.rotation.z = angle;
    return m;
  }
  function ball(key, p, size) {
    const m = add(key, new THREE.SphereGeometry(1, 20, 12), p);
    m.scale.set(...size);
    return m;
  }
  function cyl(key, x, y, z, r, t, n = 32) {
    return rod(key, [x, y, z - t / 2], [x, y, z + t / 2], r, r, n);
  }
  function tube(key, coords, r, n = 22) {
    return add(
      key,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(coords.map(vec)),
        n,
        r,
        8,
        false,
      ),
    );
  }
  function torus(key, x, y, z, r, t, s = 1) {
    const m = add(key, new THREE.TorusGeometry(r, t, 16, 64), [x, y, z]);
    m.scale.z = s;
    return m;
  }
  function surface(key, points, index) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return add(key, g);
  }
  function shell(key, sections, exponent = 0.7) {
    const points = [],
      indices = [],
      n = 28;
    for (const [x, y, h, w] of sections) {
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU,
          c = Math.cos(a),
          s = Math.sin(a);
        points.push(
          x,
          y + h * Math.sign(c) * Math.abs(c) ** exponent,
          w * Math.sign(s) * Math.abs(s) ** exponent,
        );
      }
    }
    for (let i = 0; i < sections.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const a = i * n + j,
          b = i * n + ((j + 1) % n);
        indices.push(a, b, b + n, a, b + n, a + n);
      }
    for (let j = 1; j < n - 1; j++) {
      const end = (sections.length - 1) * n;
      indices.push(0, j + 1, j, end, end + j, end + j + 1);
    }
    return surface(key, points, indices);
  }
  // Rounded extruded side panels wrap over the chassis and can contain actual vent openings.
  function panel(key, side, contour, width, options = {}) {
    const {
      thickness = 0.024,
      bevel = 0.018,
      round = 0.11,
      vents = [],
    } = options;
    function trace(shape, coords) {
      const n = coords.length,
        mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const first = mix(coords[0], coords[n - 1], round);
      shape.moveTo(...first);
      for (let i = 0; i < n; i++) {
        const cur = coords[i],
          next = coords[(i + 1) % n];
        shape.quadraticCurveTo(...cur, ...mix(cur, next, round));
        shape.lineTo(...mix(next, cur, round));
      }
      shape.closePath();
      return shape;
    }
    const shape = trace(new THREE.Shape(), contour);
    for (const hole of vents) shape.holes.push(trace(new THREE.Path(), hole));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: bevel > 0,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 4,
    });
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      p.setZ(
        i,
        side *
          (p.getZ(i) + (typeof width === "function" ? width(x, y) : width)),
      );
    }
    g.computeVertexNormals();
    return add(key, g);
  }
  function rotor(x, y, z, r, drilled) {
    const shape = new THREE.Shape();
    const ring = (path, cx, cy, radius, count, direction) => {
      for (let i = 0; i < count; i++) {
        const angle = ((direction * i) / count) * TAU;
        const px = cx + radius * Math.cos(angle),
          py = cy + radius * Math.sin(angle);
        if (i) path.lineTo(px, py);
        else path.moveTo(px, py);
      }
      path.closePath();
    };
    const hole = (cx, cy, radius, count) => {
      const path = new THREE.Path();
      ring(path, cx, cy, radius, count, -1);
      shape.holes.push(path);
    };
    const inner = r * 0.69;
    ring(shape, 0, 0, r, 72, 1);
    hole(0, 0, inner, 64);
    const clusters = r > 0.26 ? 16 : 12;
    if (drilled) {
      for (let i = 0; i < clusters; i++) {
        for (let j = 0; j < 3; j++) {
          const a = (i * TAU) / clusters + j * 0.075,
            at = r * (0.755 + 0.091 * j);
          hole(Math.cos(a) * at, Math.sin(a) * at, r * 0.019, 7);
        }
      }
    }
    const depth = clamp(r * 0.032, 0.007, 0.011);
    add(
      "brake-track",
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      [x, y, z - depth / 2],
    );
    const mounts = r > 0.26 ? 6 : 5,
      side = Math.sign(z);
    for (let j = 0; j < mounts; j++) {
      const a = (j * TAU) / mounts;
      const ax = x + r * 0.31 * Math.cos(a),
        ay = y + r * 0.31 * Math.sin(a);
      const bx = x + inner * Math.cos(a + 0.23),
        by = y + inner * Math.sin(a + 0.23);
      rod("steel", [ax, ay, z], [bx, by, z], r * 0.052, r * 0.055, 8);
      cyl("steel", ax, ay, z, r * 0.047, depth * 1.8, 8);
      cyl("silver", ax, ay, z + side * depth, r * 0.027, depth * 0.65, 6);
      if (r > 0.26)
        cyl(
          "brake-track",
          bx,
          by,
          z + side * depth * 0.6,
          r * 0.035,
          depth * 0.65,
          12,
        );
    }
    cyl("steel", x, y, z, r * 0.38, depth, 32);
  }
  // Each material becomes one draw call. Every paintable mesh keeps its public part id.
  function finish() {
    for (const meshes of gl.values()) {
      let vertices = 0,
        faces = 0;
      for (const m of meshes) {
        vertices += m.geometry.attributes.position.count;
        faces +=
          m.geometry.index?.count ?? m.geometry.attributes.position.count;
      }
      const pos = new Float32Array(vertices * 3),
        norm = new Float32Array(vertices * 3),
        uvs = meshes.some((m) => m.geometry.attributes.uv)
          ? new Float32Array(vertices * 2)
          : null,
        indices =
          vertices > 65535 ? new Uint32Array(faces) : new Uint16Array(faces);
      let iv = 0,
        ii = 0;
      for (const m of meshes) {
        m.updateMatrix();
        const g = m.geometry;
        g.applyMatrix4(m.matrix);
        if (!g.attributes.normal) g.computeVertexNormals();
        pos.set(g.attributes.position.array, iv * 3);
        norm.set(g.attributes.normal.array, iv * 3);
        if (uvs && g.attributes.uv) uvs.set(g.attributes.uv.array, iv * 2);
        const idx = g.index;
        if (idx) {
          for (let j = 0; j < idx.count; j++) indices[ii++] = idx.getX(j) + iv;
        } else {
          for (let j = 0; j < g.attributes.position.count; j++)
            indices[ii++] = j + iv;
        }
        iv += g.attributes.position.count;
        g.dispose();
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geom.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
      if (uvs) geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      geom.setIndex(new THREE.BufferAttribute(indices, 1));
      geom.computeBoundingSphere();
      const result = new THREE.Mesh(geom, meshes[0].material);
      result.name = meshes[0].name;
      Object.assign(result.userData, meshes[0].userData);
      root.add(result);
    }
  }
  return {
    root,
    parts,
    mat,
    mechanic,
    add,
    part,
    rod,
    box,
    ball,
    cyl,
    tube,
    torus,
    surface,
    shell,
    panel,
    rotor,
    finish,
    dispose() {
      const textures = new Set();
      const geometries = new Set();
      const allMaterials = new Set(materials.values());
      root.traverse((o) => {
        if (o.geometry) geometries.add(o.geometry);
        if (o.isInstancedMesh) o.dispose();
        if (Array.isArray(o.material))
          o.material.forEach((m) => allMaterials.add(m));
        else if (o.material) allMaterials.add(o.material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of allMaterials) {
        for (const value of Object.values(material))
          if (value?.isTexture) textures.add(value);
        material.dispose();
      }
      for (const texture of textures) texture.dispose();
      root.clear();
      gl.clear();
    },
  };
}
function treadPattern(p) {
  if (p.dirt && p.f !== "motard") return "trail";
  if (p.adv && !/250 SX|V-STROM 160/.test(p.name)) return "adventure";
  if (p.step || p.classic) return "urban";
  return "road";
}

function treadMaterial(b, family) {
  const material = b.mat("tire-tread", 0x444649, 0.025, 0.72);
  if (typeof document === "undefined") return material;
  const image = document.createElement("canvas");
  image.width = 1024;
  image.height = 256;
  const ctx = image.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [stop, shade] of [
    [0, "#414346"],
    [0.18, "#383a3b"],
    [0.34, "#555759"],
    [0.5, "#595a5c"],
    [0.66, "#555759"],
    [0.82, "#383a3b"],
    [1, "#414346"],
  ])
    gradient.addColorStop(stop, shade);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 256);
  const pixels = ctx.getImageData(0, 0, 1024, 256);
  let random = 104131;
  for (let i = 0; i < pixels.data.length; i += 4) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const grain = (random >>> 29) - 3;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += grain;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.lineJoin = ctx.lineCap = "round";
  const offRoad = family === "trail" || family === "adventure";
  const count = family === "trail" ? 26 : family === "urban" ? 34 : 30;
  const interval = image.width / count;
  for (let i = -2; i < count + 2; i++) {
    const x = i * interval;
    for (const sign of [-1, 1]) {
      const row = (v) => 128 + v * sign;
      const offset = x + (sign === 1 ? 0 : interval * 0.48);
      ctx.beginPath();
      ctx.moveTo(offset, row(offRoad ? -1 : i % 3 ? 8 : 24));
      if (offRoad) {
        ctx.lineTo(offset + interval * 0.12, row(26));
        ctx.lineTo(offset + interval * 0.39, row(38));
        ctx.lineTo(offset + interval * 0.41, row(62));
        ctx.lineTo(offset + interval * 0.71, row(73));
      } else {
        ctx.bezierCurveTo(
          offset + 2,
          row(28),
          offset + interval * 0.42,
          row(54),
          offset + interval * 0.68,
          row(76),
        );
      }
      ctx.strokeStyle = "#696a6c";
      ctx.lineWidth = offRoad ? 6 : 3.5;
      ctx.stroke();
      ctx.strokeStyle = "#202123";
      ctx.lineWidth = offRoad ? 4.6 : 2.2;
      ctx.stroke();
    }
  }
  if (offRoad || family === "urban") {
    for (const v of offRoad ? [90, 166] : [125, 131]) {
      ctx.fillStyle = "#292a2c";
      ctx.fillRect(0, v, 1024, offRoad ? 3.6 : 1.75);
    }
  }
  for (const v of [19, 27, 229, 237]) {
    ctx.fillStyle = "#535558";
    ctx.fillRect(0, v, 1024, 1.2);
  }
  const map = new THREE.CanvasTexture(image);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  material.color.set(0xb9bbbd);
  material.map = material.bumpMap = map;
  material.bumpScale = offRoad ? 0.0022 : 0.0013;
  return material;
}

function tireAndRim(b, key, x, y, t, tread, family) {
  const h = t.r - t.rim;
  const half = [
    [0.72, 0],
    [0.85, 0.11],
    [0.985, 0.34],
    [1, 0.52],
    [0.87, 0.74],
    [0.59, 0.92],
    [0.29, 0.985],
    [0, 1],
  ];
  const profile = half.map(
    ([width, height]) => new THREE.Vector2(t.rim + h * height, -width * t.w),
  );
  for (let i = half.length - 2; i >= 0; i--)
    profile.push(new THREE.Vector2(t.rim + h * half[i][1], t.w * half[i][0]));
  const trail = family === "trail" || family === "adventure";
  const steps = trail ? 156 : 88;
  const curve = new THREE.SplineCurve(profile);
  const series = curve.getPoints(22);
  const geometry = new THREE.LatheGeometry(series, steps);
  if (trail) {
    // Shallow relief continues around the silhouette of the trail tyre.
    const points = geometry.attributes.position;
    const cycles = family === "trail" ? 26 : 30;
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j < series.length; j++) {
        const v = j / (series.length - 1),
          edge = Math.abs(v - 0.5);
        const phase = (i / steps) * cycles + edge * 0.9 + (v < 0.5 ? 0.48 : 0);
        const valley = Math.max(0, Math.cos(phase * TAU) - 0.25);
        const depth =
          h *
          (family === "trail" ? 0.067 : 0.035) *
          valley *
          clamp((0.36 - edge) * 9, 0, 1);
        const k = i * series.length + j,
          scale = 1 - depth / series[j].x;
        points.setXYZ(
          k,
          points.getX(k) * scale,
          points.getY(k),
          points.getZ(k) * scale,
        );
      }
    }
    geometry.computeVertexNormals();
  }
  geometry.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, tread);
  mesh.position.set(x, y, 0);
  mesh.name = "Neumático";
  b.root.add(mesh);
  // One revolved channel supplies the painted outer bead, lip and recessed rim bed.
  const r = t.rim,
    w = t.w * 0.73,
    lip = Math.min(0.018, r * 0.044);
  const sides = [
    [-w, r - lip],
    [-w, r + 0.003],
    [-w + 0.004, r + 0.006],
    [-w + 0.009, r + 0.003],
    [-w * 0.69, r - lip * 0.61],
    [0, r - lip],
    [w * 0.69, r - lip * 0.61],
    [w - 0.009, r + 0.003],
    [w - 0.004, r + 0.006],
    [w, r + 0.003],
    [w, r - lip],
    [w - 0.008, r - lip * 1.36],
    [0, r - lip * 1.58],
    [-w + 0.008, r - lip * 1.36],
    [-w, r - lip],
  ];
  const verts = [],
    faces = [],
    slices = 80;
  for (let i = 0; i < slices; i++) {
    const angle = (i / slices) * TAU;
    for (let j = 0; j < sides.length; j++) {
      const [z, radius] = sides[j];
      verts.push(x + radius * Math.cos(angle), y + radius * Math.sin(angle), z);
      if (j === sides.length - 1) continue;
      const a = i * sides.length + j,
        c = ((i + 1) % slices) * sides.length + j;
      faces.push(a, c, c + 1, a, c + 1, a + 1);
    }
  }
  b.surface(key, verts, faces);
  const a = 0.64,
    radial = (radius, z) => [
      x + radius * Math.cos(a),
      y + radius * Math.sin(a),
      z,
    ];
  b.rod("rubber", radial(r - lip, 0), radial(r - 0.045, 0), 0.005, 0.0045, 8);
  b.rod("steel", radial(r - 0.043, 0), radial(r - 0.052, 0), 0.005, 0.005, 8);
}

function wheelBrake(b, p, front, x, y, t) {
  const spec = String(
    p.specs[front ? "Freno delantero" : "Freno trasero"] ||
      p.specs.Frenos ||
      "",
  );
  const diameter = Number(
    spec.match(/(\d{2,3}(?:[.,]\d+)?)\s*mm/i)?.[1]?.replace(",", "."),
  );
  // The shared reconstruction uses two scene units per metre.
  if (/tambor/i.test(spec)) {
    const radius = diameter
      ? diameter * 0.001
      : clamp(t.rim * 0.3, 0.095, 0.142);
    b.cyl("steel", x, y, 0, radius, t.w * 1.4);
    b.cyl("caliper", x, y, t.w * 0.72, radius * 0.87, 0.013);
    b.cyl("steel", x, y, t.w * 0.77, radius * 0.52, 0.012);
    const a = [x - radius * 0.46, y + radius * 0.22, t.w * 0.81],
      c = [x - radius * 1.1, y + radius * 0.63, t.w * 0.81];
    b.rod("steel", a, c, 0.009, 0.006, 8);
    b.cyl("silver", a[0], a[1], a[2] + 0.008, 0.009, 0.007, 6);
    return;
  }
  const estimate = front
    ? Math.min(t.rim * 0.71, p.cc > 490 ? 0.3 : 0.242)
    : Math.min(t.rim * 0.55, 0.22);
  const radius = diameter ? diameter * 0.001 : estimate;
  const paired =
    front &&
    (/doble|dos\s+discos/i.test(spec) ||
      (!spec && ((p.sport && p.cc > 490) || (p.cc > 800 && !p.dirt))));
  for (const sign of paired ? [-1, 1] : [1]) {
    const z = sign * (t.w * 0.82 + 0.006);
    b.rotor(x, y, z, radius, true);
    const angle = front ? 2.83 : 2.12,
      baseX = x + Math.cos(angle) * radius * 0.91,
      baseY = y + Math.sin(angle) * radius * 0.91;
    const scale = clamp(radius, 0.16, 0.32),
      depth = scale * 0.19;
    const local = (dx, dy) => {
      const ca = Math.cos(angle - Math.PI),
        sa = Math.sin(angle - Math.PI);
      return [
        baseX + scale * (dx * ca - dy * sa),
        baseY + scale * (dx * sa + dy * ca),
      ];
    };
    const contour = [
      [-0.12, -0.22],
      [0.05, -0.24],
      [0.13, -0.18],
      [0.14, -0.08],
      [0.1, -0.025],
      [0.135, 0.075],
      [0.1, 0.19],
      [-0.015, 0.24],
      [-0.12, 0.22],
      [-0.155, 0.09],
      [-0.14, -0.11],
    ];
    b.panel(
      "caliper",
      1,
      contour.map(([dx, dy]) => local(dx, dy)),
      z - depth * 0.5,
      { thickness: depth, bevel: scale * 0.012, round: 0.14 },
    );
    for (const dy of front ? [-0.105, 0.102] : [0]) {
      const [px, py] = local(-0.008, dy);
      b.cyl(
        "caliper",
        px,
        py,
        z + sign * depth * 0.57,
        scale * 0.071,
        scale * 0.035,
        16,
      );
      b.cyl(
        "steel",
        px,
        py,
        z + sign * depth * 0.695,
        scale * 0.048,
        scale * 0.02,
        10,
      );
    }
    const [px, py] = local(-0.092, 0.15);
    b.cyl(
      "silver",
      px,
      py,
      z + sign * depth * 0.59,
      scale * 0.02,
      scale * 0.026,
      6,
    );
  }
}

function wheels(b, p) {
  b.mat("brake-track", 0xb8bec2, 0.66, 0.37);
  const family = treadPattern(p),
    tread = treadMaterial(b, family);
  const ft = tyre(p.specs["Llanta delantera"], true, p),
    rt = tyre(p.specs["Llanta trasera"], false, p);
  for (const [front, x, t] of [
    [true, p.frontX, ft],
    [false, p.rearX, rt],
  ]) {
    const y = t.r,
      r = t.rim,
      w = t.w,
      k = front ? "front-rim" : "rear-rim";
    tireAndRim(b, k, x, y, t, tread, family);
    b.cyl(k, x, y, 0, 0.078, w * 1.18);
    b.cyl("silver", x, y, 0, 0.031, w * 2.15, 12);
    const wire =
      p.wireWheels ||
      p.dirt ||
      (p.adv && /TWIN|KLR|V-STROM.*DE/.test(p.name)) ||
      /NKD/.test(p.name);
    const count =
      p.spokes ??
      (wire
        ? 32
        : p.gen === 1
          ? 3
          : p.gen === 2
            ? 5
            : p.gen === 3
              ? 5
              : p.brand === "Ducati"
                ? 3
                : p.brand === "KTM"
                  ? 5
                  : p.cc < 250
                    ? 5
                    : 6);
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count,
        at = (rr, phi, z) => [
          x + rr * Math.cos(phi),
          y + rr * Math.sin(phi),
          z,
        ];
      if (wire) {
        const sign = i % 2 ? 1 : -1;
        b.rod(
          p.wireWheels ? "silver" : k,
          at(0.07, a + sign * 0.58, sign * w * 0.45),
          at(r - 0.014, a, sign * w * 0.1),
          0.0065,
          0.006,
          6,
        );
      } else
        for (const sign of [-1, 1]) {
          const bend = p.gen === 1 ? 0.08 : 0.2;
          b.rod(
            k,
            at(0.061, a, sign * w * 0.16),
            at(r * 0.61, a + bend, sign * w * 0.2),
            p.gen === 1 ? 0.041 : 0.027,
            0.021,
            8,
          );
          b.rod(
            k,
            at(r * 0.59, a + bend, sign * w * 0.2),
            at(r - 0.006, a + bend + sign * 0.11, sign * w * 0.49),
            0.023,
            p.gen === 1 ? 0.03 : 0.016,
            8,
          );
        }
    }
    wheelBrake(b, p, front, x, y, t);
  }
  return { ft, rt };
}
function underpinnings(b, p, { ft, rt }) {
  const x = p.frontX,
    rx = p.rearX,
    deck = p.seat,
    step = p.step,
    neck = step ? 0.84 : p.dirt ? 0.79 : 0.82,
    steerY = deck + (p.dirt || p.adv ? 0.28 : p.classic ? 0.14 : 0.18);
  const forkX = x - (p.forkOffset ?? 0.42),
    steerTop = steerY + 0.035,
    width = clamp(ft.w + 0.056, 0.15, 0.205);
  for (const sign of [-1, 1]) {
    const z = sign * width,
      lower = [x, ft.r, z],
      upper = [forkX, steerTop, z],
      mid = vec(lower).lerp(vec(upper), 0.49).toArray();
    const inverted =
      /invertid/i.test(p.specs["Suspensión delantera"] || "") ||
      p.gen >= 3 ||
      p.brand === "Ducati" ||
      p.brand === "KTM";
    b.rod(inverted ? "chrome" : "silver", lower, mid, inverted ? 0.036 : 0.049);
    b.rod(
      p.forkUpper ?? (inverted ? "gold" : "chrome"),
      mid,
      upper,
      inverted ? 0.052 : 0.035,
    );
    b.cyl("steel", x, ft.r, z, 0.053, 0.043, 10);
    b.tube(
      "black",
      [
        [x - 0.15, ft.r + 0.12, z],
        [x - 0.13, ft.r + 0.65, z],
        [forkX, steerY, z],
        [neck, steerY + 0.14, sign * 0.27],
      ],
      0.008,
      18,
    );
    const start = [-0.38, 0.76, sign * (rt.w + 0.052)],
      end = [rx, rt.r, sign * (rt.w + 0.043)];
    b.rod("chassis", start, end, 0.067, 0.039, 8);
    if (!step && !p.classic) {
      b.rod(
        "chassis",
        [-0.4, 0.76, start[2]],
        [-0.73, 0.89, start[2]],
        0.038,
        0.036,
        8,
      );
      b.rod("chassis", [-0.73, 0.89, start[2]], end, 0.035, 0.025, 8);
    }
    if (!step) {
      if (p.brand === "KTM") {
        b.rod(
          "chassis",
          [neck, steerY - 0.13, sign * 0.12],
          [0.17, 1.23, sign * 0.28],
          0.037,
        );
        b.rod(
          "chassis",
          [0.17, 1.23, sign * 0.28],
          [-0.38, 0.76, sign * 0.2],
          0.037,
        );
        b.rod(
          "chassis",
          [0.17, 1.23, sign * 0.28],
          [-0.31, 1.52, sign * 0.24],
          0.037,
        );
        b.rod(
          "chassis",
          [-0.31, 1.52, sign * 0.24],
          [-0.38, 0.76, sign * 0.2],
          0.037,
        );
      } else if (p.sport || p.f === "tour" || (p.f === "naked" && p.cc > 550)) {
        b.tube(
          "chassis",
          [
            [neck, steerY - 0.13, sign * 0.11],
            [0.49, 1.46, sign * 0.25],
            [0.05, 1.24, sign * 0.3],
            [-0.38, 0.76, sign * 0.245],
          ],
          0.065,
        );
      } else {
        b.rod(
          "chassis",
          [neck, steerY - 0.12, sign * 0.08],
          [-0.4, 1.35, sign * 0.22],
          0.037,
        );
        b.rod(
          "chassis",
          [neck, steerY - 0.12, sign * 0.08],
          [0.4, 0.64, sign * 0.21],
          0.033,
        );
        b.rod(
          "chassis",
          [0.4, 0.64, sign * 0.21],
          [-0.38, 0.7, sign * 0.2],
          0.032,
        );
      }
      b.rod(
        "steel",
        [-0.4, 0.8, sign * 0.225],
        [-1.36, deck + 0.045, sign * 0.132],
        0.022,
      );
      b.rod(
        "steel",
        [-0.39, deck - 0.21, sign * 0.23],
        [-1.36, deck + 0.045, sign * 0.132],
        0.022,
      );
      const pegX = p.classic ? 0.01 : p.dirt ? -0.06 : -0.43;
      b.rod(
        "silver",
        [-0.32, 0.85, sign * 0.23],
        [pegX, 0.72, sign * 0.35],
        0.022,
      );
      b.rod(
        "black",
        [pegX, 0.72, sign * 0.32],
        [pegX, 0.72, sign * 0.42],
        0.022,
      );
    }
    if (p.classic || step) {
      const ax = rx + 0.16,
        up = rx + 0.49;
      b.rod(
        "chrome",
        [ax, rt.r + 0.03, sign * 0.17],
        [up, deck - 0.04, sign * 0.17],
        0.03,
      );
      const line = [];
      for (let i = 0; i <= 72; i++) {
        const t = i / 72,
          a = t * TAU * 8;
        line.push([
          ax + (up - ax) * t + Math.cos(a) * 0.043,
          rt.r + 0.03 + (deck - 0.04 - rt.r - 0.03) * t,
          sign * 0.17 + Math.sin(a) * 0.043,
        ]);
      }
      b.tube("steel", line, 0.01, 74);
    }
  }
  b.box(
    "chassis",
    [forkX + 0.052, steerTop - 0.12, 0],
    [0.09, 0.055, width * 2.1],
    -0.32,
  );
  b.box("chassis", [forkX, steerTop, 0], [0.1, 0.059, width * 2.1], -0.32);
  if (!step && !p.classic) {
    const spring = [];
    b.rod("silver", [-0.76, 0.82, 0], [-0.49, 1.32, 0], 0.048);
    for (let j = 0; j <= 80; j++) {
      const t = j / 80,
        a = t * TAU * 8;
      spring.push([
        -0.76 + 0.27 * t - 0.05 * Math.cos(a),
        0.82 + 0.5 * t + 0.026 * Math.cos(a),
        0.065 * Math.sin(a),
      ]);
    }
    b.tube("shock", spring, 0.012, 88);
  }
  // Chain runs lie on the opposite side from the silencer. CVT and shaft-drive bikes get enclosed cases.
  if ((step && p.f !== "underbone") || p.brand === "BMW") {
    const casing = b.ball(
      "engine",
      [(rx - 0.19) / 2, rt.r, -rt.w * 0.89],
      [(-rx + 0.19) / 2, 0.143, 0.095],
    );
    casing.rotation.z = -0.07;
  } else {
    const belt = p.finalDrive === "belt";
    const z = -(rt.w + 0.067),
      ax = -0.25;
    b.cyl(belt ? "dark" : "steel", rx, rt.r, z, 0.175, belt ? 0.058 : 0.022);
    if (belt) b.torus("rubber", rx, rt.r, z, 0.175, 0.02);
    for (const sign of [-1, 1])
      b.rod(
        belt ? "rubber" : "chain",
        [rx, rt.r + sign * 0.174, z],
        [ax, 0.77 + sign * 0.056, z],
        belt ? 0.021 : 0.012,
        belt ? 0.021 : 0.011,
        belt ? 12 : 6,
      );
  }
  return { forkX, steerTop, neck };
}
function stepThroughDrive(b, p) {
  const underbone = p.f === "underbone";
  if (underbone) {
    b.ball("engine", [-0.1, 0.68, 0], [0.29, 0.19, 0.21]);
    b.rod("engine", [0.03, 0.69, 0], [0.34, 0.75, 0], 0.14, 0.12, 16);
    for (let i = 0; i < 8; i++)
      b.rod(
        "steel",
        [0.08 + i * 0.026, 0.7 + i * 0.005, 0],
        [0.09 + i * 0.026, 0.702 + i * 0.005, 0],
        0.145,
        0.145,
        12,
      );
    b.rod(
      "dark",
      [-0.19, 0.69, -0.15],
      [p.rearX, 0.55, -0.15],
      0.049,
      0.069,
      12,
    );
    return;
  }
  // Belt case, clutch bell and air cleaner form the visible left side of a CVT power unit.
  const axle = p.rearX,
    rear = 0.51,
    casingZ = -0.15;
  const nose = Math.min(-0.34, axle + 0.83);
  b.ball("engine", [nose, 0.64, -0.02], [0.31, 0.17, 0.18]);
  b.tube(
    "dark",
    [
      [axle, rear, casingZ],
      [(axle + nose) * 0.5, 0.57, casingZ],
      [nose, 0.65, casingZ],
    ],
    0.12,
    18,
  );
  for (const [x, y, r] of [
    [axle + 0.07, rear, 0.139],
    [nose, 0.64, 0.15],
  ]) {
    b.cyl("engine", x, y, -0.21, r, 0.08, 32);
    b.cyl("dark", x, y, -0.26, r * 0.84, 0.023, 32);
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5;
      b.cyl(
        "steel",
        x + Math.cos(a) * r * 0.9,
        y + Math.sin(a) * r * 0.9,
        -0.258,
        0.011,
        0.009,
        6,
      );
    }
  }
  for (let i = 0; i < 5; i++)
    b.rod(
      "dark",
      [nose - 0.06, 0.58 + i * 0.02, -0.245],
      [axle + 0.16, 0.52 + i * 0.014, -0.244],
      0.006,
      0.007,
      7,
    );
  b.ball("black", [(axle + nose) * 0.5, 0.82, -0.18], [0.28, 0.095, 0.094]);
  b.tube(
    "rubber",
    [
      [nose, 0.79, -0.12],
      [nose + 0.05, 0.92, -0.09],
      [nose + 0.04, 0.99, 0],
    ],
    0.038,
    12,
  );
}
function powertrain(b, p) {
  if (p.step) {
    stepThroughDrive(b, p);
    if (p.suzukiId || p.intlOwnExhaust) return;
    b.rod(
      "muffler",
      [-0.82, 0.5, 0.19],
      [p.rearX + 0.08, 0.65, 0.26],
      0.083,
      0.095,
      16,
    );
    b.rod(
      "black",
      [p.rearX + 0.08, 0.65, 0.26],
      [p.rearX + 0.035, 0.666, 0.266],
      0.088,
      0.076,
    );
    return;
  }
  const size = p.cc <= 170 ? 0.74 : p.cc <= 400 ? 0.84 : p.cc > 1100 ? 1.07 : 1,
    w = 0.31 * size,
    n = p.cylinders;
  b.shell("engine", [
    [-0.37, 0.85, 0.08, w * 0.78],
    [-0.27, 0.86, 0.19, w],
    [0.13, 0.89, 0.2, w],
    [0.3, 0.94, 0.11, w * 0.9],
  ]);
  for (const s of [-1, 1]) {
    const rr = (s === 1 ? 0.183 : 0.148) * size;
    b.cyl("engine", -0.106, 0.87, s * w, rr, 0.052);
    b.cyl("steel", -0.106, 0.87, s * (w + 0.031), rr * 0.76, 0.018);
    for (let j = 0; j < 7; j++) {
      const a = (TAU * j) / 7;
      b.cyl(
        "silver",
        -0.106 + rr * 0.91 * Math.cos(a),
        0.87 + rr * 0.91 * Math.sin(a),
        s * (w + 0.034),
        0.011,
        0.013,
        6,
      );
    }
  }
  const motor = [p.specs.Motor, p.specs.Refrigeración]
    .filter(Boolean)
    .join(" ");
  const airCooled =
    !/líquid|agua/i.test(motor) &&
    (/aire|air.cooled/i.test(motor) || ((p.classic || p.dirt) && p.cc <= 170));
  const oilCooled = /aceite/i.test(motor);
  const boxer = p.brand === "BMW";
  const vee =
    !boxer &&
    (p.vee ||
      /en v|v4/i.test(motor) ||
      /V-STROM 1050|SV-7|PANIGALE/i.test(p.name));
  if (boxer) {
    for (const side of [-1, 1]) {
      b.rod(
        "engine",
        [0.02, 0.98, side * 0.18],
        [0.05, 1.01, side * 0.51],
        0.145,
        0.136,
        18,
      );
      for (let i = 0; i < 7; i++)
        b.cyl(
          "steel",
          0.05,
          1.01,
          side * (0.32 + i * 0.024),
          0.143 - i * 0.001,
          0.01,
          18,
        );
      b.ball("silver", [0.05, 1.01, side * 0.53], [0.166, 0.137, 0.079]);
      b.tube(
        "dark",
        [
          [-0.048, 1.044, side * 0.581],
          [0.044, 1.025, side * 0.605],
          [0.159, 1.04, side * 0.571],
        ],
        0.014,
        15,
      );
    }
  } else {
    const bankCount = vee ? 2 : 1;
    const halfWidth = w * (n === 1 ? 0.68 : 0.97);
    for (let bank = 0; bank < bankCount; bank++) {
      const lean = bank === 0 ? 0.16 : -0.31,
        x = bank === 0 ? 0.066 : -0.16;
      const headX = x + lean * 0.36;
      b.rod(
        "engine",
        [x, 0.97, 0],
        [headX, 1.275, 0],
        halfWidth * 0.84,
        halfWidth * 0.75,
        18,
      );
      b.shell(
        "engine",
        [
          [headX - 0.115, 1.275, 0.046, halfWidth * 0.66],
          [headX - 0.087, 1.282, 0.06, halfWidth],
          [headX + 0.077, 1.277, 0.059, halfWidth],
          [headX + 0.12, 1.268, 0.046, halfWidth * 0.73],
        ],
        0.48,
      );
      b.shell(
        "dark",
        [
          [headX - 0.13, 1.343, 0.021, halfWidth * 0.54],
          [headX - 0.087, 1.344, 0.043, halfWidth],
          [headX + 0.075, 1.34, 0.046, halfWidth],
          [headX + 0.124, 1.328, 0.025, halfWidth * 0.75],
        ],
        0.61,
      );
      const fins = airCooled || oilCooled ? 8 : 3;
      for (let i = 0; i < fins; i++) {
        const t = (i + 0.6) / fins,
          cx = x + lean * 0.27 * t,
          y = 1.001 + 0.249 * t;
        b.shell(
          airCooled ? "steel" : "engine",
          [
            [cx - 0.112, y, 0.01, halfWidth * 0.67],
            [cx - 0.075, y + 0.004, 0.012, halfWidth],
            [cx + 0.084, y, 0.012, halfWidth],
            [cx + 0.115, y - 0.008, 0.008, halfWidth * 0.71],
          ],
          0.64,
        );
      }
      for (const side of [-1, 1]) {
        b.cyl("steel", headX - 0.06, 1.31, side * halfWidth, 0.017, 0.008, 6);
        b.cyl("steel", headX + 0.06, 1.312, side * halfWidth, 0.017, 0.008, 6);
        b.tube(
          "rubber",
          [
            [headX - 0.016, 1.37, side * halfWidth * 0.58],
            [x - 0.073, 1.42, side * halfWidth * 0.59],
            [x - 0.147, 1.432, side * halfWidth * 0.51],
          ],
          0.009,
          10,
        );
      }
    }
  }
  const headerCount = vee ? Math.max(1, Math.floor(n / 2)) : boxer ? 2 : n;
  for (let i = 0; i < headerCount; i++) {
    const z = (i - (headerCount - 1) * 0.5) * ((1.55 * w) / headerCount);
    const outlet = boxer
      ? [0.18, 1.01, i === 0 ? -0.44 : 0.44]
      : [0.245, 1.245, z];
    b.tube(
      "headers",
      [
        outlet,
        [boxer ? 0.32 : 0.4, 1.18, outlet[2]],
        [0.49, 0.92, outlet[2] * 0.92],
        [0.51, 0.67, outlet[2] * 0.85],
        [0.4, 0.5, z],
        [0.1, 0.46, z * 0.5],
      ],
      n > 2 ? 0.031 : 0.038,
      22,
    );
    b.rod(
      "steel",
      outlet,
      [outlet[0] + 0.038, outlet[1] - 0.015, outlet[2]],
      0.052,
      0.048,
      14,
    );
    if (vee)
      b.tube(
        "headers",
        [
          [-0.22, 1.21, z],
          [-0.31, 1.16, z + 0.06],
          [-0.38, 0.99, z + 0.13],
          [-0.35, 0.67, z + 0.16],
          [-0.2, 0.51, z + 0.1],
          [0.1, 0.46, z * 0.5],
        ],
        0.034,
        18,
      );
  }
  if (!airCooled && (p.cc > 170 || /líquid|agua/i.test(motor))) {
    const h = oilCooled ? 0.16 : 0.33,
      y = 1.24;
    b.box("dark", [0.56, y, 0], [0.068, h, w * 1.9], 0.18);
    const count = oilCooled ? 12 : 21;
    for (let i = 0; i < count; i++) {
      const dy = h * (i / (count - 1) - 0.5);
      b.box(
        "steel",
        [0.598 - 0.18 * dy, y + dy, 0],
        [0.012, 0.0045, w * 1.75],
        0.18,
      );
    }
    for (const side of [-1, 1]) {
      b.rod(
        "dark",
        [0.62, y - h / 2, side * w * 0.93],
        [0.56, y + h / 2, side * w * 0.93],
        0.018,
        0.018,
        12,
      );
      b.tube(
        "rubber",
        [
          [0.57, y + 0.08, side * w * 0.89],
          [0.49, y + 0.14, side * w * 1.05],
          [0.33, y + 0.08, side * w * 1.03],
          [0.25, 1.18, side * w * 0.82],
        ],
        0.023,
        15,
      );
    }
  }
  if (p.suzukiId || p.intlOwnExhaust) return;
  const oldR6 = p.gen === 1 || p.gen === 2,
    high = p.dirt || p.adv,
    traditional = p.classic || oldR6 || p.f === "hyper";
  const outlet = high
    ? [-1.32, p.seat - 0.14, 0.31]
    : traditional
      ? [-1.35, p.classic ? 0.78 : 0.98, 0.35]
      : [-0.88, 0.75, 0.34];
  const inlet = high
    ? [-0.55, p.seat - 0.38, 0.29]
    : traditional
      ? [-0.47, 0.53, 0.28]
      : [-0.42, 0.49, 0.28];
  b.tube(
    "headers",
    [[0.12, 0.46, 0], [-0.16, 0.41, 0.09], [-0.39, 0.46, 0.23], inlet],
    0.06,
    18,
  );
  b.rod(
    "muffler",
    inlet,
    outlet,
    high ? 0.087 : 0.097,
    high ? 0.106 : 0.117,
    16,
  );
  const ep = vec(outlet),
    direction = ep.clone().sub(vec(inlet)).normalize();
  b.rod(
    "dark",
    outlet,
    ep.clone().addScaledVector(direction, 0.036).toArray(),
    high ? 0.097 : 0.11,
    high ? 0.09 : 0.101,
    16,
  );
  b.rod(
    "black",
    ep.clone().addScaledVector(direction, 0.035).toArray(),
    ep.clone().addScaledVector(direction, 0.043).toArray(),
    0.059,
    0.057,
    16,
  );
}
function seatAndTank(b, p) {
  const h = p.seat,
    flat = p.classic || p.dirt,
    out = p.adv || p.f === "tour",
    retro = p.f === "retro",
    heavy = p.f === "hyper";
  const w = p.dirt
    ? 0.188
    : p.classic
      ? 0.209
      : out
        ? 0.322
        : heavy
          ? 0.365
          : p.cc < 285
            ? 0.244
            : 0.306;
  const forward = p.classic ? 0.63 : 0.57,
    rounded = p.classic || retro || heavy;
  const tank =
    flat && p.dirt
      ? [
          [-0.4, h - 0.1, 0.025, 0.115],
          [-0.12, h - 0.048, 0.074, w],
          [0.23, h + 0.045, 0.105, w * 1.09],
          [0.45, h + 0.07, 0.081, w * 0.91],
          [0.56, h + 0.018, 0.02, w * 0.55],
        ]
      : [
          [p.classic ? -0.53 : -0.44, h - 0.025, 0.024, w * 0.48],
          [-0.32, h + 0.08, 0.079, w * 0.74],
          [-0.12, h + 0.148, 0.138, w],
          [0.105, h + 0.19, 0.161, w * 1.06],
          [0.33, h + 0.186, 0.153, w],
          [0.49, h + 0.149, 0.101, w * 0.8],
          [forward, h + 0.063, 0.028, w * 0.42],
        ];
  b.shell(
    "tank",
    tank.map(([x, y, z, w]) => [
      x + (p.gen === 1 ? -0.032 : p.gen === 4 ? 0.045 : 0),
      y + (p.gen === 3 ? 0.025 : 0),
      z * (p.gen === 1 ? 1.11 : p.gen === 4 ? 0.92 : 1),
      w * (p.gen === 1 ? 1.07 : 1),
    ]),
    rounded || p.gen === 1 ? 0.9 : 0.62,
  );
  const capY = h + (p.dirt ? 0.157 : 0.355);
  b.rod("silver", [0.17, capY, 0], [0.17, capY + 0.014, 0], 0.06, 0.06, 20);
  b.rod(
    "dark",
    [0.17, capY + 0.014, 0],
    [0.17, capY + 0.018, 0],
    0.042,
    0.042,
    18,
  );
  if (flat) {
    const y = h - (p.dirt ? 0.013 : 0);
    b.shell(
      "seat",
      [
        [-1.53, y + 0.012, 0.019, 0.078],
        [-1.37, y + 0.025, 0.047, 0.15],
        [-0.93, y + 0.014, 0.048, 0.179],
        [-0.53, y + 0.002, 0.044, 0.166],
        [-0.28, y + 0.014, 0.027, 0.108],
        [p.dirt ? 0.04 : -0.2, y + 0.063, 0.013, 0.071],
      ],
      0.56,
    );
    b.shell(
      "tail",
      [
        [-1.64, y - 0.022, 0.025, 0.079],
        [-1.4, y - 0.037, 0.047, 0.14],
        [-1.06, y - 0.039, 0.041, 0.153],
        [-0.78, y - 0.04, 0.029, 0.144],
      ],
      0.63,
    );
  } else {
    const ups = out
      ? 0.115
      : p.gen === 1
        ? 0.125
        : p.gen === 2
          ? 0.16
          : heavy
            ? 0.16
            : 0.22;
    const tailEnd = heavy
      ? -1.7
      : p.gen === 1
        ? -1.65
        : p.cc < 250
          ? -1.48
          : -1.57;
    b.shell(
      "tail",
      [
        [tailEnd, h + ups + 0.014, 0.011, 0.044],
        [tailEnd + 0.16, h + ups + 0.018, 0.042, 0.132],
        [-1.12, h + ups - 0.025, 0.067, 0.179],
        [-0.91, h + 0.056, 0.064, 0.191],
        [-0.58, h - 0.039, 0.065, 0.188],
        [-0.33, h - 0.037, 0.029, 0.146],
      ],
      p.gen === 1 || heavy ? 0.91 : 0.58,
    );
    b.shell(
      "seat",
      [
        [-1.13, h + ups + 0.032, 0.016, 0.115],
        [-1.02, h + ups + 0.008, 0.034, 0.157],
        [-0.84, h + 0.073, 0.05, 0.174],
        [-0.63, h + 0.015, 0.042, 0.185],
        [-0.46, h + 0.02, 0.036, 0.159],
        [-0.31, h + 0.061, 0.018, 0.106],
      ],
      0.67,
    );
    b.shell(
      "seat",
      [
        [tailEnd + 0.091, h + ups + 0.064, 0.011, 0.068],
        [tailEnd + 0.217, h + ups + 0.073, 0.023, 0.12],
        [-1.14, h + ups + 0.055, 0.027, 0.145],
        [-1.05, h + ups + 0.035, 0.013, 0.123],
      ],
      0.68,
    );
    if (heavy)
      b.shell(
        "tail",
        [
          [tailEnd + 0.079, h + ups + 0.052, 0.011, 0.083],
          [-1.4, h + ups + 0.069, 0.08, 0.147],
          [-1.2, h + ups + 0.063, 0.092, 0.169],
          [-1.05, h + ups + 0.045, 0.025, 0.13],
        ],
        0.93,
      );
  }
  if (!flat) {
    for (const sign of [-1, 1]) {
      const top = h + (out ? 0.095 : p.gen === 1 ? 0.115 : 0.18),
        sideWidth = (x, y) => 0.112 + 0.081 * Math.cos((x + 1.0) * 2.1);
      const ledge =
        p.gen === 4 || p.brand === "Ducati"
          ? [
              [-1.54, top + 0.02],
              [-1.18, top + 0.025],
              [-0.84, h + 0.028],
              [-0.55, h - 0.038],
              [-0.79, h - 0.13],
              [-1.15, h + 0.005],
              [-1.36, top - 0.11],
            ]
          : [
              [-1.51, top + 0.012],
              [-1.17, top + 0.005],
              [-0.89, h + 0.029],
              [-0.56, h - 0.021],
              [-0.49, h - 0.083],
              [-0.87, h - 0.154],
              [-1.21, top - 0.1],
            ];
      b.panel("tail", sign, ledge, sideWidth, {
        round: 0.13,
        bevel: 0.011,
        thickness: 0.018,
      });
    }
  }
  const back = flat ? -1.56 : heavy ? -1.63 : -1.49,
    backY = flat ? h - 0.035 : h + (out ? 0.1 : 0.17);
  b.box(
    "tail-light",
    [back, backY, 0],
    [0.052, 0.029, 0.199],
    flat ? 0.06 : 0.21,
  );
  if (out || p.classic) {
    for (const s of [-1, 1])
      b.tube(
        "silver",
        [
          [-1.52, backY + 0.075, s * 0.156],
          [-1.37, backY + 0.101, s * 0.183],
          [-1.19, backY + 0.063, s * 0.191],
        ],
        0.014,
      );
  }
}
function frontFender(b, p, t) {
  const high = p.dirt && p.f !== "motard",
    sports = p.sport,
    inner = t.r + 0.024,
    width = t.w + 0.027;
  const start = high ? 0.65 : sports ? 0.43 : 0.55,
    stop = high ? 2.49 : sports ? 2.67 : 2.59,
    pts = [],
    idx = [];
  for (let i = 0; i <= 26; i++) {
    const a = start + ((stop - start) * i) / 26;
    for (let j = 0; j < 9; j++) {
      const z = (j - 4) / 4,
        r = inner + 0.04 * Math.sqrt(Math.max(0, 1 - z * z));
      pts.push(
        p.frontX + r * Math.cos(a),
        t.r + (high ? 0.305 : 0) + r * Math.sin(a) * (high ? 0.7 : 1),
        width * z,
      );
    }
  }
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 8; j++) {
      const v = i * 9 + j;
      idx.push(v, v + 1, v + 9, v + 1, v + 10, v + 9);
    }
  b.surface("fender", pts, idx);
  if (!high) {
    for (const sign of [-1, 1]) {
      const x = p.frontX,
        y = t.r + t.r * 0.71;
      b.panel(
        "fender",
        sign,
        [
          [x + 0.016, y + 0.05],
          [x + 0.106, y + 0.058],
          [x + 0.056, t.r + 0.118],
          [x + 0.002, t.r + 0.11],
          [x - 0.083, y - 0.05],
        ],
        width - 0.016,
        { bevel: 0.007, thickness: 0.01 },
      );
    }
  }
}
function screen(b, baseX, baseY, height, width, rake = 0.28) {
  const pts = [],
    idx = [];
  for (let i = 0; i <= 6; i++) {
    const v = i / 6;
    for (let j = 0; j <= 12; j++) {
      const t = (j - 6) / 6;
      const w = width * (1 - v * 0.37);
      pts.push(
        baseX - rake * v - 0.12 * t * t,
        baseY +
          height * v -
          (0.035 + 0.045 * v) * t * t +
          0.026 * v * (1 - t * t),
        t * w,
      );
    }
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 12; j++) {
      const a = i * 13 + j;
      idx.push(a, a + 13, a + 1, a + 1, a + 13, a + 14);
    }
  b.surface("glass", pts, idx);
  for (const s of [-1, 1])
    b.tube(
      "black",
      [
        [baseX - 0.139, baseY - 0.04, s * width],
        [
          baseX - rake * 0.48 - 0.146,
          baseY + height * 0.48 - 0.053,
          s * width * 0.86,
        ],
        [baseX - rake - 0.12, baseY + height - 0.077, s * width * 0.63],
      ],
      0.006,
      9,
    );
}
function instruments(b, p, steer, style = "regular") {
  const h = p.seat,
    wide =
      p.adv ||
      p.dirt ||
      p.classic ||
      p.f === "naked" ||
      p.f === "retro" ||
      p.f === "tour";
  const rise = p.classic ? 0.19 : wide ? 0.14 : p.step ? 0.14 : 0.017,
    barY = steer.steerTop + rise,
    barX = steer.forkX - (p.classic ? 0.12 : 0.07);
  b.tube(
    "steel",
    [
      [barX - 0.06, barY, -0.41],
      [barX + 0.012, barY, -0.28],
      [barX + 0.045, barY - 0.079, -0.1],
      [barX + 0.045, barY - 0.079, 0.1],
      [barX + 0.012, barY, 0.28],
      [barX - 0.06, barY, 0.41],
    ],
    0.018,
  );
  for (const s of [-1, 1]) {
    b.rod(
      "black",
      [barX - 0.025, barY, s * 0.31],
      [barX - 0.085, barY, s * (wide ? 0.51 : 0.447)],
      0.026,
    );
    b.rod(
      "silver",
      [barX - 0.086, barY, s * (wide ? 0.51 : 0.447)],
      [barX - 0.091, barY, s * (wide ? 0.526 : 0.463)],
      0.024,
    );
    b.tube(
      "silver",
      [
        [barX + 0.04, barY + 0.004, s * 0.295],
        [barX + 0.071, barY - 0.004, s * 0.36],
        [barX + 0.033, barY - 0.016, s * 0.48],
      ],
      0.01,
      9,
    );
    const base = p.sport
        ? [1.0, h + 0.23, s * 0.27]
        : [barX + 0.016, barY, s * 0.331],
      top = p.sport
        ? [0.974, h + 0.415, s * 0.423]
        : [barX + 0.02, barY + 0.266, s * 0.51];
    if (!p.dirt || p.f === "motard") {
      b.rod("dark", base, top, 0.01);
      b.ball(
        "black",
        top,
        p.classic ? [0.03, 0.066, 0.066] : [0.037, 0.045, 0.077],
      );
      b.ball(
        "mirror",
        [top[0] - 0.022, top[1], top[2]],
        p.classic ? [0.013, 0.05, 0.051] : [0.014, 0.034, 0.059],
      );
    }
  }
  const xx = steer.forkX + 0.057,
    yy = steer.steerTop + 0.075;
  if (p.classic || p.f === "retro") {
    b.ball("black", [xx, yy, 0], [0.068, 0.057, 0.1]);
    b.ball("mirror", [xx - 0.041, yy + 0.023, 0], [0.037, 0.031, 0.065]);
  } else {
    b.box("black", [xx, yy, 0], [0.064, 0.117, 0.192], 0.43);
    b.box("cluster", [xx - 0.031, yy + 0.016, 0], [0.014, 0.072, 0.142], 0.43);
  }
}
function eye(b, x, y, z, scales, angle = 0) {
  const black = b.ball("black", [x, y, z], scales);
  black.rotation.x = angle;
  const lens = b.ball(
    "lamp",
    [x + scales[0] * 0.46, y + 0.003, z],
    [scales[0] * 0.74, scales[1] * 0.72, scales[2] * 0.87],
  );
  lens.rotation.x = angle;
}
function sportClothes(b, p) {
  const h = p.seat,
    gen = p.gen,
    old = gen === 1 || gen === 2,
    round = gen === 1 || p.f === "hyper",
    aero = p.brand === "Ducati",
    g4 = gen === 4;
  const noseX =
    p.f === "hyper"
      ? 1.58
      : gen === 1
        ? 1.53
        : gen === 2
          ? 1.47
          : g4
            ? 1.47
            : aero
              ? 1.52
              : 1.49;
  const tipY =
      h +
      (p.f === "hyper"
        ? 0.009
        : gen === 1
          ? 0.072
          : gen === 2
            ? 0.114
            : g4
              ? 0.065
              : 0.082),
    shoulder = p.cc < 260 ? 0.276 : round ? 0.355 : aero ? 0.36 : 0.337;
  // The central nose, separate side cowls, belly and dark intake, each occupy their own depth plane.
  b.shell(
    "nose",
    [
      [0.68, h + 0.2, 0.04, shoulder * 0.62],
      [0.839, h + 0.214, 0.086, shoulder * 0.84],
      [1.05, h + 0.201, 0.136, shoulder],
      [1.245, h + 0.14, 0.137, shoulder * 0.985],
      [noseX - 0.066, tipY + 0.046, 0.069, shoulder * 0.68],
      [noseX, tipY + 0.039, 0.021, shoulder * 0.24],
    ],
    round ? 0.9 : 0.56,
  );
  const width = (x, y) =>
    shoulder -
    0.02 +
    0.04 * Math.cos((x - 0.53) * 3.2) -
    0.061 * (y - 1.21) ** 2 -
    0.15 * Math.max(0, x - 1.04) -
    0.052 * Math.max(0, 0.75 - y);
  for (const sign of [-1, 1]) {
    const k = sign === 1 ? "right-panel" : "left-panel";
    const outline = round
      ? [
          [1.32, h + 0.122],
          [0.93, h + 0.18],
          [0.57, h + 0.14],
          [0.1, h - 0.08],
          [-0.12, 1.14],
          [-0.31, 0.88],
          [-0.19, 0.64],
          [0.52, 0.57],
          [0.72, 0.7],
          [0.77, 0.99],
          [0.9, 1.25],
          [1.12, 1.45],
        ]
      : [
          [1.33, h + 0.117],
          [1.09, h + 0.202],
          [0.81, h + 0.15],
          [0.54, h + 0.09],
          [0.24, h - 0.025],
          [-0.08, 1.26],
          [-0.24, 1.05],
          [0.014, 0.842],
          [-0.22, 0.69],
          [0.35, 0.6],
          [0.651, 0.675],
          [0.74, 0.85],
          [0.758, 1.088],
          [0.975, 1.35],
          [1.23, 1.47],
        ];
    const vent = round
      ? [
          [0.1, 1.031],
          [0.39, 1.24],
          [0.65, 1.285],
          [0.53, 1.025],
          [0.35, 0.878],
          [0.13, 0.86],
        ]
      : [
          [0.07, 1.153],
          [0.345, 1.308],
          [0.62, 1.36],
          [0.523, 1.14],
          [0.268, 0.936],
          [0.072, 0.918],
        ];
    b.panel(k, sign, outline, width, {
      round: round ? 0.24 : 0.075,
      thickness: 0.03,
      bevel: round ? 0.022 : 0.016,
      vents: [vent],
    });
    b.panel(
      "trim",
      sign,
      [
        [0.1, 1.192],
        [0.338, 1.326],
        [0.636, 1.371],
        [0.595, 1.324],
        [0.31, 1.263],
      ],
      (x, y) => width(x, y) + 0.045,
      { bevel: 0.004, thickness: 0.006 },
    );
    // Recessed grille, molded crease and visible fasteners read at close zoom.
    b.panel(
      "black",
      sign,
      [
        [0.075, 1.175],
        [0.355, 1.317],
        [0.646, 1.379],
        [0.545, 1.092],
        [0.275, 0.912],
        [0.055, 0.89],
      ],
      (x, y) => width(x, y) - 0.06,
      { round: 0.16, thickness: 0.007, bevel: 0.002 },
    );
    for (let n = 0; n < 4; n++) {
      const xx = 0.243 + n * 0.061;
      b.tube(
        "dark",
        [
          [xx, 1.147 + n * 0.026, sign * (width(xx, 1.16) - 0.033)],
          [xx + 0.024, 1.052 + n * 0.024, sign * (width(xx, 1.07) - 0.032)],
        ],
        0.007,
        5,
      );
    }
    const livery =
      gen === 1
        ? [
            [0.01, h - 0.07],
            [0.55, h + 0.045],
            [1.08, h + 0.128],
            [1.24, h + 0.12],
            [0.61, h + 0.013],
            [0.26, h - 0.074],
            [-0.012, h - 0.123],
          ]
        : g4
          ? [
              [0.4, h + 0.007],
              [0.74, h + 0.12],
              [1.22, h + 0.16],
              [1.06, h + 0.115],
              [0.74, h + 0.079],
              [0.535, h - 0.005],
            ]
          : [
              [0.09, h - 0.094],
              [0.48, h + 0.005],
              [0.98, h + 0.12],
              [0.79, h + 0.053],
              [0.45, h - 0.034],
              [0.15, h - 0.116],
            ];
    b.panel("trim", sign, livery, (x, y) => width(x, y) + 0.049, {
      round: 0.035,
      bevel: 0.002,
      thickness: 0.004,
    });
    for (const [bx, by] of [
      [0.78, h + 0.054],
      [0.05, 1.21],
      [0.54, 0.78],
    ])
      b.cyl("steel", bx, by, sign * (width(bx, by) + 0.045), 0.012, 0.009, 6);
    if ((gen === 3 && p.year >= 2008) || aero) {
      for (let i = 0; i < 2; i++) {
        const y = 1.17 - i * 0.085;
        b.panel(
          "black",
          sign,
          [
            [0.24, y],
            [0.5, y + 0.1],
            [0.46, y + 0.053],
            [0.225, y - 0.02],
          ],
          (x, y) => width(x, y) - 0.012,
          { bevel: 0.003, thickness: 0.007 },
        );
      }
    }
    b.panel(
      "belly",
      sign,
      [
        [-0.48, 0.56],
        [-0.29, 0.655],
        [0.16, 0.75],
        [0.65, 0.84],
        [0.646, 0.6],
        [0.52, 0.455],
        [0.14, 0.407],
        [-0.345, 0.444],
      ],
      (x, y) => 0.192 + (y - 0.4) * 0.272,
      { round: 0.11, bevel: 0.01 },
    );
    if (aero || /GSX-R 1000/.test(p.name)) {
      b.panel(
        "trim",
        sign,
        [
          [0.85, 1.46],
          [1.11, 1.56],
          [1.18, 1.54],
          [1.03, 1.467],
        ],
        0.381,
        { thickness: 0.062, bevel: 0.006 },
      );
    }
    if (g4) {
      b.tube(
        "lamp",
        [
          [noseX - 0.095, tipY + 0.081, sign * 0.157],
          [noseX - 0.159, tipY + 0.104, sign * 0.246],
          [noseX - 0.259, tipY + 0.152, sign * 0.305],
        ],
        0.012,
        12,
      );
      eye(b, 1.309, tipY - 0.021, sign * 0.242, [0.079, 0.054, 0.052]);
    } else if (gen === 1) {
      eye(
        b,
        noseX - 0.133,
        tipY + 0.091,
        sign * 0.195,
        [0.083, 0.068, 0.112],
        sign * 0.11,
      );
    } else if (round) {
      eye(b, noseX - 0.146, tipY + 0.113, sign * 0.181, [0.087, 0.086, 0.088]);
    } else if (gen === 2) {
      eye(
        b,
        noseX - 0.117,
        tipY + 0.109,
        sign * 0.214,
        [0.091, 0.052, 0.108],
        sign * 0.19,
      );
    } else {
      eye(
        b,
        noseX - 0.127,
        tipY + 0.089,
        sign * 0.193,
        [0.084, aero ? 0.031 : 0.049, 0.11],
        sign * 0.25,
      );
      b.tube(
        "lamp",
        [
          [noseX - 0.084, tipY + 0.098, sign * 0.131],
          [noseX - 0.15, tipY + 0.135, sign * 0.225],
          [noseX - 0.223, tipY + 0.16, sign * 0.294],
        ],
        0.007,
        9,
      );
    }
    b.tube(
      "black",
      [
        [0.72, 1.39, sign * (shoulder + 0.006)],
        [0.65, 1.242, sign * (shoulder + 0.002)],
        [0.62, 1.16, sign * (shoulder - 0.01)],
      ],
      0.006,
      8,
    );
  }
  b.ball(
    "black",
    [noseX - 0.017, tipY + 0.045, 0],
    [0.046, g4 ? 0.048 : 0.036, g4 ? 0.076 : 0.051],
  );
  screen(
    b,
    1.23,
    h + 0.272,
    round ? 0.36 : g4 ? 0.31 : 0.31,
    shoulder * 0.71,
    round ? 0.33 : 0.29,
  );
}
function openClothes(b, p, steer) {
  const h = p.seat,
    classic = p.classic || p.f === "retro",
    touring = p.adv || p.f === "tour",
    enduro = p.dirt,
    tour = p.f === "tour";
  for (const side of [-1, 1]) {
    const k = side === 1 ? "right-panel" : "left-panel";
    if (touring) {
      const cw = (x, y) =>
        0.291 + Math.max(0, y - 1.15) * 0.076 - Math.max(0, x - 0.71) * 0.086;
      b.panel(
        k,
        side,
        [
          [1.18, h + 0.145],
          [0.94, h + 0.235],
          [0.56, h + 0.191],
          [0.19, h + 0.074],
          [-0.01, h - 0.066],
          [0.065, 1.23],
          [0.33, 1.081],
          [0.59, 1.135],
          [0.74, 1.32],
          [0.88, 1.48],
          [1.11, 1.61],
        ],
        cw,
        {
          bevel: 0.018,
          vents: [
            [
              [0.3, 1.35],
              [0.62, 1.49],
              [0.568, 1.352],
              [0.375, 1.26],
            ],
          ],
        },
      );
      b.panel(
        "trim",
        side,
        [
          [0.22, h - 0.06],
          [0.62, h + 0.126],
          [1.044, h + 0.154],
          [0.918, h + 0.102],
          [0.543, h + 0.051],
          [0.27, h - 0.095],
        ],
        (x, y) => cw(x, y) + 0.04,
        { bevel: 0.005, thickness: 0.008 },
      );
      if (p.adv && p.cc > 500) {
        b.tube(
          "steel",
          [
            [0.45, 1.54, side * 0.355],
            [0.73, 1.44, side * 0.382],
            [0.74, 0.91, side * 0.36],
            [0.27, 0.8, side * 0.34],
          ],
          0.021,
          18,
        );
      }
      if (tour) {
        b.panel(
          "belly",
          side,
          [
            [0.63, 1.14],
            [0.65, 0.65],
            [0.47, 0.48],
            [-0.34, 0.47],
            [-0.46, 0.57],
            [0.24, 0.72],
          ],
          (x, y) => 0.24 + (y - 0.5) * 0.14,
          { bevel: 0.011, thickness: 0.015 },
        );
      }
    } else if (enduro) {
      b.panel(
        k,
        side,
        [
          [0.67, h + 0.055],
          [0.43, h + 0.117],
          [0.09, h + 0.068],
          [-0.26, h - 0.018],
          [-0.44, h - 0.115],
          [-0.23, h - 0.189],
          [0.13, h - 0.153],
          [0.41, h - 0.328],
          [0.5, h - 0.233],
        ],
        (x, y) => 0.176 + Math.min(0.05, Math.max(0, x + 0.36) * 0.08),
        { bevel: 0.009, thickness: 0.015 },
      );
      b.panel(
        "trim",
        side,
        [
          [-1.32, h + 0.016],
          [-0.85, h + 0.04],
          [-0.58, h - 0.057],
          [-0.68, h - 0.219],
          [-1.07, h - 0.23],
          [-1.37, h - 0.087],
        ],
        0.168,
        { bevel: 0.012, thickness: 0.018 },
      );
    } else if (classic) {
      b.panel(
        k,
        side,
        [
          [-0.84, h - 0.095],
          [-0.5, h - 0.077],
          [-0.23, h - 0.108],
          [-0.31, h - 0.299],
          [-0.54, h - 0.393],
          [-0.82, h - 0.273],
        ],
        0.185,
        { round: 0.2, bevel: 0.015, thickness: 0.023 },
      );
      if (p.f === "retro" && /8TT/.test(p.name))
        b.panel(
          "belly",
          side,
          [
            [-0.28, 0.54],
            [0.14, 0.67],
            [0.52, 0.7],
            [0.51, 0.51],
            [-0.14, 0.44],
          ],
          0.245,
          { bevel: 0.011 },
        );
    } else {
      const width = p.cc < 300 ? 0.237 : 0.289;
      b.panel(
        k,
        side,
        [
          [0.66, h + 0.125],
          [0.31, h + 0.161],
          [-0.04, h + 0.095],
          [-0.25, h - 0.018],
          [-0.14, h - 0.111],
          [0.135, h - 0.128],
          [0.42, h - 0.368],
          [0.501, h - 0.219],
        ],
        (x, y) => width + Math.min(0.04, Math.max(0, y - 1.22) * 0.073),
        { bevel: 0.014, thickness: 0.024 },
      );
      b.panel(
        "trim",
        side,
        [
          [0.54, h + 0.087],
          [0.24, h + 0.078],
          [-0.04, h - 0.018],
          [0.185, h + 0.004],
          [0.399, h - 0.075],
        ],
        width + 0.061,
        { bevel: 0.004, thickness: 0.005 },
      );
    }
  }
  const x = steer.forkX + 0.135;
  if (touring) {
    b.shell(
      "nose",
      [
        [0.77, h + 0.169, 0.054, 0.15],
        [0.91, h + 0.238, 0.128, 0.266],
        [1.1, h + 0.242, 0.157, 0.275],
        [1.265, h + 0.214, 0.103, 0.224],
        [1.356, h + 0.192, 0.022, 0.113],
      ],
      0.65,
    );
    if (!tour) {
      b.shell(
        "nose",
        [
          [1.02, h + 0.127, 0.055, 0.226],
          [1.23, h + 0.09, 0.06, 0.229],
          [1.46, h + 0.04, 0.047, 0.15],
          [1.64, h + 0.05, 0.019, 0.073],
        ],
        0.72,
      );
    }
    const led = /BMW|GSX|V-STROM/.test(p.brand.toUpperCase() + " " + p.name);
    for (const sign of [-1, 1])
      eye(
        b,
        1.309,
        h + 0.257,
        sign * 0.135,
        [0.055, led ? 0.045 : 0.068, 0.083],
        sign * 0.18,
      );
    screen(b, 1.113, h + 0.354, p.cc > 700 ? 0.35 : 0.275, 0.225, 0.104);
    if (/TRAVEL/.test(p.name)) {
      for (const sign of [-1, 1]) {
        const k = sign === 1 ? "case-right" : "case-left";
        b.panel(
          k,
          sign,
          [
            [-1.62, h + 0.029],
            [-1.09, h + 0.055],
            [-0.98, h - 0.04],
            [-1.02, h - 0.401],
            [-1.46, h - 0.45],
            [-1.64, h - 0.292],
          ],
          0.269,
          { thickness: 0.192, bevel: 0.035 },
        );
        b.box("black", [-1.3, h + 0.051, sign * 0.367], [0.6, 0.033, 0.202]);
      }
    }
  } else if (enduro) {
    b.shell(
      "nose",
      [
        [x - 0.21, h + 0.13, 0.047, 0.105],
        [x - 0.13, h + 0.19, 0.148, 0.14],
        [x - 0.048, h + 0.19, 0.13, 0.143],
        [x + 0.038, h + 0.148, 0.048, 0.093],
      ],
      0.5,
    );
    eye(b, x + 0.012, h + 0.185, 0, [0.053, 0.088, 0.1]);
  } else if (classic) {
    if (/8TT/.test(p.name)) {
      b.shell(
        "nose",
        [
          [x - 0.18, h + 0.205, 0.108, 0.137],
          [x - 0.01, h + 0.258, 0.173, 0.21],
          [x + 0.139, h + 0.228, 0.129, 0.173],
        ],
        0.86,
      );
      screen(b, x + 0.05, h + 0.4, 0.12, 0.148, 0.1);
    }
    b.ball("nose", [x, h + 0.212, 0], [0.128, 0.114, 0.129]);
    b.rod(
      "silver",
      [x + 0.072, h + 0.212, 0],
      [x + 0.104, h + 0.212, 0],
      0.111,
      0.11,
      32,
    );
    b.rod(
      "lamp",
      [x + 0.103, h + 0.212, 0],
      [x + 0.115, h + 0.212, 0],
      0.094,
      0.091,
      32,
    );
  } else {
    const sharp = p.brand === "KTM" || p.brand === "Kawasaki",
      mt = /MT-07/.test(p.name),
      headY = h + 0.2;
    b.shell(
      "nose",
      [
        [x - 0.16, headY, 0.078, 0.109],
        [x - 0.074, headY + 0.014, 0.147, 0.144],
        [x + 0.063, headY, 0.121, 0.132],
        [x + 0.107, headY - 0.045, 0.041, 0.061],
      ],
      sharp ? 0.38 : 0.64,
    );
    if (mt || /GSX/.test(p.name)) {
      eye(b, x + 0.087, headY + 0.007, 0, [0.049, 0.051, 0.05]);
      if (/GSX/.test(p.name))
        eye(b, x + 0.071, headY + 0.079, 0, [0.038, 0.034, 0.04]);
    }
    for (const sign of [-1, 1])
      b.tube(
        "lamp",
        [
          [x + 0.094, headY - 0.047, sign * 0.055],
          [x + 0.073, headY + 0.027, sign * (sharp ? 0.109 : 0.103)],
          [x + 0.027, headY + 0.105, sign * 0.119],
        ],
        sharp ? 0.015 : 0.011,
        9,
      );
  }
}
function scooterClothes(b, p, steer) {
  const h = p.seat,
    maxi = p.largeScoot,
    cub = p.f === "underbone",
    fw = cub ? 0.163 : maxi ? 0.301 : 0.244;
  const floorY = cub ? 0.85 : 0.477,
    tailW = cub ? 0.154 : maxi ? 0.252 : 0.2;
  b.shell(
    "tail",
    [
      [-1.63, h + 0.056, 0.018, tailW * 0.56],
      [-1.48, h + 0.012, 0.092, tailW * 0.92],
      [-1.13, h - 0.094, 0.194, tailW * 1.05],
      [-0.82, h - 0.187, 0.249, tailW],
      [-0.5, h - 0.295, 0.194, tailW * 0.9],
      [-0.32, h - 0.404, 0.105, tailW * 0.59],
    ],
    maxi ? 0.76 : 0.62,
  );
  b.shell(
    "seat",
    [
      [-1.55, h + 0.106, 0.024, tailW * 0.59],
      [-1.35, h + 0.119, 0.062, tailW * 0.91],
      [-1.1, h + 0.098, 0.063, tailW * 0.99],
      [-0.87, h + 0.053, 0.049, tailW],
      [-0.69, h + 0.018, 0.06, tailW * 0.91],
      [-0.47, h + 0.028, 0.046, tailW * 0.72],
      [-0.37, h + 0.041, 0.011, tailW * 0.46],
    ],
    0.66,
  );
  if (cub) {
    b.shell(
      "center",
      [
        [-0.52, 1.22, 0.07, 0.102],
        [-0.42, 1.02, 0.103, 0.106],
        [-0.21, 0.91, 0.087, 0.091],
        [0.02, 0.91, 0.074, 0.085],
        [0.26, 1.04, 0.12, 0.096],
        [0.56, 1.39, 0.13, 0.112],
        [0.72, 1.53, 0.081, 0.097],
      ],
      0.69,
    );
  } else {
    b.shell(
      "center",
      [
        [-0.56, floorY + 0.073, 0.059, fw * 0.76],
        [-0.4, floorY + 0.01, 0.073, fw],
        [-0.05, floorY, 0.066, fw * 1.014],
        [0.26, floorY + 0.016, 0.067, fw],
        [0.47, floorY + 0.126, 0.098, fw * 0.935],
        [0.64, floorY + 0.38, 0.135, fw * 0.79],
      ],
      0.39,
    );
    b.box("mat", [-0.04, floorY + 0.079, 0], [0.71, 0.014, fw * 1.78]);
    if (/NMAX/.test(p.name)) {
      b.shell(
        "center",
        [
          [-0.48, 0.86, 0.1, 0.075],
          [-0.34, 0.742, 0.11, 0.092],
          [-0.08, 0.695, 0.096, 0.096],
          [0.27, 0.712, 0.109, 0.094],
          [0.51, 0.927, 0.154, 0.12],
        ],
        0.7,
      );
    }
  }
  const plateZ = (x, y) =>
    fw * (0.82 + (y - 0.66) * 0.11) - Math.max(0, x - 1.01) * 0.1;
  for (const side of [-1, 1]) {
    const k = side === 1 ? "right-panel" : "left-panel";
    if (!cub) {
      const link = [
        [-1.57, h - 0.032],
        [-1.28, h - 0.02],
        [-0.83, h - 0.091],
        [-0.52, h - 0.17],
        [-0.37, h - 0.267],
        [-0.29, 0.9],
        [-0.21, 0.64],
        [0.12, 0.55],
        [0.15, 0.443],
        [-0.43, 0.434],
        [-0.64, 0.555],
        [-0.77, 0.764],
        [-1.05, 0.969],
        [-1.39, 1.065],
      ];
      b.panel(
        k,
        side,
        link,
        (x, y) =>
          tailW * (0.66 + 0.21 * Math.min(1, Math.max(0, y - 0.51))) -
          0.035 * Math.max(0, -0.96 - x),
        { round: 0.18, bevel: 0.015, thickness: 0.024 },
      );
      b.panel(
        "trim",
        side,
        [
          [-1.41, h - 0.112],
          [-1.09, h - 0.094],
          [-0.777, h - 0.17],
          [-0.646, h - 0.251],
          [-0.917, h - 0.19],
          [-1.27, h - 0.152],
        ],
        tailW * 0.97,
        { round: 0.08, bevel: 0.003, thickness: 0.004 },
      );
    }
    if (cub)
      b.panel(
        k,
        side,
        [
          [0.86, h + 0.165],
          [0.62, h + 0.132],
          [0.43, 1.31],
          [0.18, 1.085],
          [-0.08, 0.986],
          [-0.24, 0.818],
          [-0.15, 0.718],
          [0.19, 0.721],
          [0.42, 0.849],
          [0.58, 1.05],
          [0.74, 1.16],
        ],
        plateZ,
        { round: 0.16, bevel: 0.009 },
      );
    else
      b.panel(
        k,
        side,
        [
          [1.175, h + 0.09],
          [0.963, h + 0.151],
          [0.737, h + 0.079],
          [0.636, h - 0.101],
          [0.597, 1.15],
          [0.396, 0.758],
          [0.254, 0.574],
          [-0.095, 0.525],
          [-0.34, 0.533],
          [-0.416, 0.471],
          [-0.2, 0.402],
          [0.392, 0.411],
          [0.63, 0.615],
          [0.825, 0.957],
          [0.923, 1.21],
          [1.094, 1.38],
        ],
        plateZ,
        { round: 0.16, thickness: 0.032, bevel: 0.018 },
      );
    b.panel(
      "trim",
      side,
      [
        [0.91, h - 0.06],
        [0.746, h - 0.149],
        [0.57, 1.035],
        [0.678, 1.16],
        [0.838, 1.363],
      ],
      (x, y) => plateZ(x, y) + 0.056,
      { round: 0.07, bevel: 0.004, thickness: 0.005 },
    );
    b.tube(
      "silver",
      [
        [-1.58, h + 0.095, side * tailW * 0.67],
        [-1.46, h + 0.182, side * tailW * 0.88],
        [-1.21, h + 0.14, side * tailW],
      ],
      0.016,
    );
  }
  const nose = steer.forkX + 0.13;
  b.shell(
    "nose",
    [
      [0.65, h + 0.094, 0.054, fw * 0.45],
      [0.78, h + 0.143, 0.15, fw * 0.87],
      [0.958, h + 0.123, 0.168, fw],
      [1.105, h + 0.095, 0.132, fw * 0.92],
      [1.198, h + 0.036, 0.048, fw * 0.52],
    ],
    maxi ? 0.74 : 0.5,
  );
  for (const s of [-1, 1]) {
    eye(
      b,
      1.147,
      h + 0.125,
      s * fw * 0.55,
      [0.054, 0.047, fw * 0.35],
      s * 0.27,
    );
  }
  if (maxi)
    screen(
      b,
      1.01,
      h + 0.256,
      /BURGMAN 15/.test(p.name) ? 0.34 : 0.22,
      fw * 0.68,
      0.143,
    );
  if (cub) {
    b.ball("nose", [nose - 0.017, h + 0.276, 0], [0.112, 0.087, 0.18]);
    eye(b, nose + 0.059, h + 0.285, 0, [0.055, 0.058, 0.103]);
  }
  b.box("tail-light", [-1.577, h + 0.013, 0], [0.059, 0.053, tailW * 1.51]);
}
const dedicatedRoutes = new Map([
  [
    "bmw-r-1300-gs-2024-estados-unidos",
    [
      "r-1300-gs-2024-us",
      "buildBmwR1300Gs2024Model",
      "bmw-r1300gs-2024-model.js",
      "light-white-us",
    ],
  ],
  ...[
    ["v-strom-1050-de", "champion-yellow"],
    ["v-strom-250-sx", "amarillo-negro"],
    ["v-strom-160", "amarillo-azul"],
    ["sv-7gx", "blanco-azul"],
  ].map(([edition, color]) => [
    `suzuki-${edition}-2027-co`,
    [
      `${edition}-2027-co`,
      "buildSuzukiAdventure2027Model",
      "suzuki-adventure-2027-model.js",
      `${color}-co`,
    ],
  ]),
  ...[
    ["suzuki-ax4-abs-2027-co", "ax4-abs-2027-co", "negro"],
    ["suzuki-gn-125-abs-2027-co", "gn125-abs-2027-co", "naranja"],
    ["suzuki-gn-160-2027-co", "gn160-2027-co", "rojo"],
    ["akt-nkd-125-2027-colombia", "nkd125-2027-co", "gris-niquel"],
    ["suzuki-dr-150-abs-2027-co", "dr150-abs-2027-co", "gris-verde"],
    ["suzuki-dr-160x-2027-co", "dr160x-2027-co", "azul-negro"],
  ].map(([id, geometry, color]) => [
    id,
    [
      geometry,
      "buildCommuter125160Model",
      "commuter-125-160-model.js",
      `${color}-co`,
    ],
  ]),
  ...[
    ["gixxer-fi-150-abs", "grafito-rojo"],
    ["gixxer-sf-fi-150-abs", "azul-blanco"],
    ["gixxer-250", "grafito-azul-rojo"],
    ["gixxer-sf-250", "negro-rojo"],
    ["gsx-r150-abs", "azul-blanco"],
    ["gsx-s150-abs", "azul-negro"],
  ].map(([edition, color]) => [
    `suzuki-${edition}-2027-co`,
    [
      `${edition}-2027-co`,
      "buildSuzukiSmallSportModel",
      "suzuki-small-sport-model.js",
      `${color}-co`,
    ],
  ]),
  ...[
    ["8r", "plata-azul"],
    ["8s", "cian-negro"],
    ["8t", "verde-plata"],
    ["8tt", "negro-rojo"],
  ].map(([edition, color]) => [
    `suzuki-gsx-${edition}-2026-co`,
    [
      `gsx-${edition}-2026-co`,
      "buildSuzukiGsx8Model",
      "suzuki-gsx8-model.js",
      `${color}-co`,
    ],
  ]),
  ...[
    ["gsx-r-1000r", "2027", "azul-plata"],
    ["gsx-s1000", "2026", "azul"],
    ["gsx-s1000gx", "2027", "azul-plata"],
  ].map(([edition, year, color]) => [
    `suzuki-${edition}-${year}-co`,
    [
      `${edition}-${year}-co`,
      "buildSuzuki1000Model",
      "suzuki-1000-model.js",
      `${color}-co`,
    ],
  ]),
  [
    "suzuki-hayabusa-2026-co",
    [
      "hayabusa-2026-co",
      "buildSuzukiHayabusaModel",
      "suzuki-hayabusa-model.js",
      "negro-co",
    ],
  ],
  ...[
    ["address-nm", "negro"],
    ["avenis", "negro-rojo"],
    ["burgman-15", "plata"],
    ["burgman-street-125", "azul"],
    ["viva-fi-abs", "negro-verde"],
  ].map(([edition, color]) => [
    `suzuki-${edition}-2027-co`,
    [
      `${edition}-2027-co`,
      "buildSuzukiUrban2027Model",
      "suzuki-urban-2027-model.js",
      `${color}-co`,
    ],
  ]),
  [
    "qjmotor-atr-200-2027-co",
    [
      "atr200-2027-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "gris-verde-co",
    ],
  ],
  [
    "qjmotor-srt-600-sx-2027-co",
    [
      "srt600sx-2027-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "rojo-co",
    ],
  ],
  [
    "qjmotor-srt-800-rx-2027-co",
    [
      "srt800rx-2027-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "plata-rojo-co",
    ],
  ],
  [
    "ducati-panigale-v4-2025-europa",
    [
      "panigale-v4-my25-showa",
      "buildDucatiPanigaleV42025Model",
      "ducati-panigale-v4-2025-model.js",
      "ducati-red-eu",
    ],
  ],
  [
    "ducati-panigale-v4-s-2025-europa",
    [
      "panigale-v4s-my25-ohlins",
      "buildDucatiPanigaleV42025Model",
      "ducati-panigale-v4-2025-model.js",
      "ducati-red-eu-s",
    ],
  ],
  [
    "kove-350r-2027-co",
    [
      "kove-350r-344-street-co",
      "createKoveStreetStudioBike",
      "kove-street-studio-model.js",
      "gris-rojo-co",
    ],
  ],
  [
    "kove-350rr-2027-co",
    [
      "kove-350rr-344-street-co",
      "createKoveStreetStudioBike",
      "kove-street-studio-model.js",
      "blanco-rojo-co",
    ],
  ],
  [
    "kove-450rr-2027-co",
    [
      "kove-450rr-443-street-co",
      "createKoveStreetStudioBike",
      "kove-street-studio-model.js",
      "blanco-rojo-co",
    ],
  ],
  [
    "qjmotor-srv-300-2027-co",
    [
      "srv300-2027-chain-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "crema-co",
    ],
  ],
  [
    "qjmotor-srv-300-a-2027-co",
    [
      "srv300a-2027-belt-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "rojo-co-a",
    ],
  ],
  [
    "qjmotor-srk-500s-2027-co",
    [
      "srk500s-2027-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "rojo-co",
    ],
  ],
  [
    "kawasaki-klr650-2025-estados-unidos",
    [
      "klr650-2025-standard",
      "buildKlr6502025Model",
      "kawasaki-klr650-2025-model.js",
      "old-school-green",
    ],
  ],
  [
    "qjmotor-cov-125-2027-co",
    [
      "cov-125-2027-motard-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "blanco-rojo-motard-co",
    ],
  ],
  [
    "qjmotor-cov-125-x-2027-co",
    [
      "cov-125-x-2027-enduro-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "rojo-negro-enduro-co",
    ],
  ],
  [
    "qjmotor-srk-450-rr-2027-co",
    [
      "srk-450rr-2027-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "gris-rojo-co",
    ],
  ],
  [
    "qjmotor-srt500rx-2027-co",
    [
      "srt500rx-2027-co",
      "createQjStudioBike",
      "qjmotor-studio-model.js",
      "rojo-negro-rines-dorados-co",
    ],
  ],
  [
    "ktm-390-duke-2025-australia",
    [
      "duke-390-2025-au",
      "buildKtm390Duke2025Model",
      "ktm-390-duke-2025-model.js",
      "electronic-orange-au",
    ],
  ],
  [
    "suzuki-dr-z4s-2026-co",
    [
      "dr-z4s-2026-co",
      "buildSuzukiDrz4Model",
      "suzuki-drz4-model.js",
      "champion-yellow-special-white",
    ],
  ],
  [
    "suzuki-dr-z4sm-2026-co",
    [
      "dr-z4sm-2026-co",
      "buildSuzukiDrz4Model",
      "suzuki-drz4-model.js",
      "sky-gray",
    ],
  ],
  [
    yamahaR62014,
    [
      "r6-13s-2cx7",
      "createR62014StudioBike",
      "r6-2014-model.js",
      "team-yamaha-blue-white-us-2cx7",
    ],
  ],
  [
    ninja500Us2025,
    [
      "ninja-500-ex500-2025",
      "createNinja500StudioBike",
      "ninja500-model.js",
      "metallic-matte-whitish-silver-us-2025",
    ],
  ],
  [
    "kawasaki-ninja-650-2025-estados-unidos",
    [
      "ninja-650-ex650p-2025-us",
      "buildNinja6502025Model",
      "ninja650-2025-model.js",
      "candy-steel-furnace-orange-us",
    ],
  ],
  [
    "kawasaki-z500-abs-2025-estados-unidos",
    [
      "z500-er500e-2025-us",
      "createZ5002025StudioBike",
      "z500-2025-model.js",
      "spark-black-matte-graphenesteel-gray-us",
    ],
  ],
  [
    "honda-xr150l-2025-estados-unidos",
    [
      "xr150l-us-2025",
      "buildTrail150Model",
      "trail-150-model.js",
      "white-red-blue-us",
    ],
  ],
  [
    "yamaha-xtz-150-abs-2026-colombia",
    [
      "xtz150-abs-bbl3",
      "buildTrail150Model",
      "trail-150-model.js",
      "blanco-grafito-colombia",
    ],
  ],
  [
    "yamaha-nmax-connected-2026-colombia",
    [
      "nmax155-connected-bub1",
      "createNmax2026StudioBike",
      "nmax-2026-model.js",
      "vrc1-rojo-colombia",
    ],
  ],
  [
    "honda-cbr500r-2025-estados-unidos",
    [
      "honda-cbr500ra-2025-us",
      "buildCbr500R2025Model",
      "cbr500r-2025-model.js",
      "grand-prix-red-us",
    ],
  ],
  [
    "honda-africa-twin-2025-estados-unidos",
    [
      "crf1100l-manual-2025-us",
      "buildAfricaTwin2025Model",
      "africa-twin-2025-model.js",
      "matte-black-metallic-us",
    ],
  ],
  [
    "honda-cb650r-e-clutch-2025-estados-unidos",
    [
      "cb650r-e-clutch-2025-us",
      "createCb650r2025StudioBike",
      "cb650r-2025-model.js",
      "pearl-smoky-gray-us",
    ],
  ],
  [
    "yamaha-mt-07-2024-reino-unido",
    [
      "mt-07-2024-tft",
      "buildMT07Model",
      "mt07-24-25-model.js",
      "midnight-cyan",
    ],
  ],
  [
    "yamaha-mt-07-2025-reino-unido",
    ["mt-07-2025-manual", "buildMT07Model", "mt07-24-25-model.js", "ice-storm"],
  ],
  [
    "suzuki-v-strom-800-de-2026-co",
    [
      "v-strom-800de-2026-standard-co",
      "buildVStrom800DEModel",
      "v-strom-800de-model.js",
      "champion-yellow-co",
    ],
  ],
  [
    "suzuki-v-strom-800-de-travel-2026-co",
    [
      "v-strom-800de-2026-travel-co",
      "buildVStrom800DEModel",
      "v-strom-800de-model.js",
      "champion-yellow-co-travel",
    ],
  ],
  [
    "kove-450-rally-2027-co",
    [
      "kove-450-rally-regular-e5",
      "buildKove450RallyModel",
      "kove-450-rally-model.js",
      "regular-edition-rojo-colombia",
    ],
  ],
  [
    "kove-800x-2027-co",
    [
      "kove-800x-pro-e5",
      "buildKove800XModel",
      "kove-800x-model.js",
      "pro-gris-colombia",
    ],
  ],
  [
    "kove-625-x-2027-co",
    [
      "kove-625x-pro-581",
      "buildKove625XModel",
      "kove-625-x-model.js",
      "pro-negra-oro-colombia",
    ],
  ],
]);

export async function getPaintableBikeRoute(m) {
  const family = motorcycleFamily(m);
  const route = (
    geometryId,
    builder,
    sourceModule,
    livery = m.id,
    profile = null,
  ) => ({ family, geometryId, builder, sourceModule, livery, profile });
  const dedicated = dedicatedRoutes.get(m.id);
  if (dedicated) return route(...dedicated);
  if (m.brand === "KOVE") {
    const { getKoveStreetProfile } = await import("./bikes-kove-street.js");
    const kove = getKoveStreetProfile(m);
    if (kove)
      return route(
        "kove-" + kove.key,
        "buildKoveStreetBody",
        "bikes-kove-street.js",
        kove.livery,
        kove,
      );
  }
  if (m.brand === "QJMOTOR") {
    const { getQJMotorProfile } = await import("./bikes-qjmotor.js");
    const qj = getQJMotorProfile(m);
    if (qj)
      return route(
        "qjmotor-" + qj.key,
        "buildQJMotorBody",
        "bikes-qjmotor.js",
        qj.livery,
        qj,
      );
  }
  if (
    m.brand === "Yamaha" &&
    /YZF.?R6|^R6\b/i.test(m.model || "") &&
    Number(m.year) >= 1999 &&
    Number(m.year) <= 2021
  ) {
    const year = Number(m.year);
    if (year !== 2006 && year !== 2014)
      return route(
        "r6-annual-" + year,
        "createR6AnnualStudioBike",
        "r6-annual-model.js",
        m.id,
      );
    const { r6Edition } = await import("./r6-generations.js");
    const edition = r6Edition(Number(m.year));
    const geometryId =
      m.id === yamahaR62006
        ? "r6-2c0-2006-studio"
        : [
            "r6",
            edition.body,
            edition.race && "race",
            edition.ledTail && "led",
            edition.conventional && "conventional",
            edition.rotor,
            Math.round(
              lengthInMillimetres(m.specs?.["Distancia entre ejes"]),
            ) || 1380,
          ]
            .filter(Boolean)
            .join("-")
            .toLowerCase();
    return route(
      geometryId,
      "createR6StudioBike",
      "r6-studio-model.js",
      m.id === yamahaR62006 ? "gumo-white-red-monoposto" : m.id,
    );
  }
  if (m.brand === "Suzuki") {
    const { suzukiStudioProfile } = await import("./bikes-suzuki.js");
    const suzuki = suzukiStudioProfile(m);
    if (suzuki)
      return route(
        "suzuki-" + suzuki.suzukiId,
        "buildSuzukiBody",
        "bikes-suzuki.js",
        m.id,
        suzuki,
      );
  }
  const { getInternationalProfile } = await import("./bikes-international.js");
  const international = getInternationalProfile(m);
  if (international)
    return route(
      "international-" + international.intlId.toLowerCase(),
      "buildInternationalBody",
      "bikes-international.js",
      m.id,
      international,
    );
  return route(
    "base-" + (m.id || family),
    "createPaintableBike",
    "motorcycle-model.js",
  );
}

export async function createPaintableBike(m = {}) {
  const route = await getPaintableBikeRoute(m);
  const source =
    route.sourceModule === "motorcycle-model.js"
      ? null
      : await import(new URL(route.sourceModule, import.meta.url).href);
  if (source && !route.profile) return source[route.builder](m);
  const suzuki = route.builder === "buildSuzukiBody";
  const international = route.builder === "buildInternationalBody";
  const qj = route.builder === "buildQJMotorBody";
  const kove = route.builder === "buildKoveStreetBody";
  const p = Object.assign(profile(m), route.profile),
    b = makeBuilder(),
    rimColor =
      p.rimColor ??
      (p.gen === 1 || p.gen === 2
        ? 0x9fa9b1
        : p.brand === "BMW" || (p.brand === "Ducati" && /V4 S/.test(p.name))
          ? 0xa58a5c
          : /MT-07/.test(p.name)
            ? 0x4db9bd
            : p.classic
              ? 0x929ba0
              : 0x3b4249);
  if (p.step)
    b.part(
      "center",
      p.f === "underbone" ? "Cubierta central" : "Plataforma central",
      p.largeScoot ? 0x343b40 : p.primary,
    );
  else b.part("tank", "Depósito", p.primary);
  b.part("left-panel", "Pasta lateral izquierda", p.primary);
  b.part("right-panel", "Pasta lateral derecha", p.primary);
  b.part(
    "nose",
    p.classic || p.f === "retro" ? "Carcasa del faro" : "Frontal",
    p.primary,
  );
  b.part("tail", "Colín", p.primary);
  b.part("fender", "Guardabarros delantero", p.classic ? 0xb2b9bd : p.primary);
  b.part("front-rim", "Rin delantero", rimColor, 0.65, 0.28);
  b.part("rear-rim", "Rin trasero", rimColor, 0.65, 0.28);
  if (p.sport || p.f === "tour" || /8TT/.test(p.name))
    b.part(
      "belly",
      "Quilla",
      p.sport && p.gen === 1 ? 0xc7d2db : p.f === "tour" ? p.primary : 0x252c35,
    );
  if (/TRAVEL/.test(p.name)) {
    b.part("case-left", "Maleta izquierda", 0x919698);
    b.part("case-right", "Maleta derecha", 0x919698);
  }
  b.part("seat", "Tapizado del asiento", 0x24272b, 0.07, 0.64);
  b.part(
    "muffler",
    "Cubierta del silenciador",
    p.classic || p.gen === 1 || p.gen === 2 ? 0xacb1af : 0x555e63,
    0.75,
    0.32,
  );
  if (p.brand === "KTM")
    b.part("chassis", "Chasis tubular", p.primary, 0.58, 0.31);
  else
    b.mat(
      "chassis",
      p.gen === 1 || p.gen === 2 ? 0x9caaaf : 0x353b40,
      0.73,
      0.29,
    );
  for (const [id, col, met, rough] of [
    ["steel", 0x777e81, 0.82, 0.35],
    ["silver", 0xb7c1c4, 0.83, 0.31],
    ["chrome", 0xc4cccc, 0.94, 0.16],
    ["black", 0x1c2022, 0.1, 0.49],
    ["wall", 0x262a2b, 0.03, 0.72],
    ["rubber", 0x17191a, 0.04, 0.74],
    ["dark", 0x31383a, 0.68, 0.36],
    ["engine", p.engineColor ?? 0x444a4d, 0.74, 0.36],
    ["headers", p.headerColor ?? 0x907957, 0.78, 0.34],
    ["gold", 0xc09b53, 0.71, 0.23],
    ["caliper", 0x4c4e49, 0.57, 0.39],
    ["chain", 0x7a796b, 0.77, 0.34],
    ["mirror", 0xb7c2c4, 0.93, 0.16],
    ["shock", p.brand === "KTM" ? 0xeeeeeb : 0xa93e33, 0.44, 0.31],
    ["mat", 0x303437, 0.05, 0.83],
    ["cluster", 0x517376, 0.21, 0.25],
    ["trim", p.trim, 0.52, 0.29],
  ])
    b.mat(id, col, met, rough, { side: THREE.DoubleSide });
  b.mat("lamp", 0xeaf2e7, 0.19, 0.16, {
    emissive: 0xbdcac6,
    emissiveIntensity: 0.52,
  });
  b.mat("tail-light", 0x961c20, 0.28, 0.24, {
    emissive: 0x531214,
    emissiveIntensity: 0.39,
  });
  b.mat("glass", 0x48636d, 0.13, 0.15, {
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
  });
  const w = wheels(b, p),
    steer = underpinnings(b, p, w);
  powertrain(b, p);
  addRunningGear(b, p, w);
  if (!suzuki && !p.intlOwnFender && !p.ownFender) frontFender(b, p, w.ft);
  if (suzuki) source.buildSuzukiBody(b, p, w, steer, m);
  else if (international)
    source.buildInternationalBody(b, p, steer, { seatAndTank, scooterClothes });
  else if (qj || kove) source[route.builder](b, p, w, steer);
  else if (p.step) scooterClothes(b, p, steer);
  else {
    seatAndTank(b, p);
    if (p.sport) sportClothes(b, p);
    else openClothes(b, p, steer);
  }
  if (!p.intlOwnCockpit && !p.ownCockpit) instruments(b, p, steer);
  b.finish();
  if (qj || kove) {
    const paintIds = new Set(b.parts.map(({ id }) => id));
    for (const object of b.root.children) {
      const [, owner] = object.name.match(/^mark:([^:]+):/) ?? [];
      if (paintIds.has(owner)) object.userData.paintId = owner;
    }
  }
  if (international) source.finishInternationalBody(b, p);
  if (suzuki) source.finishSuzukiBody(b, p);
  b.root.name = `${m.brand || ""} ${m.model || ""} ${m.year || ""}`.trim();
  const description =
    p.description ||
    (p.gen
      ? `Interpretación 3D de la generación ${p.gen} de la Yamaha R6. Las superficies se pueden pintar por separado.`
      : `Interpretación 3D de ${m.model || "la moto"} con la silueta de una ${familyLabels[p.f]}.`);
  return { root: b.root, parts: b.parts, description, dispose: b.dispose };
}
