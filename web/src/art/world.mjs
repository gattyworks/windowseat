// The made up country: ten lines, some water and the people who live there.
// The network is the top part, around 0 to 1240. The Long line then runs south to the sea.
import { route, strokes, band, box, noise, CAR } from "./ink.mjs";

export const WIDTH = 8.4;
export const at = (id, name, x, y, side = 1) => ({ id, name, x, y, side });

// Each stop sits on its line. Side says which way the platform faces.
export const LINES = [
  { id: "harbor", name: "Harbor line", color: "blue", points: [[432, 96], [452, 250], [596, 392], [716, 478], [736, 560], [690, 790], [560, 950], [500, 1130]],
    stops: [at("gull", "Gull Steps", 442, 172, 1), at("rope", "Rope Walk", 712, 670, 1), at("mast", "Mast End", 518, 1072, 1)] },
  { id: "long", name: "Long line", color: "red", points: [[930, 40], [926, 190], [850, 300], [842, 470], [806, 640], [792, 770], [852, 880], [846, 1010], [790, 1120], [800, 1290], [905, 1450], [905, 1640], [770, 1800], [745, 2010], [850, 2190], [990, 2350], [985, 2560], [860, 2720], [800, 2900], [880, 3100], [1010, 3240], [1010, 3400], [900, 3560], [890, 3760]],
    stops: [at("lantern", "Lantern Hill", 929, 150, 1), at("mill", "Mill Cross", 845, 390, 1), at("tern", "Tern Quay", 846, 960, 1), at("weir", "Weir Halt", 748, 2000, 1), at("far", "Far Shore", 893, 3650, 1)], runs: ["lantern", "mill"] },
  { id: "orchard", name: "Orchard line", color: "green", top: 60, pull: 25, points: [[1092, 60], [1088, 196], [968, 330], [962, 500], [930, 640], [936, 744, 40], [838, 828, 56], [770, 912], [610, 870], [430, 900], [300, 1010]],
    stops: [at("bough", "Low Bough", 1090, 140, -1), { ...at("cider", "Cider Row", 944, 580, 1), crowd: 13, wide: 130, deep: 62 }, at("pip", "Pip Lane", 372, 948, 1)] },
  { id: "kite", name: "Kite line", color: "plum", points: [[262, 372], [470, 342], [604, 372], [636, 470], [642, 580], [800, 640], [1010, 670], [1210, 690], [1440, 600]],
    stops: [at("string", "String Common", 340, 361, 1), at("tail", "Tail End", 1110, 680, 1)] },
  { id: "fen", name: "Fen line", color: "teal", points: [[196, 520], [330, 540], [446, 640], [520, 740], [690, 716], [900, 800], [1130, 850], [1420, 830]],
    stops: [at("reed", "Reed Bank", 268, 530, 1), at("heron", "Heron Lock", 1020, 826, 1), at("eel", "Eel Point", 1350, 836, 1)] },
  { id: "fen2", name: "Fen line", color: "teal", twin: true, points: [[176, 560], [312, 580], [418, 672], [500, 786], [690, 762], [880, 846], [1120, 896], [1424, 874]],
    stops: [at("reed2", "Reed Bank", 250, 571, 1), at("eel2", "Eel Point", 1340, 886, 1)] },
  { id: "lamp", name: "Lamplight line", color: "orange", points: [[1330, 150], [1240, 280], [1216, 440], [1300, 600], [1276, 770], [1120, 960], [1080, 1130]],
    stops: [at("wick", "Wick Street", 1282, 218, -1), at("ember", "Ember Park", 1262, 526, -1), at("ash", "Ash Yard", 1094, 1068, -1)] },
  { id: "meadow", name: "Meadow line", color: "leaf", points: [[300, 232], [560, 262], [720, 218], [880, 236], [1040, 330], [1200, 356], [1400, 330]],
    stops: [at("clover", "Clover Gate", 380, 241, 1), at("hay", "Hay Turn", 1310, 342, 1)] },
  { id: "quarry", name: "Quarry line", color: "ochre", points: [[250, 790], [380, 772], [560, 1010], [740, 1048], [960, 1010], [1180, 1070], [1390, 1010]],
    stops: [at("flint", "Flint Hill", 330, 779, 1), at("chalk", "Chalk Pit", 1280, 1041, 1)] },
  { id: "berry", name: "Bramble line", color: "berry", points: [[640, 60], [668, 170], [760, 330], [1000, 440], [1130, 560], [1140, 740], [1230, 930], [1400, 1130]],
    stops: [at("thorn", "Thorn Gate", 652, 108, 1), at("jam", "Jam Factory", 1136, 640, 1), at("briar", "Briar Foot", 1340, 1060, 1)] },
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
  // The river comes down from the north, turns west and ends in stepped quays.
  band([[776, 6], [800, 120], [716, 290], [572, 440], [530, 560], [584, 660], [560, 716]], [14, 20, 28, 24, 34, 40, 34], 3, 40),
  band([[572, 704], [474, 704], [474, 762], [410, 762], [410, 832], [338, 832], [338, 884], [262, 884], [262, 940]], [30, 26, 30, 22, 28, 24, 20, 26], 5, 3),
  band([[648, 836], [622, 966]], [36, 32], 7, 3),
  band([[602, 1006], [578, 1108]], [32, 36], 8, 3),
  band([[1004, 556], [1090, 600], [1180, 590], [1290, 662], [1450, 696]], [10, 24, 32, 24, 34], 9, 40),
  { poly: shore(1392, 470, 74, 66, 12) },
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
  phone: { near: { w: 212, h: 250 }, far: { x: 860, y: 800, w: 530, h: 620 } },
  broad: { near: { w: 400, h: 400 }, far: { x: 880, y: 620, w: 900, h: 900 } },
};
export const LEAD = { line: "orchard", stop: "cider", onward: 1, bend: [838, 828] };
