// Strokes drawn by hand. One painted stripe becomes a band of any length and width that closes on itself.
const strokeBook = new Map(); // id -> { id, blob, big, small }
const strokeOf = id => strokeBook.get(id) || null;

// Rows where the stroke has its usual width; the ragged ends are left out, the rough sides stay.
function readStroke(c) {
  if (c.width > c.height) { const r = newCanvas(c.height, c.width), x = r.getContext('2d'); x.rotate(Math.PI / 2); x.drawImage(c, 0, -c.height); c = r; }
  const k = Math.min(1, 2400 / c.height), W = Math.max(1, Math.round(c.width * k)), H = Math.max(1, Math.round(c.height * k)), s = newCanvas(W, H), x = s.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data, wide = [], mid = [];
  for (let y = 0; y < H; y++) { let n = 0, sum = 0; for (let q = 0; q < W; q++) if (d[(y * W + q) * 4 + 3] > 40) { n++; sum += q + .5; } wide.push(n); mid.push(n ? sum / n : -1); }
  const usual = [...wide].filter(v => v).sort((a, b) => a - b)[wide.filter(v => v).length >> 1] || 0; if (usual < 4 || H < 24) return null;
  const run = Math.max(3, H >> 6), full = y => { let t = 0; for (let i = 0; i < run; i++) t += wide[y + i] || 0; return t / run > usual * .8; };
  let y0 = 0, y1 = H - run; while (y0 < H / 3 && !full(y0)) y0++; while (y1 > H * 2 / 3 && !full(y1)) y1--; y1 += run;
  // A stroke that leans is stood upright by its own middle line.
  let n = 0, sy = 0, sm = 0, yy = 0, ym = 0; for (let y = y0; y < y1; y++) if (mid[y] >= 0) { const v = y - y0; n++; sy += v; sm += mid[y]; yy += v * v; ym += v * mid[y]; }
  const lean = (n * ym - sy * sm) / Math.max(1, n * yy - sy * sy), from = (sm - lean * sy) / n;
  const reach = Math.ceil(Math.max(from, W - from, from + lean * (y1 - y0), W - from - lean * (y1 - y0))) + 1, flat = newCanvas(reach * 2, y1 - y0), f = flat.getContext('2d', { willReadFrequently: true });
  f.imageSmoothingQuality = 'high'; f.setTransform(1, 0, -lean, 1, reach - from + lean * y0, -y0); f.drawImage(s, 0, 0);
  // Cut the empty sides, evenly, so the middle stays the middle.
  const e = f.getImageData(0, 0, flat.width, flat.height).data; let half = 2; for (let p = 0; p < flat.width * flat.height; p++) if (e[p * 4 + 3] > 10) half = Math.max(half, Math.abs(p % flat.width + .5 - reach));
  half = Math.min(reach, Math.ceil(half) + 1);
  const level = q => {
    const o = newCanvas(half * 2 * q, flat.height * q), g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(flat, reach - half, 0, half * 2, flat.height, 0, 0, o.width, o.height);
    const a = g.getImageData(0, 0, o.width, o.height).data, line = []; let light = 0, seen = 0;
    for (let y = 0; y < o.height; y++) { let n = 0, sum = 0; for (let v = 0; v < o.width; v++) { const i = (y * o.width + v) * 4; if (a[i + 3] > 40) { n++; sum += v + .5; if (v % 3 === 0) { light += a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; seen++; } } } line.push(n ? sum / n : o.width / 2); }
    const soft = Math.max(2, o.height >> 5), smooth = line.map((_, y) => { let t = 0, n = 0; for (let i = -soft; i <= soft; i++) if (line[y + i] !== undefined) { t += line[y + i]; n++; } return t / n; });
    return { img: o, core: usual * q, half: o.width / 2, H: o.height, line: smooth, light: light / Math.max(1, seen), inks: new Map() };
  };
  return { big: level(1), small: level(Math.min(1, 640 / flat.height)) };
}
// The same stroke in another colour: its lighter and darker marks, and the holes in the wax, all stay.
function inked(level, ink) {
  if (!ink) return level.img;
  let c = level.inks.get(ink); if (c) return c;
  if (level.inks.size > 5) { const [k, old] = level.inks.entries().next().value; old.width = 1; level.inks.delete(k); }
  c = newCanvas(level.img.width, level.img.height);
  const d = level.img.getContext('2d').getImageData(0, 0, c.width, c.height), a = d.data, n = parseInt(ink.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255];
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const v = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11 - level.light) / 255; for (let k = 0; k < 3; k++) a[i + k] = v > 0 ? rgb[k] + (255 - rgb[k]) * Math.min(1, v * .9) : rgb[k] * Math.max(0, 1 + v * .9); }
  c.getContext('2d').putImageData(d, 0, 0); level.inks.set(ink, c); return c;
}
// A band T long and `band` wide whose two ends continue into each other. Each call starts somewhere else along the stroke.
function strokeStrip(stroke, ink, band, T, rng, cpu) {
  const q = band / stroke.small.core < 1.05 ? stroke.small : stroke.big, src = inked(q, ink), k = band / q.core, half = Math.ceil(q.half * k) + 1, w = half * 2, need = T / k;
  const over = Math.min(q.H * .14, q.core * .7), most = q.H - over, short = need <= most, reps = short ? 1 : Math.max(1, Math.round(need / most)), N = short ? need : most, start = rng() * (most - N), h = Math.ceil(T / reps), sy = h / N;
  const line = v => q.line[Math.max(0, Math.min(q.H - 1, Math.round(v)))], drift = line(start + N) - line(start), lay = (x, up) => { x.imageSmoothingQuality = 'high'; x.setTransform(k, 0, -k * drift / N, sy, half - k * q.half + k * drift * start / N, -start * sy - up); x.drawImage(src, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); };
  const loop = padCanvas(w, h, cpu), a = loop.getContext('2d'), fade = Math.max(1, Math.min(h, Math.floor(over * sy))), tail = padCanvas(w, fade, cpu), b = tail.getContext('2d');
  // The shear is measured from the start row, so the tail is laid one whole length further along.
  lay(a, 0); b.save(); lay(b, h); b.restore();
  const g = a.createLinearGradient(0, 0, 0, fade); g.addColorStop(0, '#000f'); g.addColorStop(1, '#0000');
  a.globalCompositeOperation = 'destination-out'; a.fillStyle = g; a.fillRect(0, 0, w, fade); b.globalCompositeOperation = 'destination-in'; b.fillStyle = g; b.fillRect(0, 0, w, fade);
  a.globalCompositeOperation = 'lighter'; a.drawImage(tail, 0, 0);
  const out = padCanvas(w, T, cpu), o = out.getContext('2d'), flip = rng() < .5, turn = rng() < .5, slide = Math.floor(rng() * T);
  o.setTransform(flip ? -1 : 1, 0, 0, turn ? -1 : 1, flip ? w : 0, turn ? T : 0);
  for (const s of [slide - T, slide]) for (let r = 0; r < reps; r++) { const y0 = Math.round(r * T / reps), y1 = Math.round((r + 1) * T / reps); o.drawImage(loop, 0, 0, w, h, 0, s + y0, w, y1 - y0); }
  loop.width = tail.width = 1; return out;
}
// Fills whatever is clipped with strokes laid side by side.
function strokeFill(ctx, T, stroke, ink, rng, size) {
  const m = Math.max(1, Math.round(1 / size));
  for (let i = 0; i < m; i++) { const s = strokeStrip(stroke, ink, T / m * 1.3, T, rng, ctx.canvas.cpu), X = Math.round((i + .5) / m * T - s.width / 2); for (const o of [-T, 0, T]) for (const p of [-T, 0, T]) ctx.drawImage(s, X + o, p); s.width = 1; }
}
async function strokeFromFile(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 2800 / Math.max(im.naturalWidth, im.naturalHeight)), c = newCanvas(im.naturalWidth * k, im.naturalHeight * k), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height); if (clearBackdrop(d, c.width, c.height)) x.putImageData(d, 0, 0);
    const b = trimBox(d.data, c.width, c.height); if (!b) return null;
    const cut = newCanvas(b[2], b[3]); cut.getContext('2d').drawImage(c, -b[0], -b[1]);
    const s = readStroke(cut); return s && { ...s, blob: await toBlob(cut) };
  } finally { URL.revokeObjectURL(url); }
}