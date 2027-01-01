import {fitCanvas, randomFrom, TAU} from './core.js';
import {tr} from './i18n.js';

const wrappers = [
  ['#cb5661', '#ffc2a2', '#643240', 'band', tr('Red rocket with light bands', 'Rote Rakete mit hellen Bändern')],
  ['#607db1', '#e1e9ff', '#303c70', 'dots', tr('Blue rocket with dots', 'Blaue Rakete mit Punkten')],
  ['#cf9446', '#ffe1a3', '#734634', 'grid', tr('Yellow checkered rocket', 'Gelbe Rakete mit Karos')],
  ['#439792', '#b6e4c9', '#245053', 'band', tr('Turquoise rocket with light bands', 'Türkise Rakete mit hellen Bändern')],
  ['#8965a1', '#e7ccf2', '#49365d', 'dash', tr('Purple rocket with light dashes', 'Lila Rakete mit hellen Strichen')],
  ['#cc7650', '#ffe0af', '#703b35', 'dots', tr('Orange rocket with dots', 'Orangefarbene Rakete mit Punkten')],
  ['#c86296', '#ffceda', '#733958', 'band', tr('Pink rocket with light bands', 'Rosa Rakete mit hellen Bändern')],
  ['#71945d', '#dfedb4', '#3e5a44', 'grid', tr('Green checkered rocket', 'Grüne Rakete mit Karos')],
  ['#9b6774', '#f8dfc7', '#523b51', 'dots', tr('Burgundy rocket with dots', 'Bordeauxrote Rakete mit Punkten')],
  ['#6b7b9d', '#c4e7ed', '#353e5a', 'dash', tr('Slate-blue rocket with light dashes', 'Graublaue Rakete mit hellen Strichen')],
  ['#b472a6', '#fbe3c2', '#593855', 'grid', tr('Firework battery in a purple box', 'Feuerwerksbatterie in einer violetten Schachtel')],
  ['#bb9255', '#fde2a9', '#60503d', 'dash', tr('Gold rocket with light dashes', 'Goldene Rakete mit hellen Strichen')],
  ['#70a4a7', '#f2e7cb', '#3c5a62', 'dots', tr('Mint rocket with dots', 'Mintfarbene Rakete mit Punkten')],
  ['#ce685d', '#fff2c7', '#733f49', 'grid', tr('Coral checkered rocket', 'Korallenrote Rakete mit Karos')],
  ['#b86b54', '#ffd69a', '#66413b', 'grid', tr('Firework battery in a rust-colored box', 'Feuerwerksbatterie in einer rotbraunen Schachtel')],
  ['#56876b', '#efc175', '#304d40', 'grid', tr('Green dragon rocket', 'Grüne Drachenrakete')],
  ['#a575b8', '#ffe1fb', '#5a4579', 'band', tr('Pastel unicorn rocket', 'Pastellfarbene Einhornrakete')],
  ['#7252ae', '#ffd6f8', '#372050', 'dots', tr('Purple butterfly rocket with patterned wings', 'Violette Schmetterlingsrakete mit gemusterten Flügeln')],
  ['#bc5928', '#ffc069', '#532e37', 'band', tr('Orange screwdriver rocket with a silver tip', 'Orangefarbene Schraubendreherrakete mit silberner Spitze')],
  ['#429066', '#ecda7d', '#2c5948', 'grid', tr('Green turtle rocket with a golden shell', 'Grüne Schildkrötenrakete mit goldenem Panzer')],
  ['#849bad', '#ffe398', '#445666', 'dash', tr('Cockatiel rocket with a yellow crest and orange cheeks', 'Nymphensittich-Rakete mit gelber Haube und orangefarbenen Wangen')],
  ['#bc4633', '#ffb754', '#702e37', 'band', tr('Red rocket with a flame-shaped cap', 'Rote Rakete mit einer Flamme als Spitze')],
  ['#5a91b4', '#b6eafb', '#345776', 'dash', tr('Silver-blue shark rocket with a dorsal fin', 'Silberblaue Hai-Rakete mit Rückenflosse')],
  ['#793981', '#ffb484', '#301a44', 'grid', tr('Purple monster rocket with horns and glowing eyes', 'Violette Monster-Rakete mit Hörnern und leuchtenden Augen')]
];

export function wrapper(index) {
  return wrappers[index % wrappers.length];
}

function paper(ctx, x, y, width, height, style) {
  const [ink, highlight, shade, pattern] = style;
  const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
  gradient.addColorStop(0, shade);
  gradient.addColorStop(.21, ink);
  gradient.addColorStop(.43, ink);
  gradient.addColorStop(.52, highlight);
  gradient.addColorStop(.67, ink);
  gradient.addColorStop(1, shade);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width, height);
  ctx.save();
  ctx.globalAlpha = .68;
  ctx.fillStyle = highlight;
  ctx.strokeStyle = highlight;
  ctx.lineWidth = .9;
  for (let row = y + 6; row < y + height; row += 11) {
    if (pattern === 'band') {
      ctx.fillRect(x, row, width, 2.4);
      continue;
    }
    for (let col = x + 5; col < x + width; col += 9) {
      if (pattern === 'dots') {
        ctx.beginPath();
        ctx.arc(col, row, 1.25, 0, TAU);
        ctx.fill();
      } else if (pattern === 'grid') {
        ctx.strokeRect(col, row - 3, 5, 5);
      } else {
        ctx.fillRect(col, row + (col % 3), 5, 1.3);
      }
    }
  }
  ctx.restore();
  const texture = randomFrom(829);
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = i % 2 ? '#f5e1c41a' : '#1f132222';
    ctx.fillRect(x + texture() * width, y + texture() * height, 1 + texture() * 3, .65);
  }
  ctx.fillStyle = '#fff1c94f';
  ctx.fillRect(x, y + 2, width, 1);
  ctx.fillStyle = '#261a2c68';
  ctx.fillRect(x, y + height - 4, width, 3);
}

// Small paper emblems echo a burst without showing what it will look like.
function emblem(ctx, x, y, radius, style, shape) {
  const [, light, dark] = style;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius / 16, radius / 16);
  ctx.fillStyle = '#fff2ce';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.15;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -9);
  ctx.quadraticCurveTo(-8, -17, 0, -16);
  ctx.quadraticCurveTo(10, -17, 15, -9);
  ctx.lineTo(13, 9);
  ctx.quadraticCurveTo(0, 18, -13, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = dark;
  ctx.fillStyle = light;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  switch (shape) {
    case 'peony':
    case 'chrysanthemum': {
      const petals = shape === 'peony' ? 5 : 8;
      for (let i = 0; i < petals; i++) {
        const a = i * TAU / petals;
        const x = Math.cos(a) * 5, y = Math.sin(a) * 5;
        ctx.moveTo(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5);
        ctx.ellipse(x, y, 4.5, 2.4, a, 0, TAU);
      }
      break;
    }
    case 'ring':
      ctx.ellipse(0, 0, 10, 4.7, -.42, 0, TAU);
      ctx.moveTo(6, -6);
      ctx.lineTo(9, -9);
      break;
    case 'willow':
    case 'palm': {
      const palm = shape === 'palm';
      ctx.moveTo(-2, 9);
      ctx.quadraticCurveTo(1, 2, 1, -6);
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(1, -6);
        ctx.quadraticCurveTo(i * 4, palm ? -12 : -7 - Math.abs(i), i * 4.6, palm ? i * i - 5 : 7);
      }
      break;
    }
    case 'salute':
      ctx.moveTo(2, -11);
      ctx.lineTo(-7, 2);
      ctx.lineTo(-.5, 1);
      ctx.lineTo(-3, 10);
      ctx.lineTo(8, -3);
      ctx.lineTo(2, -2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'spiral':
      for (let i = 0; i <= 36; i++) {
        const a = i * .235, r = i * .267;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      break;
    case 'comet':
      ctx.moveTo(-10, 7);
      ctx.quadraticCurveTo(-5, 3, 5, -4);
      ctx.moveTo(-6, 8);
      ctx.lineTo(4, -1);
      ctx.moveTo(11, -5);
      ctx.arc(7, -5, 4, 0, TAU);
      break;
    case 'crossette':
      for (const [x, y] of [[-5, -3], [5, 3]]) {
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x, y + 4);
      }
      break;
    case 'aurora':
      for (let y = -5; y <= 5; y += 5) {
        ctx.moveTo(-10, y + 2);
        ctx.bezierCurveTo(-4, y - 9, 3, y + 9, 10, y - 2);
      }
      break;
    case 'crackle':
    case 'battery':
      for (const [x, y, r] of [[-7, 2, 2.6], [0, -5, 2], [6, 4, 3.2], [1, 7, .9], [8, -5, 1]]) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
      break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10 - Math.PI / 2;
        const r = i % 2 ? 4.7 : 10;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'heart':
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-21, -6, -5, -13, 0, -6);
      ctx.bezierCurveTo(5, -13, 21, -6, 0, 8);
      ctx.fill();
      break;
    case 'smiley_geo':
      ctx.arc(0, 0, 9, .24, Math.PI - .24);
      ctx.moveTo(-4, -4);
      ctx.lineTo(-4, -3);
      ctx.moveTo(4, -4);
      ctx.lineTo(4, -3);
      break;
  }
  ctx.stroke();
  ctx.restore();
}

function creatureRocket(ctx, style, dragon) {
  const [ink, light, dark] = style;
  ctx.fillStyle = dragon ? '#75504b' : '#f495c6';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (dragon) {
    ctx.moveTo(-14, -58);
    ctx.lineTo(-38, -75);
    ctx.quadraticCurveTo(-34, -60, -43, -51);
    ctx.quadraticCurveTo(-25, -54, -33, -29);
    ctx.lineTo(-13, -39);
  } else {
    ctx.moveTo(-9, -103);
    ctx.bezierCurveTo(-44, -98, -19, -67, -34, -54);
    ctx.bezierCurveTo(-44, -37, -23, -29, -11, -56);
    ctx.lineTo(3, -95);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-20, -65, 40, 65, 7);
  ctx.clip();
  paper(ctx, -20, -65, 40, 65, style);
  ctx.restore();

  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-14, -92);
  ctx.lineTo(-25, dragon ? -119 : -110);
  ctx.quadraticCurveTo(-8, -112, -5, -96);
  if (!dragon) {
    ctx.lineTo(7, -103);
    ctx.lineTo(16, -131);
    ctx.lineTo(21, -98);
  } else {
    ctx.lineTo(5, -114);
    ctx.lineTo(12, -97);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const head = ctx.createLinearGradient(-24, -98, 26, -68);
  head.addColorStop(0, ink);
  head.addColorStop(.68, light);
  head.addColorStop(1, dragon ? '#e5a564' : '#ffeaf8');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(-21, -66);
  ctx.quadraticCurveTo(-27, -98, -5, -102);
  ctx.quadraticCurveTo(13, -102, 20, -87);
  ctx.quadraticCurveTo(36, -89, 34, -76);
  ctx.quadraticCurveTo(29, -65, 12, -70);
  ctx.quadraticCurveTo(-3, -58, -21, -66);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(10, -86, 3.4, 0, TAU);
  ctx.moveTo(28.5, -81);
  ctx.arc(27, -81, 1.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff4ce';
  ctx.fillRect(10, -88, 1.5, 1.5);
}

function butterflyRocket(ctx, style) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const wing = ctx.createLinearGradient(2, -60, 41, -96);
    wing.addColorStop(0, '#f89de0');
    wing.addColorStop(.55, '#9e77ed');
    wing.addColorStop(1, '#66cced');
    ctx.fillStyle = wing;
    ctx.strokeStyle = '#edd7fb';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, -64);
    ctx.bezierCurveTo(13, -96, 43, -111, 44, -91);
    ctx.quadraticCurveTo(47, -79, 32, -68);
    ctx.quadraticCurveTo(44, -52, 33, -42);
    ctx.quadraticCurveTo(17, -31, 7, -55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f9c9f8';
    ctx.beginPath();
    ctx.moveTo(9, -64);
    ctx.quadraticCurveTo(22, -78, 35, -89);
    ctx.moveTo(13, -60);
    ctx.quadraticCurveTo(24, -61, 32, -52);
    ctx.stroke();
    for (const [x, y, radius] of [[34, -88, 5], [28, -50, 3.4]]) {
      ctx.fillStyle = '#fff2ac';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#4c3778';
      ctx.beginPath();
      ctx.arc(x, y, radius * .57, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-13, -78, 26, 78, 8);
  ctx.clip();
  paper(ctx, -13, -78, 26, 78, style);
  ctx.restore();
  ctx.fillStyle = '#f6c6e8';
  ctx.beginPath();
  ctx.ellipse(0, -77, 12, 16, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffd8ef';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3, -86);
    ctx.quadraticCurveTo(side * 5, -103, side * 13, -107);
    ctx.stroke();
  }
}

function screwdriverRocket(ctx, style) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-24, -65, 48, 65, 13);
  ctx.clip();
  paper(ctx, -24, -65, 48, 65, style);
  ctx.fillStyle = '#522f3a';
  for (const x of [-16, -6, 6, 16]) {
    ctx.beginPath();
    ctx.roundRect(x - 1.8, -54, 3.6, 43, 1.8);
    ctx.fill();
  }
  ctx.restore();
  const metal = ctx.createLinearGradient(-10, 0, 10, 0);
  metal.addColorStop(0, '#5e6787');
  metal.addColorStop(.45, '#ecf6ff');
  metal.addColorStop(1, '#869aaf');
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.moveTo(-7, -65);
  ctx.lineTo(-7, -106);
  ctx.lineTo(-11, -115);
  ctx.lineTo(-11, -122);
  ctx.lineTo(11, -122);
  ctx.lineTo(11, -115);
  ctx.lineTo(7, -106);
  ctx.lineTo(7, -65);
  ctx.closePath();
  ctx.fill();
}

function turtleRocket(ctx, style) {
  const [, light, dark] = style;
  ctx.fillStyle = '#77cb9e';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(20, -74);
    ctx.quadraticCurveTo(32, -98, 42, -89);
    ctx.quadraticCurveTo(44, -80, 29, -63);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20, -28);
    ctx.quadraticCurveTo(35, -31, 37, -14);
    ctx.quadraticCurveTo(35, -5, 23, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(0, -103, 14, 17, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#193b38';
  for (const x of [-5, 5]) {
    ctx.beginPath();
    ctx.arc(x, -111, 2.1, 0, TAU);
    ctx.fill();
  }

  const shell = ctx.createLinearGradient(-24, -77, 26, -15);
  shell.addColorStop(0, '#d7e58c');
  shell.addColorStop(.51, '#819d51');
  shell.addColorStop(1, '#3c6647');
  ctx.fillStyle = shell;
  ctx.strokeStyle = '#e5c777';
  ctx.beginPath();
  ctx.ellipse(0, -51, 29, 42, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = light;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -73);
  ctx.lineTo(13, -65);
  ctx.lineTo(14, -48);
  ctx.lineTo(0, -39);
  ctx.lineTo(-14, -48);
  ctx.lineTo(-13, -65);
  ctx.closePath();
  ctx.moveTo(0, -73);
  ctx.lineTo(0, -89);
  ctx.moveTo(13, -65);
  ctx.lineTo(25, -68);
  ctx.moveTo(14, -48);
  ctx.lineTo(27, -42);
  ctx.moveTo(0, -39);
  ctx.lineTo(0, -15);
  ctx.moveTo(-14, -48);
  ctx.lineTo(-27, -42);
  ctx.moveTo(-13, -65);
  ctx.lineTo(-25, -68);
  ctx.stroke();
}

function cockatielRocket(ctx, style) {
  const [, light, dark] = style;
  ctx.fillStyle = '#6f8ea5';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -63);
  ctx.quadraticCurveTo(-40, -59, -35, -36);
  ctx.quadraticCurveTo(-31, -15, -16, -24);
  ctx.lineTo(0, -58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-22, -72, 43, 69, 13);
  ctx.clip();
  paper(ctx, -22, -72, 43, 69, style);
  ctx.restore();
  ctx.fillStyle = '#f1f2ea';
  ctx.beginPath();
  ctx.ellipse(-11, -42, 6, 21, .22, 0, TAU);
  ctx.fill();

  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-7, -96);
  ctx.quadraticCurveTo(-11, -116, -29, -125);
  ctx.quadraticCurveTo(-9, -124, 2, -105);
  ctx.quadraticCurveTo(0, -126, -12, -136);
  ctx.quadraticCurveTo(7, -130, 12, -104);
  ctx.quadraticCurveTo(14, -119, 8, -127);
  ctx.quadraticCurveTo(24, -117, 18, -96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(2, -85, 23, 23, -.15, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8b99a';
  ctx.beginPath();
  ctx.moveTo(24, -87);
  ctx.quadraticCurveTo(41, -81, 28, -72);
  ctx.lineTo(23, -78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f67a56';
  ctx.beginPath();
  ctx.arc(9, -79, 6.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#242331';
  ctx.beginPath();
  ctx.arc(12, -91, 2.9, 0, TAU);
  ctx.fill();
}

function flameRocket(ctx, style) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-22, -72, 44, 72, 8);
  ctx.clip();
  paper(ctx, -22, -72, 44, 72, style);
  ctx.restore();

  const fire = ctx.createLinearGradient(0, -135, 0, -68);
  fire.addColorStop(0, '#ff7647');
  fire.addColorStop(.58, '#e05237');
  fire.addColorStop(1, '#ffb14f');
  ctx.fillStyle = fire;
  ctx.strokeStyle = '#ffbd79';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-26, -76);
  ctx.bezierCurveTo(-40, -94, -21, -103, -17, -114);
  ctx.quadraticCurveTo(-20, -98, -10, -95);
  ctx.bezierCurveTo(-13, -114, 5, -119, 1, -136);
  ctx.bezierCurveTo(22, -126, 14, -110, 22, -102);
  ctx.quadraticCurveTo(26, -107, 27, -114);
  ctx.bezierCurveTo(41, -96, 38, -79, 24, -72);
  ctx.quadraticCurveTo(2, -65, -26, -76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe3a2';
  ctx.beginPath();
  ctx.moveTo(-12, -74);
  ctx.bezierCurveTo(-21, -90, 2, -96, 2, -112);
  ctx.bezierCurveTo(18, -102, 9, -91, 20, -85);
  ctx.quadraticCurveTo(16, -69, -12, -74);
  ctx.fill();
}

function sharkRocket(ctx, style) {
  const [, light, dark] = style;
  ctx.fillStyle = '#467b9e';
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -71);
  ctx.quadraticCurveTo(-31, -88, -43, -81);
  ctx.quadraticCurveTo(-36, -65, -18, -52);
  ctx.moveTo(13, -38);
  ctx.quadraticCurveTo(32, -40, 35, -23);
  ctx.quadraticCurveTo(28, -23, 16, -18);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-22, -72, 43, 69, 13);
  ctx.clip();
  paper(ctx, -22, -72, 43, 69, style);
  ctx.fillStyle = '#edf3e6';
  ctx.beginPath();
  ctx.ellipse(14, -38, 9, 29, -.09, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-21, -67);
  ctx.quadraticCurveTo(-29, -85, -11, -99);
  ctx.quadraticCurveTo(7, -114, 29, -110);
  ctx.quadraticCurveTo(36, -104, 31, -97);
  ctx.lineTo(22, -87);
  ctx.quadraticCurveTo(17, -78, 20, -69);
  ctx.quadraticCurveTo(1, -60, -21, -67);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(11, -98, 3.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(30, -94);
  ctx.quadraticCurveTo(19, -94, 12, -86);
  ctx.stroke();
  ctx.fillStyle = '#fff4d8';
  ctx.beginPath();
  ctx.moveTo(20, -91);
  ctx.lineTo(23, -84);
  ctx.lineTo(25, -93);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1.15;
  for (const x of [-10,-5,0]) {
    ctx.beginPath();
    ctx.moveTo(x, -87);
    ctx.quadraticCurveTo(x + 4, -81, x, -75);
    ctx.stroke();
  }
}

function monsterRocket(ctx, style) {
  const [ink, light, dark] = style;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-24, -77, 48, 77, 8);
  ctx.clip();
  paper(ctx, -24, -77, 48, 77, style);
  ctx.restore();

  ctx.fillStyle = light;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.2;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sign * 13, -93);
    ctx.quadraticCurveTo(sign * 12, -117, sign * 33, -130);
    ctx.quadraticCurveTo(sign * 26, -115, sign * 34, -95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(-27, -99);
  ctx.quadraticCurveTo(0, -113, 27, -99);
  ctx.lineTo(32, -82);
  ctx.lineTo(27, -62);
  ctx.quadraticCurveTo(0, -47, -27, -62);
  ctx.lineTo(-32, -82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd960';
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sign * 5, -81);
    ctx.lineTo(sign * 23, -92);
    ctx.quadraticCurveTo(sign * 24, -76, sign * 5, -81);
    ctx.fill();
  }
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(0, -64, 18, 8.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff0d4';
  for (const x of [-12, 6]) {
    ctx.beginPath();
    ctx.moveTo(x, -70);
    ctx.lineTo(x + 2.5, -61);
    ctx.lineTo(x + 6, -70);
    ctx.closePath();
    ctx.fill();
  }
}

const shapedRockets = {
  dragon: (ctx, style) => creatureRocket(ctx, style, true),
  unicorn: (ctx, style) => creatureRocket(ctx, style, false),
  butterfly: butterflyRocket,
  screwdriver: screwdriverRocket,
  turtle: turtleRocket,
  cockatiel: cockatielRocket,
  flame: flameRocket,
  shark: sharkRocket,
  monster: monsterRocket
};

export function drawFirework(ctx, x, y, size, angle, preset) {
  const style = wrapper(preset.wrapperIndex);
  const [ink, highlight, shade] = style;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  if (preset.category === 'batterie') {
    // The box is drawn in three-quarter view and rests on its flat base.
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(36, -43);
    ctx.lineTo(56, -62);
    ctx.lineTo(56, -12);
    ctx.lineTo(36, 7);
    ctx.closePath();
    ctx.fill();
    paper(ctx, -43, -43, 82, 50, style);
    emblem(ctx, -3, -18, 19, style, preset.explosion.shape);
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.moveTo(-43, -43);
    ctx.lineTo(-25, -62);
    ctx.lineTo(56, -62);
    ctx.lineTo(39, -43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ink;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const topX = -28 + col * 15 + row * 6;
        const topY = -48 - row * 8;
        ctx.beginPath();
        ctx.ellipse(topX, topY, 5, 2.8, -.14, 0, TAU);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#fff0bd9e';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-42, -41, 79, 45);
  } else {
    const stick = ctx.createLinearGradient(-3, 0, 3, 0);
    stick.addColorStop(0, '#9d6242');
    stick.addColorStop(.45, '#e1b779');
    stick.addColorStop(1, '#83533a');
    ctx.fillStyle = stick;
    const shaped = shapedRockets[preset.explosion.shape];
    if (shaped) {
      ctx.fillRect(-3, -9, 6, 95);
      shaped(ctx, style);
      ctx.restore();
      return;
    }
    const index = preset.wrapperIndex;
    const proportions = [1.08, .84, 1.19, .9, .78, .97, .87, 1.17, 1.05, .86, 1, 1.09, 1.2, 1.04][index];
    const body = [66, 76, 57, 72, 81, 61, 75, 58, 68, 78, 64, 61, 57, 69][index];
    const cap = [42, 31, 32, 35, 29, 42, 31, 39, 38, 29, 35, 46, 37, 32][index];
    const rounded = [0, 2, 5, 8, 12, 13].includes(index);
    ctx.fillRect(-3, -9, 6, 95);
    ctx.fillStyle = '#f9d09b64';
    ctx.fillRect(-1, 16, 1, 67);
    ctx.scale(proportions, 1);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-22, -body, 44, body, rounded ? 7 : 3);
    ctx.clip();
    paper(ctx, -22, -body, 44, body, style);
    ctx.fillStyle = shade;
    ctx.fillRect(-22, -10, 44, 6);
    ctx.fillStyle = highlight;
    ctx.fillRect(-22, -10, 44, 1.9);
    emblem(ctx, -1, -body * .53, 14.6, style, preset.explosion.shape);
    ctx.restore();
    const cone = ctx.createLinearGradient(-26, 0, 26, 0);
    cone.addColorStop(0, shade);
    cone.addColorStop(.28, ink);
    cone.addColorStop(.45, highlight);
    cone.addColorStop(.75, ink);
    cone.addColorStop(1, shade);
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(-27, -body + 1);
    if (rounded) {
      ctx.bezierCurveTo(-24, -body - cap * .59, -10, -body - cap, 0, -body - cap);
      ctx.bezierCurveTo(10, -body - cap, 24, -body - cap * .59, 27, -body + 1);
    } else {
      ctx.quadraticCurveTo(-12, -body - cap * .54, 0, -body - cap);
      ctx.quadraticCurveTo(12, -body - cap * .54, 27, -body + 1);
    }
    ctx.quadraticCurveTo(0, -body + 7, -27, -body + 1);
    ctx.fill();
    ctx.strokeStyle = '#fff1d397';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-19, -body - 3);
    ctx.quadraticCurveTo(-14, -body - cap * .49, -3, -body - cap + 5);
    ctx.stroke();
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 2.35;
    ctx.beginPath();
    ctx.moveTo(-24, -body + 1);
    ctx.quadraticCurveTo(0, -body + 5, 24, -body + 1);
    ctx.stroke();
  }
  ctx.restore();
}

export function shelfArt(canvas, preset) {
  fitCanvas(canvas, (ctx, width, height) => {
    const battery = preset.category === 'batterie';
    const scale = Math.min(height / (battery ? 104 : shapedRockets[preset.explosion.shape] ? 239 : 221), width / (battery ? 124 : 93));
    const angle = battery ? 0 : [-.12, .10, -.04, .13, -.09, .04, -.11, .13, -.06, -.05, 0, .08, -.04, .11, 0, -.07, .08, .03, -.06, -.06, .08, -.04, .10, -.05][preset.wrapperIndex];
    const x = width * .5;
    const floor = height * .95;
    const shadow = ctx.createRadialGradient(x, 0, 0, x, 0, Math.max(12, width * .38));
    shadow.addColorStop(0, '#140b10d4');
    shadow.addColorStop(1, '#140b1000');
    ctx.save();
    ctx.translate(0, floor);
    ctx.scale(1, .2);
    ctx.fillStyle = shadow;
    ctx.fillRect(0, -width * .5, width, width);
    ctx.restore();
    ctx.shadowColor = '#1c1016aa';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 2;
    drawFirework(ctx, x, floor - scale * (battery ? 9 : 85), scale, angle, preset);
  });
}
