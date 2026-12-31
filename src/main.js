import './fake.js';
import './net/backup.js'; // first: it also stands in for blocked storage
import '@fontsource/cherry-bomb-one/400.css'; import '@fontsource-variable/figtree'; import './ui/style.css';
import { Game } from './game/game.js';
// A page left open across an update asks for level files that no longer exist: reload it, but only once a minute.
addEventListener('vite:preloadError', (e) => { try { const t = +sessionStorage.getItem('sf-reload') || 0; if (Date.now() - t > 60000) { sessionStorage.setItem('sf-reload', Date.now()); e.preventDefault(); location.reload(); } } catch { /* no storage: let the level report the problem */ } });
const g = new Game(); window.__cats = g; g.boot().catch((e) => { console.error(e); g.net?.leave(); g.ui.fail('Something went wrong while setting up. Reload the page to try again.'); });
