import {
  BackSide,
  DoubleSide,
  Matrix3,
  Matrix4,
  MirroredRepeatWrapping,
  RepeatWrapping,
  Vector3,
} from "./vendor/three.module.js";

const STRIDE = 8;
const DISPLAY_EDGE = 2048;
const DISPLAY_PIXELS = 2_100_000;
const REST_EDGE = 2304;
const REST_PIXELS = 2_850_000;
const REST_SUPERSAMPLE = 1.28;
const DRAG_EDGE = 560;
const keyLight = new Vector3(0.45, 0.83, 0.45).normalize();
const fillLight = new Vector3(-0.81, 0.44, -0.38).normalize();

function texturePixels(texture, cache) {
  if (!texture) return null;
  const source = texture.image;
  if (!source || !source.width || !source.height) return null;
  const memo = cache.get(texture);
  if (memo?.source === source && memo.version === texture.version)
    return memo.pixels;
  let pixels = null;
  try {
    if (
      source.data instanceof Uint8Array &&
      source.data.length === source.width * source.height * 4
    ) {
      pixels = {
        width: source.width,
        height: source.height,
        data: source.data,
      };
    } else {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 768 / Math.max(source.width, source.height));
      canvas.width = Math.max(1, Math.round(source.width * scale));
      canvas.height = Math.max(1, Math.round(source.height * scale));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }
  } catch {
    // A third-party image can be ineligible for pixel readback. Its mesh still has a base material.
  }
  cache.set(texture, { source, version: texture.version, pixels });
  return pixels;
}

function materialStyle(mat, textureCache, cache) {
  const tex = mat.map;
  if (tex?.matrixAutoUpdate) tex.updateMatrix();
  const base = mat.color?.getHex() ?? 0xffffff;
  const emission = mat.emissive?.getHex() ?? 0;
  const glow = Math.min(1, (mat.emissiveIntensity ?? 0) * 0.35);
  const roughness = mat.roughness ?? 0.7;
  const metal = mat.metalness ?? 0;
  const coat = mat.clearcoat ?? 0;
  let gloss = cache.get(mat);
  if (
    !gloss ||
    gloss.roughness !== roughness ||
    gloss.metal !== metal ||
    gloss.coat !== coat
  ) {
    const table = new Float32Array(256);
    const power = 8 + 80 * (1 - roughness) ** 2;
    const strength =
      (0.1 + 0.38 * metal + 0.14 * coat) * (1 - 0.64 * roughness);
    for (let i = 0; i < table.length; i++)
      table[i] = 255 * strength * (i / 255) ** power;
    gloss = { table, roughness, metal, coat };
    cache.set(mat, gloss);
  }
  return {
    red: (base >>> 16) + (emission >>> 16) * glow,
    green: ((base >>> 8) & 255) + ((emission >>> 8) & 255) * glow,
    blue: (base & 255) + (emission & 255) * glow,
    table: gloss.table,
    opacity: mat.opacity ?? 1,
    alphaTest: mat.alphaTest || 0,
    side: mat.side,
    depthWrite: mat.depthWrite !== false,
    bias: mat.polygonOffset ? 0.000012 : 0,
    unlit: Boolean(mat.isMeshBasicMaterial),
    tex: texturePixels(tex, textureCache),
    texture: tex,
  };
}

function compile(mesh, matrix, material, start, end) {
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const originalIndex = geometry.index;
  const count = position.count;
  const world = new Float32Array(count * 6);
  const screen = new Float32Array((count + 3) * STRIDE);
  const normalMatrix = new Matrix3().getNormalMatrix(matrix);
  const point = new Vector3();
  const n = new Vector3();
  const center = new Vector3();
  for (let i = 0; i < count; i++) {
    point.fromBufferAttribute(position, i).applyMatrix4(matrix);
    if (normal)
      n.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
    else n.set(0, 1, 0);
    point.toArray(world, i * 6);
    n.toArray(world, i * 6 + 3);
    center.add(point);
  }
  center.divideScalar(count || 1);

  // Quantize only for the moving preview. Remap all surrounding triangles together so panels stay closed.
  // UV vertices retain their identity on decals. The resting view always uses the source triangles.
  let moving = null;
  let active = null;
  if (end - start > 2400 && !material.map && !material.transparent) {
    const representatives = new Map();
    const remap = new Uint32Array(count);
    const used = [];
    for (let i = 0; i < count; i++) {
      const j = i * 6;
      const x = Math.round(world[j] * 100);
      const y = Math.round(world[j + 1] * 100);
      const z = Math.round(world[j + 2] * 100);
      const key = (x + 4096) * 67108864 + (y + 4096) * 8192 + z + 4096;
      let mapped = representatives.get(key);
      if (mapped === undefined) {
        mapped = i;
        representatives.set(key, i);
        used.push(i);
      }
      remap[i] = mapped;
    }
    const indices = [];
    for (let i = start; i + 2 < end; i += 3) {
      const a = remap[originalIndex ? originalIndex.getX(i) : i];
      const b = remap[originalIndex ? originalIndex.getX(i + 1) : i + 1];
      const c = remap[originalIndex ? originalIndex.getX(i + 2) : i + 2];
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    moving = Uint32Array.from(indices);
    active = Uint32Array.from(used);
  }
  return {
    world,
    screen,
    center,
    uv,
    originalIndex,
    start,
    end,
    count,
    moving,
    active,
    material,
    reversed: matrix.determinant() < 0,
  };
}

function project(batch, matrix, lights, style, width, height, interactive) {
  const { world, screen, uv } = batch;
  const active = interactive && batch.active;
  const count = active ? active.length : batch.count;
  const m = matrix.elements;
  const mapTransform = style.tex && style.texture.matrix.elements;
  const { view, keyHalf, fillHalf } = lights;
  const table = style.table;
  for (let j = 0; j < count; j++) {
    const i = active ? active[j] : j;
    const k = i * 6;
    const s = i * STRIDE;
    const x = world[k],
      y = world[k + 1],
      z = world[k + 2];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    const q = 1 / (w || 1e-15);
    screen[s] =
      width * (0.5 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * q * 0.5);
    screen[s + 1] =
      height * (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * q * 0.5);
    screen[s + 2] = 0.5 - (m[2] * x + m[6] * y + m[10] * z + m[14]) * q * 0.5;
    screen[s + 3] = q;
    let nx = world[k + 3],
      ny = world[k + 4],
      nz = world[k + 5];
    if (style.side !== 0 && nx * view.x + ny * view.y + nz * view.z < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const key = Math.max(
      0,
      nx * keyLight.x + ny * keyLight.y + nz * keyLight.z,
    );
    const fill = Math.max(
      0,
      nx * fillLight.x + ny * fillLight.y + nz * fillLight.z,
    );
    screen[s + 4] = style.unlit
      ? 1
      : 0.48 + 0.4 * key + 0.16 * fill + 0.11 * (ny + 1);
    const h1 =
      Math.max(
        0,
        Math.min(255, (nx * keyHalf.x + ny * keyHalf.y + nz * keyHalf.z) * 255),
      ) | 0;
    const h2 =
      Math.max(
        0,
        Math.min(
          255,
          (nx * fillHalf.x + ny * fillHalf.y + nz * fillHalf.z) * 255,
        ),
      ) | 0;
    screen[s + 5] = style.unlit ? 0 : table[h1] + 0.6 * table[h2];
    if (mapTransform && uv) {
      const u = uv.getX(i),
        v = uv.getY(i);
      screen[s + 6] =
        (mapTransform[0] * u + mapTransform[3] * v + mapTransform[6]) * q;
      screen[s + 7] =
        (mapTransform[1] * u + mapTransform[4] * v + mapTransform[7]) * q;
    }
  }
}

function wrap(value, mode) {
  if (mode === RepeatWrapping) return value - Math.floor(value);
  if (mode === MirroredRepeatWrapping) {
    const n = Math.floor(value);
    return Math.abs(n % 2) === 1 ? 1 - (value - n) : value - n;
  }
  return Math.max(0, Math.min(1, value));
}

function raster(a, b, c, batch, style, target) {
  const s = batch.screen;
  const ax = s[a],
    ay = s[a + 1],
    bx = s[b],
    by = s[b + 1],
    cx = s[c],
    cy = s[c + 1];
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 0.015) return;
  const back = batch.reversed ? area < 0 : area > 0;
  if (style.side !== DoubleSide && back !== (style.side === BackSide)) return;
  const { width, height, depth, pixels } = target;
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
  const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
  const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
  const y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
  if (x0 > x1 || y0 > y1) return;
  const dxB = (cy - ay) / area,
    dyB = (ax - cx) / area;
  const dxC = (ay - by) / area,
    dyC = (bx - ax) / area;
  const bz = s[b + 2] - s[a + 2],
    cz = s[c + 2] - s[a + 2];
  const bs = s[b + 4] - s[a + 4],
    cs = s[c + 4] - s[a + 4];
  const bh = s[b + 5] - s[a + 5],
    ch = s[c + 5] - s[a + 5];
  const ox = x0 + 0.5 - ax,
    oy = y0 + 0.5 - ay;
  let rowB = ox * dxB + oy * dyB,
    rowC = ox * dxC + oy * dyC;
  const tex = style.tex;
  for (let y = y0; y <= y1; y++, rowB += dyB, rowC += dyC) {
    let wB = rowB,
      wC = rowC;
    for (
      let x = x0, i = y * width + x;
      x <= x1;
      x++, i++, wB += dxB, wC += dxC
    ) {
      if (wB < -0.000001 || wC < -0.000001 || wB + wC > 1.000001) continue;
      const z = s[a + 2] + wB * bz + wC * cz + style.bias;
      if (z <= depth[i] || z > 1.00002) continue;
      const shade = s[a + 4] + wB * bs + wC * cs;
      const highlight = s[a + 5] + wB * bh + wC * ch;
      let r = style.red * shade,
        g = style.green * shade,
        blue = style.blue * shade,
        alpha = style.opacity;
      if (tex) {
        const wA = 1 - wB - wC;
        const w = 1 / (wA * s[a + 3] + wB * s[b + 3] + wC * s[c + 3]);
        const u = wrap(
          (wA * s[a + 6] + wB * s[b + 6] + wC * s[c + 6]) * w,
          style.texture.wrapS,
        );
        let v = wrap(
          (wA * s[a + 7] + wB * s[b + 7] + wC * s[c + 7]) * w,
          style.texture.wrapT,
        );
        if (style.texture.flipY) v = 1 - v;
        const tx = Math.min(tex.width - 1, Math.floor(u * tex.width));
        const ty = Math.min(tex.height - 1, Math.floor(v * tex.height));
        const p = (ty * tex.width + tx) * 4;
        alpha *= tex.data[p + 3] / 255;
        r *= tex.data[p] / 255;
        g *= tex.data[p + 1] / 255;
        blue *= tex.data[p + 2] / 255;
      }
      if (alpha <= 0 || alpha < style.alphaTest) continue;
      const p = i * 4;
      if (alpha >= 0.995) {
        pixels[p] = r + highlight;
        pixels[p + 1] = g + highlight;
        pixels[p + 2] = blue + highlight;
        pixels[p + 3] = 255;
      } else {
        const remainder = (1 - alpha) * (pixels[p + 3] / 255);
        const out = alpha + remainder;
        pixels[p] = ((r + highlight) * alpha + pixels[p] * remainder) / out;
        pixels[p + 1] =
          ((g + highlight) * alpha + pixels[p + 1] * remainder) / out;
        pixels[p + 2] =
          ((blue + highlight) * alpha + pixels[p + 2] * remainder) / out;
        pixels[p + 3] = out * 255;
      }
      if (style.depthWrite) depth[i] = z;
    }
  }
}

function nearDistance(s, v) {
  return (1 - s[v + 2]) / s[v + 3];
}

function nearIntersection(s, a, b, output) {
  const da = nearDistance(s, a),
    db = nearDistance(s, b);
  const t = da / (da - db);
  const wa = 1 / s[a + 3],
    wb = 1 / s[b + 3];
  const w = (1 - t) * wa + t * wb;
  const mix = (t * wb) / w;
  for (let i = 0; i < STRIDE; i++)
    s[output + i] = s[a + i] + mix * (s[b + i] - s[a + i]);
  s[output + 2] = 1;
  s[output + 3] = 1 / w;
}

function draw(batch, style, target, moving) {
  const s = batch.screen;
  const lod = moving && batch.moving;
  const index = lod || batch.originalIndex?.array;
  const end = lod ? lod.length : batch.end;
  for (let j = lod ? 0 : batch.start; j + 2 < end; j += 3) {
    const a = (index ? index[j] : j) * STRIDE;
    const b = (index ? index[j + 1] : j + 1) * STRIDE;
    const c = (index ? index[j + 2] : j + 2) * STRIDE;
    if (
      s[a + 3] > 0 &&
      s[b + 3] > 0 &&
      s[c + 3] > 0 &&
      s[a + 2] <= 1 &&
      s[b + 2] <= 1 &&
      s[c + 2] <= 1
    ) {
      raster(a, b, c, batch, style, target);
      continue;
    }
    // A close-up can carry the camera inside a fairing. Clip crossing triangles before the perspective divide.
    const vertices = [a, b, c];
    const clipped = [];
    let last = c,
      lastInside = nearDistance(s, c) >= 0;
    let next = batch.count * STRIDE;
    for (const vertex of vertices) {
      const inside = nearDistance(s, vertex) >= 0;
      if (inside !== lastInside) {
        nearIntersection(s, last, vertex, next);
        clipped.push(next);
        next += STRIDE;
      }
      if (inside) clipped.push(vertex);
      last = vertex;
      lastInside = inside;
    }
    for (let i = 1; i + 1 < clipped.length; i++)
      raster(clipped[0], clipped[i], clipped[i + 1], batch, style, target);
  }
}

function drawStudioGround(ctx, camera, ground) {
  const { width, height } = ctx.canvas;
  const { x, y, z, length, width: bikeWidth } = ground;
  const center = new Vector3();
  const xEnd = new Vector3();
  const zEnd = new Vector3();

  function ellipse(atX, xRadius, zRadius, opacity) {
    center.set(atX, y, z).project(camera);
    xEnd
      .set(atX + xRadius, y, z)
      .project(camera)
      .sub(center);
    zEnd
      .set(atX, y, z + zRadius)
      .project(camera)
      .sub(center);
    if (center.z < -1 || center.z > 1) return;
    ctx.save();
    ctx.transform(
      (xEnd.x * width) / 2,
      (-xEnd.y * height) / 2,
      (zEnd.x * width) / 2,
      (-zEnd.y * height) / 2,
      ((center.x + 1) * width) / 2,
      ((1 - center.y) * height) / 2,
    );
    const shade = ctx.createRadialGradient(0, 0, 0.03, 0, 0, 1);
    shade.addColorStop(0, "rgba(30, 39, 44, " + opacity + ")");
    shade.addColorStop(0.43, "rgba(30, 39, 44, " + opacity * 0.55 + ")");
    shade.addColorStop(1, "rgba(30, 39, 44, 0)");
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  ellipse(x, length * 0.64, bikeWidth * 0.6, 0.33);
  for (const wheel of [-1, 1])
    ellipse(x + wheel * length * 0.34, length * 0.09, bikeWidth * 0.2, 0.35);
}

export function createSoftwareStudioRenderer() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("El navegador no permite dibujar en canvas.");
  let width = 1,
    height = 1,
    pixelRatio = 1;
  const buffers = [null, null];
  let batches = new WeakMap(),
    textures = new WeakMap(),
    gloss = new WeakMap();
  let disposed = false;
  const transform = new Matrix4(),
    instance = new Matrix4(),
    clip = new Matrix4();
  const lights = {
    view: new Vector3(),
    keyHalf: new Vector3(),
    fillHalf: new Vector3(),
  };

  function sizeTarget(interactive) {
    const edge = Math.max(width, height);
    const area = width * height;
    const displayScale = Math.min(
      pixelRatio,
      DISPLAY_EDGE / edge,
      Math.sqrt(DISPLAY_PIXELS / area),
    );
    const outputScale = interactive ? Math.min(displayScale, 1) : displayScale;
    const outputWidth = Math.max(1, Math.round(width * outputScale));
    const outputHeight = Math.max(1, Math.round(height * outputScale));
    if (canvas.width !== outputWidth || canvas.height !== outputHeight) {
      canvas.width = outputWidth;
      canvas.height = outputHeight;
    }
    const sampleScale = interactive
      ? Math.min(outputScale, DRAG_EDGE / edge)
      : Math.min(
          displayScale * REST_SUPERSAMPLE,
          REST_EDGE / edge,
          Math.sqrt(REST_PIXELS / area),
        );
    const w = Math.max(1, Math.round(width * sampleScale));
    const h = Math.max(1, Math.round(height * sampleScale));
    const level = interactive ? 0 : 1;
    let buffer = buffers[level];
    if (!buffer || buffer.width !== w || buffer.height !== h) {
      const surface = buffer?.surface ?? document.createElement("canvas");
      surface.width = w;
      surface.height = h;
      const context = surface.getContext("2d");
      if (!context)
        throw Error("El navegador no permite preparar el lienzo 3D.");
      const image = context.createImageData(w, h);
      buffer = {
        width: w,
        height: h,
        image,
        pixels: image.data,
        depth: new Float32Array(w * h),
        surface,
        context,
      };
      buffers[level] = buffer;
    } else {
      buffer.pixels.fill(0);
      buffer.depth.fill(0);
    }
    return buffer;
  }

  function getBatches(mesh) {
    const geo = mesh.geometry;
    const version = mesh.instanceMatrix?.version;
    let record = batches.get(mesh);
    if (
      record &&
      record.matrix.equals(mesh.matrixWorld) &&
      record.version === version &&
      record.geo === geo &&
      record.material === mesh.material &&
      record.count === mesh.count
    )
      return record.list;
    const list = [];
    const count = geo.index?.count ?? geo.attributes.position.count;
    const groups = Array.isArray(mesh.material)
      ? geo.groups
      : [{ start: 0, count, materialIndex: 0 }];
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      transform.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i, instance);
        transform.multiply(instance);
      }
      for (const group of groups) {
        const mat = Array.isArray(mesh.material)
          ? mesh.material[group.materialIndex]
          : mesh.material;
        const start = Math.max(group.start, geo.drawRange.start);
        const end = Math.min(
          group.start + group.count,
          geo.drawRange.start + geo.drawRange.count,
          count,
        );
        if (mat && end > start)
          list.push(compile(mesh, transform, mat, start, end));
      }
    }
    batches.set(mesh, {
      matrix: mesh.matrixWorld.clone(),
      version,
      geo,
      material: mesh.material,
      count: mesh.count,
      list,
    });
    return list;
  }

  function render(scene, camera, interactive = false) {
    if (disposed) return;
    scene.updateMatrixWorld();
    camera.updateWorldMatrix(true, false);
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    lights.view.setFromMatrixColumn(camera.matrixWorld, 2).normalize();
    lights.keyHalf.copy(lights.view).add(keyLight).normalize();
    lights.fillHalf.copy(lights.view).add(fillLight).normalize();
    const target = sizeTarget(interactive);
    const opaque = [],
      transparent = [],
      styles = new Map();
    scene.traverseVisible((mesh) => {
      if (
        !mesh.isMesh ||
        !mesh.layers.isEnabled(0) ||
        !mesh.layers.test(camera.layers) ||
        !mesh.geometry?.attributes.position
      )
        return;
      for (const batch of getBatches(mesh)) {
        if (!batch.material.visible || batch.material.opacity <= 0) continue;
        (batch.material.transparent ? transparent : opaque).push(batch);
      }
    });
    transparent.sort(
      (a, b) => a.center.dot(lights.view) - b.center.dot(lights.view),
    );
    for (const list of [opaque, transparent]) {
      for (const batch of list) {
        let style = styles.get(batch.material);
        if (!style) {
          style = materialStyle(batch.material, textures, gloss);
          styles.set(batch.material, style);
        }
        project(
          batch,
          clip,
          lights,
          style,
          target.width,
          target.height,
          interactive,
        );
        draw(batch, style, target, interactive);
      }
    }
    target.context.putImageData(target.image, 0, 0);
    // Resample the larger idle buffer at screen resolution to smooth silhouettes
    // and fine graphics. Motion uses smaller buffers so the CPU can keep up.
    const ground = scene.userData.studioGround;
    if (ground) {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawStudioGround(ctx, camera, ground);
    } else ctx.globalCompositeOperation = "copy";
    ctx.imageSmoothingQuality = interactive ? "low" : "medium";
    ctx.drawImage(target.surface, 0, 0, canvas.width, canvas.height);
  }

  return {
    domElement: canvas,
    getSize: (result) => result.set(width, height),
    getPixelRatio: () => pixelRatio,
    setPixelRatio(value) {
      if (Number.isFinite(value) && value > 0) pixelRatio = value;
    },
    setSize(w, h, updateStyle = true) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      if (updateStyle) {
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";
      }
    },
    render,
    dispose() {
      disposed = true;
      batches = new WeakMap();
      textures = new WeakMap();
      gloss = new WeakMap();
      for (const surface of buffers) {
        if (surface) surface.surface.width = surface.surface.height = 1;
      }
      buffers.fill(null);
      canvas.width = 1;
      canvas.height = 1;
    },
  };
}
