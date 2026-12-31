// Recolouring. The drawings themselves are never changed: a tint is a small recipe kept with the pattern,
//   { from: [hex], to: [hex], h: hue turn in degrees, s: colour strength, l: lightness }
// and recoloured copies are made from the originals whenever they are needed.
// Colours are compared in OKLab, where equal steps look equally big.

const toLinear = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const fromLinear = v => 255 * (v <= .0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055);
function labOf(r, g, b) {
  const R = toLinear[r], G = toLinear[g], B = toLinear[b];
  const l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function rgbOf([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [fromLinear(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), fromLinear(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), fromLinear(-.0041960863 * l - .7034186147 * m + 1.707614701 * s)];
}
const hexLab = h => labOf(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const hexOf = lab => '#' + rgbOf(lab).map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
// Lightness counts for a third, so the light and dark strokes of one crayon stay one colour.
const apart = (p, q) => Math.hypot((p[0] - q[0]) / 3, p[1] - q[1], p[2] - q[2]);

// The main colours of a set of drawings, most used first. Every drawing counts the same, whatever its size.
function mainColours(motifs, most = 8) {
  const bins = new Map();
  for (const m of motifs) {
    const t = m.thumb, d = t.getContext('2d').getImageData(0, 0, t.width, t.height).data, step = 4 * Math.max(1, Math.floor(d.length / 4 / 2500)), got = [];
    for (let i = 0; i < d.length; i += step) if (d[i + 3] > 200) got.push(labOf(d[i], d[i + 1], d[i + 2]));
    for (const p of got) {
      const k = [p[0] / .06, p[1] / .03, p[2] / .03].map(Math.round).join(), b = bins.get(k) || [0, 0, 0, 0], w = 1 / got.length;
      for (let c = 0; c < 3; c++) b[c] += p[c] * w; b[3] += w; bins.set(k, b);
    }
  }
  const pts = [...bins.values()].map(b => [b[0] / b[3], b[1] / b[3], b[2] / b[3], b[3]]), all = pts.reduce((s, p) => s + p[3], 0);
  if (!pts.length) return [];
  // Start from the commonest colour, then keep adding the one that is both common and far from those chosen.
  let mids = [pts.reduce((a, b) => b[3] > a[3] ? b : a)];
  while (mids.length < most) {
    let best = null, score = 0;
    for (const p of pts) { const d = Math.min(...mids.map(m => apart(m, p))), s = d * Math.sqrt(p[3]); if (d > .045 && p[3] > all * .003 && s > score) { best = p; score = s; } }
    if (!best) break; mids.push(best);
  }
  const share = () => { const sum = mids.map(() => [0, 0, 0, 0]); for (const p of pts) { let k = 0; mids.forEach((m, i) => { if (apart(m, p) < apart(mids[k], p)) k = i; }); for (let c = 0; c < 3; c++) sum[k][c] += p[c] * p[3]; sum[k][3] += p[3]; } return sum.filter(s => s[3]).map(s => [s[0] / s[3], s[1] / s[3], s[2] / s[3], s[3]]); };
  for (let i = 0; i < 8; i++) mids = share();
  for (let i = 0; i < mids.length; i++) for (let j = mids.length - 1; j > i; j--) if (apart(mids[i], mids[j]) < .036) { const [a, b] = [mids[i], mids[j]], w = a[3] + b[3]; mids[i] = [0, 1, 2].map(c => (a[c] * a[3] + b[c] * b[3]) / w).concat(w); mids.splice(j, 1); }
  return mids.filter(m => m[3] > all * .015).sort((a, b) => b[3] - a[3]).map(hexOf);
}

const plain = t => !t || (!t.h && (t.s ?? 1) === 1 && !t.l && t.from.every((c, i) => c === t.to[i]));

// What happens to one colour. Each chosen swap carries its own shades along: lighter strokes stay lighter, duller stay duller.
function mover(t) {
  const swaps = t.from.map((c, i) => {
    const f = hexLab(c), g = hexLab(t.to[i]), cf = f[1] ** 2 + f[2] ** 2, same = c === t.to[i];
    let re = 1, im = 0;
    if (!same && cf > .0009) { re = (g[1] * f[1] + g[2] * f[2]) / cf; im = (g[2] * f[1] - g[1] * f[2]) / cf; const k = Math.hypot(re, im); if (k > 2) { re *= 2 / k; im *= 2 / k; } }
    return { f, g, re, im, same };
  });
  const turn = (t.h || 0) * Math.PI / 180, cos = Math.cos(turn), sin = Math.sin(turn), sat = t.s ?? 1, lift = t.l || 0;
  return p => {
    let [L, a, b] = p;
    if (swaps.length && swaps.some(s => !s.same)) {
      const ds = swaps.map(s => apart(s.f, p) ** 2), least = Math.min(...ds), fade = Math.exp(-(Math.max(0, Math.sqrt(least) - .16) ** 2) / .004);
      let w = 0, x = 0, y = 0, z = 0;
      swaps.forEach((s, i) => {
        const k = Math.exp(-(ds[i] - least) / .0012); if (k < 1e-4) return; w += k;
        if (s.same) { x += k * p[0]; y += k * p[1]; z += k * p[2]; return; }
        x += k * (p[0] < s.f[0] ? p[0] * s.g[0] / Math.max(.02, s.f[0]) : 1 - (1 - p[0]) * (1 - s.g[0]) / Math.max(.02, 1 - s.f[0]));
        const da = p[1] - s.f[1], db = p[2] - s.f[2];
        y += k * (s.g[1] + da * s.re - db * s.im); z += k * (s.g[2] + da * s.im + db * s.re);
      });
      L += (x / w - L) * fade; a += (y / w - a) * fade; b += (z / w - b) * fade;
    }
    [a, b] = [(a * cos - b * sin) * sat, (a * sin + b * cos) * sat];
    if (lift) L = lift > 0 ? L + (1 - L) * lift : L * (1 + lift);
    return [L, a, b];
  };
}

// The recipe worked out once on a grid of colours; pixels in between are interpolated.
const tables = new Map(), tintKeys = new WeakMap();
const tintKey = t => { let k = tintKeys.get(t); if (!k) tintKeys.set(t, k = JSON.stringify(t)); return k; };
function tableOf(t, TN) {
  const key = TN + tintKey(t); let out = tables.get(key); if (out) return out;
  out = new Float32Array(TN ** 3 * 3); const move = mover(t), at = Array.from({ length: TN }, (_, i) => Math.round(i * 255 / (TN - 1)));
  for (let r = 0, o = 0; r < TN; r++) for (let g = 0; g < TN; g++) for (let b = 0; b < TN; b++, o += 3) { const q = rgbOf(move(labOf(at[r], at[g], at[b]))); for (let c = 0; c < 3; c++) out[o + c] = Math.max(0, Math.min(255, q[c])); }
  if (tables.size > 40) tables.delete(tables.keys().next().value);
  tables.set(key, out); return out;
}
function recolour(d, lut, TN) {
  const k = (TN - 1) / 255, R = TN * TN * 3, G = TN * 3; let was = -1, r0 = 0, g0 = 0, b0 = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const now = d[i] << 16 | d[i + 1] << 8 | d[i + 2];
    if (now !== was) {
      was = now;
      const r = d[i] * k, g = d[i + 1] * k, b = d[i + 2] * k, ir = Math.min(TN - 2, r | 0), ig = Math.min(TN - 2, g | 0), ib = Math.min(TN - 2, b | 0), x = r - ir, y = g - ig, z = b - ib;
      const o = ir * R + ig * G + ib * 3, a0 = (1 - x) * (1 - y), a1 = (1 - x) * y, a2 = x * (1 - y), a3 = x * y;
      const mix = c => (lut[o + c] * a0 + lut[o + G + c] * a1 + lut[o + R + c] * a2 + lut[o + R + G + c] * a3) * (1 - z) + (lut[o + 3 + c] * a0 + lut[o + G + 3 + c] * a1 + lut[o + R + 3 + c] * a2 + lut[o + R + G + 3 + c] * a3) * z;
      r0 = mix(0) + .5; g0 = mix(1) + .5; b0 = mix(2) + .5;
    }
    d[i] = r0; d[i + 1] = g0; d[i + 2] = b0;
  }
}

// Each drawing answers only to the colours it is really made of, so all the shades of one crayon shape move together,
// and changing one colour leaves drawings without it untouched.
const makeup = new WeakMap(), partTints = new WeakMap();
function tintFor(m, t) {
  let mine = partTints.get(t); if (!mine) partTints.set(t, mine = {}); if (mine[m.id]) return mine[m.id];
  const list = t.from.join(); let known = makeup.get(m.thumb);
  if (known?.list !== list) {
    const labs = t.from.map(hexLab), n = labs.map(() => 0), d = m.thumb.getContext('2d').getImageData(0, 0, m.thumb.width, m.thumb.height).data, step = 4 * Math.max(1, Math.floor(d.length / 4 / 2500)); let all = 0;
    for (let i = 0; i < d.length; i += step) if (d[i + 3] > 200) { const p = labOf(d[i], d[i + 1], d[i + 2]); let k = 0; for (let j = 1; j < labs.length; j++) if (apart(labs[j], p) < apart(labs[k], p)) k = j; if (labs.length) n[k]++; all++; }
    const order = n.map((v, i) => i).sort((a, b) => n[b] - n[a]), use = [];
    // The largest colour always counts; a smaller one needs either a real share or to be clearly another colour.
    for (const i of order) if (n[i] && (!use.length || n[i] > all * .12 || (n[i] > all * .005 && use.every(j => apart(labs[i], labs[j]) > .09)))) use.push(i);
    makeup.set(m.thumb, known = { list, use: use.sort((a, b) => a - b) });
  }
  return mine[m.id] = { from: known.use.map(i => t.from[i]), to: known.use.map(i => t.to[i]), h: t.h || 0, s: t.s ?? 1, l: t.l || 0 };
}

// While a colour is being dragged, small copies stand in; the full ones are made when the finger lifts.
let dyeQuick = false; const quickPixels = new WeakMap();
function quickCopy(m, t) {
  const mine = tintFor(m, t), key = m.id + 'quick' + tintKey(mine); let c = dyed.get(key); if (c) return c;
  let px = quickPixels.get(m.thumb);
  if (!px) { const from = m.mid || m.img, q = Math.min(1, 200 / Math.max(from.width, from.height)), s = padCanvas(from.width * q, from.height * q, true), x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, s.width, s.height); quickPixels.set(m.thumb, px = x.getImageData(0, 0, s.width, s.height)); }
  const d = new ImageData(new Uint8ClampedArray(px.data), px.width, px.height); recolour(d.data, tableOf(mine, 13), 13);
  dropDyed(24e6); c = newCanvas(d.width, d.height); c.getContext('2d').putImageData(d, 0, 0);
  dyed.set(key, c); dyedSize += c.width * c.height; return c;
}

// Recoloured copies, the most recently used kept, within what a tablet can hold.
const dyed = new Map(); let dyedSize = 0;
function dropDyed(limit = 0) { for (const [k, c] of dyed) { if (dyedSize <= limit) break; dyedSize -= c.width * c.height; c.width = 1; dyed.delete(k); } }
// Which copy to use depends only on how large the piece is, so a piece and its copy across the seam always match.
function dyedCopy(m, kind, whole) {
  const t = tintFor(m, whole);
  const key = m.id + kind + tintKey(t); let c = dyed.get(key);
  if (c) { dyed.delete(key); dyed.set(key, c); return c; }
  const from = kind === 'thumb' ? m.thumb : kind === 'mid' ? m.mid : m.img, q = +kind ? Math.min(1, kind / Math.max(from.width, from.height)) : 1;
  dropDyed(24e6);
  c = newCanvas(from.width * q, from.height * q); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height); recolour(d.data, tableOf(t, 25), 25); x.putImageData(d, 0, 0);
  dyed.set(key, c); dyedSize += c.width * c.height; return c;
}
// need: how many pixels wide the piece will be drawn.
function dyedPicture(m, src, need, t) {
  if (plain(t) || plain(tintFor(m, t))) return src;
  if (dyeQuick) return quickCopy(m, t);
  if (src === m.thumb) return dyedCopy(m, 'thumb', t);
  if (src === m.mid) return dyedCopy(m, 'mid', t);
  const long = need * Math.max(1, m.h / m.w), full = Math.max(m.img.width, m.img.height);
  return dyedCopy(m, [900, 1300].find(v => long <= v && v < full) || 9999, t);
}

// When drawings are added or removed, swaps already made move on to the same colours in the new list.
function carryTint(t, motifs) {
  if (!t) return null;
  const from = mainColours(motifs), to = from.map(c => { const p = hexLab(c); let k = -1, d = .09; t.from.forEach((f, i) => { const q = apart(hexLab(f), p); if (q < d) { d = q; k = i; } }); return k < 0 || t.from[k] === t.to[k] ? c : t.to[k]; });
  const out = { ...t, from, to }; return plain(out) ? null : out;
}
// The colours as they end up on the pattern, with the overall sliders counted in.
function finalColours(t) { const move = mover({ ...t, from: [], to: [] }); return t.h || (t.s ?? 1) !== 1 || t.l ? t.to.map(c => hexOf(move(hexLab(c)))) : [...t.to]; }
// Lays a set of colours over the pattern's own, darkest to darkest and lightest to lightest.
function spreadColours(from, set) {
  const byLight = l => l.map((c, i) => [hexLab(c)[0], i]).sort((a, b) => a[0] - b[0]).map(p => p[1]), a = byLight(from), b = byLight(set), to = [];
  a.forEach((i, r) => to[i] = set[b[from.length <= set.length ? Math.round(r * (set.length - 1) / Math.max(1, from.length - 1)) : Math.floor(r * set.length / from.length)]]);
  return to;
}
