// Pattern engine. Everything is placed on a torus: an item that crosses one edge
// is drawn again at the opposite edge, moved by exactly one tile. No blending.
const TAU = Math.PI * 2;

const frac = v => ((v % 1) + 1) % 1;
// Where one piece appears inside the tile. M turns or mirrors it: x' = M0 x + M1 y, y' = M2 x + M3 y.
const copiesOf = (it, rep) => (REPEATS[rep] || REPEATS.straight).at.map(([dx, dy, ...M]) => ({ x: frac(M[0] * it.x + M[1] * it.y + dx), y: frac(M[2] * it.x + M[3] * it.y + dy), M }));
const turnBy = (M, x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
const turnBack = (M, x, y) => [M[0] * x + M[2] * y, M[1] * x + M[3] * y];
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// cpu: kept in main memory, for pictures whose pixels are read back.
function padCanvas(w, h, cpu) { const c = newCanvas(w, h); c.cpu = !!cpu; c.getContext('2d', { willReadFrequently: !!cpu }); return c; }

const GRID = 180;
const probe = newCanvas(8, 8);
const probeCtx = probe.getContext('2d', { willReadFrequently: true });

// Long side of a motif as a share of the tile, so thin and round motifs look equally big.
const longSide = (m, s) => s * Math.min(1.45, Math.max(m.w, m.h) / Math.sqrt(m.w * m.h));

// The grid cells covered by a motif, relative to its centre.
function cells(m, long, rot, flip = false) {
  const k = long * GRID / Math.max(m.w, m.h);
  const d = Math.ceil(Math.hypot(m.w, m.h) * k) + 4;
  if (probe.width < d) { probe.width = d; probe.height = d; }
  probeCtx.setTransform(1, 0, 0, 1, 0, 0);
  probeCtx.clearRect(0, 0, d, d);
  probeCtx.translate(d / 2, d / 2);
  probeCtx.rotate(rot);
  if (flip) probeCtx.scale(-1, 1);
  probeCtx.drawImage(m.thumb, -m.w * k / 2, -m.h * k / 2, m.w * k, m.h * k);
  const a = probeCtx.getImageData(0, 0, d, d).data, h = d >> 1, on = new Uint8Array(d * d), rim = [], out = [];
  for (let p = 0; p < on.length; p++) on[p] = a[p * 4 + 3] > 24 ? 1 : 0;
  // Every seventh point first: a clash is then found after a few looks instead of after a whole row.
  for (let s = 0; s < 7; s++) for (let p = s; p < on.length; p += 7) if (on[p]) out.push(p % d - h, (p / d | 0) - h);
  for (let p = 0; p < on.length; p++) if (on[p]) { const x = p % d, y = p / d | 0; if (!x || !y || x === d - 1 || y === d - 1 || !on[p - 1] || !on[p + 1] || !on[p - d] || !on[p + d]) rim.push(x - h, y - h); }
  out.rim = rim;
  return out;
}

const wrap = v => ((v % GRID) + GRID) % GRID;
// The same, looked up: pieces never reach further than a few tiles.
const WR = Int32Array.from({ length: GRID * 8 }, (_, i) => i % GRID), W0 = GRID * 4;

function isFree(occ, pts, cx, cy) {
  for (let i = 0; i < pts.length; i += 2) if (occ[WR[cy + pts[i + 1] + W0] * GRID + WR[cx + pts[i] + W0]]) return false;
  return true;
}

function mark(occ, pts, cx, cy, gap) {
  const r = Math.max(1, Math.round(gap)), disc = [];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) disc.push(x, y);
  for (let i = 0; i < pts.length; i += 2) occ[WR[cy + pts[i + 1] + W0] * GRID + WR[cx + pts[i] + W0]] = 1;
  // Only the outline needs the margin around it; what lies inside is covered already.
  const rim = pts.rim || pts;
  for (let i = 0; i < rim.length; i += 2)
    for (let j = 0; j < disc.length; j += 2)
      occ[WR[cy + rim[i + 1] + disc[j + 1] + W0] * GRID + WR[cx + rim[i] + disc[j] + W0]] = 1;
}

// Rasterise a piece once, then copy those same pixels to every place it appears,
// always a whole number of tiles apart. The two sides of a seam cannot differ.
// Pictures are copied between canvases of the same kind only: from graphics memory to main memory is slow.
const pads = {};
function stamp(ctx, T, x0, y0, x1, y1, win, paint) {
  const left = Math.floor(x0) - 1, top = Math.floor(y0) - 1, w = Math.ceil(x1) + 2 - left, h = Math.ceil(y1) + 2 - top;
  const [ox, oy, W, H] = win, spots = [];
  for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) {
    const x = left + p * T, y = top + q * T;
    if (x + w > ox && y + h > oy && x < ox + W && y < oy + H) spots.push(x, y);
  }
  if (!spots.length) return;
  const cpu = !!ctx.canvas.cpu; let stampPad = pads[cpu];
  if (!stampPad || stampPad.width < w || stampPad.height < h) stampPad = pads[cpu] = padCanvas(Math.max(w, stampPad?.width || 0), Math.max(h, stampPad?.height || 0), cpu);
  const s = stampPad.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, w, h);
  s.imageSmoothingQuality = 'high';
  s.save();
  s.translate(-left, -top);
  paint(s);
  s.restore();
  for (let i = 0; i < spots.length; i += 2) ctx.drawImage(stampPad, 0, 0, w, h, spots[i], spots[i + 1], w, h);
}

const torus = (a, b) => {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  return Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy));
};

// How crowded a place may be, 0 to 1. All of these repeat with the tile.
const FIELDS = {
  lean: (x, y) => .55 + .45 * Math.cos(TAU * x) * Math.cos(TAU * y - .8),
  fall: (x, y) => .5 + .5 * Math.cos(TAU * y),
  hole: (x, y) => Math.hypot(Math.min(x, 1 - x), Math.min(y, 1 - y)) < .27 ? 0 : 1,
  bands: (x, y) => Math.pow(.5 + .5 * Math.cos(TAU * 2 * y), 1.6),
  focus: (x, y) => .25 + .75 * Math.pow(Math.max(0, 1 - Math.hypot(x - .5, y - .5) / .62), .7),
};
const own = new Int32Array(GRID * GRID); let ownMark = 0;

// o: the settings on screen. Anything left at null falls back to the layout's own recipe.
// fixed: pieces that keep their place. Returns {items:[{m,x,y,s,r, f: flipped, o: opacity, l: locked}], deco, n, rep}
function makeScene(motifs, o, fixed = []) {
  const st = layoutOf(o.style), at = STYLES.indexOf(st), rng = makeRng(o.seed * 7919 + at * 104729 + 1), more = makeRng(o.seed * 15485 + at * 31 + 7);
  const val = (k, d) => o[k] ?? st[k] ?? d;
  const items = [], occ = new Uint8Array(GRID * GRID);
  const scene = { items, deco: null, n: 0, seed: o.seed, ...(o.tint ? { tint: o.tint } : {}), rep: !isToss(st) || !REPEATS[val('rep')] ? 'straight' : val('rep') };
  if (!motifs.length) return scene;
  const byId = Object.fromEntries(motifs.map(m => [m.id, m]));
  const main = motifs.filter(m => m.role !== 'small'), small = motifs.filter(m => m.role === 'small');
  let pool = main.length ? main : motifs, heroes = pool.filter(m => m.role === 'hero');
  const shuffled = list => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const dealer = list => { let q = []; return () => (q.length || (q = shuffled(list)), q.pop()); };
  const maxRot = (o.rot ?? (o.lay ? LAY_ROT : rotOf(st))) * Math.PI / 180;
  const spin = () => (rng() * 2 - 1) * maxRot;
  const rep = REPEATS[scene.rep], placed = [];
  const over = isToss(st) ? val('over', 0) : 0, flip = val('flip', 0), jit = val('jit', 0), solid = 1 - over * .8;
  fixed = fixed.filter(it => byId[it.m]);
  Object.assign(scene, backOf(st, o));
  if (o.lay && isToss(st) && scene.deco) {
    const next = dealer(pool), grow = o.back ? Math.min(1.5, o.scale) : 1; scene.rep = 'straight';
    for (const p of seatsOf(scene, o.lay)) { const m = next(), it = { m: m.id, x: frac(p.x), y: frac(p.y), s: Math.min(p.w / m.w, p.h / m.h) * grow * Math.max(m.w, m.h), r: spin() }; if (flip && more() < flip) it.f = true; items.push(it); }
    items.push(...fixed);
    return scene;
  }
  if (st.kind === 'stripe') {
    const n = Math.max(2, Math.min(7, Math.round(4 / o.scale))), next = dealer(pool), pitchX = 1 / n;
    const rows = Math.max(2, Math.round(n * 1.6)), pitchY = 1 / rows;
    scene.deco = 'stripe'; scene.n = n;
    for (let c = 0; c < n; c++) for (let r = 0; r < rows; r++) {
      const m = next(), f = Math.min(pitchX * .5 / m.w, pitchY * .84 / m.h);
      items.push({ m: m.id, x: (c + .73) * pitchX, y: ((r + (c % 2 ? .5 : 0)) * pitchY) % 1, s: f * Math.max(m.w, m.h), r: 0 });
    }
    items.push(...fixed);
    return scene;
  }
  if (st.kind === 'gingham') {
    const n = Math.max(2, Math.min(8, Math.round(6 / o.scale / 2) * 2)), next = dealer(pool), p = 1 / n;
    scene.deco = 'gingham'; scene.n = n;
    for (let y = 1; y < n; y += 2) for (let x = 1; x < n; x += 2) {
      const m = next(), f = p * .84 / Math.max(m.w, m.h);
      items.push({ m: m.id, x: (x + .5) * p, y: (y + .5) * p, s: f * Math.max(m.w, m.h), r: spin() * .3 });
    }
    items.push(...fixed);
    return scene;
  }

  const gapCells = Math.max(1, (isToss(st) || st.kind === 'flow' ? st.gap ?? 1 : .5) * o.gap * GRID / 100);
  const turned = (pts, M) => { if (M[0] === 1 && M[3] === 1) return pts; const go = l => { const out = new Array(l.length); for (let i = 0; i < l.length; i += 2) [out[i], out[i + 1]] = turnBy(M, l[i], l[i + 1]); return out; }, out = go(pts); if (pts.rim) out.rim = go(pts.rim); return out; };
  const hold = (it, pts) => {
    items.push(it);
    for (const c of copiesOf(it, scene.rep)) {
      placed.push({ m: it.m, s: it.s, x: c.x, y: c.y });
      mark(occ, turned(pts, c.M), Math.round(c.x * GRID), Math.round(c.y * GRID), gapCells);
    }
  };
  const put = (m, s, r, x, y, pts, f) => hold(f ? { m: m.id, x, y, s, r, f } : { m: m.id, x, y, s, r }, pts);
  // Where a repeat turns or mirrors, a piece must also stay clear of its own turned copies.
  const turns = rep.at.some(a => a[2] !== 1 || a[5] !== 1), g = Math.ceil(gapCells);
  const clearOfSelf = (pts, x, y) => {
    if (!turns) return true;
    ownMark++;
    const [first, ...rest] = copiesOf({ x, y }, scene.rep), X = Math.round(first.x * GRID), Y = Math.round(first.y * GRID);
    for (let i = 0; i < pts.length; i += 2) for (const [a, b] of [[0, 0], [g, 0], [-g, 0], [0, g], [0, -g]]) own[wrap(Y + pts[i + 1] + b) * GRID + wrap(X + pts[i] + a)] = ownMark;
    for (const c of rest) {
      const cx = Math.round(c.x * GRID), cy = Math.round(c.y * GRID);
      for (let i = 0; i < pts.length; i += 2) { const [a, b] = turnBy(c.M, pts[i], pts[i + 1]); if (own[wrap(cy + b) * GRID + wrap(cx + a)] === ownMark) return false; }
    }
    return true;
  };
  for (const it of fixed) hold(it, cells(byId[it.m], it.s, it.r, it.f));
  // A planned place: shrink the piece until it fits there, or leave the place empty.
  const settle = (m, s, r, x, y) => {
    x = frac(x); y = frac(y);
    const f = more() < flip, gx = Math.round(x * GRID), gy = Math.round(y * GRID);
    for (let t = 0; t < 9; t++, s *= .88) { const pts = cells(m, s, r, f); if (isFree(occ, pts, gx, gy)) return put(m, s, r, x, y, pts, f); }
  };
  const swing = () => (more() * 2 - 1), less = () => 1 - more() * val('vary', 0);

  if (st.kind === 'grid') {
    if (st.only) pool = shuffled(pool).slice(0, st.only);
    const even = st.m || (st.off || st.skip || st.alt || st.turns || st.deco ? 2 : 1), fit = v => Math.max(even, Math.round(v / even) * even);
    const n = fit(Math.max(1, Math.min(12, st.n / o.scale))), rows = st.ratio ? Math.max(2, Math.round(n * st.ratio / 2) * 2) : n;
    const cell = Math.min(1 / n, 1 / rows) * (st.unit ? st.unit * Math.max(1, rows / n) * (rows < n ? 1 : .74) : 1), next = dealer(pool), hero = dealer(heroes.length ? heroes : pool), sm = dealer(small.length ? small : pool);
    if (st.deco) Object.assign(scene, { n, rows });
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      if (st.skip && (r + c) % 2) continue;
      const lv = st.alt ? st.alt[(r + c) % st.alt.length] : 1, m = st.only ? pool[(r + c) % pool.length] : !st.alt || lv > .9 ? (heroes.length && st.alt ? hero() : next()) : sm();
      const x = (c + .5 + (st.shift || 0) + (r % 2 ? st.off || 0 : 0) + swing() * jit * .3) / n, y = (r + .5 + (st.shift || 0) + swing() * jit * .3) / rows + (st.sy || 0);
      settle(m, cell * (st.fill || .86) * lv * less(), (st.turn || 0) * Math.PI / 180 + (st.turns ? st.turns[c % st.turns.length] * Math.PI / 180 : 0) + swing() * maxRot, x, y);
    }
    if (!st.tiers) return scene;
  }
  if (st.kind === 'path') {
    const two = st.opp || st.rev ? 2 : 1, n = Math.max(two, Math.min(9, Math.round(st.n / o.scale / two) * two)), d = st.dir || 'v', next = dealer(pool);
    if (scene.deco?.t === 'bars') { Object.assign(scene.deco, { dir: d, wave: st.wave, amp: st.amp, shape: st.shape }); scene.n = n; }
    if (st.line) { scene.deco = { t: 'bars', dir: d, wave: st.wave, amp: st.amp, shape: st.shape, list: [[(st.at ?? .5) - st.line / 2, st.line]] }; scene.n = n; }
    const lane = 1 / n * (d === 'd' ? Math.SQRT1_2 : 1);
    for (let c = 0; c < n; c++) {
      const curve = u => bend(st, d, (c + (st.at ?? .5)) / n, u, 1 / n, st.opp && c % 2 ? -1 : 1), N = 240, len = [0];
      for (let i = 1; i <= N; i++) { const a = curve((i - 1) / N), b = curve(i / N); len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
      const size = lane * (st.fill || .7), count = Math.max(2, Math.round(len[N] / (size * (st.side ? .8 : st.step || 1.04)) / (st.side ? 2 : 1)) * (st.side ? 2 : 1)), lag = (c * .5) % 1 + (st.deco ? 0 : more() * .4);
      for (let k = 0; k < count; k++) {
        const want = frac((k + lag + swing() * jit * .3) / count) * len[N];
        let i = 1; while (i < N && len[i] < want) i++;
        const u = (i - 1 + (want - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1])) / N, p = curve(u), q = curve(u + .002), a = Math.atan2(q[1] - p[1], q[0] - p[0]), sd = st.side ? (k % 2 ? 1 : -1) : 0, off = sd * st.side * lane || 0;
        const grow = st.swell ? 1 - st.swell * (.5 + .5 * Math.cos(TAU * (st.swells || 2) * u)) : 1;
        const r = (st.follow ? a - (d === 'h' ? 0 : Math.PI / 2) : 0) + sd * .7 + (st.rev && c % 2 ? Math.PI : 0) + swing() * maxRot;
        settle(next(), size * grow * less(), r, p[0] - Math.sin(a) * off, p[1] + Math.cos(a) * off);
      }
    }
    if (!st.tiers) return scene;
  }
  if (st.kind === 'ring') {
    const n = Math.max(1, Math.round(st.n / o.scale / (st.off ? 2 : 1)) * (st.off ? 2 : 1)), R = .47 / n, next = dealer(pool), hero = dealer(heroes.length ? heroes : pool);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const X = (c + .5 + (r % 2 ? st.off || 0 : 0)) / n, Y = (r + .5) / n, start = more() * TAU, tilt = () => swing() * maxRot;
      for (const [rad, count, size, face] of st.parts) for (let k = 0; k < count; k++) {
        const a = face === 'fan' ? -Math.PI / 2 + (count > 1 ? k / (count - 1) - .5 : 0) * Math.PI * 1.25 : start + TAU * (k + (rad * 7 % 1) * .5) / count, q = rad * R * (1 - size * .12) * (1 + swing() * jit * .3);
        settle(rad ? next() : hero(), R * size * (rad ? 1 : 1.25) * less(), (face === 'out' || face === 'fan' ? a + Math.PI / 2 : face === 'tan' ? a + Math.PI : 0) + tilt(), X + Math.cos(a) * q, Y + Math.sin(a) * q);
      }
      if (st.spiral) for (let k = 0; k < st.spiral; k++) { const u = Math.sqrt((k + .6) / st.spiral), a = start + u * TAU * 2.6; settle(next(), R * (.16 + .2 * u) * less(), a + Math.PI + tilt(), X + Math.cos(a) * u * R, Y + Math.sin(a) * u * R); }
      if (st.frame) for (let e = 0; e < 4; e++) for (let k = 0; k < st.frame; k++) { const u = -1 + 2 * k / st.frame, [a, b] = [[u, -1], [1, u], [-u, 1], [-1, -u]][e]; settle(next(), R * 1.5 / st.frame * less(), tilt(), X + a * R * .84, Y + b * R * .84); }
    }
    if (!st.tiers) return scene;
  }
  if (st.kind === 'flow') {
    const n = Math.max(2, Math.min(6, Math.round(3.4 / o.scale))), next = dealer(pool), rows = Math.round(n * 1.5), amp = .5 / n;
    for (let c = 0; c < n; c++) for (let r = 0; r < rows; r++) {
      const y = ((r + (c % 2) * .5 + .25) / rows) % 1, x = ((c + .5) / n + amp * Math.sin(TAU * y) + 1) % 1;
      const slope = Math.atan(amp * TAU * Math.cos(TAU * y)), m = next(), rot = -slope + (c % 2 ? .35 : -.2);
      let s = longSide(m, .6 / n), pts = cells(m, s, rot);
      for (let t = 0; t < 8 && !isFree(occ, pts, Math.round(x * GRID), Math.round(y * GRID)); t++) { s *= .87; pts = cells(m, s, rot); }
      if (isFree(occ, pts, Math.round(x * GRID), Math.round(y * GRID))) put(m, s, rot, x, y, pts);
    }
  }

  // Free placement: big pieces first, each at the roomiest of several free spots.
  const clu = isToss(st) ? val('clu', 0) : 0, field = FIELDS[st.field], lean = isToss(st) ? val('ang', 0) * Math.PI / 180 : 0;
  const hubs = clu ? Array.from({ length: st.groups || 4 }, () => ({ x: more(), y: more() })).flatMap(h => copiesOf(h, scene.rep)) : [], reach = .5 / Math.sqrt(hubs.length || 1);
  // Whether a piece is tied to a cluster, and how crowded it likes its place, is settled once per piece.
  const welcome = (x, y, ti, tiers, tied, taste) => {
    if (tied && Math.min(...hubs.map(h => torus(h, { x, y }))) > reach * (.35 + .45 * taste)) return false;
    if (field) { const v = field(x, y); if (st.grade ? Math.abs(v - (1 - ti / (tiers - 1))) > .34 : v < .22 + .5 * taste) return false; }
    return true;
  };
  (st.tiers || []).forEach(([size, count], ti) => {
    const last = ti === st.tiers.length - 1;
    const next = dealer(last && small.length && (st.tiers.length > 1 || st.kind) ? small : ti === 0 && heroes.length && st.tiers.length > 1 ? heroes : pool);
    const total = Math.round(count * (isToss(st) ? val('den', 1) * (ti === 0 && st.tiers.length > 1 ? val('hero', 1) : 1) : 1) / (o.scale * o.scale));
    let misses = 0;
    for (let i = 0; i < total && misses < 7; i++) {
      const m = next(), v = 1 + (rng() * 2 - 1) * (o.vary ?? (last ? .1 : st.vary ?? .1)), f = flip ? more() < flip : false;
      const s = Math.min(rep.cap, longSide(m, size * o.scale * v * rep.size)), r = lean + spin(), pts = cells(m, s * solid, r, f);
      const tied = hubs.length && more() < clu, taste = hubs.length || field ? more() : 0;
      // Imperfection looks at fewer places before choosing, so the spacing gets less even.
      const tries = Math.max(1, Math.round((last ? 8 : 26) * (1 - (isToss(st) ? jit : 0))));
      let best = null, bestScore = -1, found = 0;
      for (let t = 0; t < 420 && found < tries; t++) {
        const gx = Math.floor(rng() * GRID), gy = Math.floor(rng() * GRID);
        if (((hubs.length || field) && !welcome(gx / GRID, gy / GRID, ti, st.tiers.length, tied, taste)) || !isFree(occ, pts, gx, gy) || !clearOfSelf(pts, gx / GRID, gy / GRID)) continue;
        found++;
        const p = { x: gx / GRID, y: gy / GRID };
        let score = 9;
        for (const it of placed) {
          const other = byId[it.m], d = torus(p, it) - it.s * .4;
          const alike = it.m === m.id ? .45 : st.hue && Math.abs(((other.hue - m.hue + 540) % 360) - 180) < 32 ? .5 : 1;
          score = Math.min(score, d * alike + (alike === 1 ? 0 : -.05));
        }
        if (!best || score > bestScore) { best = p; bestScore = score; }
      }
      if (best) { put(m, s, r, best.x, best.y, pts, f); misses = 0; } else misses++;
    }
  });
  return scene;
}

// The spaces a background pattern leaves for pieces: between stripes, in the open squares, on the dots.
const LAY_ROT = 12;
function seatsOf(scene, lay) {
  const d = scene.deco, n = scene.n, out = []; if (lay === 'none' || d.k === 'bands') return out;
  // Every other space; with an odd count the pattern of spaces is spread so it still meets itself.
  const open = (i, j) => lay !== 'skip' || (n % 2 ? (v => v === 0 || (n > 6 && v === 2))((i + (n - 1) / 2 * j) % n) : (i + j) % 2 === 0);
  if (d.t === 'warp') { const m = (d.cols || []).length + 2, { move } = warpOf(d, scene.seed); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((i + j) % m === m - 1 && (lay !== 'skip' || j % 2)) { const [x, y] = move((i + .5) / n, (j + .5) / n); out.push({ x, y, w: .78 / n, h: .78 / n }); } return out; }
  if (d.t === 'blob') { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (open(i, j)) out.push({ x: (i + .5 + (j % 2) * .5) / n, y: (j + .5) / n, w: d.r * 1.5 / n, h: d.r * 1.5 / n }); return out; }
  const sum = d.lines.reduce((s, l) => s + l.w + l.g, 0) || 1, best = l => l.reduce((a, b) => b[1] > a[1] ? b : a), ls = layLines(d), gap = best(ls.map(l => [l.a + l.w, l.g / sum])), band = best(ls.map(l => [l.a, l.w])), [a, w] = gap[1] > band[1] * .6 ? gap : band;
  const lane = w / n, c = i => (i + a + w / 2) / n, sway = v => (d.sway || 0) / n * Math.sin(TAU * 2 * v);
  if (d.dir === 'both') { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (open(i, j)) out.push({ x: c(i) + sway(c(j)), y: c(j) + sway(c(i)), w: lane * .84, h: lane * .84 }); return out; }
  const rows = Math.max(2, Math.min(16, Math.round(1 / (lane * 1.15) / 2) * 2));
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) if (lay !== 'skip' || (r + i) % 2 === 0) { const u = frac((r + (i % 2) * .5) / rows), v = c(i) + sway(u), p = { w: lane * .84, h: .88 / rows }; out.push(d.dir === 'h' ? { x: u, y: v, w: p.h, h: p.w } : { x: v, y: u, ...p }); }
  return out;
}
// One lane of a path layout or a stripe, u from 0 to 1 along the tile. Whole numbers of waves only, so it closes.
function bend(o, dir, start, u, lane, flip = 1) {
  const p = frac(u * (o.wave || 0)), wave = !o.wave ? 0 : o.shape === 'tri' ? 1 - 4 * Math.abs(p - .5) : o.shape === 'swag' ? 2 * Math.abs(Math.sin(Math.PI * p)) - 1 : Math.sin(TAU * p);
  const off = flip * lane * ((o.amp || 0) * wave + (o.wob || 0) * Math.sin(TAU * (3 * u + .2)));
  return dir === 'h' ? [u, start + off] : dir === 'd' ? [start + u + off / 2, u - off / 2] : [start + off, u];
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, k = Math.abs(f);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (t - v) * k)).join()})`;
}

// Crayon-textured bands. The flat fill spans the whole tile along the band, the strokes wrap.
function drawBands(ctx, T, scene, color, win) {
  const n = scene.n, rng = makeRng(scene.seed + 77);
  const list = scene.deco === 'stripe'
    ? Array.from({ length: n }, (_, i) => ({ a: (i + .03) / n, w: .42 / n, v: true }))
    : [true, false].flatMap(v => Array.from({ length: n / 2 }, (_, i) => ({ a: i * 2 / n, w: 1 / n, v })));
  for (const b of list) {
    const alpha = scene.deco === 'stripe' ? .72 : .4;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (const o of [-1, 0, 1]) {
      const a = Math.round((b.a + o) * T), w = Math.round(b.w * T);
      b.v ? ctx.fillRect(a, -T, w, 3 * T) : ctx.fillRect(-T, a, 3 * T, w);
    }
    for (let i = 0; i < 90; i++) {
      const pos = b.a + b.w * (.04 + .92 * rng()), start = rng(), len = .08 + rng() * .3, lean = (rng() - .5) * b.w * .12;
      const tone = shade(color, rng() < .55 ? .55 : -.16), alpha = .1 + rng() * .2, lw = Math.max(.6, T * (.0012 + rng() * .0022));
      const c0 = pos * T, c1 = Math.min(b.a + b.w * .98, Math.max(b.a + b.w * .02, pos + lean)) * T, s0 = start * T, s1 = s0 + len * T;
      const lo = Math.min(c0, c1) - lw, hi = Math.max(c0, c1) + lw, paint = s => {
        s.globalAlpha = alpha; s.strokeStyle = tone; s.lineWidth = lw; s.lineCap = 'round';
        s.beginPath();
        b.v ? (s.moveTo(c0, s0), s.lineTo(c1, s1)) : (s.moveTo(s0, c0), s.lineTo(s1, c1));
        s.stroke();
      };
      ctx.globalAlpha = 1;
      b.v ? stamp(ctx, T, lo, s0 - lw, hi, s1 + lw, win, paint) : stamp(ctx, T, s0 - lw, lo, s1 + lw, hi, win, paint);
    }
  }
  ctx.globalAlpha = 1;
}

// Background structures. Each is one path covering the tile and its neighbours, painted in a single go.
// It is rasterised once per tile, then those same pixels are laid side by side, like the pieces are.
const decoPads = new Map();
const dropDeco = () => { for (const p of decoPads.values()) p.width = 1; decoPads.clear(); };
function drawDeco(ctx, T, scene, color, [ox, oy, W, H]) {
  const cpu = !!ctx.canvas.cpu, key = JSON.stringify([T, cpu, scene.deco, scene.n, scene.rows, scene.seed, color]);
  let decoPad = decoPads.get(key);
  if (!decoPad) {
    // Two sizes stay ready, so a small picture does not push out the one on screen. A big one has the memory to itself.
    if (T > 1500) dropDeco(); else while (decoPads.size > 1) { const [k, p] = decoPads.entries().next().value; p.width = 1; decoPads.delete(k); }
    decoPad = padCanvas(T, T, cpu); paintDeco(decoPad.getContext("2d"), T, scene, color, [0, 0, T, T]);
  } else decoPads.delete(key);
  decoPads.set(key, decoPad);
  // Bands are see-through one by one; squares and dots fade as a whole.
  const d = scene.deco; ctx.globalAlpha = (d.t === 'warp' && d.k !== 'bands') || d.t === 'blob' ? d.al ?? 1 : 1;
  for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) if (p * T < ox + W && (p + 1) * T > ox && q * T < oy + H && (q + 1) * T > oy) ctx.drawImage(decoPad, p * T, q * T);
  ctx.globalAlpha = 1;
}
function paintDeco(ctx, T, scene, color, win) {
  if (scene.deco.t === 'brush') return paintBrush(ctx, T, scene, color);
  if (scene.deco.t === 'warp') return paintWarp(ctx, T, scene, color, win);
  if (scene.deco.t === 'blob') return paintBlobs(ctx, T, scene, color, win);
  const d = scene.deco, n = scene.n || 4, rows = scene.rows || n, rng = makeRng(scene.seed + 77);
  const wob = Array.from({ length: n * rows * 2 }, () => rng() * 2 - 1), nudge = (i, j, k) => wob[((((j % rows) + rows) % rows) * n + ((i % n) + n) % n) * 2 + k] * (d.wonk || 0);
  // Points sit on quarter pixels, so a shape and its copy one tile away are painted exactly alike.
  const q4 = v => Math.round(v * T * 4) / 4;
  const poly = (P, pts, open) => { pts.forEach(([x, y], i) => i ? P.lineTo(q4(x), q4(y)) : P.moveTo(q4(x), q4(y))); if (!open) P.closePath(); };
  const arc = (P, x, y, r, end, open) => { const N = Math.max(24, Math.ceil(r * T / 2)), X = q4(x), Y = q4(y); for (let k = 0; k <= N; k++) { const a = end * k / N, px = X + Math.round(Math.cos(a) * r * T * 4) / 4, py = Y + Math.round(Math.sin(a) * r * T * 4) / 4; k ? P.lineTo(px, py) : P.moveTo(px, py); } if (!open) P.closePath(); };
  const corner = (i, j) => [(i + nudge(i, j, 0)) / n, (j + nudge(i, j, 1)) / rows];
  const each = f => { for (let j = -rows; j < rows * 2; j++) for (let i = -n; i < n * 2; i++) f(i, j); };
  const stripes = (dir, list, back) => {
    const P = new Path2D(), dash = d.dash || 0;
    for (const [a, w] of list) for (let i = -2 * n; i < n * 3; i++) {
      const A = (i + a) / n, B = (i + a + w) / n, runs = dash ? Array.from({ length: dash * 3 }, (_, k) => [-1 + (k + (i & 1) * .5) / dash, -1 + (k + (i & 1) * .5 + .72) / dash]) : [[-1, 2]];
      for (const [u0, u1] of runs) {
        const N = d.wave || d.wob ? Math.ceil((u1 - u0) * 96) : 1, us = Array.from({ length: N + 1 }, (_, k) => u0 + (u1 - u0) * k / N), flat = p => back ? [1 - p[0], p[1]] : p;
        // Tips of zigzags fall on a sample only when they are added by hand.
        if (d.shape && N > 1) { for (let k = Math.ceil(u0 * 2 * d.wave); k <= u1 * 2 * d.wave; k++) us.push(k / 2 / d.wave); us.sort((p, q) => p - q); }
        const pts = [...us.map(u => flat(bend(d, dir, A, u, 1 / n))), ...us.reverse().map(u => flat(bend(d, dir, B, u, 1 / n)))];
        poly(P, back ? pts.reverse() : pts);
      }
    }
    return P;
  };
  const fills = [], lines = [];
  if (d.t === 'bars') fills.push([stripes(d.dir || 'v', d.list), d.list[0][1] < .05 ? .85 : .6]);
  if (d.t === 'plaid') for (const k of ['v', 'h']) fills.push([stripes(k, d.list), .34]);
  if (d.t === 'trellis') fills.push([(() => { const P = stripes('d', [[-(d.w || .05) / 2, d.w || .05]]); P.addPath(stripes('d', [[-(d.w || .05) / 2, d.w || .05]], true)); return P; })(), .75]);
  if (d.t === 'check' || d.t === 'patch' || d.t === 'tri' || d.t === 'argyle') {
    const sets = [new Path2D(), new Path2D()];
    each((i, j) => {
      const k = d.t === 'patch' ? [0, 1, 2, 1][(((i % 2) + 2) % 2) + 2 * (((j % 2) + 2) % 2)] : ((i + j) % 2 + 2) % 2;
      if (d.t === 'tri') return poly(sets[0], (i + j) % 2 ? [corner(i, j), corner(i + 1, j), corner(i, j + 1)] : [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1)]);
      if (d.t === 'argyle') return poly(sets[k], [[(i + .5) / n, j / rows], [(i + 1) / n, (j + .5) / rows], [(i + .5) / n, (j + 1) / rows], [i / n, (j + .5) / rows]]);
      if (k < 2 && (d.t !== 'check' || k === 0)) poly(sets[k], [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)]);
    });
    fills.push([sets[0], .55]); if (d.t === 'patch' || d.t === 'argyle') fills.push([sets[1], .26]);
  }
  if (d.t === 'dots') { const P = new Path2D(); each((i, j) => { if (scene.dotSkip && (i + j) % 2) return; const x = (i + .5 + (((j % 2) + 2) % 2 && !d.wonk ? .5 : 0) + nudge(i, j, 0)) / n, y = (j + .5 + nudge(i, j, 1)) / rows; arc(P, x, y, d.r / n * (1 + nudge(i, j, 0)), TAU); }); fills.push([P, .5]); }
  if (d.t === 'lines') { const P = new Path2D(); each((i, j) => { poly(P, [corner(i, j), corner(i + 1, j)], true); poly(P, [corner(i, j), corner(i, j + 1)], true); }); lines.push([P, .045]); }
  if (d.t === 'hex') { const P = new Path2D(); each((i, j) => { const x = (i + .5 + (((j % 2) + 2) % 2 ? .5 : 0)) / n, y = (j + .5) / rows, w = .5 / n, h = 1 / rows; poly(P, [[x - w, y + h / 3], [x - w, y - h / 3], [x, y - h * 2 / 3], [x + w, y - h / 3]], true); }); lines.push([P, .05]); }
  if (d.t === 'scale') { const P = new Path2D(); each((i, j) => { const x = (i + .5 + (((j % 2) + 2) % 2 ? .5 : 0)) / n; arc(P, x, j / rows, .5 / n, Math.PI, true); }); lines.push([P, .045]); }
  if (d.t === 'ogee') { const P = new Path2D(), k = rows / 2; for (let i = -n * 2; i < n * 3; i++) poly(P, Array.from({ length: 290 }, (_, q) => { const y = -1 + q / 96; return [(i + .5 * ((i % 2) ? -1 : 1) * Math.cos(TAU * k * y)) / n, y]; }), true); lines.push([P, .05]); }
  for (const [P, alpha] of fills) {
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill(P);
    ctx.save(); ctx.clip(P); ctx.globalAlpha = 1;
    for (let i = 0; i < 260; i++) {
      const x0 = rng() * T, y0 = rng() * T, a = -.9 + rng() * .5, L = T * (.03 + rng() * .1), x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L, tone = shade(color, rng() < .55 ? .55 : -.16), al = .12 + rng() * .2, lw = Math.max(.6, T * (.0012 + rng() * .002));
      stamp(ctx, T, Math.min(x0, x1) - lw, Math.min(y0, y1) - lw, Math.max(x0, x1) + lw, Math.max(y0, y1) + lw, win, s => { s.globalAlpha = al; s.strokeStyle = tone; s.lineWidth = lw; s.lineCap = 'round'; s.beginPath(); s.moveTo(x0, y0); s.lineTo(x1, y1); s.stroke(); });
    }
    ctx.restore();
  }
  for (const [P, w] of lines) { ctx.globalAlpha = .75; ctx.strokeStyle = color; ctx.lineWidth = w / n * T; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(P); }
  ctx.globalAlpha = 1;
}

// Each line of a repeat with where it starts, as shares of one repeat. Widths and gaps always fill it exactly.
function layLines(d) {
  const sum = d.lines.reduce((s, l) => s + l.w + l.g, 0) || 1; let at = d.from || 0;
  return d.lines.map(l => { const a = at; at += (l.w + l.g) / sum; return { a, w: l.w / sum, c: l.c, g: l.g, k: l.k }; });
}
// Dry-brush bands. Each band is painted once as a narrow strip that closes on itself lengthwise,
// then laid down see-through, so crossings turn darker the way real paint does.
function paintBrush(ctx, T, scene, color) {
  const d = scene.deco, n = scene.n, rng = makeRng(scene.seed + 77), dryness = (d.dry ?? .5) * 2, calm = Math.min(1, dryness), sway = (d.sway || 0) * T / n;
  for (const flat of { both: [false, true], h: [true] }[d.dir] || [false]) for (let i = 0; i < n; i++) for (const { a, w, c, k: own } of layLines(d)) {
    const stroke = d.fin === 'mine' && (strokeOf(own) || strokeOf(d.stroke));
    if (stroke) {
      const s = strokeStrip(stroke, d.raw ? null : c || color, Math.max(1, w / n * T), T, rng, ctx.canvas.cpu), X = Math.round((i + a + w / 2) / n * T - s.width / 2); ctx.globalAlpha = d.al ?? .62;
      for (const o of [-T, 0, T]) { ctx.save(); if (flat) ctx.transform(0, 1, 1, 0, 0, 0); ctx.drawImage(s, X + o, 0); ctx.restore(); }
      s.width = 1; continue;
    }
    if (d.fin === 'flat') {
      const x0 = Math.round((i + a) / n * T), x1 = Math.round((i + a + w) / n * T), N = sway ? 240 : 1, P = new Path2D(), at = (x, k) => [Math.round((x + sway * Math.sin(TAU * 2 * k / N)) * 4) / 4, k / N * T], put = (p, k) => k ? P.lineTo(...p) : P.moveTo(...p);
      for (const o of [-T, 0, T]) { for (let k = 0; k <= N; k++) put(at(x0 + o, k), k); for (let k = N; k >= 0; k--) put(at(x1 + o, k), 1); P.closePath(); }
      ctx.save(); if (flat) ctx.transform(0, 1, 1, 0, 0, 0); ctx.globalAlpha = d.al ?? .62; ctx.fillStyle = c || color; ctx.fill(P); ctx.restore(); continue;
    }
    const ink = c || color, band = w / n * T, pad = Math.ceil(band * .16 + sway) + 2, strip = padCanvas(band + pad * 2, T, ctx.canvas.cpu), s = strip.getContext('2d');
    const hairs = Math.round(8 + 20 * Math.min(1, w * 2)), p1 = rng() * TAU, p2 = rng() * TAU, slack = .022 + rng() * .02;
    const line = (at, u0, u1, lw, al, wob) => {
      s.globalAlpha = al; s.lineWidth = lw; s.beginPath();
      const N = Math.max(2, Math.ceil((u1 - u0) * (sway ? 110 : 60)));
      for (const o of [-1, 0, 1]) if (u1 + o > -.02 && u0 + o < 1.02) for (let k = 0; k <= N; k++) {
        const u = u0 + (u1 - u0) * k / N, x = pad + sway * Math.sin(TAU * 2 * u) + band * (at + slack * (Math.sin(TAU * u + p1) + .6 * Math.sin(TAU * 3 * u + p2)) + wob * Math.sin(TAU * 5 * u + at * 40));
        k ? s.lineTo(x, (u + o) * T) : s.moveTo(x, (u + o) * T);
      }
      s.stroke();
    };
    s.lineCap = 'butt'; s.lineJoin = 'round';
    for (let h = 0; h < hairs; h++) {
      const at = (h + .5) / hairs, edge = Math.min(at, 1 - at), dry = (edge < .05 ? .5 : edge < .1 ? .16 : .02) * dryness, runs = 3 + Math.floor(rng() * 3), from = rng(), al = 1 - (.28 - rng() * .28) * calm;
      s.strokeStyle = shade(ink, rng() * .22 * calm);
      for (let k = 0; k < runs; k++) { const gap = Math.min(.85, dry * (.4 + rng() * 1.3)); line(at, from + k / runs, from + (k + 1 - gap) / runs + (gap < .04 ? .002 : 0), band / hairs * (1.5 + rng() * .7), al, .003); }
    }
    // Bristles that ran out of paint let the paper through.
    s.globalCompositeOperation = 'destination-out';
    for (let h = 0; h < hairs * 1.3 * dryness; h++) { const at = rng(), from = rng(), len = .03 + rng() * rng() * .3; line(at, from, from + len, band * (.006 + rng() * rng() * .045), .3 + rng() * .6, .003); }
    ctx.globalAlpha = d.al ?? .62;
    const X = Math.round((i + a) / n * T) - pad;
    for (const o of [-T, 0, T]) { ctx.save(); if (flat) ctx.transform(0, 1, 1, 0, 0, 0); ctx.drawImage(strip, X + o, 0); ctx.restore(); }
    strip.width = 1;
  }
  ctx.globalAlpha = 1;
}
// Dry streaks through flat colour, each wrapped around the tile's edges.
function scratch(ctx, T, rng, dry, win) {
  ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 520 * dry; i++) {
    const x = rng() * T, y = rng() * T, a = -.5 + (rng() - .5) * .35, len = T * (.02 + rng() * rng() * .2), sag = (rng() - .5) * len * .12, lw = Math.max(.5, T * (.0007 + rng() * rng() * .004)), al = .25 + rng() * .65, dx = Math.cos(a) * len, dy = Math.sin(a) * len, m = lw + Math.abs(sag);
    stamp(ctx, T, Math.min(x, x + dx) - m, Math.min(y, y + dy) - m, Math.max(x, x + dx) + m, Math.max(y, y + dy) + m, win, s => { s.globalAlpha = al; s.lineWidth = lw; s.lineCap = 'round'; s.strokeStyle = '#000'; s.beginPath(); s.moveTo(x, y); s.quadraticCurveTo(x + dx / 2 - sag * Math.sin(a), y + dy / 2 + sag * Math.cos(a), x + dx, y + dy); s.stroke(); });
  }
  ctx.restore();
}
// Squares or bands drawn on stretched cloth. Every push repeats with the tile, so they still meet.
function warpOf(d, seed) {
  const k = d.warp ?? 1, rng = makeRng(seed + 77), ph = [0, 1, 2, 3].map(() => rng() * TAU), A = .034 * d.wave * k, B = .013 * d.wave * k, rough = (d.dry || 0) * .003, near = v => v - Math.round(v);
  const move = (x, y) => {
    let X = x, Y = y;
    for (const [cx, cy, R, turn] of d.twist) {
      const dx = near(x - cx), dy = near(y - cy), r = Math.hypot(dx, dy); if (r >= R) continue;
      const a = turn * k * (1 - r / R) ** 2, c = Math.cos(a), s = Math.sin(a);
      X += dx * c - dy * s - dx; Y += dx * s + dy * c - dy;
    }
    return [X + A * Math.sin(TAU * y + ph[0]) + B * Math.sin(TAU * (2 * y + x) + ph[1]) + rough * Math.sin(TAU * (9 * y + 2 * x) + ph[2]), Y + A * Math.sin(TAU * x + ph[2]) + B * Math.sin(TAU * (2 * x - y) + ph[3]) + rough * Math.sin(TAU * (11 * x - 3 * y) + ph[1])];
  };
  return { rng, move };
}
function paintWarp(ctx, T, scene, color, win) {
  const d = scene.deco, n = scene.n, { rng, move } = warpOf(d, scene.seed), q4 = v => Math.round(v * T * 4) / 4, stroke = d.fin === 'mine' && strokeOf(d.stroke);
  // A point is a cell and a share of it, worked out once inside the tile, then moved by whole tiles, so its copies are identical.
  const known = new Map(), spot = (i, f, j, g) => {
    if (f >= 1) { i++; f -= 1; } if (g >= 1) { j++; g -= 1; }
    const p = Math.floor(i / n), q = Math.floor(j / n), a = i - p * n, b = j - q * n, key = a + '|' + f + '|' + b + '|' + g;
    let at = known.get(key); if (!at) known.set(key, at = move((a + f) / n, (b + g) / n).map(q4));
    return [at[0] + p * T, at[1] + q * T];
  };
  const far = Math.ceil(n * .3) + 1, trace = (P, pts) => { pts.forEach(([x, y], i) => i ? P.lineTo(x, y) : P.moveTo(x, y)); P.closePath(); };
  // Where two colours touch, a hair of overlap keeps the background from showing between them.
  const fill = (P, c, al, touch, own) => { const stroke = d.fin === 'mine' && (strokeOf(own) || strokeOf(d.stroke)); if (stroke) { ctx.save(); ctx.clip(P); ctx.globalAlpha = al; strokeFill(ctx, T, stroke, d.raw ? null : c, rng, d.k === 'bands' ? .125 : 1 / n); ctx.restore(); return; } ctx.globalAlpha = al; ctx.fillStyle = c; ctx.fill(P); if (touch) { ctx.strokeStyle = c; ctx.lineWidth = Math.max(.8, T * .0007); ctx.lineJoin = 'round'; ctx.stroke(P); } };
  if (d.k === 'bands') {
    const al = d.al ?? 1, N = Math.ceil(130 / n);
    for (const flat of { both: [false, true], h: [true] }[d.dir] || [false]) for (const { a, w, c, g, k: own } of layLines(d)) {
      const P = new Path2D(), side = (i, f) => { const out = []; for (let j = -far; j < n + far; j++) for (let s = 0; s < N; s++) out.push(flat ? spot(j, s / N, i, f) : spot(i, f, j, s / N)); return out; };
      const e0 = a % 1, e1 = a + w - Math.floor(a), whole = Math.floor(e1 + 1e-9), f1 = Math.max(0, e1 - whole), snapTo = v => Math.round(v * 1e6) / 1e6;
      for (let i = -far - 1; i < n + far; i++) trace(P, [...side(i, snapTo(e0)), ...side(i + whole, snapTo(f1)).reverse()]);
      fill(P, c || color, al, al === 1 && g === 0 && d.lines.length > 1, own);
    }
  } else {
    const inks = [color, ...(d.cols || [])], m = inks.length + 1, N = 14;
    inks.forEach((ink, c) => {
      const P = new Path2D();
      for (let j = -far; j < n + far; j++) for (let i = -far; i < n + far; i++) {
        if (((i + j) % m + m) % m !== c) continue;
        const pts = [];
        for (const [x, y, a, b] of [[0, 0, 1, 0], [1, 0, 0, 1], [1, 1, -1, 0], [0, 1, 0, -1]]) for (let s = 0; s < N; s++) pts.push(spot(i, (x * N + a * s) / N, j, (y * N + b * s) / N));
        trace(P, pts);
      }
      fill(P, ink, 1, inks.length > 1);
    });
  }
  ctx.globalAlpha = 1;
  if (d.dry && !stroke) scratch(ctx, T, rng, d.dry, win);
}
// Hand-dabbed dots; shape and colour belong to the dot's place in the tile, so its copies are the same dot.
function paintBlobs(ctx, T, scene, color, win) {
  const d = scene.deco, n = scene.n, rng = makeRng(scene.seed + 77), inks = [color, ...(d.cols || [])], uneven = .03 + (d.dry || 0) * .08, stroke = d.fin === 'mine' && strokeOf(d.stroke);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = Math.round((i + .5 + (j % 2) * .5 + (rng() - .5) * uneven) / n * T), y = Math.round((j + .5 + (rng() - .5) * uneven) / n * T), R = d.r / n * T * (1 + (rng() - .5) * uneven * 2), p = [rng() * TAU, rng() * TAU, rng() * TAU], ink = inks[(i + j * 2) % inks.length], m = R * (1 + uneven * 2) + 2;
    stamp(ctx, T, x - m, y - m, x + m, y + m, win, s => { s.fillStyle = ink; s.beginPath(); for (let k = 0; k < 120; k++) { const a = TAU * k / 120, r = R * (1 + uneven * (Math.sin(2 * a + p[0]) * .7 + Math.sin(3 * a + p[1]) * .5 + Math.sin(7 * a + p[2]) * .25)); s.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } if (!stroke) return s.fill(); const q = m / stroke.small.core < .5 ? stroke.small : stroke.big, a = q.core * .84, b = Math.min(a, q.H); s.clip(); s.drawImage(inked(q, d.raw ? null : ink), q.half - a / 2, (q.H - b) * p[0] / TAU, a, b, x - m, y - m, m * 2, m * 2); });
  }
  if (d.dry && !stroke) scratch(ctx, T, rng, d.dry, win);
}
function drawPiece(ctx, T, scene, it, byId, win) {
  const m = byId[it.m]; if (!m) return;
  const k = it.s * T / Math.max(m.w, m.h), w = m.w * k, h = m.h * k, R = Math.hypot(w, h) / 2 + 2;
  // On screen a middle-sized copy is plenty; big files are always drawn from the full drawing.
  const src = dyedPicture(m, w < m.thumb.width * .9 ? m.thumb : T <= 1200 && m.mid && w < m.mid.width * .9 ? m.mid : m.img, w, scene.tint);
  for (const c of copiesOf(it, scene.rep)) {
    const x = c.x * T, y = c.y * T;
    stamp(ctx, T, x - R, y - R, x + R, y + R, win, s => {
      s.globalAlpha = it.o ?? 1;
      s.translate(x, y);
      s.transform(c.M[0], c.M[2], c.M[1], c.M[3], 0, 0);
      s.rotate(it.r);
      if (it.f) s.scale(-1, 1);
      s.drawImage(src, -w / 2, -h / 2, w, h);
    });
  }
}
// Draws the window that starts at (ox, oy) and is W x H, of an endless pattern with tile T.
function drawPattern(ctx, T, scene, byId, look, ox = 0, oy = 0, W = T, H = T) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (look.bg) { ctx.fillStyle = look.bg; ctx.fillRect(0, 0, W, H); }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(-ox, -oy);
  if (scene.deco) (typeof scene.deco === 'string' ? drawBands : drawDeco)(ctx, T, scene, look.band, [ox, oy, W, H]);
  for (const it of scene.items) drawPiece(ctx, T, scene, it, byId, [ox, oy, W, H]);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function renderTile(T, scene, byId, look, cpu = false) {
  const c = padCanvas(T, T, cpu);
  drawPattern(c.getContext('2d'), T, scene, byId, look);
  return c;
}

// Proof, not assumption: draw the area across each seam in one go, then compare it, pixel by
// pixel, with what you get by putting the tile's own opposite edges and corners side by side.
function checkSeams(tile, scene, byId, look) {
  const T = tile.width, B = Math.min(24, T >> 3), ctx = tile.getContext('2d'), where = { x: 0, y: 0, corner: 0 };
  let max = 0, total = 0;
  const compare = (key, ox, oy, W, H) => {
    const c = padCanvas(W, H, tile.cpu), x = c.getContext('2d');
    drawPattern(x, T, scene, byId, look, ox, oy, W, H);
    // Cut the window where it crosses the tile's edges; each part must match the tile itself.
    const cut = (o, L) => o ? [[0, B, T - B], [B, B, 0]] : [[0, L, 0]];
    for (const [wx, w, tx] of cut(ox, W)) for (const [wy, h, ty] of cut(oy, H)) {
      const a = x.getImageData(wx, wy, w, h).data, b = ctx.getImageData(tx, ty, w, h).data;
      for (let i = 0; i < a.length; i += 4) {
        // Colour counts only as much as the pixel is visible.
        const p = a[i + 3] / 255, q = b[i + 3] / 255;
        const d = Math.max(Math.abs(a[i] * p - b[i] * q), Math.abs(a[i + 1] * p - b[i + 1] * q), Math.abs(a[i + 2] * p - b[i + 2] * q), Math.abs(a[i + 3] - b[i + 3]));
        total++;
        if (d > max) max = d;
        if (d > 3) where[key]++;
      }
    }
  };
  compare('x', T - B, 0, B * 2, T);
  compare('y', 0, T - B, T, B * 2);
  compare('corner', T - B, T - B, B * 2, B * 2);
  const bad = where.x + where.y + where.corner;
  return { max, bad, total, where, ok: bad === 0 };
}

// Looks at a finished layout and only reports; it never changes anything.
function studyScene(scene, byId) {
  const G = GRID, owner = new Int16Array(G * G).fill(-1), hits = new Map(), list = [], use = {};
  let filled = 0;
  scene.items.forEach((it, i) => {
    const pts = cells(byId[it.m], it.s, it.r, it.f); use[it.m] = (use[it.m] || 0) + 1;
    for (const c of copiesOf(it, scene.rep)) {
      const id = list.length, X = Math.round(c.x * G), Y = Math.round(c.y * G); let lost = 0;
      list.push(i);
      for (let k = 0; k < pts.length; k += 2) { const [a, b] = turnBy(c.M, pts[k], pts[k + 1]), p = wrap(Y + b) * G + wrap(X + a); if (owner[p] >= 0 && owner[p] !== id) lost++; else if (owner[p] < 0) filled++; owner[p] = id; }
      if (lost > pts.length / 2 * .03) hits.set(i, true);
    }
  });
  // Largest empty circle, by growing a distance map around the tile's wrapped edges.
  const D = new Float32Array(G * G).fill(1e6);
  for (let p = 0; p < D.length; p++) if (owner[p] >= 0) D[p] = 0;
  for (let round = 0; round < 2; round++) {
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const p = y * G + x; D[p] = Math.min(D[p], D[y * G + wrap(x - 1)] + 1, D[wrap(y - 1) * G + x] + 1, D[wrap(y - 1) * G + wrap(x - 1)] + 1.414, D[wrap(y - 1) * G + wrap(x + 1)] + 1.414); }
    for (let y = G - 1; y >= 0; y--) for (let x = G - 1; x >= 0; x--) { const p = y * G + x; D[p] = Math.min(D[p], D[y * G + wrap(x + 1)] + 1, D[wrap(y + 1) * G + x] + 1, D[wrap(y + 1) * G + wrap(x + 1)] + 1.414, D[wrap(y + 1) * G + wrap(x - 1)] + 1.414); }
  }
  let hole = 0; for (const v of D) if (v < 1e5 && v > hole) hole = v;
  const part = Array(9).fill(0); for (let p = 0; p < owner.length; p++) if (owner[p] >= 0) part[Math.floor((p / G | 0) / (G / 3)) * 3 + Math.floor(p % G / (G / 3))]++;
  const mean = filled / 9, top = Object.entries(use).sort((a, b) => b[1] - a[1])[0];
  return { cover: filled / (G * G), hole: hole * 2 / G, overlaps: hits.size, uneven: mean ? Math.sqrt(part.reduce((s, v) => s + (v - mean) ** 2, 0) / 9) / mean : 0, pieces: scene.items.length, top: top && { id: top[0], share: top[1] / scene.items.length }, unused: Object.keys(byId).filter(k => !use[k]).length };
}
