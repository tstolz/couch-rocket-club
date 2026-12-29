import {clock, get, Link, presetsReady} from './core.js';
import {FireworkAudio} from './audio.js';
import {Sky} from './sky.js';
import {paintQR} from './qr.js';
import {tr} from './i18n.js';

const link = new Link('tv');
const audio = new FireworkAudio(get('volume'), 'tv');
const sky = new Sky(get('sky'), get('sky-backdrop'), audio);
const welcome = get('welcome');
const caption = get('caption');
const join = get('join');
let captionTimer, demoIndex = 0;
let hudVisible = true;
let hasLaunched = false;

let finaleRunning = false;

function visibility() {
  get('hud').hidden = !hudVisible;
  get('show').hidden = hudVisible;
  join.hidden = !hudVisible;

  welcome.hidden = hasLaunched || !hudVisible;
  caption.hidden = !hudVisible;
}

function presence(online, pads = 0) {

  get('tv-dot').classList.toggle('online', online);
  const count = pads === 1
    ? tr('1 tablet connected', '1 Tablet verbunden')
    : tr(pads + ' tablets connected', pads + ' Tablets verbunden');
  get('tv-status').textContent = online ? count : tr('Connecting …', 'Verbindung wird aufgebaut …');
}
link.addEventListener('PRESENCE', ({detail}) => presence(true, detail.pad));
link.addEventListener('offline', () => presence(false));

const lanSelect = get('lan-address');
const urlLink = get('pad-url');
function joinUrl(url) {
  urlLink.href = url;
  urlLink.textContent = url.replace(/^http:\/\//, '');
  paintQR(get('qr'), url);
}

fetch('/connection.json').then(response => response.json()).then(({padUrls}) => {
  const thisPad = location.origin + '/pad';
  const urls = padUrls.length ? padUrls : !['localhost', '127.0.0.1'].includes(location.hostname) ? [thisPad] : [];
  if (!urls.length) return;
  const preferred = urls.includes(thisPad) ? thisPad : urls[0];
  urls.forEach((url, i) => lanSelect.add(new Option(tr('Network address ', 'Netzwerkadresse ') + (i + 1), url)));
  lanSelect.value = preferred;
  lanSelect.hidden = urls.length < 2;
  lanSelect.addEventListener('change', () => joinUrl(lanSelect.value));
  joinUrl(preferred);
}).catch(() => {});

function launch(preset, start, id, role) {
  if (!preset) return;
  if (!hasLaunched) {
    hasLaunched = true;
    visibility();
  }
  sky.add(preset, start, id, role);
}

link.addEventListener('LAUNCH_ROCKET', async ({detail}) => {
  const presets = await presetsReady;
  launch(presets.find(p => p.id === detail.presetId), link.startTime(detail), detail.id, 'tv');
});

async function demo() {
  const presets = await presetsReady;
  const preset = presets[demoIndex++ % presets.length];
  launch(preset, clock() + 70, link.requestId(), 'local');
}

get('demo').addEventListener('click', demo);
get('hide').addEventListener('click', () => { hudVisible = false; visibility(); });
get('show').addEventListener('click', () => { hudVisible = true; visibility(); });
get('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    caption.textContent = tr('You can also enter fullscreen from the browser menu.', 'Vollbild geht auch über das Browsermenü.');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => { caption.textContent = ''; }, 3200);
  }
});
document.addEventListener('fullscreenchange', () => {
  get('fullscreen').textContent = document.fullscreenElement ? tr('Exit fullscreen', 'Vollbild aus') : tr('Fullscreen', 'Vollbild');
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.target.closest('button, a, select, input')) return;
  if (event.code === 'Space') { event.preventDefault(); demo(); }
  if (event.code === 'KeyH') { hudVisible = !hudVisible; visibility(); }
});

get('finale').addEventListener('click', async () => {
  if (finaleRunning) return;
  finaleRunning = true;
  const button = get('finale');
  button.disabled = true;
  const presets = await presetsReady;
  const sequence = ['gold', 'red', 'aurora', 'silver', 'spiral', 'willow', 'confetti', 'finale'];
  sequence.forEach((id, i) => setTimeout(() => {
    launch(presets.find(p => p.id === id), clock() + 90, link.requestId(), 'local');
  }, i * 1050));
  setTimeout(() => { finaleRunning = false; button.disabled = false; }, 14500);
});
