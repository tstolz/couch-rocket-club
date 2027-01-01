import {TAU, clamp, mix, fitCanvas, randomFrom, clock} from './core.js';
import {burstOutlines, flyingFormations, DRAGON_DELAY, MONSTER_DELAY, unicornPoint} from './creatures.js';
import {BurstSparks} from './burst-sparks.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgbCache = new Map();
const BLOOM_SPEED = .61;
const BURST_LIFETIME = 4.65 / BLOOM_SPEED;
const SOUND_TRAVEL_MS = 210;
const HORIZON = .914;
const jetRandom = randomFrom(38102);
const jet = Array.from({length: 40}, () => ({
  sideways: jetRandom() * 2 - 1,
  speed: 43 + jetRandom() * 110,
  life: .24 + jetRandom() * .39,
  light: jetRandom()
}));
const smokeTextures = new Map();
const sparkTextures = new Map();

function rgb(hex) {
  if (!rgbCache.has(hex)) {
    rgbCache.set(hex, [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(','));
  }
  return rgbCache.get(hex);
}

function vector(shape, i, count, rnd) {
  const phase = i / count;
  const angle = TAU * phase;
  const jitter = () => (rnd() - .5) * .065;
  let a = rnd() * TAU;
  let magnitude = Math.sqrt(rnd());
  let x, y;
  switch (shape) {
    case 'unicorn': {
      const [x, y] = unicornPoint(phase);
      return [x + jitter() * .25, y + jitter() * .25];
    }
    case 'dragon':
    case 'peony': {
      const depth = 2 * rnd() - 1;
      magnitude = Math.sqrt(1 - depth * depth) * (.83 + rnd() * .24);
      break;
    }
    case 'ring':
      a = angle + jitter();
      magnitude = .97 + jitter();
      return [Math.cos(a) * magnitude, Math.sin(a) * magnitude * .72 + Math.cos(a) * .13];
    case 'heart':
      return [.064 * Math.sin(angle)**3 * 16 + jitter(),
        -.061 * (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) -
          2 * Math.cos(3 * angle) - Math.cos(4 * angle)) + jitter()];
    case 'star': {
      const spoke = phase * 10;
      const j = Math.floor(spoke);
      const r1 = j % 2 ? .4 : 1;
      const r2 = j % 2 ? 1 : .4;
      const a1 = j * TAU / 10 - Math.PI / 2;
      const a2 = (j + 1) * TAU / 10 - Math.PI / 2;
      return [mix(Math.cos(a1) * r1, Math.cos(a2) * r2, spoke % 1) + jitter(),
        mix(Math.sin(a1) * r1, Math.sin(a2) * r2, spoke % 1) + jitter()];
    }
    case 'smiley_geo':
      if (phase < .67) {
        a = phase / .67 * TAU;
        return [Math.cos(a) * .93 + jitter(), Math.sin(a) * .93 + jitter()];
      }
      if (phase < .82) return [i % 2 ? .29 + jitter() * 2 : -.29 + jitter() * 2, -.22 + jitter() * 2];
      a = .35 + (phase - .82) / .18 * (Math.PI - .7);
      return [Math.cos(a) * .51 + jitter(), Math.sin(a) * .43 + jitter()];
    case 'spiral':
      magnitude = .12 + .9 * phase;
      a = i % 4 * TAU / 4 + phase * 5 + jitter() * .6;
      break;
    case 'palm': {
      const frond = i % 11;
      a = Math.PI + .03 + frond / 10 * (Math.PI - .06) + jitter() * .9;
      magnitude = .42 + phase * .72;
      return [Math.cos(a) * magnitude, Math.sin(a) * magnitude * .92 + jitter()];
    }
    case 'aurora':
      x = phase * 2.45 - 1.22;
      y = Math.sin(x * 3.15) * .32 + Math.sin(x * 6.1) * .10 + jitter() * 2.8;
      return [x, y + ((i % 6) - 3) * .07];
    case 'comet':
      a = i % 12 * TAU / 12 + jitter() * 2.1;
      magnitude = .37 + .78 * magnitude;
      break;
    case 'crossette':
      a = (i % 12) * TAU / 12 + jitter() * .7;
      magnitude = .62 + .28 * magnitude;
      break;
    case 'willow':
      magnitude = .25 + .73 * magnitude;
      break;
    case 'chrysanthemum':
      a = i % 46 * TAU / 46 + jitter() * .52;
      magnitude = .24 + .86 * magnitude;
      break;
    case 'battery':
      a = i % 24 * TAU / 24 + jitter() * 2;
      break;
    case 'crackle':
      a = i % 19 * TAU / 19 + jitter() * 3.3;
      break;
    case 'salute':
      magnitude = .42 + .91 * magnitude;
      break;
    default:
      break;
  }
  return [Math.cos(a) * magnitude, Math.sin(a) * magnitude];
}

function particles(explosion, seed, quantity = explosion.particleCount, phase = '') {
  const rnd = randomFrom(seed);
  const type = explosion.shape;
  const palette = explosion.palette;
  const flying = flyingFormations[type];
  const outline = burstOutlines[type];
  return Array.from({length: quantity}, (_, i) => {
    const figure = outline?.(i / quantity);
    const [x, y] = figure ? [figure.x + (rnd() - .5) * .014, figure.y + (rnd() - .5) * .014]
      : vector(phase === 'split' ? 'ring' : type, i, quantity, rnd);
    const long = outline || ['willow', 'palm', 'aurora', 'unicorn', 'butterfly', 'cockatiel'].includes(type);
    const colorIndex = type === 'spiral' ? i % 4 :
      (type === 'aurora' || type === 'unicorn') ? Math.floor(i / quantity * palette.length + rnd() * .55) % palette.length :
      (i * 13 + Math.floor(rnd() * palette.length)) % palette.length;
    const formation = flying && i % 7 !== 0 ? flying.point(i / quantity) : null;
    return {
      x, y, formation,
      color: rgb(formation?.color ?? figure?.color ?? palette[colorIndex]),
      size: .7 + rnd() * 1.4,
      life: (long ? 2.75 : 1.55) + rnd() * (long ? 1.55 : 1.13),
      tail: outline ? .072 + rnd() * .08 : (long ? .36 : type === 'salute' ? .055 : .13) + rnd() * (long ? .36 : .15),
      shimmer: rnd() * 200,
      flash: rnd(),
      drag: (type === 'unicorn' || outline) ? .98 + rnd() * .04 : .86 + rnd() * .28,
      drift: (rnd() - .22) * ((type === 'unicorn' || outline) ? .012 : .063)
    };
  });
}

function trajectory(p, explosion, t, scale) {
  const resistance = (.8 + explosion.drag * 2) * p.drag;
  const expansion = (1 - Math.exp(-t * resistance)) / resistance;
  return [scale * (p.x * explosion.spread * expansion + p.drift * t**1.4),
    p.y * scale * explosion.spread * expansion + scale * explosion.gravity * t * t * .076];
}

function sparkTexture(color) {
  if (sparkTextures.has(color)) return sparkTextures.get(color);
  const texture = document.createElement('canvas');
  texture.width = texture.height = 32;
  const ctx = texture.getContext('2d');
  const bloom = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  bloom.addColorStop(0, '#fff7df');
  bloom.addColorStop(.15, 'rgba(' + color + ',.98)');
  bloom.addColorStop(.31, 'rgba(' + color + ',.59)');
  bloom.addColorStop(.56, 'rgba(' + color + ',.18)');
  bloom.addColorStop(1, 'transparent');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, 32, 32);
  sparkTextures.set(color, texture);
  return texture;
}

function drawParticles(ctx, burst, t, scale, poster = false) {
  if (t < 0 || t > 4.65) return;
  const {x, y, explosion} = burst;
  const pixelScale = clamp(scale / 440, .56, 1.65);
  const sparks = poster ? null : new BurstSparks(t / BLOOM_SPEED, scale);
  const locate = (particle, birth) => {
    const [dx, dy] = trajectory(particle, explosion, birth * BLOOM_SPEED, scale);
    return [x + dx, y + dy];
  };
  ctx.lineCap = 'round';
  for (const p of burst.particles) {
    if (t >= p.life) continue;
    const age = t / p.life;
    const shimmer = .69 + .31 * Math.sin(17 * t + p.shimmer)**2;
    const sparkle = explosion.crackling && Math.sin(t * (36 + p.shimmer / 3) + p.shimmer) > .89;
    const strength = clamp((1 - age)**.65 * shimmer * (sparkle ? 1.8 : 1));
    const [dx, dy] = trajectory(p, explosion, t, scale);
    const [px, py] = trajectory(p, explosion, Math.max(0, t - p.tail), scale);
    const [mx, my] = trajectory(p, explosion, Math.max(0, t - p.tail * .42), scale);
    const endX = x + dx, endY = y + dy;
    const dot = p.size * pixelScale * (sparkle ? 1.65 : 1);
    const fadingColor = age > .69 && !poster ? '230,127,62' : p.color;
    ctx.strokeStyle = 'rgba(' + fadingColor + ',' + strength * .21 + ')';
    ctx.lineWidth = Math.max(.39, dot * .59);
    ctx.beginPath();
    ctx.moveTo(x + px, y + py);
    ctx.quadraticCurveTo(x + mx, y + my, endX, endY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(' + p.color + ',' + strength * .72 + ')';
    ctx.lineWidth = Math.max(.52, dot * .67);
    ctx.beginPath();
    ctx.moveTo(x + mx, y + my);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    const radius = dot * (sparkle ? 2.45 : 1.83) + .4;
    ctx.globalAlpha = strength;
    ctx.drawImage(sparkTexture(fadingColor), endX - radius, endY - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
    sparks?.scatter(p, locate, strength);
  }
  sparks?.draw(ctx);
}

function flyingLocation(p, burst, elapsed, scale, frame, target) {
  const [dx, dy] = trajectory(p, burst.explosion, elapsed * BLOOM_SPEED, scale);
  const x = burst.x + dx, y = burst.y + dy;
  if (!p.formation) return [x, y];
  const blend = clamp((elapsed - .11 - p.flash * .18) / .64);
  const ease = blend * blend * (3 - 2 * blend);
  const [tx, ty] = target(p.formation, frame);
  const grain = clamp(scale / 330, 1, 2.8);
  return [mix(x, tx + Math.sin(p.shimmer) * grain, ease),
    mix(y, ty + Math.cos(p.shimmer * 1.17) * grain, ease)];
}

function drawFlyingParticles(ctx, burst, elapsed, scale, width, height, budget, motion) {
  if (elapsed >= motion.end) return;
  if (elapsed < .11 && budget >= burst.particles.length) {
    drawParticles(ctx, burst, elapsed * BLOOM_SPEED, scale);
    return;
  }
  const {x, y, particles} = burst;
  const size = Math.min(scale * .225, height * .192, width * .132);
  const previous = Math.max(0, elapsed - mix(.12, motion.trail ?? .036, clamp(elapsed / .88)));
  const currentFrame = motion.frame(elapsed, x, y, size, width, height);
  const priorFrame = motion.frame(previous, x, y, size, width, height);
  const wakeAge = Math.max(0, elapsed - .22);
  const wakeFrame = motion.frame(wakeAge, x, y, size, width, height);
  const stride = Math.max(1, particles.length / budget);
  const pixelScale = clamp(scale / 470, .64, 1.6);
  const sparks = new BurstSparks(elapsed, scale, budget < particles.length);
  const locate = (particle, birth) => flyingLocation(particle, burst, birth, scale,
    motion.frame(birth, x, y, size, width, height), motion.target);
  ctx.lineCap = 'round';
  for (let i = 0; i * stride < particles.length; i++) {
    const index = Math.min(particles.length - 1, Math.floor((i + (i % 3) * .17) * stride));
    const p = particles[index];
    const shimmer = .58 + .42 * Math.sin(elapsed * (14 + p.flash * 13) + p.shimmer)**2;
    const freeFade = clamp(1 - elapsed * BLOOM_SPEED / p.life)**1.35;
    const part = p.formation?.part;
    const brightness = p.formation ? (part === 'farWing' ? .61 : .94) : freeFade;
    const light = brightness * shimmer * (currentFrame.fade ?? 1);
    if (light < .035) continue;
    const [ex, ey] = flyingLocation(p, burst, elapsed, scale, currentFrame, motion.target);
    const [px, py] = flyingLocation(p, burst, previous, scale, priorFrame, motion.target);
    const dot = pixelScale * p.size * (part === 'eye' || part === 'glare' ? 1.45 : .93);
    const tint = part === 'eye' && elapsed > .58 ? '255,238,158' : p.color;
    ctx.strokeStyle = 'rgba(' + tint + ',' + light * .56 + ')';
    ctx.lineWidth = Math.max(.54, dot * .57);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.globalAlpha = light;
    const radius = dot * 1.85 + .48;
    ctx.drawImage(sparkTexture(tint), ex - radius, ey - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;

    sparks.scatter(p, locate, light);
    if (p.formation && p.flash < .16 && elapsed > motion.delay) {
      const [wx, wy] = motion.target(p.formation, wakeFrame);
      const drift = Math.sin(p.shimmer) * size * .14;
      const fall = (8 + p.size * 5) * pixelScale;
      ctx.strokeStyle = 'rgba(255,154,66,' + shimmer * .31 + ')';
      ctx.lineWidth = Math.max(.65, dot * .47);
      ctx.beginPath();
      ctx.moveTo(wx + drift, wy + fall);
      ctx.lineTo(wx + drift - (currentFrame.direction ?? 0) * size * .11, wy + fall + 4);
      ctx.stroke();
    }
  }
  sparks.draw(ctx);
}

function drawDenseParticles(ctx, burst, t, scale, budget) {
  const {x, y, explosion} = burst;
  const cloud = burst.particles;
  const stride = Math.max(1, cloud.length / budget);
  const groups = new Map();
  const sparks = new BurstSparks(t / BLOOM_SPEED, scale, true);
  const locate = (p, birth) => {
    const [dx, dy] = trajectory(p, explosion, birth * BLOOM_SPEED, scale);
    return [x + dx, y + dy];
  };
  for (let i = 0; i * stride < cloud.length; i++) {
    // Offset alternate samples so periodic shapes keep all their arms.
    const index = Math.min(cloud.length - 1, Math.floor((i + (i % 3) * .19) * stride));
    const p = cloud[index];
    if (t >= p.life) continue;
    const strength = (1 - t / p.life)**.68 * (.7 + .3 * Math.sin(17 * t + p.shimmer)**2);
    const step = Math.min(7, Math.floor(strength * 8));
    if (step === 0) continue;
    const key = p.color + ',' + step;
    let group = groups.get(key);
    if (!group) {
      group = {trail: new Path2D(), spark: new Path2D(), color: p.color, strength: step / 7};
      groups.set(key, group);
    }
    const [dx, dy] = trajectory(p, explosion, t, scale);
    const [px, py] = trajectory(p, explosion, Math.max(0, t - p.tail), scale);
    group.trail.moveTo(x + px, y + py);
    group.trail.lineTo(x + dx, y + dy);
    const dot = clamp(p.size * scale / 230, .7, 2.4);
    group.spark.rect(x + dx - dot / 2, y + dy - dot / 2, dot, dot);
    sparks.scatter(p, locate, strength);
  }
  ctx.lineWidth = clamp(scale / 655, .66, 1.4);
  for (const {trail, spark, color, strength} of groups.values()) {
    ctx.strokeStyle = 'rgba(' + color + ',' + strength * .44 + ')';
    ctx.fillStyle = 'rgba(' + color + ',' + strength * .95 + ')';
    ctx.stroke(trail);
    ctx.fill(spark);
  }
  sparks.draw(ctx);
}

function stars(ctx, width, height, seed, quantity, opacity = 1, crosses = true) {
  const rng = randomFrom(seed);
  for (let i = 0; i < quantity; i++) {
    const x = rng() * width, y = rng() * height;
    const alpha = (.12 + rng() * .66) * opacity;
    const r = .3 + rng() ** 3 * 1.03;
    ctx.fillStyle = 'rgba(218,215,255,' + alpha + ')';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (crosses && r > 1.16) {
      ctx.fillRect(x - r * 2.5, y - .27, r * 5, .54);
      ctx.fillRect(x - .27, y - r * 2.5, .54, r * 5);
    }
  }
}

export function poster(canvas, presets, home = false) {
  return fitCanvas(canvas, (ctx, width, height) => {
    if (home) {
      const bg = ctx.createLinearGradient(0, 0, width * .95, height);
      bg.addColorStop(0, '#11101e');
      bg.addColorStop(.51, '#231837');
      bg.addColorStop(1, '#13172d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
    }
    const rng = randomFrom(27472);
    stars(ctx, width, height * .99, 16452, home ? 275 : 170, home ? .66 : .8);
    const formations = home ? [
      [.73,.29,.45,.82,'gold',185], [.89,.57,.30,1.14,'silver',125],
      [.63,.64,.18,.88,'ring',118], [.94,.24,.14,1.05,'spiral',90],
      [.52,.34,.11,.73,'silver',64], [.78,.81,.11,.88,'gold',72]
    ] : [
      [.58,.44,.61,.8,'gold',176], [.80,.63,.40,.73,'silver',102],
      [.36,.72,.28,1.01,'red',95], [.84,.19,.24,.85,'spiral',78],
      [.21,.30,.15,.65,'silver',48]
    ];
    ctx.globalCompositeOperation = 'lighter';
    for (const [px, py, size, age, id, count] of formations) {
      const preset = presets.find(p => p.id === id) || presets[0];
      const x = width * px, y = height * py;
      const scale = Math.min(height, width * (home ? 1 : 1.25)) * size;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, scale * .76);
      glow.addColorStop(0, 'rgba(' + rgb(preset.explosion.palette[0]) + ',.14)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(x - scale, y - scale, scale * 2, scale * 2);
      drawParticles(ctx, {x, y, explosion: preset.explosion, particles: particles(preset.explosion, rng() * 2**32, count)},
        age, scale, true);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (home) {
      const veil = ctx.createLinearGradient(0, 0, width, 0);
      veil.addColorStop(0, '#100f1e');
      veil.addColorStop(.48, '#100f1e99');
      veil.addColorStop(1, 'transparent');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, width, height);
    }
  });
}

function hills(ctx, width, height, baseline, rise, color, seed, wave) {
  const rnd = randomFrom(seed);
  const step = Math.max(7, width / 145);
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + step; x += step) {
    const t = x / width;
    const ridge = Math.sin((t + wave) * TAU * 1.62) * .54 +
      Math.sin((t + wave * 2) * TAU * 3.4) * .23 +
      Math.sin((t + wave) * TAU * 13.7) * .048 + (rnd() - .5) * .10;
    ctx.lineTo(x, height * (baseline - (ridge + .45) * rise));
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function landscape(ctx, width, height) {
  const horizon = height * HORIZON;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#04060b');
  sky.addColorStop(.45, '#090e18');
  sky.addColorStop(.75, '#121a27');
  sky.addColorStop(1, '#222832');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * .66, horizon, 0, width * .66, horizon, width * .54);
  glow.addColorStop(0, '#d1986d2d');
  glow.addColorStop(.45, '#65515e17');
  glow.addColorStop(.7, '#4e4c5610');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  const grain = randomFrom(191);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = i % 2 ? '#f0d7b607' : '#03060c24';
    ctx.fillRect(grain() * width, grain() * horizon, 1 + grain() * 2, 1 + grain());
  }
  stars(ctx, width, horizon * .94, 518, Math.floor(clamp(width / 5, 65, 390)), .43, false);
  hills(ctx, width, height, HORIZON - .016, .061, '#21262d', 72, .07);
  hills(ctx, width, height, HORIZON + .006, .054, '#171d24', 82, .11);
  hills(ctx, width, height, HORIZON + .012, .037, '#101720', 22, .17);
  const water = ctx.createLinearGradient(0, horizon, 0, height);
  water.addColorStop(0, '#161d24');
  water.addColorStop(.58, '#111821');
  water.addColorStop(1, '#091018');
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, width, height - horizon);
  const rnd = randomFrom(721);
  for (let i = 0; i < 245; i++) {
    const y = horizon + rnd() * (height - horizon);
    const x = rnd() * width;
    const depth = (y - horizon) / (height - horizon);
    ctx.fillStyle = 'rgba(158,165,176,' + (.02 + rnd() * .11 * (1 - depth * .72)) + ')';
    ctx.fillRect(x, y, 4 + rnd() * (width * .11) * (depth + .12), .45 + depth * 1.2);
  }
  const bank = height * (HORIZON + .004);
  ctx.fillStyle = '#0b1020';
  ctx.beginPath();
  ctx.moveTo(0, bank);
  ctx.quadraticCurveTo(width * .29, horizon - height * .011, width * .56, bank);
  ctx.quadraticCurveTo(width * .84, horizon - height * .011, width, bank);
  ctx.lineTo(width, bank + height * .008);
  ctx.quadraticCurveTo(width * .48, bank - height * .013, 0, bank + height * .011);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 52; i++) {
    const cluster = [ .11, .26, .65, .86 ][i % 4];
    const x = width * (cluster + (rnd() - .5) * .15);
    const y = horizon + height * (.003 - rnd() * .014);
    const s = clamp(width / 1050, .6, 2.1) * (.58 + rnd() * .66);
    const tall = s * (1.9 + rnd() * 4);
    ctx.fillStyle = '#0c0f1d';
    ctx.fillRect(x - s * 2, y - tall, s * 5, tall + s * 3);
    const color = i % 3 ? '255,188,119' : '228,152,171';
    ctx.fillStyle = 'rgba(' + color + ',' + (.42 + rnd() * .55) + ')';
    ctx.fillRect(x, y - tall * .53, s, s * .69);
    for (let j = 0; j < 5; j++) {
      ctx.fillStyle = 'rgba(' + color + ',' + (.14 - j * .025) + ')';
      ctx.fillRect(x - rnd() * s * 2.2, y + height * .011 + j * s * 1.7, s * (2 + rnd() * 4), .65);
    }
  }
  const vignette = ctx.createRadialGradient(width / 2, height * .48, height * .27,
    width / 2, height * .48, Math.max(width, height) * .69);
  vignette.addColorStop(0, 'transparent');
  vignette.addColorStop(1, '#01040985');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function smokeTexture(color) {
  if (smokeTextures.has(color)) return smokeTextures.get(color);
  const texture = document.createElement('canvas');
  texture.width = texture.height = 144;
  const ctx = texture.getContext('2d');
  const rng = randomFrom(5934);
  for (let i = 0; i < 31; i++) {
    const angle = rng() * TAU;
    const distance = rng() * 38;
    const x = 72 + Math.cos(angle) * distance;
    const y = 72 + Math.sin(angle) * distance * .78;
    const r = 9 + rng() * 27;
    const plume = ctx.createRadialGradient(x, y, r * .05, x, y, r);
    plume.addColorStop(0, 'rgba(' + color + ',' + (.12 + rng() * .17) + ')');
    plume.addColorStop(.48, 'rgba(' + color + ',.10)');
    plume.addColorStop(1, 'transparent');
    ctx.fillStyle = plume;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  smokeTextures.set(color, texture);
  return texture;
}

export class Sky {
  constructor(canvas, backdrop, audio) {
    this.canvas = canvas;
    this.audio = audio;
    this.shows = [];
    this.running = false;
    fitCanvas(canvas, (ctx, width, height) => {
      Object.assign(this, {ctx, width, height});
      backdrop.width = canvas.width;
      backdrop.height = canvas.height;
      const background = backdrop.getContext('2d', {alpha: false});
      background.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      landscape(background, width, height);
      this.wake();
    });
  }

  add(preset, start, id, role = 'tv', targetOverride) {
    if (this.shows.length >= 12) this.shows.shift();
    const seed = Array.from(id).reduce((sum, ch) => (Math.imul(sum, 31) + ch.charCodeAt(0)) >>> 0, 5381);
    const rng = randomFrom(seed);
    const randomTarget = .32 + rng() * .36;
    const target = targetOverride ?? randomTarget;
    const explosion = preset.explosion;
    const altitude = rng();
    const height = explosion.shape === 'unicorn' ? .465 + altitude * .035
      : explosion.shape === 'dragon' ? .423 + altitude * .052
      : explosion.shape === 'butterfly' ? .475 + altitude * .044
      : explosion.shape === 'cockatiel' || explosion.shape === 'shark' ? .444 + altitude * .056
      : explosion.shape === 'monster' ? .461 + altitude * .026
      : explosion.shape === 'turtle' || explosion.shape === 'flame' ? .473 + altitude * .023
      : explosion.shape === 'screwdriver' ? .406 + altitude * .07
      : .323 + altitude * .134;
    const apparentSize = .92 + rng() * .19;
    const duration = preset.launch.ascentDurationMs / 1000;
    const origin = clamp(target - preset.launch.curve * .48, .1, .9);
    const events = [{x: target, y: height, delay: duration, explosion,
      particles: particles(explosion, seed)}];
    if (preset.category === 'batterie') {
      const shots = preset.launch.shots ?? (explosion.shape === 'battery' ? 4 : 3);
      const offsets = [-.10, .12, -.18, .19, -.235, .24];
      for (let i = 0; i < shots - 1; i++) {
        const palette = explosion.palette;
        const x = clamp(target + offsets[i % offsets.length], .14, .86);
        const launch = {...preset.launch,
          ascentDurationMs: Math.round(preset.launch.ascentDurationMs * (.66 + (i % 3) * .068)),
          whistlePitchHz: Math.round(preset.launch.whistlePitchHz * [1.13,.91,1.27,1.035,.82,1.19][i % 6]),
          trailColor: palette[(i + 1) % palette.length]
        };
        const secondary = {...explosion, spread: explosion.spread * (.67 + (i % 3) * .045),
          boomIntensity: clamp(explosion.boomIntensity * (.91 + (i % 3) * .075))};
        events.push({
          x, y: clamp(height + [.072,-.033,.013,-.070,.045,-.012][i % 6], .22, .53),
          delay: duration + .38 + i * .51 + rng() * .055,
          ascent: launch.ascentDurationMs / 1000, launch,
          explosion: secondary, particles: particles(secondary, seed + i + 1, 104)
        });
      }
    } else if (explosion.secondaryBurst) {
      for (let i = 0; i < 2; i++) {
        const secondary = {...explosion, spread: explosion.spread * .48};
        events.push({
          x: clamp(target + (i % 2 ? -.10 : .115), .12, .88),
          y: height + .055 + i * .013,
          delay: duration + explosion.secondaryBurst + i * .27,
          explosion: secondary, particles: particles(secondary, seed + i + 1, 68,
            explosion.shape === 'crossette' ? 'split' : '')
        });
      }
    }
    this.shows.push({start, target, height, origin, preset, events, apparentSize});
    this.audio.whistle(preset.launch, start, role);
    for (const [i, event] of events.entries()) {
      if (event.launch) {
        this.audio.whistle(event.launch, start + (event.delay - event.ascent) * 1000, 'local', {
          gain: .57, pan: (event.x - .5) * 1.65
        });
      }
      const burstTime = start + event.delay * 1000 + SOUND_TRAVEL_MS;
      if (burstTime > clock() - 150) {
        this.audio.boom(event.explosion.boomIntensity, (event.x - .5) * 1.65,
          event.explosion.crackling, i > 0, burstTime);
      }
    }
    if (explosion.shape === 'dragon' || explosion.shape === 'monster') {
      const massive = explosion.shape === 'monster';
      const roarTime = start + (duration + (massive ? MONSTER_DELAY : DRAGON_DELAY)) * 1000;
      if (roarTime > clock() - 150) {
        const direction = massive ? 0 : target < .5 ? 1 : -1;
        this.audio.dragonRoar(roarTime, (target - .5) * 1.65, direction, massive);
      }
    }
    this.wake();
    return start + (events.at(-1).delay + BURST_LIFETIME) * 1000;
  }

  wake() {
    if (!this.running && this.ctx) {
      this.running = true;
      requestAnimationFrame(() => this.draw());
    }
  }

  path(show, t) {
    const climb = 1 - (1 - clamp(t)**1.17)**1.48;
    return [
      mix(show.origin, show.target, climb),
      mix(HORIZON - .008, show.height, climb)
    ];
  }

  drawRocket(show, age, duration, crowded, launch = show.preset.launch) {
    const {ctx, width, height} = this;
    const t = age / duration;
    const [tx, ty] = this.path(show, t);
    const x = tx * width, y = ty * height;
    const unit = clamp(height / 760, .62, 1.9);
    const heat = rgb(launch.trailColor);
    const deltaX = (show.target - show.origin) * width;
    const deltaY = (HORIZON - .008 - show.height) * height;
    const distance = Math.hypot(deltaX, deltaY);
    const dx = -deltaX / distance, dy = deltaY / distance;
    const smoke = smokeTexture('145,151,154');
    for (let i = 1; i <= (crowded ? 3 : 7); i++) {
      const elapsed = i * .086;
      if (age <= elapsed) break;
      const [px, py] = this.path(show, t - elapsed / duration);
      const radius = (8 + 4 * i) * unit;
      ctx.globalAlpha = .12 * (1 - i / 9);
      ctx.drawImage(smoke, px * width - radius + 8 * elapsed, py * height - radius + 15 * elapsed,
        radius * 2, radius * 2);
    }
    ctx.globalAlpha = 1;

    const interval = crowded ? .046 : .023;
    const latest = Math.floor(age / interval);
    for (let i = latest; i >= 0 && latest - i < (crowded ? 14 : 28); i--) {
      const dt = age - i * interval;
      const ember = jet[i % jet.length];
      if (dt >= ember.life) continue;
      const [px, py] = this.path(show, i * interval / duration);
      const exhaust = ember.speed * dt * unit;
      const spread = ember.sideways * (1.7 + 21 * dt) * unit;
      const ex = px * width + dx * exhaust + dy * spread;
      const ey = py * height + dy * exhaust - dx * spread + 23 * dt * dt * unit;
      const glow = (1 - dt / ember.life)**1.65;
      const streak = unit * (3 + ember.light * 6) * glow;
      ctx.strokeStyle = (ember.light > .45 ? 'rgba(255,215,146,' : 'rgba(255,145,67,') + glow * .85 + ')';
      ctx.lineWidth = unit * (.56 + ember.light * .45);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex + dx * streak, ey + dy * streak);
      ctx.stroke();
    }

    const length = unit * (21 + 7 * Math.exp(-age * 2));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(-dx, dy));
    const flame = ctx.createLinearGradient(0, -2 * unit, 0, length);
    flame.addColorStop(0, '#fff8db');
    flame.addColorStop(.24, '#ffe1a0ed');
    flame.addColorStop(.57, 'rgba(' + heat + ',.61)');
    flame.addColorStop(1, 'transparent');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-2.2 * unit, 0);
    ctx.quadraticCurveTo(-3.2 * unit, length * .35, 0, length);
    ctx.quadraticCurveTo(3.2 * unit, length * .35, 2.2 * unit, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const r = 9 * unit;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, '#fff7de');
    halo.addColorStop(.24, 'rgba(' + heat + ',.52)');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  lightBurst(x, y, elapsed, scale, color, strength, crowded) {
    const {ctx, width, height} = this;
    const time = elapsed * BLOOM_SPEED;
    const haze = smokeTexture('150,146,139');
    const drift = time * height * .025;
    const radius = scale * (.085 + time * .12);
    const opacity = clamp(time * 16) * Math.max(0, 1 - time / 4.3);
    const lit = smokeTexture(color);
    ctx.globalAlpha = opacity * (crowded ? .113 : .21);
    ctx.drawImage(haze, x - radius + drift, y - radius + time * height * .034, radius * 2, radius * 2);
    ctx.globalAlpha = opacity * Math.exp(-time * 1.65) * (crowded ? .15 : .54);
    ctx.drawImage(lit, x - radius + drift, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;

    if (elapsed < .84 && !reduced) {
      const flash = Math.exp(-elapsed * 10) * (.42 + strength * .26);
      const r = scale * (.21 + elapsed * .36);
      const aperture = ctx.createRadialGradient(x, y, 0, x, y, r);
      aperture.addColorStop(0, 'rgba(255,248,225,' + flash + ')');
      aperture.addColorStop(.036, 'rgba(' + color + ',' + flash * .86 + ')');
      aperture.addColorStop(.27, 'rgba(' + color + ',' + flash * .29 + ')');
      aperture.addColorStop(1, 'transparent');
      ctx.fillStyle = aperture;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (time < 1.5 && !crowded) {
      const glow = Math.exp(-time * 2.5) * .14 * strength;
      for (let i = 0; i < 13; i++) {
        const depth = (i + 1) / 14;
        const dy = height * (HORIZON + depth * (1 - HORIZON));
        const dx = x + Math.sin(i * 12.21 + elapsed * 3) * scale * (.05 + depth * .19);
        const length = width * (.018 + .078 * depth) * (.7 + Math.sin(i * 1.7)**2);
        ctx.fillStyle = 'rgba(' + color + ',' + glow * (1 - depth * .47) + ')';
        ctx.fillRect(dx - length / 2, dy, length, .6 + depth * .8);
      }
    }
  }

  draw() {
    const {ctx, width, height} = this;
    const now = clock();
    this.shows = this.shows.filter(show => now - show.start < (show.events.at(-1).delay + BURST_LIFETIME) * 1000);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    const activeBursts = this.shows.reduce((count, show) => {
      const age = (now - show.start) / 1000;
      return count + show.events.filter(event => age >= event.delay - (event.ascent ?? 0) &&
        age < event.delay + BURST_LIFETIME).length;
    }, 0);
    const crowded = activeBursts >= 6;
    const budget = Math.max(40, Math.floor(740 / Math.max(1, activeBursts)));
    for (const show of this.shows) {
      const age = (now - show.start) / 1000;
      if (age < 0) continue;
      const duration = show.preset.launch.ascentDurationMs / 1000;
      if (age < duration) this.drawRocket(show, age, duration, crowded);
      for (const event of show.events) {
        const elapsed = age - event.delay;
        if (elapsed < 0 && event.ascent && elapsed + event.ascent >= 0) {
          this.drawRocket({...show, target: event.x, height: event.y}, event.ascent + elapsed, event.ascent, crowded, event.launch);
        }
        if (elapsed < 0 || elapsed > BURST_LIFETIME) continue;
        const x = event.x * width, y = event.y * height;
        const shape = event.explosion.shape;
        const size = shape === 'turtle' ? .65 : ['unicorn', 'screwdriver', 'flame'].includes(shape) ? .74 : 1;
        const scale = Math.min(height * .92, width * .68) * show.apparentSize * size;
        const color = rgb(event.explosion.palette[0]);
        this.lightBurst(x, y, elapsed, scale, color, event.explosion.boomIntensity, crowded);
        const burst = {...event, x, y};
        const motion = flyingFormations[event.explosion.shape];
        if (motion) {
          drawFlyingParticles(ctx, burst, elapsed, scale, width, height,
            crowded ? Math.max(85, budget) : burst.particles.length, motion);
        } else if (crowded) drawDenseParticles(ctx, burst, elapsed * BLOOM_SPEED, scale, budget);
        else drawParticles(ctx, burst, elapsed * BLOOM_SPEED, scale);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    this.running = this.shows.length > 0;
    if (this.running) requestAnimationFrame(() => this.draw());
  }
}

