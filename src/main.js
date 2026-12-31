import '@fontsource/cherry-bomb-one/400.css'; import '@fontsource-variable/figtree'; import './ui/style.css';
import { Game } from './game/game.js';
const g = new Game(); window.__cats = g; g.boot().catch((e) => { console.error(e); g.ui.fail('Something went wrong while setting up. Reload the page to try again.'); });
