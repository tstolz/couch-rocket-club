import {clamp, clock} from './core.js';
import {tr} from './i18n.js';
import {sparkActivity, SPARK_DELAY, SPARK_EMISSION} from './burst-sparks.js';

const SILENCE = 0.0001;
const HANDOFF_SECONDS = 1.18;
const SAMPLE_FILES = {
  fuse: '/sfx-fuse.wav',
  launch: '/sfx-launch.wav',
  boom: '/sfx-burst.wav'
};

export class FireworkAudio {
  constructor(button, output = 'pad') {
    this.button = button;
    this.tvOutput = output === 'tv';
    this.playbackLevel = this.tvOutput ? .64 : .51;
    this.enabled = false;
    this.samples = new Map();
    this.sampleFiles = Object.entries(SAMPLE_FILES).map(async ([name, url]) => {
      try {
        const response = await fetch(url);
        return [name, response.ok ? await response.arrayBuffer() : null];
      } catch {
        return [name, null];
      }
    });
    button.addEventListener('click', () => this.enabled ? this.mute() : this.enable());
  }

  connectMix(context) {
    this.master = context.createGain();
    this.master.gain.value = SILENCE;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.ratio.value = 7;
    compressor.attack.value = .002;
    compressor.release.value = .21;
    this.master.connect(compressor);
    if (!this.tvOutput) {
      compressor.connect(context.destination);
      return;
    }


    const makeup = context.createGain();
    makeup.gain.value = 1.9;
    const peakGuard = context.createWaveShaper();
    peakGuard.curve = Float32Array.from({length: 2049}, (_, i) => {
      const value = i / 1024 - 1;
      const magnitude = Math.abs(value);
      if (magnitude <= .62) return value;
      // Preserve moderate peaks and round off rare overlapping transients.
      return Math.sign(value) * (.62 + .28 * (1 - Math.exp(-((magnitude - .62) / .28))));
    });
    peakGuard.oversample = '2x';
    compressor.connect(makeup).connect(peakGuard).connect(context.destination);
  }

  enableByDefault() {
    this.gestureUnlock = new AbortController();
    const start = event => {
      if (!event.isTrusted || event.repeat || this.button.contains(event.target)) return;
      this.enable();
    };
    const options = {capture: true, signal: this.gestureUnlock.signal};
    document.addEventListener('click', start, options);
    document.addEventListener('keydown', start, options);
    this.enable();
  }

  enable() {
    this.wantsSound = true;
    this.activation = this.resume();
  }

  async waitForUnlock() {
    if (this.enabled || !this.wantsSound || !this.activation) return;
    await Promise.race([this.activation, new Promise(resolve => setTimeout(resolve, 140))]);
  }

  async resume() {
    try {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
        const c = this.context;
        this.connectMix(c);
        this.noiseBuffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        for (const file of this.sampleFiles) {
          file.then(async ([name, bytes]) => {
            if (!bytes) return;
            try {
              this.samples.set(name, await c.decodeAudioData(bytes));
            } catch {
              // The procedural mix covers clips that the browser could not decode.
            }
          });
        }
      }
      await this.context.resume();
      if (!this.wantsSound) return;
      this.enabled = this.context.state === 'running';
      if (this.enabled) this.gestureUnlock?.abort();
      this.setButton(this.enabled ? tr('Sound off', 'Ton aus') : tr('Sound on', 'Ton an'));
      this.level(this.enabled ? this.playbackLevel : SILENCE);
    } catch {
      if (this.wantsSound) this.setButton(tr('Retry sound', 'Ton erneut versuchen'));
    }
  }

  mute() {
    this.wantsSound = false;
    this.gestureUnlock?.abort();
    this.enabled = false;
    this.setButton(tr('Sound on', 'Ton an'));
    this.level(SILENCE);
  }

  setButton(text) {
    this.button.setAttribute('aria-pressed', String(this.enabled));
    this.button.textContent = text;
  }

  level(gain) {
    const time = this.context.currentTime;
    this.master.gain.cancelScheduledValues(time);
    this.master.gain.setTargetAtTime(gain, time, .023);
  }

  click() {
    if (!this.enabled) return;
    const time = this.context.currentTime;
    this.noise('bandpass', 640, .6, .069, .13, time, this.master, .004);
    this.noise('highpass', 1800, .6, .079, .062, time + .009);
  }

  strike(success) {
    if (!this.enabled) return;
    const time = this.context.currentTime;
    this.noise('bandpass', 2080, .85, success ? .144 : .092, success ? .22 : .14,
      time, this.master, .007);
    this.noise('bandpass', 3550, .7, .073, .12, time + .026);
  }

  matchSizzle(elapsed = 0) {
    const c = this.context;
    const time = c.currentTime;
    if (elapsed < .075) {
      // The match lights once, with a bright snap and a short breath of flame.
      this.noise('bandpass', 4150, .64, .105, .68, time, this.master, .0015);
      this.noise('bandpass', 1570, .62, .168, .25, time + .008, this.master, .008);
    }

    const source = c.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const flame = c.createBiquadFilter();
    flame.type = 'bandpass';
    flame.Q.value = .63;
    const heat = Math.exp(-elapsed / .21);
    flame.frequency.setValueAtTime(1260 + 2690 * heat, time);
    flame.frequency.setTargetAtTime(1260, time, .21);

    // Keep the flame airy and steady after the ignition noise settles.
    const level = this.levelNode(SILENCE);
    source.connect(flame).connect(level);
    level.gain.setValueAtTime(SILENCE, time);
    level.gain.linearRampToValueAtTime(.038 + .042 * heat, time + .038);
    level.gain.setTargetAtTime(.038, time + .038, .24);
    source.start(time, Math.random());
    source.addEventListener('ended', () => level.disconnect(), {once: true});

    return () => {
      const now = c.currentTime;
      const gain = level.gain;
      if (typeof gain.cancelAndHoldAtTime === 'function') {
        gain.cancelAndHoldAtTime(now);
      } else {
        const current = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(current, now);
      }
      gain.setTargetAtTime(SILENCE, now, .025);
      source.stop(now + .14);
    };
  }

  hiss(seconds) {
    if (!this.enabled) return () => {};
    const c = this.context;
    const time = c.currentTime;
    const bus = c.createGain();
    bus.connect(this.master);
    const sample = this.samples.get('fuse');
    if (sample) {
      bus.gain.setValueAtTime(SILENCE, time);
      bus.gain.linearRampToValueAtTime(.66, time + .025);
      bus.gain.setValueAtTime(.66, time + seconds - .125);
      bus.gain.linearRampToValueAtTime(SILENCE, time + seconds);
      this.playBuffer(sample, time, bus, sample.duration / seconds)
        .addEventListener('ended', () => bus.disconnect(), {once: true});
      return () => {
        const now = c.currentTime;
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(SILENCE, now, .025);
      };
    }
    const flow = this.noise('bandpass', 3470, .77, seconds, .21, time, bus);
    const fizz = this.noise('highpass', 4950, .66, seconds, .094, time, bus);
    const curve = Float32Array.from({length: 160}, (_, i) => {
      const t = i / 159;
      const sputter = .55 + .26 * Math.random() + .10 * Math.sin(i * 1.21) + .09 * Math.sin(i * .49);
      return SILENCE + sputter * Math.min(clamp(t / .042), clamp((1 - t) / .068)) * (.68 + t * .38);
    });
    flow.gain.cancelScheduledValues(time);
    fizz.gain.cancelScheduledValues(time);
    flow.gain.setValueCurveAtTime(curve.map(value => value * .18), time, seconds);
    fizz.gain.setValueCurveAtTime(curve.map(value => value * .077), time, seconds);
    for (let t = .036; t < seconds - .055; t += .037 + Math.random() * .11) {
      this.noise('bandpass', 1900 + 4200 * Math.random(), .74, .017 + Math.random() * .045,
        .034 + Math.random() * .058, time + t, bus, .002);
    }
    flow.source.addEventListener('ended', () => bus.disconnect(), {once: true});
    return () => bus.gain.setTargetAtTime(SILENCE, c.currentTime, .036);
  }

  whistle(config, startMs, role, {gain = 1, pan = 0} = {}) {
    if (!this.enabled) return;
    const c = this.context;
    const whole = config.ascentDurationMs / 1000;
    const fade = HANDOFF_SECONDS;
    const elapsed = Math.max(0, (clock() - startMs) / 1000);
    const length = role === 'pad' ? Math.min(fade, whole) : whole;
    if (elapsed >= length - .025) return;
    const start = c.currentTime + Math.max(0, (startMs - clock()) / 1000);
    const sample = this.samples.get('launch');
    const output = pan ? c.createStereoPanner() : this.master;
    if (output !== this.master) {
      output.pan.value = clamp(pan, -.8, .8);
      output.connect(this.master);
    }
    const side = t => {
      const angle = clamp(t / fade) * Math.PI / 2;
      if (role === 'pad') return gain * Math.cos(angle);
      return role === 'local' ? gain : gain * Math.sin(angle);
    };
    if (sample) this.launchSample(sample, start, whole, elapsed, length, side, output);
    const osc = c.createOscillator();
    const overtone = c.createOscillator();
    const vibrato = c.createOscillator();
    const depth = c.createGain();
    const harmonic = c.createGain();
    const filteredTone = c.createBiquadFilter();
    filteredTone.type = 'lowpass';
    filteredTone.frequency.value = 2700;
    filteredTone.Q.value = .45;
    const amp = c.createGain();
    const pitch = t => config.whistlePitchHz * (.86 + .58 * Math.sin(Math.PI * t * .84) - .11 * t);
    for (let i = 0; i <= 16; i++) {
      const t = elapsed + (length - elapsed) * (i / 16);
      const frequency = pitch(t / whole);
      const at = start + t - elapsed;
      osc.frequency.linearRampToValueAtTime(frequency, at);
      overtone.frequency.linearRampToValueAtTime(frequency * 2.013, at);
    }
    vibrato.frequency.value = 13;
    depth.gain.value = 19;
    vibrato.connect(depth).connect(osc.frequency);
    harmonic.gain.value = .15;
    osc.connect(filteredTone);
    overtone.connect(harmonic).connect(filteredTone);
    filteredTone.connect(amp);
    amp.connect(output);
    const air = c.createBufferSource();
    air.buffer = this.noiseBuffer;
    air.loop = true;
    const vent = c.createBiquadFilter();
    vent.type = 'bandpass';
    vent.Q.value = .54;
    vent.frequency.setValueAtTime(1750 - 720 * elapsed / whole, start);
    vent.frequency.linearRampToValueAtTime(1750 - 720 * length / whole, start + length - elapsed);
    air.connect(vent).connect(amp);
    air.start(start, elapsed % this.noiseBuffer.duration);
    air.stop(start + length - elapsed);
    const curve = new Float32Array(80);
    for (let i = 0; i < curve.length; i++) {
      const t = elapsed + i / (curve.length - 1) * (length - elapsed);
      const life = t / whole;
      const envelope = Math.min(clamp(t / .039), clamp((whole - t) / .32));
      const distance = this.tvOutput
        ? .43 + .57 * Math.exp(-life * 2.25)
        : .29 + .71 * Math.exp(-life * 2.7);
      const texture = .91 + .045 * Math.sin(22 * t) + .045 * Math.sin(11 * t + .7);
      const blend = sample ? .051 + .049 * clamp((t - sample.duration + .5) / .85) : .17;
      curve[i] = SILENCE + blend * envelope * side(t) * distance * texture * clamp((t - elapsed) / .025);
    }
    amp.gain.setValueCurveAtTime(curve, start, length - elapsed);
    if (!sample && elapsed < .26) {
      // The filtered pressure pulse trails the launch sound as the rocket recedes.
      const plume = c.createGain();
      plume.gain.value = gain * (role === 'tv' ? .17 : 1);
      plume.connect(output);
      this.noise('bandpass', 530, .66, .32, .23, start, plume, .006)
        .source.addEventListener('ended', () => plume.disconnect(), {once: true});
    }
    for (const oscillator of [osc, overtone, vibrato]) {
      oscillator.start(start);
      oscillator.stop(start + length - elapsed);
    }
    if (output !== this.master) {
      osc.addEventListener('ended', () => output.disconnect(), {once: true});
    }
  }

  launchSample(sample, start, flight, elapsed, end, side, output) {
    const c = this.context;
    // Keep a short real launch transient at natural speed. Longer takes can
    // follow the individual rocket's flight time without pitching far up or down.
    const rate = clamp(sample.duration / flight, .87, 1.14);
    const stop = Math.min(end, sample.duration / rate);
    if (stop - elapsed < .025) return;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    const cutoff = t => 1400 + 7800 * Math.exp(-t * .91);
    filter.frequency.setValueAtTime(cutoff(elapsed), start);
    filter.frequency.exponentialRampToValueAtTime(cutoff(stop), start + stop - elapsed);
    const mix = this.levelNode(SILENCE, output);
    filter.connect(mix);
    const curve = Float32Array.from({length: 100}, (_, i) => {
      const t = elapsed + i / 99 * (stop - elapsed);
      const attack = clamp((t - elapsed) / .015);
      const release = clamp((stop - t) / .083);
      return SILENCE + .58 * side(t) * attack * release * (.94 - .32 * t / flight);
    });
    mix.gain.setValueCurveAtTime(curve, start, stop - elapsed);
    this.playBuffer(sample, start, filter, rate, elapsed, stop - elapsed)
      .addEventListener('ended', () => mix.disconnect(), {once: true});
  }

  boom(intensity, pan = 0, crackling = false, secondary = false, startMs = clock()) {
    if (!this.enabled) return;
    const time = this.context.currentTime + Math.max(0, (startMs - clock()) / 1000);
    const panner = this.context.createStereoPanner();
    panner.pan.value = clamp(pan, -.8, .8);
    panner.connect(this.master);
    const power = secondary ? intensity * .54 : intensity;
    const sample = this.samples.get('boom');
    const bed = sample ? .63 : 1;
    if (sample) {
      const level = this.levelNode((.90 + intensity * .72) * (secondary ? .52 : 1), panner);
      const rate = 1.095 - intensity * .14 + (Math.random() - .5) * .052;
      this.playBuffer(sample, time, level, rate).addEventListener('ended', () => level.disconnect(), {once: true});
    }
    // The pressure pulse and short mid-bass body carry the bang on TV speakers.
    this.tone('sine', 122, 49, .49, .58 * power * bed, time + .007, panner);
    this.noise('bandpass', 265, .94, .36, 1.04 * power, time + .006, panner, .008);
    this.noise('bandpass', 1880, .63, .096, .36 * power, time, panner, .003);
    if (!sample) this.noise('bandpass', 1560, .63, .18, .46 * power, time, panner, .003);
    this.noise('lowpass', 280, .75, .93, .97 * power * bed, time + .013, panner, .022);
    this.noise('bandpass', 440, .71, .40, .46 * power * bed, time + .025, panner);
    const echoLevel = this.tvOutput ? 1.6 : 1;
    for (const [delay, level, cutoff] of [[.11,.36,580], [.25,.24,420], [.46,.15,335], [.78,.075,265]]) {
      this.noise('lowpass', cutoff, .74, .34 + delay * .43, level * power * bed * echoLevel, time + delay, panner);
    }
    const tailDuration = sample ? Math.max(1.25, sample.duration / .9 - .68) : 1.25;
    const rumble = this.noise('lowpass', 150, .69, tailDuration, .085 * power * bed, time + .68, panner);
    const sizzle = this.burstSizzle(time + SPARK_DELAY * .55, power, crackling, panner);
    let tails = 2;
    const release = () => {
      if (--tails === 0) panner.disconnect();
    };
    rumble.source.addEventListener('ended', release, {once: true});
    sizzle.addEventListener('ended', release, {once: true});
  }

  burstSizzle(time, power, crackling, output) {
    const c = this.context;
    const duration = SPARK_EMISSION + .35;
    const level = Math.sqrt(power);
    const source = c.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const hiss = c.createBiquadFilter();
    hiss.type = 'bandpass';
    hiss.Q.value = .62;
    hiss.frequency.setValueAtTime(4850, time);
    hiss.frequency.exponentialRampToValueAtTime(2270, time + duration);
    const hissGain = this.levelNode(SILENCE, output);
    source.connect(hiss).connect(hissGain);

    const ticks = c.createBiquadFilter();
    ticks.type = 'bandpass';
    ticks.frequency.value = crackling ? 1930 : 2680;
    ticks.Q.value = .78;
    const tickGain = this.levelNode(SILENCE, output);
    source.connect(ticks).connect(tickGain);

    const hissCurve = new Float32Array(220);
    const tickCurve = new Float32Array(hissCurve.length);
    for (let i = 0; i < hissCurve.length; i++) {
      const t = duration * i / (hissCurve.length - 1);
      const envelope = sparkActivity(t) * level;
      const grain = .53 + Math.random() * .47;
      const pop = Math.random() > (crackling ? .58 : .77) ? Math.random() ** 2 : 0;
      hissCurve[i] = SILENCE + envelope * grain * (crackling ? .31 : .22);
      tickCurve[i] = SILENCE + envelope * pop * (crackling ? .48 : .23);
    }
    hissGain.gain.setValueCurveAtTime(hissCurve, time, duration);
    tickGain.gain.setValueCurveAtTime(tickCurve, time, duration);
    source.start(time, Math.random());
    source.stop(time + duration);
    return source;
  }

  dragonRoar(startMs, pan, direction, massive = false) {
    if (!this.enabled) return;
    const c = this.context;
    const time = c.currentTime + Math.max(0, (startMs - clock()) / 1000);
    const duration = massive ? 2.55 : 1.82;
    const weight = massive ? .72 : 1;
    const panner = c.createStereoPanner();
    panner.pan.setValueAtTime(clamp(pan, -.8, .8), time);
    panner.pan.linearRampToValueAtTime(direction * .92, time + duration);
    panner.connect(this.master);
    const mouth = c.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.Q.value = 1.65;
    mouth.frequency.setValueAtTime(370 * weight, time);
    mouth.frequency.exponentialRampToValueAtTime(780 * weight, time + (massive ? .43 : .34));
    mouth.frequency.exponentialRampToValueAtTime(290 * weight, time + duration);
    const voice = c.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(67 * weight, time);
    voice.frequency.exponentialRampToValueAtTime(102 * weight, time + (massive ? .43 : .32));
    voice.frequency.exponentialRampToValueAtTime(39 * weight, time + duration);
    const flutter = c.createOscillator();
    flutter.frequency.value = massive ? 18 : 23;
    const depth = c.createGain();
    depth.gain.value = massive ? 11 : 7.5;
    flutter.connect(depth).connect(voice.frequency);
    const level = this.levelNode(SILENCE, panner);
    level.gain.setValueAtTime(SILENCE, time);
    level.gain.linearRampToValueAtTime(massive ? .66 : .38, time + .205);
    level.gain.linearRampToValueAtTime(massive ? .57 : .31, time + (massive ? 1.02 : .78));
    level.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
    voice.connect(mouth).connect(level);
    this.noise('bandpass', 740, .85, 1.78, .65, time + .035, panner, .12);
    this.noise('bandpass', 1740, .85, 1.43, .21, time + .12, panner, .11);
    if (massive) {
      this.noise('bandpass', 385, .73, 2.37, 1.26, time + .055, panner, .14);
      this.noise('bandpass', 910, .61, 2.13, .71, time + .12, panner, .17);
      this.tone('triangle', 94, 43, 1.96, .41, time + .067, panner);
    }
    for (const oscillator of [voice, flutter]) {
      oscillator.start(time);
      oscillator.stop(time + duration);
    }
    voice.addEventListener('ended', () => panner.disconnect(), {once: true});
  }

  levelNode(value, output = this.master) {
    const gain = this.context.createGain();
    gain.gain.value = value;
    gain.connect(output);
    return gain;
  }

  playBuffer(buffer, when, output, rate, elapsed = 0, duration = buffer.duration / rate) {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(output);
    source.start(when, elapsed * rate, duration * rate);
    return source;
  }

  tone(type, from, to, seconds, volume, time, output = this.master) {
    const osc = this.context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.exponentialRampToValueAtTime(to, time + seconds * .75);
    const amp = this.envelope(seconds, volume, time, output);
    osc.connect(amp);
    osc.start(time);
    osc.stop(time + seconds);
  }

  noise(type, frequency, q, seconds, volume, time, output = this.master, attack = .018) {
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const amp = this.envelope(seconds, volume, time, output, attack);
    source.connect(filter).connect(amp);
    source.start(time, Math.random());
    source.stop(time + seconds);
    return {gain: amp.gain, source};
  }

  envelope(seconds, volume, time, output, attack = .018) {
    const amp = this.context.createGain();
    amp.gain.setValueAtTime(SILENCE, time);
    amp.gain.linearRampToValueAtTime(volume, time + Math.min(attack, seconds * .2));
    amp.gain.exponentialRampToValueAtTime(SILENCE, time + seconds);
    amp.connect(output);
    return amp;
  }
}
