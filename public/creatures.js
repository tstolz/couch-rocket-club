import {clamp, mix, TAU} from './core.js';

const unicorn = [
  [-.91,.73],[-.58,.42],[-.53,.12],[-.68,-.18],[-.55,-.16],
  [-.59,-.41],[-.43,-.34],[-.37,-.66],[-.22,-.47],[-.05,-.51],
  [.48,-1.03],[.22,-.45],[.45,-.29],[.58,-.12],[.87,.04],
  [.98,.27],[.83,.41],[.58,.43],[.38,.33],[.2,.37],
  [.31,.58],[.62,.75],[.19,.88],[-.4,.91],[-.91,.73]
];
let perimeter = 0;
const edges = unicorn.slice(1).map(([endX, endY], i) => {
  const [x, y] = unicorn[i];
  const length = Math.hypot(endX - x, endY - y);
  const edge = {x, y, endX, endY, start: perimeter, length};
  perimeter += length;
  return edge;
});

export function unicornPoint(phase) {
  if (phase > .96) {
    const angle = (phase - .96) * TAU / .04;
    return [.24 + Math.cos(angle) * .052, -.13 + Math.sin(angle) * .04];
  }
  const position = phase / .96 * perimeter;
  const edge = edges.find(segment => position <= segment.start + segment.length) ?? edges.at(-1);
  const fraction = (position - edge.start) / edge.length;
  return [mix(edge.x, edge.endX, fraction), mix(edge.y, edge.endY, fraction)];
}

// These paths are destinations for individual sparks. Nothing fills the silhouette.
const dragonPaths = [
  ['farWing', [
    [.03,-.08],[-.19,-.45],[-.55,-.80],[-1.03,-.94],[-.84,-.74],
    [-.73,-.51],[-1,-.46],[-.73,-.39],[-.59,-.23],[-.81,-.15],
    [-.55,-.13],[-.34,-.03],[.03,-.08]
  ]],
  ['wing', [
    [.12,-.12],[-.08,-.51],[-.36,-.94],[-.57,-1.24],[-.93,-1.35],[-1.31,-1.34],
    [-1.09,-1.18],[-.89,-.97],[-.83,-.76],[-1.05,-.76],[-1.22,-.62],
    [-1.01,-.58],[-.79,-.47],[-.72,-.29],[-.95,-.31],[-1.09,-.20],
    [-.85,-.16],[-.68,-.08],[-.62,.08],[-.39,.06],[.12,-.12]
  ]],
  ['wing', [[.12,-.12],[-.29,-.48],[-.62,-.89],[-1.31,-1.34]]],
  ['wing', [[.12,-.12],[-.30,-.31],[-.63,-.52],[-.89,-.56],[-1.22,-.62]]],
  ['wing', [[.12,-.12],[-.33,-.13],[-.74,-.17],[-1.09,-.20]]],
  ['body', [
    [-.82,.14],[-.54,.02],[-.27,.015],[-.05,-.055],[.17,-.12],[.32,-.21],
    [.42,-.39],[.57,-.48],[.54,-.58],[.45,-.75],[.69,-.61],[.77,-.50],
    [.87,-.54],[.95,-.65],[1.02,-.43],[1.18,-.43],[1.32,-.36],[1.36,-.27],
    [1.19,-.25],[1.10,-.27],[1.05,-.24],[1.18,-.13],[1.29,-.13],[1.19,-.06],
    [1.00,-.07],[.86,-.13],[.76,-.10],[.64,.015],[.42,.19],[.24,.23],
    [.31,.34],[.49,.34],[.56,.39],[.42,.39],[.33,.46],[.27,.39],[.08,.41],
    [-.05,.26],[-.35,.27],[-.45,.38],[-.31,.45],[-.31,.50],[-.44,.50],
    [-.52,.46],[-.66,.35],[-.61,.24],[-.82,.21],[-.82,.14]
  ]],
  ['body', [[1.12,-.26],[1.15,-.18],[1.20,-.25]]],
  ['eye', [[.91,-.365],[.97,-.39],[1.025,-.36],[.97,-.34],[.91,-.365],[.97,-.36]]],
  ['tail', [
    [-.64,.10],[-.92,.17],[-1.22,.29],[-1.50,.33],[-1.73,.27],
    [-1.88,.18],[-1.76,.39],[-2.00,.31],[-2.16,.22],[-2.01,.44],
    [-1.80,.51],[-1.59,.48],[-1.34,.40],[-1.03,.30],[-.83,.24],[-.64,.22]
  ]]
];
let dragonLength = 0;
const dragonEdges = dragonPaths.flatMap(([part, points]) => points.slice(1).map(([endX, endY], i) => {
  const [x, y] = points[i];
  const length = Math.hypot(endX - x, endY - y) * (part === 'eye' ? 3 : 1);
  const edge = {part, x, y, endX, endY, start: dragonLength, length};
  dragonLength += length;
  return edge;
}));

export const DRAGON_DELAY = .72;
const DRAGON_FLIGHT_SECONDS = 2.85;
export const DRAGON_END = DRAGON_DELAY + DRAGON_FLIGHT_SECONDS + .25;

export function dragonPoint(phase) {
  const distance = phase * dragonLength;
  const edge = dragonEdges.find(segment => distance <= segment.start + segment.length) ?? dragonEdges.at(-1);
  const fraction = (distance - edge.start) / edge.length;
  return {x: mix(edge.x, edge.endX, fraction), y: mix(edge.y, edge.endY, fraction), part: edge.part};
}

export function dragonFrame(elapsed, x, y, size, width, height) {
  const time = Math.max(0, elapsed - DRAGON_DELAY);
  const progress = clamp(time / DRAGON_FLIGHT_SECONDS);
  const direction = x < width / 2 ? 1 : -1;
  const edge = direction > 0 ? width + size * 2.5 : -size * 2.5;
  return {
    x: mix(x, edge, progress**1.27),
    y: y - height * (.073 * progress + .017 * Math.sin(progress * Math.PI)),
    size, direction, time,
    flap: Math.sin(time * TAU * 1.63) * clamp(elapsed / .72),
    backFlap: Math.sin(time * TAU * 1.63 - .63) * clamp(elapsed / .72)
  };
}

export function dragonTarget(point, frame) {
  let {x, y} = point;
  if (point.part === 'wing' || point.part === 'farWing') {
    const far = point.part === 'farWing';
    const flap = far ? frame.backFlap : frame.flap;
    const reach = clamp(-x);
    x += reach * flap * (far ? .10 : .16);
    y = -.12 + (y + .12) * (far ? .75 + .47 * flap : .81 + .56 * flap);
  }
  if (point.part === 'tail') {
    const reach = clamp((-x - .62) / 1.52);
    y += Math.sin(frame.time * 8 + x * 3.9) * reach * .29;
  }
  return [frame.x + x * frame.size * frame.direction, frame.y + y * frame.size];
}
