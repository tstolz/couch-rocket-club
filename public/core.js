import {tr} from './i18n.js';

export const TAU = Math.PI * 2;
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const clock = () => performance.timeOrigin + performance.now();
export const get = id => document.getElementById(id);
export const presetsReady = fetch('/presets.json').then(response => {
  if (!response.ok) throw new Error(tr('The fireworks catalog is unavailable.', 'Der Raketenkatalog ist nicht erreichbar.'));
  return response.json();
});

export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function fitCanvas(canvas, draw, maxDpr = 2) {
  const ctx = canvas.getContext('2d', {alpha: true});
  let previousWidth, previousHeight, previousScale;
  const observer = new ResizeObserver(() => {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(9000000 / (width * height)));
    if (width === previousWidth && height === previousHeight && dpr === previousScale) return;
    previousWidth = width;
    previousHeight = height;
    previousScale = dpr;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    draw(ctx, width, height);
  });
  observer.observe(canvas);
  return observer;
}

export class Link extends EventTarget {
  constructor(role) {
    super();
    this.role = role;
    this.clientId = this.requestId();
    this.offset = 0;
    this.bestRtt = Infinity;
    this.open = false;
    this.connect();
  }

  requestId() {
    return Math.random().toString(36).slice(2) + '-' + Math.floor(clock()).toString(36);
  }

  emit(kind, detail) {
    this.dispatchEvent(new CustomEvent(kind, {detail}));
  }

  connect() {
    const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(scheme + '//' + location.host + '/ws');
    this.socket = socket;
    socket.onopen = () => {
      this.open = true;
      this.bestRtt = Infinity;
      this.send({type: 'HELLO', role: this.role, clientId: this.clientId});
      this.sync();
      for (const delay of [220, 560, 1000]) {
        setTimeout(() => { if (this.socket === socket) this.sync(); }, delay);
      }
      this.ping = setInterval(() => {
        this.bestRtt = Infinity;
        this.sync();
      }, 8000);
    };
    socket.onmessage = ({data}) => {
      const event = JSON.parse(data);
      if (event.type === 'SYNC_TIME_ACK') {
        const rtt = clock() - event.t0;
        if (rtt < this.bestRtt) {
          this.bestRtt = rtt;
          this.offset = event.serverNow - (event.t0 + rtt / 2);
        }
        return;
      }
      this.emit(event.type, event);
    };
    socket.onclose = () => {
      this.open = false;
      clearInterval(this.ping);
      this.emit('offline');
      setTimeout(() => this.connect(), 1100);
    };
  }

  sync() {
    this.send({type: 'SYNC_TIME', t0: clock()});
  }

  send(event) {
    if (!this.open || this.socket.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(event));
    return true;
  }

  launch(presetId, fuseQuality = 'clean', requestId = this.requestId()) {
    return this.send({type: 'LAUNCH_ROCKET', presetId, clientLaunchTs: clock(), fuseQuality, requestId});
  }

  startTime(event) {
    return event.launchedAtServerMs - this.offset;
  }
}
