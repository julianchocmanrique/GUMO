import * as THREE from "./vendor/three.module.js";
import { rallyTools } from "./kove-450-rally-geometry.js";

// The measured axle spacing sets the conversion for dimensions traced in a
// factory side view. Tire and suspension dimensions can use measured values
// separately from the apparent wheel sizes in the photograph.
export function studioProfile(builder, { rear, front, ground, wheelbase }) {
  const scale = wheelbase / (front[0] - rear[0]);
  const center = (rear[0] + front[0]) / 2;
  const point = ([x, y, z = 0]) =>
    new THREE.Vector3((x - center) * scale, (ground - y) * scale, z * scale);
  return { ...rallyTools(builder, point, scale), point, scale };
}

// Keep printed graphics independent of the editable substrate. Sample the
// surface used by the supporting panel so the lettering follows its contour.
export function studioSideLettering(builder, d, spec) {
  const { id, text, side, owner, x, y, width, height, shell } = spec;
  if (typeof document === "undefined") return;
  const image = document.createElement("canvas");
  image.width = 640;
  image.height = 144;
  const context = image.getContext("2d");
  if (!context) return;
  context.fillStyle = spec.color || "#ffffff";
  context.font = spec.font || "italic 900 112px Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 320, 75, 610);
  const map = new THREE.CanvasTexture(image);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  const key = `${id}-${side}`;
  builder.material(key, 0xffffff, 0.05, 0.67, {
    map,
    transparent: true,
    alphaTest: 0.24,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  d.grid(
    key,
    12,
    6,
    (u, v) => {
      const px = x + (u - 0.5) * width * side;
      const py = y + (v - 0.5) * height + (u - 0.5) * (spec.slant || 0) * side;
      return [px, py, side * (shell(px, py) + (spec.lift || 0.8))];
    },
    owner,
  );
}
