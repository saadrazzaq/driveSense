// The cars of Pakistani roads. k: kind of body, then length, width, height and wheelbase in metres, r: wheel radius.
// Shapes are drawn in these proportions. They are not copies of the makers' designs.
const M = (id, name, k, L, W, H, wb, r, o = {}) => ({ id, name, k, L, W, H, wb, r, ...o });
export const MAKERS = [
  ['Suzuki', [M('alto', 'Alto', 'kei', 3.395, 1.475, 1.49, 2.46, .275), M('cultus', 'Cultus', 'hatch', 3.60, 1.60, 1.54, 2.425, .285), M('wagonr', 'Wagon R', 'box', 3.60, 1.495, 1.70, 2.40, .275), M('swift', 'Swift', 'hatch', 3.845, 1.735, 1.53, 2.45, .30), M('mehran', 'Mehran', 'kei', 3.30, 1.405, 1.41, 2.175, .26, { g: 'man' }), M('every', 'Every', 'van', 3.395, 1.475, 1.895, 2.43, .275), M('bolan', 'Bolan', 'van', 3.255, 1.395, 1.845, 1.84, .27, { g: 'man' }), M('ciaz', 'Ciaz', 'sedan', 4.49, 1.73, 1.475, 2.65, .31)]],
  ['Toyota', [M('corolla', 'Corolla', 'sedan', 4.62, 1.775, 1.475, 2.70, .315), M('yaris', 'Yaris', 'sedan', 4.425, 1.73, 1.475, 2.55, .305), M('vitz', 'Vitz', 'hatch', 3.885, 1.695, 1.50, 2.51, .295), M('passo', 'Passo', 'hatch', 3.65, 1.665, 1.525, 2.49, .285), M('aqua', 'Aqua', 'hatch', 3.995, 1.695, 1.445, 2.55, .30, { h: 1 }), M('prius', 'Prius', 'sedan', 4.54, 1.76, 1.47, 2.70, .315, { h: 1 }), M('raize', 'Raize', 'suv', 3.995, 1.695, 1.62, 2.525, .335, { a: 1 }), M('cross', 'Corolla Cross', 'suv', 4.46, 1.825, 1.62, 2.64, .345, { a: 1 }), M('fortuner', 'Fortuner', 'suv', 4.795, 1.855, 1.835, 2.745, .39)]],
  ['Honda', [M('city', 'City', 'sedan', 4.44, 1.695, 1.477, 2.60, .305), M('civic', 'Civic', 'sedan', 4.656, 1.802, 1.42, 2.735, .32, { a: 1 }), M('fit', 'Fit', 'hatch', 3.955, 1.695, 1.525, 2.53, .30), M('brv', 'BR-V', 'suv', 4.49, 1.78, 1.685, 2.70, .335), M('hrv', 'HR-V', 'suv', 4.33, 1.79, 1.59, 2.61, .335, { a: 1 }), M('vezel', 'Vezel', 'suv', 4.295, 1.77, 1.605, 2.61, .335, { h: 1 })]],
  ['Daihatsu', [M('mira', 'Mira', 'kei', 3.395, 1.475, 1.50, 2.455, .275), M('move', 'Move', 'box', 3.395, 1.475, 1.63, 2.455, .275), M('hijet', 'Hijet', 'van', 3.395, 1.475, 1.88, 2.45, .275), M('rocky', 'Rocky', 'suv', 3.995, 1.695, 1.62, 2.525, .335, { a: 1 }), M('cuore', 'Cuore', 'kei', 3.41, 1.475, 1.425, 2.36, .265, { g: 'man' })]],
  ['Kia and Hyundai', [M('picanto', 'Picanto', 'hatch', 3.595, 1.595, 1.49, 2.40, .285), M('sportage', 'Sportage', 'suv', 4.485, 1.855, 1.645, 2.67, .36), M('tucson', 'Tucson', 'suv', 4.48, 1.85, 1.66, 2.67, .36), M('elantra', 'Elantra', 'sedan', 4.62, 1.80, 1.45, 2.70, .32)]],
  ['Other makers', [M('dayz', 'Nissan Dayz', 'box', 3.395, 1.475, 1.62, 2.43, .275), M('alsvin', 'Changan Alsvin', 'sedan', 4.39, 1.725, 1.49, 2.535, .305), M('mghs', 'MG HS', 'suv', 4.574, 1.876, 1.664, 2.72, .355, { a: 1 }), M('h6', 'Haval H6', 'suv', 4.653, 1.886, 1.73, 2.738, .36, { a: 1 })]],
  ['My car is not here', [M('x-small', 'Small hatchback', 'kei', 3.4, 1.48, 1.49, 2.45, .275), M('x-hatch', 'Hatchback', 'hatch', 3.9, 1.70, 1.51, 2.52, .30), M('x-sedan', 'Sedan', 'sedan', 4.5, 1.75, 1.47, 2.65, .31), M('x-tall', 'Tall small car', 'box', 3.4, 1.48, 1.65, 2.45, .275), M('x-suv', 'SUV', 'suv', 4.4, 1.82, 1.66, 2.65, .345), M('x-van', 'Van', 'van', 3.4, 1.48, 1.89, 2.43, .275)]]
];
export const COLOURS = [['own', 'As in the photo', 0xd3d6d8], ['white', 'White', 0xd3d6d8], ['pearl', 'Pearl', 0xc9c2b2], ['silver', 'Silver', 0x868c93], ['grey', 'Grey', 0x4d5359], ['black', 'Black', 0x0e1013], ['wine', 'Wine red', 0x70091c], ['red', 'Red', 0x960b15], ['blue', 'Blue', 0x0c2c6b], ['sky', 'Light blue', 0x3f6f94], ['green', 'Green', 0x143a29], ['bronze', 'Bronze', 0x573e29], ['orange', 'Orange', 0xa8410a]];
export const model = id => { for (const m of MAKERS) for (const x of m[1]) if (x.id === id) return x; return null; }, maker = id => { const m = MAKERS.find(m => m[1].some(x => x.id === id)); return m && !/^(Other|My|Kia)/.test(m[0]) ? m[0] : ''; }, colour = id => (COLOURS.find(c => c[0] === id) || COLOURS[0])[2];

// Real rear photos: all free to use when the photographer is named. They were cut out and recoloured, the Alto also straightened.
const TK = 'Tokumeigakarinoaoshima', SA = 'CC BY-SA 4.0';
const FREE = {
  alto: [TK, 'CC0', 'Suzuki ALTO S (HA36S) rear.JPG'], wagonr: [TK, SA, 'Suzuki WAGON R HYBRID FZ Limited (DAA-MH55S-WFZB-LAJ).jpg'], swift: [TK, SA, 'Suzuki SWIFT XR Limited (DBA-ZC83S-VBGE-SJM) rear.jpg'],
  aqua: ['Mariordo (Mario Roberto Durán Ortiz)', SA, 'Toyota Prius c WAS 2017 1599.jpg'],
  city: ['Bindydad123', SA, '2018 Honda City Hybrid (89).jpg (shape and lower bumper after the picture of the owner of this app)'], civic: [TK, SA, 'Honda CIVIC SEDAN (FC) PROTOTYPE (5).jpg'], brv: ['RichardSummersault', 'CC0', 'Honda BR-V (Rear), Jakarta, Indonesia.jpg'],
  mira: [TK, SA, 'The rearview of Daihatsu Mira e-S L"SA III" 2WD (DBA-LA350S).jpg'], hijet: [TK, SA, 'Daihatsu HIJET CARGO Deluxe"SA III" 2WD (EBD-S321V-ZQDF) rear.jpg'], rocky: [TK, SA, 'Daihatsu Rocky Premium (5BA-A200S-GBVV) rear.jpg'],
  ciaz: ['Jason Lawrence', 'CC BY 2.0', 'Suzuki Ciaz (53580686114).jpg'], cross: [TK, 'CC0', 'Toyota COROLLA CROSS GR SPORT (6AA-MXGH15-RHXRB).jpg']
};
// cars/list.js says which pictures this build has, and which of them its owner added himself (those stay out of the public build).
// Pictures that an earlier version of the owner had are kept on the panel, so that an update from the project page does not take them away.
const A = globalThis.App, MINE = (globalThis.OWNPICS || []).filter(Boolean), KEPT = (() => { try { return globalThis.HAVE && A && A.keptCars ? JSON.parse(A.keptCars() || '[]') : []; } catch (e) { return []; } })().filter(id => !MINE.includes(id)), L = [...new Set([...(globalThis.HAVE || Object.keys(FREE)), ...KEPT])];
if (MINE.length && A && A.keepCars) try { A.keepCars(MINE.join(' ')); } catch (e) { /* the demo */ }
/** Where the picture of a car is. */
export const picFile = id => (KEPT.includes(id) ? A.keptDir() : 'cars/') + id + '.js';
export const PICS = {}; for (const id of L) PICS[id] = MINE.includes(id) || KEPT.includes(id) || !FREE[id] ? ['Own picture', '', 'Added by the owner of this app'] : FREE[id];
/** Only cars with a real photo are offered, and the plain shapes for a car that is not in the list. */
export const offered = () => MAKERS.map(m => [m[0], m[1].filter(x => PICS[x.id] || /^x-/.test(x.id))]).filter(m => m[1].length);
