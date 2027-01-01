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

function trace(strokes) {
  let total = 0;
  const segments = strokes.flatMap(([part, color, points]) => points.slice(1).map(([ex, ey], i) => {
    const [x, y] = points[i];
    const length = Math.hypot(ex - x, ey - y);
    const segment = {part, color, x, y, ex, ey, start: total, length};
    total += length;
    return segment;
  }));
  return phase => {
    const at = phase * total;
    const edge = segments.find(seg => at <= seg.start + seg.length) ?? segments.at(-1);
    const t = (at - edge.start) / edge.length;
    return {part: edge.part, color: edge.color, x: mix(edge.x, edge.ex, t), y: mix(edge.y, edge.ey, t)};
  };
}

function oval(x, y, rx, ry) {
  return Array.from({length: 17}, (_, i) => {
    const a = i / 16 * TAU;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });
}

const butterflyWing = trace([
  ['wing', '#f593ed', [[.055,-.14],[.23,-.52],[.46,-.83],[.76,-1.02],[1.08,-1.11],[1.31,-1.05],
    [1.43,-.89],[1.46,-.70],[1.40,-.52],[1.29,-.40],[1.15,-.31],[1.11,-.19],[.94,-.12],[.79,-.08],
    [.95,.07],[1.06,.22],[1.11,.40],[1.04,.55],[.93,.61],[.90,.75],[.79,.83],[.65,.81],[.58,.95],
    [.47,.91],[.41,.77],[.33,.75],[.21,.56],[.13,.35],[.055,.15]]],
  ['wing', '#8be8ff', [[.08,-.13],[.28,-.43],[.55,-.72],[.85,-.89],[1.09,-.91],[1.22,-.81],
    [1.23,-.65],[1.12,-.49],[.89,-.37],[.62,-.25],[.38,-.16],[.09,-.1]]],
  ['wing', '#aa87ff', [[.06,.09],[.30,.09],[.51,.17],[.74,.22],[.88,.36],[.90,.49],
    [.79,.61],[.63,.65],[.46,.60],[.33,.48],[.18,.30],[.06,.09]]],
  ['wing', '#f8a7f0', [[.08,-.04],[.38,-.16],[.66,-.20],[.91,-.16],[1.11,-.19]]],
  ['wing', '#ffc97c', oval(1.05,-.65,.14,.12)],
  ['wing', '#fff1b7', oval(1.05,-.65,.062,.047)],
  ['wing', '#ffbc8f', oval(.67,.43,.115,.10)],
  ['wing', '#fff1b7', oval(.67,.43,.044,.040)]
]);
const butterflyBody = trace([
  ['body', '#fff3c4', [[0,.61],[-.057,.34],[-.078,.06],[-.066,-.24],[-.035,-.44],[.04,-.46],
    [.075,-.30],[.077,-.09],[.055,.29],[0,.61]]],
  ['body', '#fff5db', [[-.03,-.43],[-.087,-.61],[-.22,-.75],[-.29,-.73]]],
  ['body', '#fff5db', [[.03,-.43],[.087,-.61],[.22,-.75],[.29,-.73]]]
]);

function butterflyPoint(phase) {
  if (phase < .10) return butterflyBody(phase / .10);
  const position = (phase - .10) / .45;
  const p = butterflyWing(position % 1);
  return {...p, x: p.x * (position < 1 ? -1 : 1)};
}

const BUTTERFLY_DELAY = .86;
const BUTTERFLY_FLIGHT = 3.05;

function butterflyFrame(elapsed, x, y, size, width, height) {
  const time = Math.max(0, elapsed - BUTTERFLY_DELAY);
  const progress = clamp(time / BUTTERFLY_FLIGHT);
  const bank = Math.sin(time * 2.55) * clamp(time / .4);
  return {
    x: x + width * .071 * Math.sin(progress * Math.PI * 1.53),
    y: mix(y, -size * 1.38, progress**1.67) - height * .012 * Math.sin(time * 7) * progress,
    size: size * (1.13 - progress * .12), bank,
    flap: Math.sin(time * TAU * 1.6 + .42)
  };
}

function butterflyTarget(point, frame) {
  let {x, y} = point;
  if (point.part === 'wing') {
    const side = Math.sign(x);
    const hinge = Math.abs(x) / 1.46;
    x *= .70 + .29 * frame.flap + side * frame.bank * .06;
    y += hinge * (.26 * frame.flap + side * frame.bank * .18);
  }
  return [frame.x + (x - y * frame.bank * .10) * frame.size,
    frame.y + (y + x * frame.bank * .11) * frame.size];
}

const driver = trace([
  ['handle','#ff934b', [[-.28,.24],[-.40,.41],[-.43,.88],[-.35,1.10],[-.20,1.16],
    [.20,1.16],[.35,1.10],[.43,.88],[.40,.41],[.28,.24],[-.28,.24]]],
  ['handle','#ffd167', [[-.21,.42],[-.24,.67],[-.23,.91],[-.19,1.02]]],
  ['handle','#ffd167', [[0,.40],[0,1.04]]],
  ['handle','#ffd167', [[.21,.42],[.24,.67],[.23,.91],[.19,1.02]]],
  ['shaft','#acf0ff', [[-.105,.24],[-.105,-.75],[-.20,-.94],[-.20,-1.06],
    [.20,-1.06],[.20,-.94],[.105,-.75],[.105,.24],[-.105,.24]]],
  ['shaft','#fff3de', [[0,.04],[0,-.69]]]
]);

export function screwdriverPoint(phase) {
  const p = driver(phase);
  return {x: p.x * .64 - p.y * .76, y: p.x * .76 + p.y * .64, color: p.color};
}

const turtleFin = [
  ['fin','#8bfbdb', [[.49,-.41],[.67,-.56],[.88,-.68],[1.09,-.67],[1.18,-.60],
    [1.12,-.46],[.96,-.27],[.78,-.13],[.67,-.09]]],
  ['fin','#95eca8', [[.52,.47],[.70,.47],[.85,.57],[.93,.75],[.85,.82],
    [.72,.77],[.59,.66],[.48,.65]]]
];
const turtle = trace([
  ['shell','#b3f58b', oval(0,.14,.70,.68)],
  ['shell','#ffe489', oval(0,.14,.58,.55)],
  ['shell','#b8e4a0', [[-.58,.12],[-.26,-.04],[-.22,-.32],[0,-.42],[.22,-.32],[.26,-.04],
    [.58,.12],[.44,.42],[.21,.34],[0,.49],[0,.69]]],
  ['shell','#b8e4a0', [[-.44,.42],[-.21,.34],[0,.49],[.21,.34],[.26,-.04],[0,-.17],[-.26,-.04],[-.21,.34]]],
  ['head','#8bfbdb', [[-.20,-.52],[-.24,-.68],[-.28,-.85],[-.22,-1.00],[-.10,-1.09],
    [.08,-1.09],[.23,-1.00],[.28,-.85],[.24,-.68],[.20,-.52]]],
  ['eye','#fff2b1', oval(-.12,-.91,.039,.037)],
  ['eye','#fff2b1', oval(.12,-.91,.039,.037)],
  ['tail','#a0e9a1', [[-.095,.81],[-.043,.97],[.022,1.08],[.085,.84]]],
  ...turtleFin,
  ...turtleFin.map(([part,color,points]) => [part,color,points.map(([x,y])=>[-x,y])])
]);

function turtlePoint(phase) {
  const p = turtle(phase);
  return {...p, x: p.x * .978 - p.y * .208, y: p.x * .208 + p.y * .978};
}

const flamePoint = trace([
  ['edge','#ff6339', [[-.03,1.02],[-.35,.96],[-.61,.80],[-.79,.55],[-.87,.28],
    [-.84,-.06],[-.74,-.35],[-.57,-.61],[-.56,-.35],[-.47,-.23],
    [-.47,-.43],[-.36,-.67],[-.18,-.86],[-.05,-1.03],[-.06,-1.23],
    [.16,-1.04],[.32,-.82],[.43,-.55],[.45,-.26],[.55,.00],
    [.66,-.13],[.67,-.39],[.84,-.16],[.93,.11],[.93,.37],[.83,.65],[.63,.85],
    [.35,.97],[-.03,1.02]]],
  ['middle','#ff9345', [[-.11,.96],[-.43,.78],[-.56,.55],[-.57,.31],
    [-.49,.08],[-.34,-.16],[-.30,.03],[-.22,.13],[-.17,-.13],[-.03,-.33],
    [.07,-.57],[.21,-.37],[.29,-.13],[.28,.13],[.37,.26],[.48,.14],
    [.50,.33],[.46,.60],[.30,.83],[.07,.96],[-.11,.96]]],
  ['core','#ffc35c', [[-.02,.93],[-.23,.84],[-.33,.68],[-.35,.47],[-.27,.28],
    [-.17,.47],[-.11,.30],[.00,.15],[.06,-.04],[.18,.18],[.24,.39],
    [.28,.58],[.18,.81],[-.02,.93]]],
  ['core','#ffe192', [[.015,.82],[-.10,.77],[-.15,.62],[-.11,.47],[.014,.24],
    [.11,.43],[.15,.60],[.116,.74],[.015,.82]]],
  ['core','#fff3c9', [[.018,.43],[-.027,.60],[.033,.72],[.068,.64]]]
]);

export const burstOutlines = {screwdriver: screwdriverPoint, turtle: turtlePoint, flame: flamePoint};

const cockatielPoint = trace([
  ['farWing','#9bc6df', [[.17,-.05],[-.06,-.37],[-.46,-.69],[-.94,-.83],[-1.16,-.76],
    [-1.04,-.61],[-.79,-.56],[-.96,-.44],[-.69,-.38],[-.86,-.24],[-.58,-.21],[-.26,-.04],[.17,-.05]]],
  ['wing','#c8e3f3', [[.19,-.08],[.05,-.38],[-.17,-.68],[-.43,-.97],[-.72,-1.15],[-1.02,-1.21],
    [-1.11,-1.11],[-.96,-.98],[-1.20,-1.04],[-1.29,-.95],[-1.13,-.81],[-1.32,-.87],[-1.35,-.76],
    [-1.15,-.62],[-1.29,-.65],[-1.27,-.53],[-1.03,-.39],[-1.14,-.38],[-.99,-.23],[-.72,-.15],
    [-.56,-.02],[-.30,.069],[.04,.04],[.19,-.08]]],
  ['wing','#fff3df', [[.12,-.12],[-.11,-.33],[-.34,-.53],[-.58,-.62],[-.77,-.60],
    [-.86,-.52],[-.75,-.42],[-.53,-.35],[-.35,-.18],[-.13,-.11],[.12,-.12]]],
  ['wing','#dbeff8', [[.12,-.09],[-.21,-.37],[-.59,-.76],[-.96,-.98]]],
  ['wing','#add3e8', [[.06,-.05],[-.31,-.23],[-.74,-.45],[-1.13,-.81]]],
  ['body','#c6dfec', [[-.72,.11],[-.47,-.025],[-.22,-.085],[.06,-.12],[.30,-.24],
    [.40,-.42],[.58,-.54],[.76,-.55],[.91,-.44],[.986,-.33],
    [1.13,-.25],[1.06,-.21],[1.04,-.13],[.96,-.16],[.881,-.13],
    [.78,-.07],[.69,.06],[.55,.19],[.32,.29],[.08,.33],[-.16,.33],[-.44,.25],[-.72,.24],[-.72,.11]]],
  ['body','#ffe177', [[.46,-.36],[.47,-.53],[.64,-.60],[.81,-.55],[.91,-.43],
    [.98,-.31],[.92,-.17],[.78,-.12],[.65,-.16],[.50,-.24],[.46,-.36]]],
  ['crest','#ffe177', [[.55,-.51],[.46,-.68],[.31,-.88],[.12,-.98],[.35,-.93],[.57,-.77],[.64,-.55]]],
  ['crest','#fff2aa', [[.60,-.54],[.56,-.73],[.49,-.95],[.34,-1.08],[.53,-1.00],[.65,-.82],[.70,-.58]]],
  ['crest','#ffd584', [[.68,-.55],[.70,-.75],[.69,-.96],[.77,-.87],[.80,-.69],[.76,-.56]]],
  ['cheek','#ff864b', oval(.735,-.265,.12,.099)],
  ['cheek','#ffb45f', oval(.735,-.265,.063,.050)],
  ['eye','#fff5dc', oval(.855,-.385,.039,.035)],
  ['tail','#c3d9ee', [[-.52,.11],[-.93,.15],[-1.32,.25],[-1.79,.46],[-1.91,.54],[-1.65,.54],
    [-1.77,.63],[-1.55,.59],[-1.26,.50],[-1.01,.41],[-.72,.32],[-.49,.25]]],
  ['tail','#869fbf', [[-.57,.22],[-1.02,.29],[-1.31,.38],[-1.71,.53]]]
]);

const COCKATIEL_DELAY = .72;
const COCKATIEL_FLIGHT = 2.92;

function cockatielFrame(elapsed, x, y, size, width, height) {
  const time = Math.max(0, elapsed - COCKATIEL_DELAY);
  const progress = clamp(time / COCKATIEL_FLIGHT);
  const direction = x < width / 2 ? 1 : -1;
  const edge = direction > 0 ? width + 2.2 * size : -2.2 * size;
  const beat = time * TAU * 2.38;
  const bank = -.07 * clamp(time / .4) + .11 * Math.sin(time * 2.8) * clamp(time / .35);
  return {
    x: mix(x, edge, progress**1.28),
    y: y - height * (.20 * progress + .052 * Math.sin(progress * Math.PI)) + Math.sin(beat - .9) * size * .046,
    size, direction, time, cosBank: Math.cos(bank), sinBank: Math.sin(bank),
    flap: Math.sin(beat + .23) * clamp(elapsed / .64),
    backFlap: Math.sin(beat - .33) * clamp(elapsed / .64)
  };
}

function cockatielTarget(point, frame) {
  let {x, y} = point;
  if (point.part === 'wing' || point.part === 'farWing') {
    const far = point.part === 'farWing';
    const flap = far ? frame.backFlap : frame.flap;
    const reach = clamp((.18 - x) / 1.53);
    const theta = flap * (far ? .68 : .86) * (.63 + reach * .37);
    const dx = x - .18, dy = y + .09;
    x = .18 + dx * Math.cos(theta) - dy * Math.sin(theta);
    y = -.09 + dx * Math.sin(theta) + dy * Math.cos(theta);
    y += reach * reach * .18 * flap;
  } else if (point.part === 'tail') {
    y += clamp((-x - .5) / 1.4) * .11 * Math.sin(frame.time * 8.5 - x * 2);
  } else if (point.part === 'crest') {
    x += clamp((-y - .51) / .56) * .10 * Math.sin(frame.time * 9.5 - .7);
  }
  const forward = x * frame.cosBank - y * frame.sinBank;
  const down = x * frame.sinBank + y * frame.cosBank;
  return [frame.x + forward * frame.size * frame.direction, frame.y + down * frame.size];
}

const sharkPoint = trace([
  ['body','#86cfe8', [[-1.10,.02],[-.83,-.18],[-.51,-.31],[-.28,-.35],[-.03,-.39],
    [-.12,-.64],[-.37,-.91],[-.13,-.86],[.09,-.72],[.28,-.43],[.56,-.39],
    [.84,-.27],[1.10,-.14],[1.29,-.055],[1.34,.035],[1.22,.11],[1.06,.14],
    [.91,.20],[.65,.30],[.39,.33],[.22,.43],[.04,.72],[-.11,.75],[-.05,.60],
    [-.16,.32],[-.44,.27],[-.73,.19],[-1.10,.09],[-1.10,.02]]],
  ['tail','#71b9ea', [[-1.05,.02],[-1.32,-.13],[-1.56,-.41],[-1.77,-.56],[-1.72,-.34],
    [-1.57,-.10],[-1.36,.06],[-1.52,.23],[-1.60,.42],[-1.60,.53],[-1.43,.44],[-1.25,.25],[-1.05,.09]]],
  ['body','#d8f6ff', [[-.91,.11],[-.57,.14],[-.29,.21],[-.19,.25],[.03,.25],
    [.36,.24],[.61,.20],[.87,.11],[1.20,.045]]],
  ['body','#d8f6ff', [[.16,.34],[.04,.49],[-.06,.63]]],
  ['body','#9ce6f4', [[.39,-.07],[.33,.035],[.39,.13]]],
  ['body','#9ce6f4', [[.47,-.09],[.41,.03],[.46,.11]]],
  ['body','#9ce6f4', [[.55,-.10],[.49,.018],[.54,.088]]],
  ['body','#e8f9ff', [[.72,.13],[.82,.094],[.95,.069],[1.12,.055],[1.23,.063]]],
  ['eye','#fff4c6', oval(.91,-.129,.052,.037)]
]);

const SHARK_DELAY = .74;
const SHARK_SWIM = 3.08;

function sharkFrame(elapsed, x, y, size, width, height) {
  const time = Math.max(0, elapsed - SHARK_DELAY);
  const progress = clamp(time / SHARK_SWIM);
  const direction = x < width / 2 ? 1 : -1;
  const edge = direction > 0 ? width + 2.21 * size : -2.21 * size;
  return {x: mix(x, edge, progress**1.22),
    y: y + height * (.028 * Math.sin(progress * Math.PI * 1.65) - .035 * progress),
    size, direction, time};
}

function sharkTarget(point, frame) {
  const {x, y} = point;
  const bend = clamp((-.30 - x) / 1.47) * Math.sin(frame.time * 10.4 + x * 2.40);
  return [frame.x + (x + (point.part === 'tail' ? bend * .09 : 0)) * frame.size * frame.direction,
    frame.y + (y + bend * .32) * frame.size];
}

const monsterHalf = [
  ['face','#ad72f5', [[0,-.76],[.21,-.85],[.42,-.80],[.59,-.76],[.72,-.58],[.88,-.43],[.90,-.18],
    [.99,.05],[.91,.37],[.83,.56],[.62,.73],[.43,.80],[.16,.81],[0,.83]]],
  ['horn','#ff785e', [[.31,-.80],[.36,-1.02],[.49,-1.18],[.73,-1.33],[.67,-1.06],[.72,-.83],[.64,-.71]]],
  ['face','#7982fa', [[.79,-.56],[1.00,-.66],[1.15,-.54],[.99,-.42],[.92,-.27]]],
  ['face','#c38dfa', [[.77,.20],[.66,.08],[.60,-.04],[.55,.09],[.63,.24]]],
  ['brow','#f28162', [[.17,-.29],[.32,-.39],[.49,-.41],[.67,-.38]]],
  ['glare','#fff09d', [[.17,-.25],[.28,-.27],[.49,-.35],[.64,-.32],[.56,-.17],[.39,-.11],
    [.25,-.15],[.17,-.25]]],
  ['glare','#ffdc6b', oval(.42,-.225,.059,.059)],
  ['face','#ffac85', [[.06,-.07],[.19,.02],[.22,.12],[.095,.13]]],
  ['mouth','#ff825b', [[0,.22],[.20,.20],[.35,.17],[.56,.14],[.66,.21],[.61,.37]]],
  ['teeth','#fff1d2', [[.19,.20],[.22,.28],[.28,.19],[.32,.19],[.38,.38],[.47,.16],[.52,.15],[.57,.29],[.62,.17]]],
  ['jaw','#dd574d', [[.61,.36],[.48,.46],[.28,.52],[.10,.53],[0,.53]]],
  ['jaw','#fff1d2', [[.18,.52],[.25,.421],[.31,.51],[.39,.485],[.44,.34],[.50,.46],[.56,.42],[.57,.363],[.60,.38]]]
];
const monsterPoint = trace([
  ...monsterHalf,
  ...monsterHalf.map(([part,color,points]) => [part,color,points.map(([x,y])=>[-x,y])])
]);

export const MONSTER_DELAY = .78;
const MONSTER_GROWL = 2.55;

function monsterFrame(elapsed, x, y, size, width, height) {
  const time = Math.max(0, elapsed - MONSTER_DELAY);
  const loom = clamp(time / 1.38);
  const retreat = clamp((time - 1.40) / 1.2);
  return {
    x: mix(x, width * .50, loom * .66) + Math.sin(time * 10) * size * .028 * (1 - retreat),
    y: y + height * (.055 * loom - .075 * retreat),
    size: size * (1.13 + .47 * loom - .16 * retreat), time,
    jaw: clamp(time / .25) * (1 - retreat) * (.79 + Math.sin(time * 10.5) * .19),
    fade: 1 - clamp((time - 1.35) / 1.28)**1.28
  };
}

function monsterTarget(point, frame) {
  let {x, y} = point;
  if (point.part === 'jaw') y += frame.jaw * .29;
  if (point.part === 'face') y += clamp((y - .38) / .49) * frame.jaw * .16;
  if (point.part === 'brow') x += Math.sign(x) * frame.jaw * .021;
  return [frame.x + x * frame.size, frame.y + y * frame.size];
}

export const flyingFormations = {
  dragon: {point: dragonPoint, frame: dragonFrame, target: dragonTarget, delay: DRAGON_DELAY, end: DRAGON_END},
  butterfly: {
    point: butterflyPoint, frame: butterflyFrame, target: butterflyTarget,
    delay: BUTTERFLY_DELAY, end: BUTTERFLY_DELAY + BUTTERFLY_FLIGHT + .30
  },
  cockatiel: {
    point: cockatielPoint, frame: cockatielFrame, target: cockatielTarget,
    delay: COCKATIEL_DELAY, end: COCKATIEL_DELAY + COCKATIEL_FLIGHT + .25, trail: .022
  },
  shark: {
    point: sharkPoint, frame: sharkFrame, target: sharkTarget,
    delay: SHARK_DELAY, end: SHARK_DELAY + SHARK_SWIM + .22, trail: .025
  },
  monster: {
    point: monsterPoint, frame: monsterFrame, target: monsterTarget,
    delay: MONSTER_DELAY, end: MONSTER_DELAY + MONSTER_GROWL + .20, trail: .028
  }
};

