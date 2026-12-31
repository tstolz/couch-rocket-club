import {clamp} from './core.js';

export const SPARK_DELAY = .24;
export const SPARK_EMISSION = 2.85;
const SPARK_LIFETIME = .43;

export function sparkActivity(age) {
  return clamp(age / .25) * (1 - clamp(age / SPARK_EMISSION))**.62;
}

// Every mark is thrown from the parent’s position at its time of emission.
export class BurstSparks {
  constructor(elapsed, scale, crowded = false) {
    this.elapsed = elapsed;
    this.unit = clamp(scale / 440, .62, 1.65);
    this.crowded = crowded;
    this.trails = null;
  }

  scatter(particle, locate, strength) {
    if (this.elapsed < SPARK_DELAY || this.elapsed > SPARK_DELAY + SPARK_EMISSION + SPARK_LIFETIME ||
        particle.flash > (this.crowded ? .42 : .82)) return;

    const interval = .35 + particle.flash * .24;
    const phase = particle.shimmer % 1;
    const cycle = Math.floor((this.elapsed - SPARK_DELAY) / interval + phase);
    const birth = SPARK_DELAY + (cycle - phase) * interval;
    const dt = this.elapsed - birth;
    if (birth < SPARK_DELAY || dt >= SPARK_LIFETIME) return;
    const intensity = Math.min(1, sparkActivity(birth - SPARK_DELAY) * (.44 + strength * .76));
    const opacity = intensity * (1 - dt / SPARK_LIFETIME)**1.35;
    if (opacity < .07) return;

    const [x, y] = locate(particle, birth);
    const flick = particle.shimmer * 6.7 + cycle * 2.39;
    const count = this.crowded ? 1 : particle.flash < .55 ? 3 : 2;
    this.trails ??= [new Path2D(), new Path2D()];
    this.heads ??= [new Path2D(), new Path2D()];
    for (let i = 0; i < count; i++) {
      const age = dt - i * .028;
      if (age < 0) continue;
      const angle = flick + i * 2.22;
      const velocity = this.unit * (39 + particle.flash * 94 + i * 16);
      const vx = Math.cos(angle) * velocity, vy = Math.sin(angle) * velocity;
      const fall = this.unit * 98;
      const sx = x + vx * age;
      const sy = y + vy * age + fall * age * age;
      const tail = Math.max(0, age - .031 - i * .009);
      const bright = opacity > .38 && (i === 0 || age < .11);
      const group = bright ? 1 : 0;
      this.trails[group].moveTo(x + vx * tail, y + vy * tail + fall * tail * tail);
      this.trails[group].lineTo(sx, sy);
      const dot = this.unit * (bright ? 1.25 : .76);
      this.heads[group].rect(sx - dot / 2, sy - dot / 2, dot, dot);
    }
  }

  draw(ctx) {
    if (!this.trails) return;
    ctx.lineWidth = this.unit * .65;
    ctx.strokeStyle = '#ff99574a';
    ctx.fillStyle = '#ffbc7387';
    ctx.stroke(this.trails[0]);
    ctx.fill(this.heads[0]);
    ctx.strokeStyle = '#ffd58aba';
    ctx.fillStyle = '#fff0c7ed';
    ctx.stroke(this.trails[1]);
    ctx.fill(this.heads[1]);
  }
}
