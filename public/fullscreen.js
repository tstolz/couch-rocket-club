import {tr} from './i18n.js';

export function fullscreenButton(button, onUnavailable, icon = false) {
  const root = document.documentElement;
  const enter = root.requestFullscreen ?? root.webkitRequestFullscreen;
  const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
  const active = () => Boolean(document.fullscreenElement ?? document.webkitFullscreenElement);

  function update() {
    const fullscreen = active();
    const label = fullscreen ? tr('Exit fullscreen', 'Vollbild aus') : tr('Fullscreen', 'Vollbild');
    button.setAttribute('aria-pressed', String(fullscreen));
    if (icon) {
      button.setAttribute('aria-label', label);
      button.title = label;
    } else {
      button.textContent = label;
    }
  }

  button.addEventListener('click', async () => {
    try {
      if (active() && exit) await exit.call(document);
      else if (!active() && enter) await enter.call(root);
      else onUnavailable();
    } catch {
      onUnavailable();
    }
  });
  document.addEventListener('fullscreenchange', update);
  document.addEventListener('webkitfullscreenchange', update);
  update();
}
