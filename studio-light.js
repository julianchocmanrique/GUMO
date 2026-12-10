import { CubeUVReflectionMapping } from "./vendor/three.module.js";
import { RGBELoader } from "./vendor/RGBELoader.js";

// The reflections are prefiltered at every roughness level so phones can
// display the same studio highlights without baking a light map on the GPU.
export function upgradeStudioReflections(renderer, scene, requestRender) {
  const fallback = scene.environment;
  window.addEventListener("gumo:studio-texture-ready", requestRender);
  let disposed = false;
  const reflections = new RGBELoader().load(
    new URL("./assets/studio/studio-09-pmrem.hdr", import.meta.url).href,
    (texture) => {
      if (disposed || renderer.getContext().isContextLost()) return;
      texture.mapping = CubeUVReflectionMapping;
      scene.environment = texture;
      requestRender();
    },
    undefined,
    () => {
      /* The initial studio lights remain available. */
    },
  );
  return () => {
    disposed = true;
    window.removeEventListener("gumo:studio-texture-ready", requestRender);
    if (scene.environment === reflections) scene.environment = fallback;
    reflections.dispose();
  };
}
