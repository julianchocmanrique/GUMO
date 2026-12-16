// The existing paint contract identifies physical body pieces and rims.
const paintComponents = new Map([
  ["tank", "tank"],
  ["nose", "nose"],
  ["tail", "tail"],
  ["left-panel", "left-panel"],
  ["right-panel", "right-panel"],
  ["seat", "seat"],
  ["belly", "belly"],
  ["fender", "fender"],
  ["center", "floor"],
  ["front-rim", "front-wheel"],
  ["rear-rim", "rear-wheel"],
  ["muffler", "muffler"],
  ["chassis", "frame"],
  ["case-left", "case-left"],
  ["case-right", "case-right"],
  ["left-case", "case-left"],
  ["right-case", "case-right"],
  ["top-case", "top-case"],
  ["left-tail", "tail"],
  ["right-tail", "tail"],
  ["fork-guards", "front-suspension"],
]);

export const componentForPaint = (id) => paintComponents.get(id);

export function componentTools(builder, tools, id) {
  return Object.fromEntries(
    Object.entries(tools).map(([name, value]) => [
      name,
      typeof value === "function"
        ? (...args) => builder.mechanic(id, () => value(...args))
        : value,
    ]),
  );
}

export function mechanicalTags(root) {
  let current;
  return {
    tag(mesh) {
      const id = componentForPaint(mesh.userData.paintId) || current;
      if (id) mesh.userData.mechanicalId = id;
    },
    mechanic(id, build) {
      const previous = current;
      const first = root.children.length;
      current = id;
      try {
        return build();
      } finally {
        for (let index = first; index < root.children.length; index++) {
          const child = root.children[index];
          child.userData.mechanicalId ??= id;
        }
        current = previous;
      }
    },
  };
}
