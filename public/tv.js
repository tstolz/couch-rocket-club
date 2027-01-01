import {clock, get, Link, presetsReady} from './core.js';
import {FireworkAudio} from './audio.js';
import {Sky} from './sky.js';
import {flyingFormations} from './creatures.js';
import {paintQR} from './qr.js';
import {tr} from './i18n.js';
import {fullscreenButton} from './fullscreen.js';

const link = new Link('tv');
const audio = new FireworkAudio(get('volume'), 'tv');
audio.enableByDefault();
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

function launch(preset, start, id, role, target) {
  if (!preset) return;
  if (!hasLaunched) {
    hasLaunched = true;
    visibility();
  }
  return sky.add(preset, start, id, role, target);
}

link.addEventListener('LAUNCH_ROCKET', async ({detail}) => {
  const presets = await presetsReady;
  launch(presets.find(p => p.id === detail.presetId), link.startTime(detail), detail.id, 'tv');
});

async function demo() {
  const [presets] = await Promise.all([presetsReady, audio.waitForUnlock()]);
  const preset = presets[demoIndex++ % presets.length];
  launch(preset, clock() + 70, link.requestId(), 'local');
}

get('demo').addEventListener('click', demo);
get('hide').addEventListener('click', () => { hudVisible = false; visibility(); });
get('show').addEventListener('click', () => { hudVisible = true; visibility(); });
fullscreenButton(get('fullscreen'), () => {
  caption.textContent = tr('You can also enter fullscreen from the browser menu.', 'Vollbild geht auch über das Browsermenü.');
  clearTimeout(captionTimer);
  captionTimer = setTimeout(() => { caption.textContent = ''; }, 3200);
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.target.closest('button, a, select, input')) return;
  if (event.code === 'Space') { event.preventDefault(); demo(); }
  if (event.code === 'KeyH') { hudVisible = !hudVisible; visibility(); }
});

function waitUntil(time) {
  return new Promise(resolve => setTimeout(resolve, Math.max(0, time - clock())));
}

const finaleButton = get('finale');
finaleButton.addEventListener('click', async () => {
  if (finaleRunning) return;
  finaleRunning = true;
  finaleButton.disabled = true;
  try {
    const [presets] = await Promise.all([presetsReady, audio.waitForUnlock()]);
    const byId = new Map(presets.map(preset => [preset.id, preset]));
    const opening = [
      'gold', 'red', 'aurora', 'silver', 'spiral', 'willow', 'confetti',
      'unicorn', 'screwdriver', 'flame', 'turtle', 'cockatiel', 'shark', 'monster'
    ];
    const lead = 90;
    let openingCue = clock() + lead;
    let openingEnd = openingCue;

    for (const id of opening) {
      await waitUntil(openingCue - lead);
      const cue = Math.max(openingCue, clock() + lead);
      const end = launch(byId.get(id), cue, link.requestId(), 'local');
      openingEnd = Math.max(openingEnd, end);
      openingCue = cue + 980;
    }

    const butterfly = byId.get('butterfly');
    // Let the last sparks fade during the butterfly's climb. After it opens,
    // keep the sky clear until each creature has flown out of the picture.
    let nextCue = openingEnd - butterfly.launch.ascentDurationMs + 180;
    for (const preset of [butterfly, byId.get('dragon')]) {
      await waitUntil(nextCue - lead);
      const cue = Math.max(nextCue, clock() + lead);
      launch(preset, cue, link.requestId(), 'local', .50);
      nextCue = cue + preset.launch.ascentDurationMs + flyingFormations[preset.explosion.shape].end * 1000 + 240;
    }

    await waitUntil(nextCue - lead);
    const batteryStart = Math.max(nextCue, clock() + lead);
    const leftEnd = launch(byId.get('crackle'), batteryStart, link.requestId(), 'local', .32);
    const rightEnd = launch(byId.get('finale'), batteryStart, link.requestId(), 'local', .68);
    await waitUntil(Math.max(leftEnd, rightEnd));
  } finally {
    finaleRunning = false;
    finaleButton.disabled = false;
  }
});
