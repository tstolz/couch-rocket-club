import {clamp, fitCanvas, mix, randomFrom, TAU} from './core.js';
import {drawFirework} from './firework-art.js';
import {tr} from './i18n.js';

const TAKEOFF_MS = 860;
const takeoffRandom = randomFrom(5389);
const takeoffSparks = Array.from({length: 46}, (_, i) => ({
  born: i < 17 ? takeoffRandom() * .115 : .11 + takeoffRandom() * .52,
  spread: takeoffRandom() * 2 - 1,
  speed: 90 + takeoffRandom() * 195,
  life: .24 + takeoffRandom() * .33
}));

const instructions = {
  IDLE: tr('Swipe the match to the right along the striking strip.', 'Wische das Streichholz am Reibestreifen nach rechts.'),
  STRIKING: tr('Keep swiping right.', 'Wische weiter nach rechts.'),
  IGNITING: tr('Hold still for a moment …', 'Kurz stillhalten …'),
  BURNING: tr('Drag the flame to the fuse and hold it there.', 'Zieh die Flamme zur Zündschnur und halte sie dort.'),
  CONTACT: tr('Hold it against the fuse …', 'Bleib an der Zündschnur …'),
  DROPPED: tr('You dropped it! Try again in a moment.', 'Runtergefallen! Gleich kannst du es noch einmal versuchen.'),
  EXTINGUISHED: tr('The flame went out. Try again in a moment.', 'Die Flamme ist aus. Gleich kannst du es noch einmal versuchen.'),
  FUSE_LIGHTING: tr('The fuse is lit. Look at the TV!', 'Die Zündschnur brennt. Schau zum Fernseher!'),
  LAUNCHING: tr('Get ready …', 'Gleich geht’s los …'),
  TAKEOFF: tr('Liftoff! Look at the TV!', 'Sie hebt ab! Schau zum Fernseher!'),
  LAUNCHED: tr('The rocket is on its way!', 'Die Rakete ist unterwegs!')
};

export class MatchGame {
  constructor(canvas, audio, onState, onLaunch) {
    this.canvas = canvas;
    this.audio = audio;
    this.onState = onState;
    this.onLaunch = onLaunch;
    this.wear = [];
    this.particles = [];
    this.active = false;
    fitCanvas(canvas, (ctx, width, height) => {
      Object.assign(this, {ctx, width, height});
      const boxWidth = Math.min(width * .48, 350);
      const end = width * .91;
      const start = end - boxWidth;
      const unit = clamp(Math.min(width, height) / 390, .7, 1.3);
      this.layout = {start, end, strip: height * .755, startHead: start + 16 * unit,
        targetX: width * .215, targetY: height * .445, unit};
      this.paint(performance.now());
    });
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(kind, e => this.up(e));
    }
    window.addEventListener('blur', () => {
      if (this.pointer != null) this.up({pointerId: this.pointer});
    });
  }

  open(preset, kidMode) {
    this.preset = preset;
    this.kidMode = kidMode;
    this.active = true;
    this.pointer = null;
    this.particles = [];
    this.setState('IDLE');
    if (!this.raf) this.raf = requestAnimationFrame(now => this.tick(now));
  }

  close() {
    this.active = false;
    this.release();
    this.stopMatchSizzle();
    this.stopHiss?.();
    this.stopHiss = null;
    cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  setState(state, message = instructions[state], now = performance.now()) {
    this.state = state;
    this.matchLit = state === 'IGNITING' || state === 'BURNING' || state === 'CONTACT';
    if (state === 'IGNITING') {
      this.matchLitAt = now;
      if (this.audio.enabled) this.stopSizzle = this.audio.matchSizzle();
    }
    if (!this.matchLit) this.stopMatchSizzle();
    this.since = now;
    this.message = message;
    this.onState(state, message, null);
  }

  stopMatchSizzle() {
    this.stopSizzle?.();
    this.stopSizzle = null;
  }

  point(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {x: event.clientX - rect.left, y: event.clientY - rect.top};
  }

  release() {
    const id = this.pointer;
    this.pointer = null;
    if (id != null && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
  }

  down(event) {
    if (!this.active || !this.layout || this.state !== 'IDLE' || this.pointer != null || event.button !== 0) return;
    const {x, y} = this.point(event);
    const {strip, startHead, unit} = this.layout;
    if (x < startHead - 55 * unit || x > startHead + 37 * unit || Math.abs(y - strip) > 31 * unit) return;
    event.preventDefault();
    this.pointer = event.pointerId;
    this.canvas.setPointerCapture(this.pointer);
    this.anchor = x;
    this.head = {x: startHead, y: strip};
    this.lastPoint = {x, y, t: performance.now()};
    this.distance = 0;
    this.setState('STRIKING');
  }

  move(event) {
    if (this.pointer !== event.pointerId) return;
    event.preventDefault();
    const p = this.point(event);
    const now = performance.now();
    const {startHead, end, strip, unit} = this.layout;
    if (this.state === 'STRIKING') {
      const along = clamp(p.x - this.anchor, 0, end - startHead - 5);
      if (Math.abs(p.y - strip) > 34 * unit || p.x < this.anchor - 35) {
        this.failStrike(now);
        return;
      }
      const distance = Math.max(0, along - this.distance);
      this.distance = Math.max(this.distance, along);
      this.head = {x: startHead + along, y: strip};
      if (distance > 4) {
        this.sparks(this.head.x, strip, '#f4ba75', 3, now);
        this.wear.push([this.head.x / this.width, (Math.random() - .5) * 9 * unit]);
        if (this.wear.length > 95) this.wear.shift();
      }
      const required = (end - startHead) * (this.kidMode ? .58 : .65);
      if (this.distance >= required) {
        if (this.distance / Math.max(45, now - this.since) < (this.kidMode ? .19 : .28)) {
          this.failStrike(now);
          return;
        }
        // Keep the flame head under the same point of the finger after the strike.
        this.dragOffset = {x: this.head.x - p.x, y: this.head.y - p.y};
        this.lastPoint = {...p, t: now};
        this.audio.strike(true);
        this.sparks(this.head.x, this.head.y, '#ffb867', 24, now);
        this.setState('IGNITING', undefined, now);
      }
      return;
    }
    if (!['IGNITING', 'BURNING', 'CONTACT'].includes(this.state)) return;
    const travel = Math.hypot(p.x - this.lastPoint.x, p.y - this.lastPoint.y);
    // Let the same rightward swipe finish along the strip after it catches.
    const followThrough = this.state === 'IGNITING' && now - this.since < 230 &&
      p.x >= this.lastPoint.x && Math.abs(p.y - strip) < 22 * unit;
    const speed = travel / Math.max(14, now - this.lastPoint.t);
    const unstable = this.state === 'IGNITING' || now - this.burnStart < 420;
    this.lastPoint = {...p, t: now};
    const speedLimit = unstable ? (this.kidMode ? 1.65 : 1.11) : (this.kidMode ? 3.2 : 2.45);
    if (!followThrough && travel > 22 * unit && speed > speedLimit) {
      this.fail('EXTINGUISHED', tr('Too fast! Move the flame more slowly next time.', 'Das war zu schnell. Zieh die Flamme beim nächsten Mal langsamer.'), now);
      return;
    }
    this.head = {x: clamp(p.x + this.dragOffset.x, 6, this.width - 6),
      y: clamp(p.y + this.dragOffset.y, 8, this.height - 8)};
  }

  up(event) {
    if (this.pointer !== event.pointerId) return;
    this.release();
    const now = performance.now();
    if (this.state === 'STRIKING') this.failStrike(now);
    if (['BURNING', 'IGNITING', 'CONTACT'].includes(this.state)) {
      this.fail('DROPPED', undefined, now);
    }
  }

  failStrike(now) {
    this.audio.strike(false);
    this.sparks(this.head.x, this.head.y, '#f4ba75', 12, now);
    this.release();
    this.setState('MISSTRIKE', tr('Swipe a little faster and go almost to the end of the strip.', 'Wische etwas schneller und bis fast ans Ende des Streifens.'), now);
  }

  fail(state, text, now) {
    this.release();
    this.sparks(this.head.x, this.head.y, '#e78f5b', 8, now);
    this.setState(state, text, now);
  }

  startFuse(quality = 'clean', now = performance.now()) {
    if (!this.active || (quality === 'rush' && this.state !== 'IDLE')) return;
    this.release();
    this.quality = quality;
    this.stopHiss = this.audio.hiss(this.preset.fuse.burnDurationMs / 1000);
    this.setState('FUSE_LIGHTING', undefined, now);
  }

  beginTakeoff(startTime) {
    if (this.active && this.state === 'LAUNCHING') this.setState('TAKEOFF', undefined, startTime);
  }

  rejected(text) {
    if (this.active && this.state === 'LAUNCHING') this.setState('MISSTRIKE', text);
  }

  tick(now) {
    if (!this.active) { this.raf = null; return; }
    const age = Math.max(0, now - this.since);
    const burnLength = this.kidMode ? 8200 : 5350;
    const holdTime = this.kidMode ? 530 : 780;
    if (this.state === 'IGNITING' && age >= (this.kidMode ? 465 : 610)) {
      this.burnStart = now;
      this.setState('BURNING', undefined, now);
    }
    if (this.state === 'BURNING' || this.state === 'CONTACT') {
      const {targetX, targetY, unit} = this.layout;
      const contact = Math.hypot(this.head.x - targetX, this.head.y - targetY) < (this.kidMode ? 45 : 30) * unit;
      if (now - this.burnStart >= burnLength) {
        this.fail('EXTINGUISHED', undefined, now);
      } else if (contact && this.state === 'BURNING') {
        this.setState('CONTACT', undefined, now);
      } else if (!contact && this.state === 'CONTACT') {
        this.setState('BURNING', undefined, now);
      } else if (this.state === 'CONTACT' && age >= holdTime) {
        this.startFuse('clean', now);
      }
    }
    if (this.state === 'FUSE_LIGHTING' && now - this.since >= this.preset.fuse.burnDurationMs) {
      this.stopHiss?.();
      this.stopHiss = null;
      this.setState('LAUNCHING', undefined, now);
      this.onLaunch(this.quality);
    }
    if (this.state === 'TAKEOFF' && age >= TAKEOFF_MS) this.setState('LAUNCHED', undefined, now);
    if ((this.state === 'DROPPED' || this.state === 'EXTINGUISHED') && now - this.since > 1320) this.setState('IDLE');
    if (this.state === 'MISSTRIKE' && age > 2150) this.setState('IDLE');
    let progress = null;
    if (this.state === 'BURNING') progress = 1 - (now - this.burnStart) / burnLength;
    if (this.state === 'CONTACT') progress = (now - this.since) / holdTime;
    if (this.state === 'FUSE_LIGHTING') progress = (now - this.since) / this.preset.fuse.burnDurationMs;
    if (this.matchLit && this.audio.enabled && !this.stopSizzle) {
      this.stopSizzle = this.audio.matchSizzle(Math.max(0, now - this.matchLitAt) / 1000);
    }
    this.onState(this.state, this.message, progress);
    this.paint(now);
    this.raf = requestAnimationFrame(time => this.tick(time));
  }

  sparks(x, y, color, count, time) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const speed = 16 + Math.random() * 110;
      this.particles.push({x, y, color, time, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 32, life: .19 + Math.random() * .4});
    }
  }

  paint(now) {
    if (!this.active || !this.ctx || !this.preset) return;
    const {ctx, width: w, height: h} = this;
    const {startHead, strip, unit, targetX, targetY} = this.layout;
    ctx.clearRect(0, 0, w, h);
    this.drawRoom();
    this.drawBox();
    if (this.state === 'TAKEOFF' && now >= this.since) this.drawTakeoff(now - this.since);
    else if (this.state !== 'LAUNCHED') this.drawRocket();
    const age = Math.max(0, now - this.since);
    const flame = ['IGNITING', 'BURNING', 'CONTACT'].includes(this.state);
    const rest = this.state === 'IDLE' || this.state === 'MISSTRIKE';
    const falls = this.state === 'DROPPED';
    const hidden = ['LAUNCHING', 'TAKEOFF', 'LAUNCHED'].includes(this.state);
    const fusing = this.state === 'FUSE_LIGHTING';
    const x = rest || fusing ? startHead : this.head?.x ?? startHead;
    const y = (rest || fusing ? strip : this.head?.y ?? strip) + (falls ? (age / 1000)**2 * 650 : 0);
    if (!hidden && !fusing) {
      const burn = this.state === 'BURNING' || this.state === 'CONTACT' ?
        clamp((now - this.burnStart) / (this.kidMode ? 8200 : 5350)) : this.state === 'IGNITING' ? .025 : 0;
      const snap = this.state === 'CONTACT';
      this.drawMatch(snap ? mix(x, targetX, .78) : x, snap ? mix(y, targetY, .78) : y,
        falls ? age * .009 : flame ? -.32 : 0, burn, flame, now);
      if (snap && Math.random() > .57) this.sparks(targetX, targetY, '#ffcc83', 2, now);
    }
    if (fusing) {
      const t = clamp(age / this.preset.fuse.burnDurationMs);
      const points = this.fusePath();
      const p1 = points[0], control = points[1], p2 = points[2];
      const fx = (1 - t)**2 * p1[0] + 2 * t * (1 - t) * control[0] + t * t * p2[0];
      const fy = (1 - t)**2 * p1[1] + 2 * t * (1 - t) * control[1] + t * t * p2[1];
      ctx.strokeStyle = '#ffbd76';
      ctx.lineWidth = 2 * unit;
      ctx.beginPath();
      ctx.moveTo(...p1);
      ctx.quadraticCurveTo(mix(p1[0], control[0], t), mix(p1[1], control[1], t), fx, fy);
      ctx.stroke();
      this.glow(fx, fy, 36 * unit, '#ffd88ec9', '#fd7e5d55');
      if (Math.random() > .3) this.sparks(fx, fy, this.preset.fuse.sparkColor, 3, now);
    }
    this.particles = this.particles.filter(p => (now - p.time) / 1000 < p.life);
    for (const p of this.particles) {
      const dt = (now - p.time) / 1000;
      ctx.globalAlpha = clamp(1 - dt / p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x + p.vx * dt, p.y + p.vy * dt + 106 * dt * dt, 2 * unit, 1.4 * unit);
    }
    ctx.globalAlpha = 1;
  }

  drawRoom() {
    const {ctx, width: w, height: h} = this;
    const rng = randomFrom(73);
    for (let i = 0; i < 80; i++) {
      const x = rng() * w;
      const y = rng() * h;
      ctx.fillStyle = i % 4 ? '#bcb1ea32' : '#f7d8bd67';
      ctx.fillRect(x, y, i % 4 ? .8 : 1.3, i % 4 ? .8 : 1.3);
    }
    const ground = ctx.createLinearGradient(0, h * .62, 0, h);
    ground.addColorStop(0, '#9b718000');
    ground.addColorStop(1, '#201621d9');
    ctx.fillStyle = ground;
    ctx.fillRect(0, h * .62, w, h * .38);
  }

  fusePath() {
    const {targetX, targetY, unit} = this.layout;
    return [[targetX, targetY], [targetX + 22 * unit, targetY + 36 * unit],
      [targetX + 53 * unit, targetY + 3 * unit]];
  }

  drawTakeoff(elapsed) {
    const {ctx, height} = this;
    const {unit} = this.layout;
    const [baseX, baseY] = this.fusePath()[2];
    const battery = this.preset.category === 'batterie';
    const originX = baseX + (battery ? 43 * unit : 0);
    const originY = baseY - (battery ? 53 * unit : 0);
    const t = elapsed / 1000;
    const duration = TAKEOFF_MS / 1000;
    const distance = Math.max(originY + 100 * unit, height * .64);
    const climb = time => distance * clamp(time / duration)**2.4;
    const rise = climb(t);
    const x = originX + rise * (battery ? .09 : .18);
    const y = originY - rise;
    const boost = Math.exp(-t * 6.7);
    this.glow(originX, originY + 9 * unit, unit * (38 + t * 80),
      'rgba(255,199,112,' + boost * .65 + ')', 'rgba(255,105,46,' + boost * .32 + ')');

    for (const p of takeoffSparks) {
      const dt = t - p.born;
      if (dt < 0 || dt >= p.life) continue;
      const start = climb(p.born);
      const fade = (1 - dt / p.life)**1.55;
      const px = originX + start * (battery ? .09 : .18) + p.spread * (3 + 107 * dt) * unit;
      const py = originY - start + (p.speed * dt + 92 * dt * dt) * unit;
      const trail = fade * unit * (5 + p.speed * .025);
      ctx.strokeStyle = (p.speed > 190 ? 'rgba(255,223,160,' : 'rgba(255,129,53,') + fade * .88 + ')';
      ctx.lineWidth = Math.max(.65, fade * 2.3 * unit);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + trail * p.spread * .41, py + trail);
      ctx.stroke();
    }

    if (battery) drawFirework(ctx, originX, baseY, unit, 0, this.preset);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(battery ? .09 : .18);
    const length = unit * (36 + 48 * boost + 6 * Math.sin(t * 58));
    const flare = unit * (6 + 14 * boost);
    const flame = ctx.createLinearGradient(0, -4 * unit, 0, length);
    flame.addColorStop(0, '#fff8d8');
    flame.addColorStop(.24, '#ffe4a6');
    flame.addColorStop(.50, '#ffad4bee');
    flame.addColorStop(.79, '#f35436a5');
    flame.addColorStop(1, '#f3543600');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-3 * unit, -3 * unit);
    ctx.bezierCurveTo(-flare, length * .31, -flare * .78, length * .64, -flare * .4, length * .9);
    ctx.quadraticCurveTo(flare * .31, length * 1.10, flare * .65, length * .64);
    ctx.quadraticCurveTo(flare, length * .29, 3 * unit, -3 * unit);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    this.glow(x, y + 4 * unit, unit * (17 + 21 * boost), '#fff4bdab', '#ffb14552');
    if (!battery) drawFirework(ctx, x, y, unit, .18, this.preset);
  }

  drawRocket() {
    const {ctx} = this;
    const {targetX: x, targetY: y, unit: s} = this.layout;
    const end = this.fusePath()[2];
    const battery = this.preset.category === 'batterie';
    drawFirework(ctx, end[0] + (battery ? 43 * s : 0), end[1], s, battery ? 0 : .17, this.preset);
    if (this.state === 'LAUNCHING' || this.state === 'TAKEOFF') return;
    const [start, control, stop] = this.fusePath();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#5c4c58';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.quadraticCurveTo(...control, ...stop);
    ctx.stroke();
    ctx.strokeStyle = '#d9ac8b';
    ctx.lineWidth = 1.8 * s;
    ctx.stroke();
    if (this.state !== 'FUSE_LIGHTING') {
      const radius = (this.kidMode ? 29 : 23) * s;
      this.glow(x, y, radius * 1.55, '#ffbd6a3b', '#e8986441');
      ctx.strokeStyle = this.state === 'CONTACT' ? '#fff1bb' : '#ffca82a8';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3.5, 5]);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffe4b2';
      ctx.beginPath();
      ctx.arc(x, y, 3 * s, 0, TAU);
      ctx.fill();
    }
  }

  drawBox() {
    const {ctx, width: w} = this;
    const {start, end, startHead, strip, unit: s} = this.layout;
    const boxHeight = 75 * s;
    const top = strip - boxHeight / 2;
    const width = end - start;
    ctx.fillStyle = '#0e0b15a9';
    ctx.beginPath();
    ctx.ellipse((end + start) / 2, top + boxHeight + 8, width * .56, 13 * s, 0, 0, TAU);
    ctx.fill();
    const wood = ctx.createLinearGradient(0, top, 0, top + boxHeight);
    wood.addColorStop(0, '#d6a77a');
    wood.addColorStop(.19, '#b47851');
    wood.addColorStop(.78, '#925539');
    wood.addColorStop(1, '#5c352c');
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.roundRect(start - 7, top, width + 15, boxHeight, 9 * s);
    ctx.fill();
    ctx.save();
    ctx.clip();
    const rng = randomFrom(984);
    for (let i = 0; i < 56; i++) {
      const y = top + rng() * boxHeight;
      const x = start + rng() * width;
      ctx.strokeStyle = i % 2 ? '#fbd9a828' : '#51291d29';
      ctx.lineWidth = .55 + rng() * .55;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 24, y + rng() * 4 - 2, x + rng() * 120, y);
      ctx.stroke();
    }
    ctx.restore();
    const railHeight = 28 * s;
    ctx.fillStyle = '#593344';
    ctx.beginPath();
    ctx.roundRect(start + 5, strip - railHeight / 2, width - 8, railHeight, 5 * s);
    ctx.fill();
    ctx.strokeStyle = '#f6c68b67';
    ctx.stroke();
    for (let i = 0; i < width * 2.5; i++) {
      ctx.fillStyle = i % 2 ? '#edaf8c65' : '#2c1a28';
      const x = start + 9 + rng() * (width - 16), y = strip + (rng() - .5) * (railHeight - 4);
      ctx.fillRect(x, y, .5 + rng() * 1.6, .7);
    }
    ctx.fillStyle = '#f1c8a572';
    for (const [x, dy] of this.wear) ctx.fillRect(x * w, strip + dy, 3 * s, .86);
    if (this.state === 'IDLE' || this.state === 'MISSTRIKE') {
      ctx.strokeStyle = '#ffcf8196';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(startHead + 22 * s, strip);
      ctx.lineTo(end - 13 * s, strip);
      ctx.stroke();
      ctx.setLineDash([]);
      this.glow(startHead, strip, 27 * s, '#ffd28553', '#f6844544');
    }
  }

  glow(x, y, radius, center, middle) {
    const ctx = this.ctx;
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, center);
    light.addColorStop(.35, middle);
    light.addColorStop(1, 'transparent');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  drawMatch(x, y, angle, burn, flame, now) {
    const {ctx} = this;
    const size = this.layout.unit;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    const wood = ctx.createLinearGradient(0, -5, 0, 4);
    wood.addColorStop(0, '#f8d7a2');
    wood.addColorStop(.58, '#d2a274');
    wood.addColorStop(1, '#a56a4c');
    ctx.fillStyle = '#1c101d88';
    ctx.fillRect(-63, 1, 64, 5);
    ctx.fillStyle = wood;
    ctx.fillRect(-64, -3, 64, 6);
    if (burn > 0) {
      ctx.fillStyle = '#382631';
      ctx.fillRect(-burn * 22, -3, burn * 22, 6);
    }
    ctx.fillStyle = flame ? '#ff8b4d' : '#e35f6e';
    ctx.beginPath();
    ctx.ellipse(0, -1, 7.6, 6.6, .15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffb193';
    ctx.fillRect(-3.9, -4.4, 4, 1.18);
    ctx.restore();
    if (!flame) return;
    const n = now / 1000;
    const pulse = Math.sin(n * 21) * 3 + Math.sin(n * 38) * 1.5;
    this.glow(x, y - 7 * size, 45 * size, '#ffd39779', '#ff935452');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    for (let i = 0; i < 5; i++) {
      const rise = (n * 22 + i * 10) % 46;
      ctx.fillStyle = 'rgba(217,180,210,' + (1 - rise / 46) * .19 + ')';
      ctx.beginPath();
      ctx.ellipse(Math.sin(i * 5 + n * 2) * rise * .28, -22 - rise, 3 + rise * .19, 3 + rise * .11, 0, 0, TAU);
      ctx.fill();
    }
    const tongue = ctx.createLinearGradient(0, 0, 0, -32);
    tongue.addColorStop(0, '#fff0bd');
    tongue.addColorStop(.45, '#ffb43f');
    tongue.addColorStop(1, '#f76c4c');
    ctx.fillStyle = tongue;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.bezierCurveTo(-13, -12, -1, -18, 2 + pulse, -34 - pulse);
    ctx.bezierCurveTo(6, -20, 15, -12, 8, -2);
    ctx.quadraticCurveTo(0, 7, -6, 0);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.ellipse(1.4, -5.8, 3.3, 8.1 + pulse * .32, .12, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
