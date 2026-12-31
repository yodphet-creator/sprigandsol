// The pattern library. A layout is only a recipe: which way of placing pieces (kind), plus
// defaults for the shared modules (repeat, scale tiers, clusters, direction, background, organic
// variation). The engine in pattern.js reads the recipe; no layout has code of its own.

// ---- repeat structures ----
// Each entry lists where one piece also appears inside the square tile: [dx, dy, a, b, c, d]
// = shift plus the matrix that turns or mirrors it. The tile itself always repeats straight.
const I = [1, 0, 0, 1], MX = [-1, 0, 0, 1], MY = [1, 0, 0, -1], R2 = [-1, 0, 0, -1], R1 = [0, -1, 1, 0], R3 = [0, 1, -1, 0], DG = [0, 1, 1, 0], DA = [0, -1, -1, 0];
const op = (m, x = 0, y = 0) => [x, y, ...m];
const steps = (cols, rows, turn) => Array.from({ length: cols * rows }, (_, i) => { const c = i % cols, r = (i / cols) | 0, a = c / cols, b = (r + c / cols) / rows % 1; return turn ? op(I, b, a) : op(I, a, b); });
const both = list => list.concat(list.map(([x, y, ...m]) => op(m, (x + .5) % 1, (y + .5) % 1)));
const rep = (th, note, at, size, cap) => ({ th, note, at, size: size ?? 1.04 / Math.sqrt(at.length), cap: cap ?? .84 / Math.sqrt(at.length) });
const REPEATS = {
  straight: rep('ตรง', 'ต่อเรียงตรงทั้งแนวนอนและแนวตั้ง', [op(I)], 1, .8),
  drop: rep('Half-Drop', 'แถวตั้งเลื่อนลงครึ่งช่วง เหมาะกับผ้าและวอลเปเปอร์', [op(I), op(I, 0, .5), op(I, .5, .25), op(I, .5, .75)], .52, .42),
  drop3: rep('1/3 Drop', 'แถวตั้งเลื่อนลงทีละหนึ่งในสาม', steps(3, 3)),
  drop4: rep('1/4 Drop', 'แถวตั้งเลื่อนลงทีละหนึ่งในสี่', steps(4, 2)),
  brick: rep('Half-Brick', 'แถวนอนเลื่อนข้างครึ่งช่วงแบบก่ออิฐ', [op(I), op(I, .5, 0), op(I, .25, .5), op(I, .75, .5)], .52, .42),
  brick3: rep('1/3 Brick', 'แถวนอนเลื่อนข้างทีละหนึ่งในสาม', steps(3, 3, true)),
  brick4: rep('1/4 Brick', 'แถวนอนเลื่อนข้างทีละหนึ่งในสี่', steps(4, 2, true)),
  diamond: rep('Diamond', 'เรียงเยื้องแบบข้าวหลามตัด', [op(I), op(I, .5, .5)], .72, .6),
  mirror: rep('Mirror (pmm)', 'สะท้อนซ้ายขวาและบนล่าง', [op(I), op(MX), op(MY), op(R2)], .52, .42),
  p2: rep('หมุนครึ่งรอบ (p2)', 'มีจุดหมุน 180 องศา ลายไม่มีด้านบนด้านล่าง', [op(I), op(R2)]),
  pm: rep('กระจกตั้ง (pm)', 'สะท้อนซ้ายขวา', [op(I), op(MX)]),
  pg: rep('Glide (pg)', 'สะท้อนพร้อมเลื่อนครึ่งช่วง เหมือนรอยเท้า', [op(I), op(MX, 0, .5)]),
  cm: rep('กระจกเยื้อง (cm)', 'สะท้อนซ้ายขวาและเรียงเยื้อง', both([op(I), op(MX)])),
  pmg: rep('กระจก + หมุน (pmg)', 'สะท้อนแนวหนึ่ง และหมุนครึ่งรอบอีกแนว', [op(I), op(R2), op(MX, .5, 0), op(MY, .5, 0)]),
  pgg: rep('Glide สองทาง (pgg)', 'สะท้อนพร้อมเลื่อนทั้งสองแนว ไม่มีเส้นกระจก', [op(I), op(R2), op(MX, .5, .5), op(MY, .5, .5)]),
  cmm: rep('กระจกสองทางเยื้อง (cmm)', 'สะท้อนสองแนวและเรียงเยื้อง', both([op(I), op(MX), op(MY), op(R2)])),
  p4: rep('หมุนสี่ทิศ (p4)', 'หมุนทีละ 90 องศา ไม่มีการสะท้อน', [op(I), op(R1), op(R2), op(R3)]),
  p4m: rep('Kaleidoscope (p4m)', 'หมุน 90 องศาและสะท้อนครบทุกแนว', [op(I), op(R1), op(R2), op(R3), op(MX), op(MY), op(DG), op(DA)]),
  p4g: rep('กังหันสะท้อน (p4g)', 'หมุน 90 องศา โดยเส้นกระจกไม่ผ่านจุดหมุน', [op(I), op(R1), op(R2), op(R3), op(MX, .5, .5), op(MY, .5, .5), op(DG, .5, .5), op(DA, .5, .5)]),
};

// ---- layouts ----
const CATS = { top: 'แนะนำ', brush: 'Painted & Groovy', organic: 'Organic & Tossed', scale: 'ขนาดและลำดับ', repeat: 'การต่อซ้ำ', stripe: 'ลายทาง', grid: 'ตารางและเรขาคณิต', ditsy: 'Ditsy & Blender', flow: 'ลายไหล', art: 'ตกแต่ง', hand: 'งานมือและทดลอง', math: 'สมมาตร' };
const HFA = [[.33, 4], [.2, 8], [.09, 50]], EVEN = [[.2, 16], [.08, 26]];
const STYLES = [
  // The first ten keep their place in this list: saved seeds depend on it.
  { id: 'hero', th: 'Hero Tossed', cat: 'top', gap: 1, tiers: HFA },
  { id: 'dense', th: 'Small-Scale', cat: 'top', gap: .9, tiers: [[.125, 46], [.065, 70]] },
  { id: 'large', th: 'Large Motifs', cat: 'top', gap: 1, tiers: [[.47, 3], [.25, 4], [.09, 14]] },
  { id: 'stripe', th: 'Stripe', cat: 'top', kind: 'stripe' },
  { id: 'gingham', th: 'Gingham', cat: 'top', kind: 'gingham' },
  { id: 'balanced', th: 'Balanced Density', cat: 'top', gap: 1.2, tiers: [[.21, 13], [.085, 26]] },
  { id: 'variety', th: 'Variety of Shapes', cat: 'top', gap: 1, rot: 180, vary: .4, tiers: [[.24, 12], [.08, 40]] },
  { id: 'flow', th: 'Organic Flow', cat: 'top', kind: 'flow', gap: 1, tiers: [[.075, 30]] },
  { id: 'accents', th: 'Small Accents', cat: 'top', gap: 3, tiers: [[.12, 13], [.06, 20]] },
  { id: 'harmony', th: 'Color Harmony', cat: 'top', gap: 1, hue: true, tiers: [[.27, 7], [.16, 10], [.07, 30]] },
];
const add = (cat, ...list) => { for (const [th, o] of list) STYLES.push({ id: cat + '-' + th.toLowerCase().replace(/[^a-z0-9]+/g, '-'), th, cat, ...o }); };
const toss = (tiers, o = {}) => ({ gap: 1, tiers, ...o });
const grid = (n, o = {}) => ({ kind: 'grid', n, ...o });
const path = (n, o = {}) => ({ kind: 'path', n, ...o });
const ring = (n, parts, o = {}) => ({ kind: 'ring', n, parts, ...o });
const bars = (n, list, o = {}) => ({ t: 'bars', n, list, ...o });

add('organic',
  ['Random Tossed', toss([[.22, 14], [.1, 34]], { rot: 180, vary: .3 })],
  ['Airy Tossed', toss([[.24, 7], [.1, 10]], { gap: 3 })],
  ['Dense Tossed', toss([[.24, 14], [.13, 26], [.06, 80]], { gap: .6 })],
  ['Uniform Scatter', toss([[.17, 26]], { gap: 1.4, vary: .05 })],
  ['Irregular Scatter', toss([[.2, 12], [.1, 24]], { clu: .35, vary: .35, rot: 90 })],
  ['Loose Cluster', toss([[.2, 9], [.1, 26]], { clu: .6, groups: 3 })],
  ['Tight Cluster', toss([[.16, 14], [.08, 34]], { clu: .95, groups: 4, gap: .6 })],
  ['Asymmetric Tossed', toss([[.36, 2], [.15, 12], [.07, 24]], { field: 'lean' })],
  ['Non-directional Tossed', toss([[.21, 14], [.09, 34]], { rot: 180 })],
  ['Directional Tossed', toss([[.22, 13], [.09, 28]], { rot: 8 })],
  ['Floating Motifs', toss([[.17, 9]], { gap: 5, rot: 20 })],
  ['Layered Tossed', toss([[.34, 8], [.18, 18], [.08, 24]], { over: .35 })],
  ['Interwoven Tossed', toss([[.27, 14], [.12, 26]], { over: .2, rot: 120 })]);
add('scale',
  ['Medium Scale', toss([[.25, 14]], { gap: 1.3 })],
  ['Micro Scale', toss([[.055, 150]], { gap: .9 })],
  ['Oversized Motifs', toss([[.62, 2], [.2, 5]])],
  ['Mixed Scale', toss([[.38, 2], [.26, 4], [.16, 9], [.09, 20], [.05, 40]])],
  ['Uniform Scale', toss([[.2, 22]], { vary: 0 })],
  ['Progressive Scale', toss([[.27, 7], [.18, 10], [.11, 18], [.06, 40]], { field: 'fall', grade: true })],
  ['Hero and Fillers', toss([[.4, 3], [.075, 60]])],
  ['Hero and Secondary', toss([[.38, 3], [.2, 12]])],
  ['Dominant Motif', toss([[.58, 1], [.14, 12], [.07, 30]])],
  ['Alternating Scale', grid(6, { alt: [1.12, .6], rot: 15 })],
  ['Miniature Accents', toss([[.24, 9], [.045, 70]])]);
add('repeat', ...[['Half Drop Repeat', 'drop'], ['Third Drop Repeat', 'drop3'], ['Quarter Drop Repeat', 'drop4'], ['Half Brick Repeat', 'brick'], ['Third Brick Repeat', 'brick3'], ['Quarter Brick Repeat', 'brick4'], ['Diamond Repeat', 'diamond'], ['Mirror Repeat', 'mirror'], ['Rotational Repeat', 'p4'], ['Glide Reflection', 'pg']].map(([th, r]) => [th, toss(HFA, { rep: r })]));
add('stripe',
  ['Horizontal Stripe', path(4, { dir: 'h', deco: bars(4, [[.02, .46]]), at: .75, fill: .42 })],
  ['Diagonal Stripe', path(4, { dir: 'd', deco: bars(4, [[.02, .46]], { dir: 'd' }), at: .75, fill: .42 })],
  ['Thin Stripe', toss([[.2, 14], [.09, 20]], { deco: bars(14, [[.3, .22]]) })],
  ['Wide Stripe', path(2, { deco: bars(2, [[0, .5]]), at: .75, fill: .44 })],
  ['Alternating Width Stripe', path(3, { deco: bars(3, [[.02, .36], [.42, .08]]), at: .76, fill: .42 })],
  ['Irregular Stripe', path(2, { deco: bars(2, [[.02, .2], [.27, .05], [.36, .13]], { wob: .1 }), at: .76, fill: .4 })],
  ['Broken Stripe', path(4, { deco: bars(4, [[.06, .34]], { dash: 5 }), at: .72, fill: .46 })],
  ['Double Stripe', path(4, { deco: bars(4, [[.06, .1], [.24, .1]]), at: .7, fill: .52 })],
  ['Triple Stripe', path(3, { deco: bars(3, [[.05, .07], [.18, .07], [.31, .07]]), at: .7, fill: .5 })],
  ['Wavy Stripe', path(4, { wave: 2, amp: .3, deco: bars(4, [[.02, .42]]), at: .72, fill: .42 })],
  ['S-Curve Stripe', path(3, { wave: 1, amp: .45, deco: bars(3, [[.02, .42]]), at: .72, fill: .42 })],
  ['Chevron', path(4, { dir: 'h', wave: 3, amp: .45, shape: 'tri', deco: bars(4, [[.02, .42]]), at: .73, fill: .38 })],
  ['Zigzag', path(5, { wave: 4, amp: .35, shape: 'tri', fill: .62 })],
  ['Herringbone', grid(6, { ratio: 1.5, turns: [45, -45], fill: 1, rot: 0 })],
  ['Botanical Vine', path(3, { wave: 2, amp: .22, side: .22, follow: true, fill: .46, line: .03, tiers: [[.05, 24]] })],
  ['Ribbon Layout', path(3, { dir: 'd', wave: 2, amp: .3, deco: bars(3, [[.14, .7]], { dir: 'd' }), at: .49, fill: .5, follow: true })],
  ['Braided Layout', path(4, { wave: 2, amp: .5, opp: true, follow: true, fill: .46 })],
  ['Motif Chain', path(5, { fill: .8, step: .92 })]);
add('grid',
  ['Regular Grid', grid(5, { rot: 0 })],
  ['Offset Grid', grid(6, { off: .5, rot: 0 })],
  ['Irregular Grid', grid(5, { jit: .5, vary: .3, fill: .8 })],
  ['Wonky Grid', grid(4, { deco: { t: 'lines', wonk: .16 }, jit: .15, fill: .66, rot: 15 })],
  ['Rotated Grid', grid(4, { ratio: 2, off: .5, unit: 1.35, rot: 0, turn: 45 })],
  ['Checkerboard', grid(6, { deco: { t: 'check' }, fill: .74, rot: 0 })],
  ['Wonky Checkerboard', grid(6, { deco: { t: 'check', wonk: .18 }, fill: .66, rot: 20 })],
  ['Alternating Checkerboard', grid(6, { deco: { t: 'check' }, skip: true, fill: .8, rot: 10 })],
  ['Windowpane', grid(4, { deco: { t: 'lines' }, fill: .66, rot: 10 })],
  ['Plaid', grid(4, { deco: { t: 'plaid', list: [[.02, .3], [.4, .05], [.86, .05]] }, fill: .44, shift: .17, rot: 10 })],
  ['Tartan', toss([[.17, 12]], { gap: 3, deco: { t: 'plaid', n: 3, list: [[0, .22], [.3, .04], [.38, .04], [.6, .12], [.78, .03]] } })],
  ['Argyle', grid(4, { ratio: 1, deco: { t: 'argyle' }, fill: .56, rot: 0 })],
  ['Diamond Grid', grid(4, { deco: { t: 'trellis' }, fill: .56, rot: 0, dual: true })],
  ['Trellis', grid(5, { deco: { t: 'trellis', w: .1 }, fill: .5, rot: 0, dual: true })],
  ['Honeycomb', grid(5, { ratio: 1.2, off: .5, deco: { t: 'hex' }, fill: .74, rot: 0 })],
  ['Polka Dot', grid(6, { off: .5, deco: { t: 'dots', r: .42 }, fill: .54, rot: 0 })],
  ['Irregular Polka Dot', grid(5, { deco: { t: 'dots', r: .34, wonk: .3 }, skip: true, jit: .2, rot: 30 })],
  ['Fish Scale', grid(5, { ratio: 2, off: .5, unit: .92, deco: { t: 'scale' }, fill: .6, rot: 0, sy: .02 })],
  ['Ogee', grid(4, { ratio: .5, deco: { t: 'ogee' }, off: .5, unit: .9, fill: .74, rot: 0 })],
  ['Patchwork', grid(4, { deco: { t: 'patch' }, fill: .7, rot: 20 })],
  ['Quilt Triangles', grid(4, { deco: { t: 'tri' }, fill: .5, rot: 0 })]);
add('ditsy',
  ['Classic Ditsy', toss([[.095, 60], [.05, 60]], { rot: 180 })],
  ['Dense Ditsy', toss([[.085, 100], [.042, 110]], { gap: .5, rot: 180 })],
  ['Airy Ditsy', toss([[.08, 34], [.045, 26]], { gap: 2.2, rot: 180 })],
  ['Directional Ditsy', toss([[.09, 60], [.05, 50]], { rot: 6 })],
  ['Mini Scatter', toss([[.075, 70]], { gap: 1.4 })],
  ['Single Motif', grid(6, { off: .5, only: 1, fill: .7, rot: 12 })],
  ['Duo Motif', grid(6, { only: 2, alt: [1, .72], rot: 12 })],
  ['Trio Motif', grid(6, { only: 3, m: 3, alt: [1, .8, .65], rot: 12 })],
  ['Confetti', toss([[.05, 130], [.03, 130]], { gap: .8, rot: 180, vary: .4 })],
  ['Minimal Accents', toss([[.07, 12]], { gap: 6 })],
  ['Irregular Mini Clusters', toss([[.075, 40], [.04, 60]], { clu: .9, groups: 7, gap: .5, rot: 180 })]);
add('flow',
  ['Horizontal Flow', path(4, { dir: 'h', wave: 1, amp: .4, follow: true, fill: .66, tiers: [[.06, 30]] })],
  ['Vertical Flow', path(4, { wave: 1, amp: .25, follow: true, fill: .7, tiers: [[.06, 24]] })],
  ['Diagonal Flow', path(4, { dir: 'd', wave: 1, amp: .3, follow: true, fill: .74, tiers: [[.06, 24]] })],
  ['S-Curve Flow', path(3, { wave: 1, amp: .5, follow: true, fill: .6, tiers: [[.07, 34]] })],
  ['Wave Flow', path(5, { dir: 'h', wave: 3, amp: .4, follow: true, fill: .58 })],
  ['Meandering Flow', path(3, { wave: 1, amp: .4, wob: .28, follow: true, fill: .58, tiers: [[.08, 24], [.05, 24]] })],
  ['Opposing Flow', path(5, { rev: true, follow: true, fill: .76 })],
  ['Interweaving Flow', path(4, { wave: 1, amp: .6, opp: true, follow: true, fill: .5, tiers: [[.055, 30]] })],
  ['Cascading Flow', path(4, { wave: 2, amp: .3, follow: true, fill: .74, swell: .5, tiers: [[.05, 24]] })],
  ['Rhythmic Flow', path(5, { dir: 'h', fill: .86, swell: .55, swells: 3 })],
  ['Circular Flow', ring(1, [[0, 1, .3], [.36, 7, .27, 'tan'], [.68, 13, .27, 'tan'], [.99, 19, .26, 'tan']])],
  ['Radial Flow', ring(1, [[0, 1, .3], [.38, 8, .27, 'out'], [.7, 14, .27, 'out'], [1, 20, .25, 'out']])],
  ['Spiral Flow', ring(1, [], { spiral: 30, tiers: [[.08, 14], [.05, 20]] })]);
add('art',
  ['Wreath', ring(2, [[.82, 9, .56, 'tan']])],
  ['Wreath and Hero', ring(2, [[0, 1, .78], [.92, 10, .5, 'tan']])],
  ['Medallion', ring(2, [[0, 1, .5], [.56, 7, .46, 'out'], [1.02, 13, .42, 'out']], { off: .5 })],
  ['Rosette', ring(3, [[0, 1, .5], [.78, 6, .72, 'out']])],
  ['Bouquet', ring(2, [[0, 1, .7], [.68, 5, .56, 'fan'], [1.08, 7, .5, 'fan']], { off: .5 })],
  ['Garland', path(3, { dir: 'h', wave: 2, amp: .3, shape: 'swag', follow: true, fill: .44, line: .03, tiers: [[.07, 12]] })],
  ['Framed Composition', ring(2, [[0, 1, .8]], { frame: 5, tiers: [] })],
  ['Nested Composition', ring(2, [[0, 1, .4], [.55, 6, .5], [1, 12, .46]])],
  ['Damask-inspired', toss([[.4, 2], [.24, 4], [.12, 12]], { rep: 'cm', rot: 20 })],
  ['Ornamental', toss([[.36, 2], [.2, 5], [.09, 16]], { rep: 'cmm', rot: 90 })],
  ['Kaleidoscope', toss([[.4, 2], [.24, 3], [.12, 10]], { rep: 'p4m', rot: 180 })],
  ['Bilateral', toss([[.32, 3], [.19, 5], [.09, 20]], { rep: 'pm', rot: 25 })],
  ['Repeating Panel', path(3, { deco: bars(3, [[0, .03], [.06, .015], [.925, .015]]), at: .5, fill: .6, tiers: [] })]);
add('hand',
  ['Organic Imperfection', grid(5, { jit: .32, vary: .22, rot: 35, fill: .92 })],
  ['Uneven Rhythm', path(5, { jit: .5, vary: .4, fill: .78 })],
  ['Hidden Grid', grid(5, { alt: [1.15, .75], jit: .4, rot: 60 })],
  ['Negative Space', toss([[.24, 9], [.11, 20]], { field: 'hole' })],
  ['Dense–Sparse Alternation', toss([[.17, 18], [.08, 50]], { field: 'bands', gap: .7 })],
  ['Overlapping', toss([[.32, 12], [.18, 14]], { over: .45, rot: 180 })],
  ['Collage', toss([[.42, 9], [.24, 14]], { over: .55, rot: 25 })],
  ['Compact Composition', toss([[.28, 12], [.15, 22], [.07, 60], [.04, 60]], { gap: .4 })],
  ['Floating Clusters', toss([[.15, 14], [.07, 22]], { clu: 1, groups: 3, gap: .8 })],
  ['Alternating Clusters', ring(2, [[0, 1, .55], [.62, 6, .4]], { off: .5, jit: .4 })],
  ['Scale Contrast', toss([[.5, 2], [.05, 90]])],
  ['Focal Point', toss([[.5, 1], [.17, 10], [.07, 30]], { field: 'focus' })],
  ['Freeform', toss([[.3, 6], [.17, 12], [.08, 24]], { rot: 180, vary: .45, clu: .25, over: .1 })]);
add('math', ...['p1', 'p2', 'pm', 'pg', 'cm', 'pmm', 'pmg', 'pgg', 'cmm', 'p4', 'p4m', 'p4g'].map(g => [g, toss([[.34, 3], [.19, 7], [.09, 22]], { rot: 60, rep: { p1: 'straight', pmm: 'mirror' }[g] || g })]));

// Added last on purpose: a layout's place in the list is part of every saved seed.
// look: the colours the layout is built around, brought along when it is chosen.
// A line is w wide with a gap of g after it, both as shares of one repeat; c is its colour, or none for the main one.
const L = (w, g, c) => ({ w, g, c }), brush = (n, dir, lines, o = {}) => ({ t: 'brush', n, dir, lines, ...o }), warp = (n, o = {}) => ({ t: 'warp', n, wave: 1, twist: [], ...o });
const FRUIT =[[.25, 9], [.15, 7]], BLOOM = [[.16, 15]];
add('brush',
  ['Painted Gingham', toss(FRUIT, { gap: 2.2, deco: brush(5, 'both', [L(52, 48)], { from: .2 }), look: { bg: '#ffffff', band: '#7fa6e0' } })],
  ['Painted Plaid', toss(FRUIT, { gap: 2.2, deco: brush(3, 'both', [L(42, 12), L(10, 8), L(10, 18)], { from: .08 }), look: { bg: '#fffaf0', band: '#d9776a' } })],
  ['Painted Stripe', toss(FRUIT, { gap: 2.2, deco: brush(5, 'v', [L(54, 46)], { from: .2 }), look: { bg: '#fffaf0', band: '#e8b04a' } })],
  ['Warped Checkerboard', toss(BLOOM, { gap: 3, deco: { t: 'warp', n: 8, wave: 1, twist: [[.52, .6, .46, .95]] }, look: { bg: '#ffecd0', band: '#45607d' } })],
  ['Swirl Checkerboard', toss(BLOOM, { gap: 3, deco: { t: 'warp', n: 8, wave: .5, twist: [[.27, .28, .36, 1.7], [.76, .77, .36, -1.7]] }, look: { bg: '#fff3e0', band: '#c97b8b' } })],
  ['Wavy Checkerboard', toss(BLOOM, { gap: 3, deco: { t: 'warp', n: 8, wave: 1.5, twist: [] }, look: { bg: '#fdf3df', band: '#7f9468' } })]);

const groovy = (tiers, deco, bg, band) => toss(tiers, { gap: tiers === BLOOM ? 3 : 2.2, deco, look: { bg, band } });
add('brush',
  ['Candy Stripe', groovy(FRUIT, brush(2, 'v', [L(24, 8), L(10, 8, '#f0b84a'), L(24, 8, '#8fbfa8'), L(10, 8, '#f0b84a')]), '#fffaf0', '#ec8f7c')],
  ['Picnic Plaid', groovy(FRUIT, brush(2, 'both', [L(30, 6), L(6, 10, '#e9a23b'), L(24, 6, '#7f9f6b'), L(6, 12, '#e9a23b')]), '#fffaf0', '#dd6f5f')],
  ['Double Gingham', groovy(FRUIT, brush(3, 'both', [L(34, 14), L(34, 18, '#f2b6c0')]), '#ffffff', '#8fb58a')],
  ['Painted Windowpane', groovy(FRUIT, brush(4, 'both', [L(9, 91)], { al: .85 }), '#fdf3df', '#5f7f63')],
  ['Painted Waves', groovy(FRUIT, brush(4, 'v', [L(50, 50)], { sway: .3 }), '#fff6e8', '#86b6cf')],
  ['Painted Checkerboard', groovy(BLOOM, warp(6, { wave: .2, dry: .6 }), '#fff6e3', '#d98068')],
  ['Painted Dots', groovy(BLOOM, { t: 'blob', n: 6, r: .3, dry: .5, cols: ['#e8b04a', '#8fbfa8'] }, '#fffaf0', '#ec8f7c')],
  ['Groovy Waves', groovy(BLOOM, warp(2, { k: 'bands', dir: 'v', wave: 2, lines: [L(25, 0), L(25, 0, '#f0b84a'), L(25, 0, '#f7dfb0'), L(25, 0, '#7da08c')] }), '#fff3dc', '#d9694f')],
  ['Liquid Rainbow', groovy(BLOOM, warp(2, { k: 'bands', dir: 'h', lines: [L(18, 0), L(18, 0, '#ef9a5b'), L(18, 0, '#f6cf73'), L(18, 28, '#a9c79a')], twist: [[.27, .3, .36, 1.8], [.75, .78, .36, -1.8]] }), '#fff3dc', '#d8697a')],
  ['Swirl Stripe', groovy(BLOOM, warp(5, { k: 'bands', dir: 'v', lines: [L(50, 50)], twist: [[.5, .5, .48, 1.9]] }), '#fff0dd', '#e08a4f')],
  ['Warped Gingham', groovy(BLOOM, warp(5, { k: 'bands', dir: 'both', al: .5, lines: [L(50, 50)], twist: [[.52, .55, .45, .9]] }), '#ffffff', '#e88aa0')],
  ['Tricolor Checkerboard', groovy(BLOOM, warp(9, { cols: ['#f2b85c'], twist: [[.5, .5, .46, .9]] }), '#fff0dc', '#c9604f')],
  ['Sunset Checkerboard', groovy(BLOOM, warp(8, { wave: 1.3, cols: ['#f0a35e', '#f6d38a'] }), '#fff3df', '#c65d6b')]);

const layoutOf = id => STYLES.find(s => s.id === id) || STYLES[0];
const isToss = st => !st.kind;
// The background structure in use: the one made by hand if there is one, otherwise the layout's own.
function backOf(st, o) {
  const mine = isToss(st) && o.back, d = structuredClone(mine || st.deco || {});
  if (!d.t) return { deco: null, n: 0 };
  const raw = d.n ? d.n / (mine ? 1 : o.scale) : 0;
  let n = raw ? Math.max(1, Math.round(raw)) : 0;
  if (d.t === 'warp') d.warp = o.warp ?? 1;
  // Colours only meet correctly at the seam when they fit a whole number of times.
  const step = d.t === 'warp' && d.k !== 'bands' ? (d.cols || []).length + 2 : d.t === 'blob' ? 2 : 1;
  if (step > 1) n = Math.max(step, Math.round(raw / step) * step);
  return { deco: d, n };
}
const rotOf = st => st.rot ?? ({ grid: 16, path: 10, ring: 9 }[st.kind] ?? 35);
const KINDS = { grid: 'เรียงตามตาราง', path: 'เรียงตามเส้น', ring: 'เรียงรอบจุดศูนย์กลาง', stripe: 'แถบสีสลับแถวลาย', gingham: 'ตารางผ้าปิกนิก', flow: 'ไหลเป็นคลื่น' };
// A plain description built from the recipe, so it can never disagree with what the engine does.
function describe(st) {
  const t = st.tiers || [], d = [st.kind ? KINDS[st.kind] : 'วางอิสระไม่ให้ชนกัน'];
  if (!st.kind && t.length > 1) d.push(t[0][0] / t.at(-1)[0] > 3 ? 'ชิ้นใหญ่กับชิ้นเสริมเล็ก' : 'คละขนาดใกล้กัน');
  if (st.clu >= .5) d.push('จับเป็นกลุ่ม');
  if (st.over) d.push('ให้ซ้อนกันได้');
  if (st.field) d.push('มีช่วงแน่นและช่วงโล่ง');
  if (st.follow) d.push('หันตามแนวเส้น');
  if (st.jit) d.push('ขยับให้ไม่เป๊ะ');
  if (st.deco || st.kind === 'stripe' || st.kind === 'gingham') d.push('มีลายพื้นหลัง');
  if (st.rep) d.push('ต่อแบบ ' + REPEATS[st.rep].th);
  return d.join(' · ');
}

// ---- what is on offer ----
function layoutOfId(id) { return STYLES.find(s => s.id === id); }
// Only layouts that look clearly different are offered. The rest stay readable so older projects open unchanged.
// lay: how pieces sit on a background pattern: in its spaces ('cells'), every other space ('skip'), 'none', or freely.
const ground = (tiers, deco, bg, band) => toss(tiers, { gap: 3, deco, look: { bg, band } });
add('ground',
  ['Stripe', ground(FRUIT, brush(3, 'v', [L(54, 46)], { from: .2, al: .8 }), '#fffaf0', '#e8b04a')],
  ['Gingham', ground(FRUIT, brush(4, 'both', [L(50, 50)], { from: .25 }), '#ffffff', '#7fa6e0')],
  ['Plaid', ground([[.2, 6], [.12, 6]], brush(2, 'both', [L(30, 6), L(6, 10, '#e9a23b'), L(24, 6, '#7f9f6b'), L(6, 12, '#e9a23b')], { al: .5 }), '#fffaf0', '#dd6f5f')],
  ['Checkerboard', ground(BLOOM, warp(6, { wave: 0, dry: .5 }), '#fff6e3', '#d98068')],
  ['Polka Dots', ground(BLOOM, { t: 'blob', n: 4, r: .34, dry: .4, cols: ['#e8b04a', '#8fbfa8'] }, '#fffaf0', '#ec8f7c')],
  ['Groovy Swirl', ground([[.16, 9]], structuredClone(layoutOfId('brush-liquid-rainbow').deco), layoutOfId('brush-liquid-rainbow').look.bg, layoutOfId('brush-liquid-rainbow').look.band)]);
const PICKS = [
  ['จัดวาง motifs', [
    { id: 'hero', th: 'Hero Tossed', note: 'ชิ้นใหญ่ กลาง เล็ก กระจายอิสระ' },
    { id: 'ditsy-classic-ditsy', th: 'Ditsy', note: 'ชิ้นเล็กกระจายทั่วผืน' },
    { id: 'organic-tight-cluster', th: 'Clusters', note: 'จับกลุ่มเป็นช่อ มีที่ว่างคั่น' },
    { id: 'hand-collage', th: 'Collage', note: 'ชิ้นใหญ่ซ้อนทับกันเต็มผืน' },
    { id: 'grid-regular-grid', th: 'Grid', note: 'เรียงเป็นแถวตรง' },
    { id: 'stripe-botanical-vine', th: 'Vine', note: 'แตกออกสองข้างของเถา' },
    { id: 'art-wreath-and-hero', th: 'Wreath', note: 'ล้อมเป็นวงรอบชิ้นเด่น' },
    { id: 'art-kaleidoscope', th: 'Kaleidoscope', note: 'หมุนและสะท้อนสมมาตร' },
  ]],
  ['ลายพื้นหลังที่ปรับเองได้', [
    { id: 'ground-stripe', th: 'Stripe', note: 'ลายทาง', lay: 'cells' },
    { id: 'ground-gingham', th: 'Gingham', note: 'ตารางผ้าปิกนิก', lay: 'cells' },
    { id: 'ground-plaid', th: 'Plaid', note: 'ตารางหลายเส้นหลายสี' },
    { id: 'ground-checkerboard', th: 'Checkerboard', note: 'ตารางหมากรุก บิดเป็นคลื่นได้', lay: 'cells' },
    { id: 'ground-polka-dots', th: 'Polka Dots', note: 'จุดกลม', lay: 'cells' },
    { id: 'ground-groovy-swirl', th: 'Groovy Swirl', note: 'แถบสีไหลวน' },
  ]],
];
const picked = id => PICKS.flatMap(g => g[1]).find(p => p.id === id), nameOf = id => (picked(id) || layoutOf(id)).th;
