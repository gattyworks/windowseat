// The made up country: ten lines, some water and the people who live there.
// The network is the top part, around 0 to 1240. The Long line then runs south to the sea.
import { route, strokes, band, box, noise, CAR } from "./ink.mjs";

export const WIDTH = 8.4;
export const at = (id, name, x, y, side = 1) => ({ id, name, x, y, side });

// Each stop sits on its line. Side says which way the platform faces.
export const LINES = [
  // Everything here grew from one idea: a town that looks at a lake. The Lamplight line walks the shore,
  // the Meadow line crosses the water, and the others come down to it from the hills.
  { id: "harbor", name: "Harbor line", color: "blue", points: [[1470, 214], [1300, 300, 90], [1100, 262, 90], [880, 296, 120], [660, 250, 90], [452, 360, 120], [330, 540, 100], [372, 720, 90], [226, 900]],
    stops: [at("gull", "Gull Steps", 1390, 254, 1), at("rope", "Rope Walk", 760, 280, -1), at("mast", "Mast End", 280, 838, 1)] },
  { id: "long", name: "Long line", color: "red", points: [[566, 36], [574, 190], [648, 372], [622, 560], [690, 716], [832, 812], [852, 960], [846, 1040], [790, 1120], [800, 1290], [905, 1450], [905, 1640], [770, 1800], [745, 2010], [850, 2190], [990, 2350], [985, 2560], [860, 2720], [800, 2900], [880, 3100], [1010, 3240], [1010, 3400], [900, 3560], [890, 3760]],
    stops: [at("lantern", "Lantern Hill", 570, 120, 1), at("mill", "Mill Cross", 630, 480, 1), at("tern", "Tern Quay", 851, 962, 1), at("weir", "Weir Halt", 748, 2000, 1), at("far", "Far Shore", 893, 3650, 1)], runs: ["lantern", "mill"] },
  { id: "orchard", name: "Orchard line", color: "green", points: [[180, 372], [390, 408], [506, 560], [470, 760], [566, 944], [770, 1070], [1000, 1052], [1170, 958], [1430, 1010]],
    stops: [at("bough", "Low Bough", 280, 388, 1), at("cider", "Cider Row", 488, 660, 1), at("pip", "Pip Lane", 1300, 984, 1)] },
  { id: "kite", name: "Kite line", color: "plum", points: [[1404, 60], [1330, 210], [1396, 420], [1300, 610], [1352, 800], [1236, 960], [1246, 1140]],
    stops: [at("string", "String Common", 1366, 134, -1), at("tail", "Tail End", 1241, 1060, -1)] },
  { id: "fen", name: "Fen line", color: "teal", points: [[206, 1100], [400, 986], [640, 1010], [900, 896], [1110, 872], [1270, 740], [1476, 706]],
    stops: [at("reed", "Reed Bank", 300, 1044, 1), at("heron", "Heron Lock", 1010, 884, 1), at("eel", "Eel Point", 1390, 720, 1)] },
  { id: "lamp", name: "Lamplight line", color: "orange", top: 60, pull: 25, points: [[1010, 44], [1126, 170], [1196, 340], [1200, 520], [1176, 664, 96], [1030, 772, 110], [850, 742], [700, 640], [560, 700], [400, 640], [190, 700]],
    stops: [at("ember", "Ember Park", 1068, 106, -1), { ...at("wick", "Wick Street", 1199, 470, -1), crowd: 26, wide: 140, deep: 66 }, at("ash", "Ash Yard", 296, 668, 1)] },
  { id: "meadow", name: "Meadow line", color: "leaf", points: [[764, 40], [792, 196], [912, 380], [900, 560], [972, 720], [1072, 940], [1050, 1150]],
    stops: [at("clover", "Clover Gate", 778, 116, 1), at("hay", "Hay Turn", 1061, 1050, -1)] },
  { id: "quarry", name: "Quarry line", color: "ochre", points: [[196, 210], [262, 420], [232, 560], [390, 860], [520, 900], [600, 1130]],
    stops: [at("flint", "Flint Hill", 228, 312, 1), at("chalk", "Chalk Pit", 566, 1030, 1)] },
  { id: "berry", name: "Bramble line", color: "berry", points: [[190, 270], [360, 128], [700, 168], [980, 128], [1240, 388], [1476, 470]],
    stops: [at("thorn", "Thorn Gate", 440, 138, 1), at("briar", "Briar Foot", 1390, 440, 1)] },
  // Country branches that the Long line crosses on its way south.
  { id: "wold", name: "Wold branch", color: "ochre", far: true, points: [[330, 1500], [620, 1560], [830, 1530], [1080, 1580], [1500, 1520]], stops: [at("wold1", "Wold West", 470, 1530, 1), at("wold2", "Wold East", 1300, 1549, 1)] },
  { id: "dale", name: "Dale branch", color: "teal", far: true, points: [[300, 2330], [640, 2290], [900, 2440], [1180, 2430], [1560, 2320]], stops: [at("dale1", "Dale Foot", 460, 2311, 1), at("dale2", "Dale Head", 1380, 2372, 1)] },
  { id: "moss", name: "Moss branch", color: "plum", far: true, points: [[340, 3080], [660, 3020], [960, 3010], [1240, 3110], [1560, 3060]], stops: [at("moss1", "Moss Side", 500, 3050, 1), at("moss2", "Moss Top", 1400, 3085, 1)] },
];

// A closed shape with an uneven shore, from a middle, two reaches and a seed.
export function shore(x, y, rx, ry, seed, steps = 34) {
  const n = noise(seed);
  return Array.from({ length: steps }, (_, i) => { const a = (i / steps) * Math.PI * 2, k = 1 + 0.2 * n(i / 4.2) + 0.05 * n(i * 1.7 + 40); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
}
export const field = (points, color, seed) => ({ poly: points, color, seed, look: { alpha: 0.2, rim: 0.2, width: 1.6 } });
const WATER = [
  // The lake that the town was built around, the brook that leaves it, and three small ponds in the hills.
  { poly: shore(918, 520, 226, 172, 21, 46) },
  band([[716, 566], [600, 640], [470, 640], [330, 780], [150, 800]], [10, 16, 22, 30, 44], 3, 70),
  { poly: shore(1452, 590, 46, 34, 12) }, { poly: shore(1404, 884, 34, 44, 23) }, { poly: shore(330, 236, 40, 30, 17) },
  // South: fields, a stream, a mere and then the sea.
  field([[960, 1290], [1150, 1262], [1190, 1400], [1010, 1440]], "leaf", 31), field([[1210, 1256], [1330, 1240], [1366, 1376], [1236, 1396]], "ochre", 32), field([[470, 1300], [640, 1330], [612, 1450], [452, 1420]], "ochre", 33),
  band([[300, 1700], [640, 1690], [820, 1760], [1010, 1890], [1300, 1880], [1640, 1960]], [18, 24, 34, 40, 34, 28], 12, 60),
  { poly: shore(1220, 2150, 150, 88, 14) },
  field([[440, 2030], [590, 2000], [620, 2130], [470, 2166]], "leaf", 34),
  band([[320, 2620], [600, 2640], [700, 2600], [980, 2640], [1240, 2730], [1620, 2700]], [16, 22, 26, 30, 26, 20], 15, 50),
  { poly: shore(600, 2872, 96, 70, 16) },
  field([[1120, 2850], [1300, 2820], [1340, 2960], [1160, 2990]], "ochre", 35), field([[1080, 3300], [1220, 3280], [1262, 3420], [1110, 3440]], "leaf", 36), field([[560, 3240], [720, 3220], [740, 3360], [586, 3390]], "leaf", 37),
  [[-400, 3850], [200, 3806], [430, 3770], [560, 3700], [700, 3738], [800, 3834], [1010, 3856], [1130, 3780], [1290, 3790], [1420, 3710], [1800, 3690], [2400, 3730], [2400, 4700], [-400, 4700]],
];

export function build(allLines = LINES, allWater = WATER) {
  const lines = allLines.map((line, i) => {
    const path = route(line.points, { radius: line.radius ?? 78, seed: 40 + i * 17, wobble: line.wobble ?? 2.2 });
    const reach = (((line.cars ?? CAR.cars) * (CAR.long + CAR.gap) - CAR.gap) * (line.k ?? 1)) / 2 + 9;
    const stops = line.stops.map((stop) => {
      const s = line.off ? path.near(stop.x, stop.y) : Math.min(path.length - reach, Math.max(reach, path.near(stop.x, stop.y))), [x, y] = path.at(s), a = path.angle(s, 30);
      return { ...stop, s, x, y, a, px: x - Math.sin(a) * 27 * stop.side, py: y + Math.cos(a) * 27 * stop.side };
    }).sort((a, b) => a.s - b.s);
    const inks = strokes(path, line.wide ?? WIDTH, 100 + i * 31).map((ink) => ({ ...ink, box: box(ink.poly) }));
    return { ...line, path, stops, inks };
  });
  const water = allWater.map((w) => (Array.isArray(w) ? { poly: w } : w)).map((w, i) => ({ seed: i + 1, ...w, poly: soften(w.poly), box: box(w.poly) }));
  return { lines, water, byId: Object.fromEntries(lines.map((l) => [l.id, l])) };
}
// Long straight edges in a wash get a small shake, as a loaded brush would leave.
function soften(poly) {
  const out = [];
  poly.forEach(([x, y], i) => {
    const [nx, ny] = poly[(i + 1) % poly.length], d = Math.hypot(nx - x, ny - y), n = Math.max(1, Math.round(d / 16));
    for (let k = 0; k < n; k++) { const t = k / n, h = k ? Math.sin((x + y) * 3.1 + k * 2.4) * 1.5 : 0; out.push([x + (nx - x) * t - ((ny - y) / d) * h, y + (ny - y) * t + ((nx - x) / d) * h]); }
  });
  return out;
}
// How much of the country each first view shows, in world units. Phones get a narrower piece, so cars and people stay large.
// near is the platform where the story opens. bend is where its last carriage has turned the corner.
export const VIEWS = {
  phone: { near: { w: 212, h: 250 }, far: { x: 1010, y: 640, w: 540, h: 640 } },
  broad: { near: { w: 400, h: 400 }, far: { x: 900, y: 600, w: 940, h: 940 } },
};
// How many ticks have passed before the first drawing. At this moment no other train is in the way of the opening.
export const WARM = 150;
export const LEAD = { line: "lamp", stop: "wick", onward: 1, bend: [1080, 748] };
