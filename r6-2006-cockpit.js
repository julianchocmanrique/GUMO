import * as THREE from "./vendor/three.module.js";

function makeDialFace() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 436;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const { PI, cos, sin } = Math;
  const centerX = 384;
  const centerY = 224;
  ctx.fillStyle = "#272d2e";
  ctx.beginPath();
  ctx.moveTo(18, 121);
  ctx.quadraticCurveTo(380, -22, 750, 120);
  ctx.lineTo(738, 339);
  ctx.lineTo(32, 339);
  ctx.closePath();
  ctx.fill();

  // The 2C0 instrument pod has a central tachometer and an LCD on each side.
  for (const x of [44, 561]) {
    const display = ctx.createLinearGradient(0, 149, 0, 293);
    display.addColorStop(0, "#ced8b8");
    display.addColorStop(1, "#7b8b6c");
    ctx.fillStyle = display;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, 151, 158, 130, 8);
    else ctx.rect(x, 151, 158, 130);
    ctx.fill();
    ctx.strokeStyle = "#252c24";
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  ctx.fillStyle = "#29352b";
  ctx.font = "750 72px monospace";
  ctx.fillText("0", 120, 240);
  ctx.font = "bold 19px monospace";
  ctx.fillText("km/h", 101, 263);
  ctx.fillText("ODO", 580, 186);
  ctx.font = "bold 36px monospace";
  ctx.fillText("0000", 581, 232);
  ctx.font = "bold 18px monospace";
  ctx.fillText("km", 670, 260);
  for (const [i, color] of [
    "#535652",
    "#576154",
    "#414a57",
    "#5b4c46",
  ].entries()) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc((i + 3) * 65, 70, 11, 0, 2 * PI);
    ctx.fill();
  }

  const ring = ctx.createLinearGradient(0, 42, 0, 410);
  ring.addColorStop(0, "#bac9cd");
  ring.addColorStop(0.45, "#716f6a");
  ring.addColorStop(1, "#a9afae");
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(centerX, centerY, 202, 0, 2 * PI);
  ctx.fill();
  ctx.fillStyle = "#151819";
  ctx.beginPath();
  ctx.arc(centerX, centerY, 191, 0, 2 * PI);
  ctx.fill();
  const angleAt = (n) => PI * (0.69 + (1.61 * n) / 20);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let n = 0; n <= 40; n++) {
    const a = angleAt(n / 2);
    const major = n % 4 === 0;
    const r = major ? 155 : 167;
    ctx.strokeStyle = n >= 35 ? "#da4036" : "#e4e6d9";
    ctx.lineWidth = major ? 3.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX + r * cos(a), centerY + r * sin(a));
    ctx.lineTo(centerX + 181 * cos(a), centerY + 181 * sin(a));
    ctx.stroke();
    if (major) {
      ctx.fillStyle = "#eff0e8";
      ctx.font = "bold 26px Arial";
      ctx.fillText(
        String(n / 2),
        centerX + 133 * cos(a),
        centerY + 133 * sin(a),
      );
    }
  }
  ctx.fillStyle = "#c8cec7";
  ctx.font = "bold italic 17px Arial";
  ctx.fillText("×1000 r/min", centerX, centerY + 89);
  return canvas;
}

export function addR62006Cockpit(b) {
  const center = new THREE.Vector3(0.501, 0.927, 0.005);
  const across = new THREE.Vector3(0, 0, 1);
  const up = new THREE.Vector3(0.72, 0.69, 0).normalize();
  const normal = new THREE.Vector3().crossVectors(across, up);
  const rotation = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(across, up, normal),
  );
  const outline = new THREE.Shape();
  outline.moveTo(-0.086, -0.032);
  outline.lineTo(-0.091, 0.022);
  outline.quadraticCurveTo(-0.044, 0.054, 0, 0.052);
  outline.quadraticCurveTo(0.044, 0.054, 0.091, 0.022);
  outline.lineTo(0.086, -0.032);
  outline.lineTo(0.036, -0.032);
  outline.quadraticCurveTo(0, -0.057, -0.036, -0.032);
  outline.closePath();

  b.material("r6-06-meter-case", 0x20252a, 0.18, 0.44);
  const casework = b.add(
    "r6-06-meter-case",
    new THREE.ExtrudeGeometry(outline, {
      depth: 0.009,
      bevelEnabled: true,
      bevelSize: 0.0014,
      bevelThickness: 0.0013,
      bevelSegments: 2,
      curveSegments: 16,
    }),
  );
  casework.quaternion.copy(rotation);
  casework.position.copy(center);
  if (typeof document === "undefined") return;
  const dial = makeDialFace();
  if (!dial) return;
  const map = new THREE.CanvasTexture(dial);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  b.material("r6-06-meter-dial", 0xffffff, 0.1, 0.64, {
    map,
    alphaTest: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const plate = b.add(
    "r6-06-meter-dial",
    new THREE.PlaneGeometry(0.177, 0.1004),
  );
  plate.quaternion.copy(rotation);
  plate.position.copy(center).addScaledVector(normal, 0.011);

  const needleFace = new THREE.Shape();
  needleFace.moveTo(-0.0012, 0.003);
  needleFace.lineTo(-0.00035, 0.038);
  needleFace.lineTo(0.00035, 0.038);
  needleFace.lineTo(0.0012, 0.003);
  needleFace.closePath();
  b.material("r6-06-meter-needle", 0xe7e9e4, 0.1, 0.31);
  const needle = b.add(
    "r6-06-meter-needle",
    new THREE.ShapeGeometry(needleFace),
  );
  needle.quaternion.copy(rotation);
  needle.rotateZ(2.33);
  needle.position
    .copy(center)
    .addScaledVector(normal, 0.0117)
    .addScaledVector(up, -0.0014);

  b.material("r6-06-meter-pin", 0x303438, 0.35, 0.29);
  const pin = b.add(
    "r6-06-meter-pin",
    new THREE.SphereGeometry(0.0034, 16, 10),
  );
  pin.position.copy(needle.position);
}
