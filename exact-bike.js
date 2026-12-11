import * as THREE from './vendor/three.module.js';

const modelsUrl = new URL('./assets/models/', import.meta.url);
const partLabels = {
  tank: 'Depósito',
  'left-panel': 'Carenado izquierdo',
  'right-panel': 'Carenado derecho',
  nose: 'Frontal',
  tail: 'Colín',
  fender: 'Guardabarros delantero',
  'front-rim': 'Rin delantero',
  'rear-rim': 'Rin trasero'
};

const r6 = {
  filename: 'yamaha-r6-2005.glb',
  angle: Math.PI / 2,
  year: 2005,
  title: 'Yamaha R6 de 2005',
  author: 'Scopia Visual Interfaces Systems y Space Mushrooms (versión GLB de 1-3D.com)',
  source: 'https://sketchfab.com/3d-models/yamaha-yzr-r6-600b0a256041403e9a55cc24da80350b',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  changes: 'GUMO separó las zonas de pintura y preservó los gráficos de la carrocería.'
};

const panigale = {
  filename: 'ducati-panigale-v4.glb',
  angle: -Math.PI / 2,
  title: 'Ducati Panigale V4',
  author: 'ROY',
  source: 'https://sketchfab.com/3d-models/ducati-panigale-v4-47f87e3d70f644289e34cbff91255d0c',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'GUMO optimizó la malla y separó las zonas de pintura.'
};

function bikeAsset(bike) {
  const brand = (bike?.brand || '').toLowerCase();
  const model = (bike?.model || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (brand === 'yamaha' && ['yzfr6', 'r6'].includes(model) && Number(bike.year) === r6.year) return r6;
  if (brand === 'ducati' && ['panigalev4', 'panigalev4s'].includes(model)) return panigale;
  return null;
}

export const supportsLicensedBike = () => false;
export const hasOptionalLicensedBike = bike => bikeAsset(bike) !== null;
export function licensedVariantTitle(bike) {
  const asset = bikeAsset(bike);
  if (asset === r6) return 'Modelo de Scopia · 2005';
  if (asset === panigale) return 'Panigale V4 de generación anterior';
  return '';
}

function descriptionFor(asset, bike) {
  if (asset === r6) {
    return 'Yamaha R6 de 2005, modelada por Scopia. Ocho piezas de esta malla admiten pintura independiente.';
  }
  return 'Panigale V4 de una generación anterior, modelada por ROY y publicada en 2022. La silueta y los componentes difieren de la versión ' + bike.year + '.';
}

function bodyMaterial(original, asset, id) {
  const material = original.clone();
  material.roughness = 0.32;
  material.metalness = 0.2;
  if (asset !== r6) return material;

  const rim = id.endsWith('-rim');
  material.color.set(rim ? '#424653' : '#2454db');
  if (rim) {
    material.map = null;
    material.roughness = 0.4;
    material.metalness = 0.5;
  } else if (material.map) {
    // Only tint the atlas's original red enamel. Its white graphics, dark trim
    // and metal details stay legible with any user-selected body colour.
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        #ifdef USE_MAP
          vec3 sourceTexel = sampledDiffuseColor.rgb;
          float paintMask = smoothstep(0.025, 0.16, sourceTexel.r - max(sourceTexel.g, sourceTexel.b));
          diffuseColor.rgb = mix(sourceTexel, diffuse * clamp(sourceTexel.r * 1.5, 0.2, 1.2), paintMask);
        #endif
      `);
    };
  }
  return material;
}

export async function createLicensedBike(bike) {
  const asset = bikeAsset(bike);
  if (!asset) throw new Error('No hay una malla licenciada para esta familia.');
  const { GLTFLoader } = await import('./assets/models/vendor/GLTFLoader.js');
  const download = new URL(asset.filename, modelsUrl).href;
  const { scene } = await new GLTFLoader().loadAsync(download);
  const root = new THREE.Group();
  root.name = asset.title;
  root.add(scene);
  scene.rotation.y += asset.angle;
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const center = bounds.getCenter(new THREE.Vector3());
  const length = bounds.max.x - bounds.min.x;
  const scale = 2.05 / length;
  const offset = new THREE.Vector3(-center.x, -bounds.min.y, -center.z);
  // Keep the returned root free for the caller to rotate or translate.
  const placement = new THREE.Group();
  placement.add(scene);
  placement.position.copy(offset).multiplyScalar(scale);
  placement.scale.setScalar(scale);
  root.add(placement);

  const materials = new Set();
  const geometries = new Set();
  const textures = new Set();
  const painted = new Map();
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    const orig = mesh.material;
    for (const value of Object.values(orig)) if (value?.isTexture) textures.add(value);
    materials.add(orig);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const id = mesh.userData.paintId;
    if (!partLabels[id]) return;
    if (!painted.has(id)) {
      const material = bodyMaterial(orig, asset, id);
      materials.add(material);
      painted.set(id, { id, label: partLabels[id], material });
    }
    mesh.material = painted.get(id).material;
  });
  root.updateMatrixWorld(true);
  let disposed = false;
  return {
    root,
    parts: Object.keys(partLabels).filter(id => painted.has(id)).map(id => painted.get(id)),
    description: descriptionFor(asset, bike),
    credit: { ...asset, download, creditsUrl: new URL('creditos.txt', modelsUrl).href },
    dispose() {
      if (disposed) return;
      disposed = true;
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      textures.forEach(texture => {
        texture.dispose();
        texture.source.data?.close?.();
      });
    }
  };
}
