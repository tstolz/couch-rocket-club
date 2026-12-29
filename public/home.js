import {presetsReady} from './core.js';
import {poster} from './sky.js';
poster(document.getElementById('home-art'), await presetsReady, true);

