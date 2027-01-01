import {clamp, clock, get, Link, presetsReady} from './core.js';
import {FireworkAudio} from './audio.js';
import {shelfArt, wrapper} from './firework-art.js';
import {MatchGame} from './match.js';
import {tr} from './i18n.js';
import {fullscreenButton} from './fullscreen.js';

const link = new Link('pad');
const audio = new FireworkAudio(get('sound'));
audio.enableByDefault();

const fullscreenMessage = get('fullscreen-message');
let fullscreenTimer;
fullscreenButton(get('pad-fullscreen'), () => {
  fullscreenMessage.textContent = tr('Fullscreen is unavailable in this browser.',
    'Vollbild ist in diesem Browser nicht verfügbar.');
  fullscreenMessage.hidden = false;
  clearTimeout(fullscreenTimer);
  fullscreenTimer = setTimeout(() => { fullscreenMessage.hidden = true; }, 3800);
}, true);
const shelves = get('shelves');
const kidMode = get('kid-mode');
const storage = get('storage');
const workshop = get('workshop');
const stageMessage = get('stage-message');
const back = get('back');
const easy = get('easy');
const again = get('again');

let chosen, pending, timeout, nextScreen, currentState, lastInstruction;
let tvCount = 0;
const noTVMessage = tr('Open the TV view first, then try again.', 'Öffne zuerst die TV-Ansicht und versuch es noch einmal.');
try { kidMode.checked = localStorage.getItem('kidMode') !== 'off'; } catch {}

function updateConnection(text, online) {
  get('connection-dot').classList.toggle('online', online);
  get('connection-text').textContent = text;
}

link.addEventListener('PRESENCE', ({detail}) => {
  tvCount = detail.tv;
  updateConnection(tvCount ? tr('TV connected', 'TV verbunden') : tr('Open TV', 'TV öffnen'), tvCount > 0);
});
link.addEventListener('offline', () => {
  tvCount = 0;
  updateConnection(tr('Connecting …', 'Verbinde …'), false);
  if (pending) reject(tr('Connection lost. Try again in a moment.', 'Verbindung verloren. Versuch es gleich noch einmal.'));
});

const game = new MatchGame(get('match-scene'), audio, (state, text, progress) => {
  if (text !== lastInstruction) {
    get('instruction').textContent = text;
    lastInstruction = text;
  }
  if (state !== currentState) {
    currentState = state;
    const free = ['IDLE', 'MISSTRIKE', 'DROPPED', 'EXTINGUISHED', 'LAUNCHED'].includes(state);
    back.disabled = !free;
    kidMode.disabled = !free;
    easy.hidden = !['IDLE', 'MISSTRIKE'].includes(state);
    easy.disabled = state !== 'IDLE';
    again.hidden = state !== 'LAUNCHED';
    stageMessage.hidden = state !== 'LAUNCHED';
    document.body.classList.toggle('igniting', !free);
  }
  get('progress').hidden = progress == null;
  if (progress != null) get('progress-bar').style.transform = 'scaleX(' + clamp(progress) + ')';
}, quality => {
  if (!tvCount) {
    game.rejected(noTVMessage);
    return;
  }
  pending = link.requestId();
  if (!link.launch(chosen.id, quality, pending)) {
    reject(tr('Connection lost. Try again in a moment.', 'Verbindung verloren. Versuch es gleich noch einmal.'));
    return;
  }
  timeout = setTimeout(() => reject(tr('The TV did not respond. Try again.', 'Der TV hat nicht geantwortet. Versuch es noch einmal.')), 2200);
});

function reject(text) {
  pending = null;
  clearTimeout(timeout);
  game.rejected(text);
}

link.addEventListener('NO_TV', ({detail}) => {
  if (detail.requestId === pending) reject(noTVMessage);
});
link.addEventListener('LAUNCH_ROCKET', ({detail}) => {
  if (detail.requestId !== pending) return;
  pending = null;
  clearTimeout(timeout);
  const start = link.startTime(detail);
  audio.whistle(chosen.launch, start, 'pad');
  game.beginTakeoff(performance.now() + start - clock());
  nextScreen = setTimeout(toShelf, chosen.launch.ascentDurationMs + 5600);
});

kidMode.addEventListener('change', () => {
  game.kidMode = kidMode.checked;
  try { localStorage.setItem('kidMode', kidMode.checked ? 'on' : 'off'); } catch {}
});
easy.addEventListener('click', () => game.startFuse('rush'));

function toShelf() {
  game.close();
  clearTimeout(nextScreen);
  workshop.hidden = true;
  storage.hidden = false;
  document.body.classList.remove('igniting');
  window.scrollTo(0, 0);
  shelves.querySelector('[data-id="' + chosen?.id + '"]')?.focus({preventScroll: true});
}
back.addEventListener('click', toShelf);
again.addEventListener('click', toShelf);

const presets = await presetsReady;

function selectFirework(preset) {
  chosen = preset;
  audio.waitForUnlock().then(() => audio.click());
  get('tap-hint').hidden = true;
  storage.hidden = true;
  workshop.hidden = false;
  currentState = null;
  game.open(preset, kidMode.checked);
  back.focus({preventScroll: true});
  window.scrollTo(0, 0);
}

for (let offset = 0; offset < presets.length;) {
  const remaining = presets.length - offset;
  const rowSize = remaining === 6 || remaining === 7 ? remaining - 3 : Math.min(5, remaining);
  const shelf = document.createElement('div');
  shelf.className = 'shelf';
  for (const preset of presets.slice(offset, offset + rowSize)) {
    const object = document.createElement('button');
    object.type = 'button';
    object.className = 'shelf-firework';
    object.dataset.id = preset.id;
    object.setAttribute('aria-label', wrapper(preset.wrapperIndex)[4]);
    const art = document.createElement('canvas');
    art.setAttribute('aria-hidden', 'true');
    object.append(art);
    object.addEventListener('click', () => selectFirework(preset));
    shelf.append(object);
    shelfArt(art, preset);
  }
  shelves.append(shelf);
  offset += rowSize;
}
