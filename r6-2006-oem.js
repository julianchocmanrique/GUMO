export const r62006OemEdition = "yamaha-r6-2006";
export const r62006OemCatalogue = "2C01";

const catalogue =
  "https://motoblu.co/wp/download/402/yzf-r6/3808/r6-2c01_2006-espana";
const figure = (number, page) => ({
  label: "Catálogo Yamaha 2C01 · Figura " + number,
  url: catalogue + "#page=" + page,
});

// The illustrated assemblies provide sources without claiming the separately
// listed fasteners or mirrored occurrences are independently modeled.
export const r62006MechanicalSources = {
  engine: {
    label: "Ficha técnica Yamaha YZF-R6 2006",
    url: "https://global.yamaha-motor.com/news/2005/0929/yzf-r6.html",
  },
  "engine-head": figure(1, 8),
  "engine-cover": figure(14, 28),
  intake: figure(9, 20),
  cooling: figure(6, 15),
  radiator: figure(6, 15),
  "cooling-fan": figure(6, 15),
  "left-cooling-fan": figure(6, 15),
  "right-cooling-fan": figure(6, 15),
  "coolant-hoses": figure(6, 15),
  exhaust: figure(12, 24),
  headers: figure(12, 24),
  muffler: figure(12, 24),
  frame: figure(20, 37),
  fender: figure(21, 39),
  "rear-fender": figure(21, 39),
  swingarm: figure(23, 43),
  "rear-suspension": figure(24, 45),
  "front-suspension": figure(26, 47),
  tank: figure(27, 49),
  seat: figure(28, 52),
  "front-wheel": figure(29, 53),
  "front-brake": figure(30, 54),
  "front-disc": figure(30, 54),
  "front-disc-left": figure(30, 54),
  "front-disc-right": figure(30, 54),
  "front-caliper": figure(30, 54),
  "front-caliper-left": figure(30, 54),
  "front-caliper-right": figure(30, 54),
  "rear-wheel": figure(31, 55),
  "rear-brake": figure(32, 57),
  "rear-disc": figure(32, 57),
  "rear-caliper": figure(32, 57),
  controls: figure(33, 58),
  nose: figure(37, 66),
  headlights: figure(43, 77),
  windscreen: figure(37, 66),
  "left-panel": figure(38, 69),
  "right-panel": figure(38, 69),
  belly: figure(38, 69),
  piston: figure(2, 9),
  crankshaft: figure(2, 9),
  "connecting-rod": figure(2, 9),
  valves: figure(3, 10),
  camshaft: figure(4, 12),
};

export const r62006OemOccurrences = [
  {
    figure: 1,
    position: 1,
    number: "2C0-11101-00",
    componentId: "engine-head",
  },
  { figure: 6, position: 9, number: "2C0-12461-00", componentId: "radiator" },
  {
    figure: 6,
    position: 10,
    number: "2C0-12405-00",
    componentId: "left-cooling-fan",
  },
  {
    figure: 6,
    position: 11,
    number: "2C0-12405-10",
    componentId: "right-cooling-fan",
  },
  { figure: 12, position: 1, number: "2C0-14610-00", componentId: "headers" },
  { figure: 12, position: 4, number: "2C0-14753-00", componentId: "muffler" },
  { figure: 27, position: 1, number: "2C0-Y2410-00-01", componentId: "tank" },
  {
    figure: 30,
    position: 1,
    number: "2C0-2581T-00",
    componentId: "front-disc-left",
    label: "Disco izquierdo en 3D",
  },
  {
    figure: 30,
    position: 1,
    number: "2C0-2581T-00",
    componentId: "front-disc-right",
    label: "Disco derecho en 3D",
  },
  {
    figure: 30,
    position: 3,
    number: "2C0-2580T-00",
    componentId: "front-caliper-left",
  },
  {
    figure: 30,
    position: 14,
    number: "2C0-2580U-00",
    componentId: "front-caliper-right",
  },
  { figure: 32, position: 1, number: "5SL-2582W-00", componentId: "rear-disc" },
  {
    figure: 32,
    position: 3,
    number: "2C0-2580W-00",
    componentId: "rear-caliper",
  },
  {
    figure: 43,
    position: 2,
    number: "2C0-84303-00",
    componentId: "headlights",
  },
];
