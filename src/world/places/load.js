// fetches the code of one level
export const load = { house: () => import('./house.js'), hotel: () => import('./hotel.js'), forest: () => import('./forest.js'), city: () => import('./city.js') };
