const preference = navigator.languages?.[0] || navigator.language || '';
const german = /^de(?:-|$)/i.test(preference);

export function tr(english, germanText) {
  return german ? germanText : english;
}

if (german) {
  document.documentElement.lang = 'de';
  for (const element of document.querySelectorAll('[data-de]')) {
    element.textContent = element.dataset.de;
  }
  for (const element of document.querySelectorAll('[data-de-label]')) {
    element.setAttribute('aria-label', element.dataset.deLabel);
  }
}

