import { BufferAttribute } from "./vendor/three.module.js";

function unpackAttribute(attribute) {
  const { data, count, itemSize, offset, normalized } = attribute;
  const packed = new data.array.constructor(count * itemSize);
  for (let i = 0; i < count; i++) {
    const from = i * data.stride + offset;
    packed.set(data.array.subarray(from, from + itemSize), i * itemSize);
  }
  return new BufferAttribute(packed, itemSize, normalized);
}

// Import DCC geometry into the studio's existing paint and disposal contract.
export async function mountStudioBody(builder, url, requiredParts) {
  const { GLTFLoader } = await import("./assets/models/vendor/GLTFLoader.js");
  const { scene } = await new GLTFLoader().loadAsync(url);
  const surfaces = [];
  const importedMaterials = new Set();
  const importedTextures = new Set();
  const paintIds = new Set(builder.parts.map(({ id }) => id));
  const mountedParts = new Set();
  scene.updateMatrixWorld(true);
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    surfaces.push(mesh);
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    for (const material of materials) {
      importedMaterials.add(material);
      for (const value of Object.values(material))
        if (value?.isTexture) importedTextures.add(value);
    }
  });
  try {
    for (const mesh of surfaces) {
      const { materialSlot, paintId, mechanicalId } = mesh.userData;
      if (
        !Object.hasOwn(builder.mats, materialSlot) ||
        !mesh.geometry.attributes.position?.count ||
        !mesh.geometry.attributes.normal ||
        (paintId && !paintIds.has(paintId)) ||
        (mechanicalId !== undefined &&
          (typeof mechanicalId !== "string" ||
            !/^[a-z][a-z0-9-]*$/.test(mechanicalId))) ||
        (paintIds.has(materialSlot) && materialSlot !== paintId)
      )
        throw new Error(
          "Superficie incompatible en el recurso 3D: " + mesh.name,
        );
      if (paintId && paintId === materialSlot) mountedParts.add(paintId);
    }
    if (!requiredParts.every((id) => mountedParts.has(id)))
      throw new Error("El recurso 3D no contiene todas sus piezas de pintura");
  } catch (error) {
    for (const mesh of surfaces) mesh.geometry.dispose();
    throw error;
  } finally {
    for (const material of importedMaterials) material.dispose();
    for (const texture of importedTextures) {
      texture.dispose();
      texture.source.data?.close?.();
    }
  }
  for (const mesh of surfaces) {
    const { materialSlot, paintId, mechanicalId } = mesh.userData;
    // Clone before baking the transform when glTF nodes share a primitive.
    const geometry = mesh.geometry.clone();
    for (const [name, attribute] of Object.entries(geometry.attributes))
      if (attribute.isInterleavedBufferAttribute)
        geometry.setAttribute(name, unpackAttribute(attribute));
    const part = builder.add(
      materialSlot,
      geometry.applyMatrix4(mesh.matrixWorld),
      paintId,
    );
    if (mechanicalId) part.userData.mechanicalId = mechanicalId;
  }
  for (const mesh of surfaces) mesh.geometry.dispose();
}
