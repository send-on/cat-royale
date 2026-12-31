// The place being fought over right now. Everything that needs to know the plan of the level reads it here,
// so a level is only a file that builds itself and describes its rooms.
export let F2 = 3.5, ROOMS = [], VOID = null, SEES = null, TREE = null, EXT = { x0: -10, x1: 10, z0: -7, z1: 7 }, P = {};
export function setPlace(p) { P = p; F2 = p.f2 ?? 99; ROOMS = p.rooms; VOID = p.void || null; SEES = p.sees || null; TREE = p.tree; EXT = p.ext; }
export const levelOf = (y) => (y > F2 - 0.6 ? 1 : 0);
export const roomAt = (x, y, z) => ROOMS.find((r) => r.f === (y > F2 - 0.5 ? 1 : 0) && x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
// what each level is called, and how to fetch its code. Only the one that is picked is loaded.
export const PLACES = {
  house: { name: 'The house', short: 'House', note: 'Two floors, one fireplace', load: () => import('./places/house.js'), wait: 'Lighting the fire' },
  hotel: { name: 'Grand hotel', short: 'Hotel', note: 'Five stars, ten cats', load: () => import('./places/hotel.js'), wait: 'Checking in' },
  forest: { name: 'Snowy forest', short: 'Forest', note: 'Frozen pond and campfire', load: () => import('./places/forest.js'), wait: 'Shaking the snow off the pines' },
  city: { name: 'City streets', short: 'City', note: 'Rooftops, taxis, market', load: () => import('./places/city.js'), wait: 'Switching on the street lights' },
};
