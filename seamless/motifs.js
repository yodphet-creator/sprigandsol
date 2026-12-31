// Reading the person's drawings, plus plain shapes that stand in until there are any.

function trimBox(data, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 10) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

// A picture with a solid background: clear the background reached from the edges only,
// so light areas inside the drawing stay.
function clearBackdrop(img, w, h) {
  const d = img.data, at = (x, y) => (y * w + x) * 4, corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
  if (corners.some(i => d[i + 3] < 250)) return false;
  const ref = [0, 1, 2].map(c => corners.reduce((s, i) => s + d[i + c], 0) / 4);
  const far = i => Math.max(Math.abs(d[i] - ref[0]), Math.abs(d[i + 1] - ref[1]), Math.abs(d[i + 2] - ref[2]));
  if (corners.some(i => far(i) > 24)) return false;
  const seen = new Uint8Array(w * h), stack = [];
  const add = p => { if (!seen[p] && far(p * 4) < 30) { seen[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop(), x = p % w;
    if (x) add(p - 1);
    if (x < w - 1) add(p + 1);
    if (p >= w) add(p - w);
    if (p < w * (h - 1)) add(p + w);
  }
  for (let p = 0; p < seen.length; p++) if (seen[p]) d[p * 4 + 3] = 0;
  // Soften the one-pixel rim that still carries the old background colour.
  for (let p = w; p < seen.length - w; p++) if (!seen[p] && (seen[p - 1] || seen[p + 1] || seen[p - w] || seen[p + w])) d[p * 4 + 3] = Math.min(255, Math.max(40, far(p * 4) * 3));
  return true;
}

// Separate drawings that do not touch. Works on a small copy, then crops the original.
function splitParts(c) {
  const k = Math.min(1, 420 / Math.max(c.width, c.height)), w = Math.max(1, Math.round(c.width * k)), h = Math.max(1, Math.round(c.height * k));
  const s = newCanvas(w, h), x = s.getContext('2d', { willReadFrequently: true });
  x.drawImage(c, 0, 0, w, h);
  const a = x.getImageData(0, 0, w, h).data, label = new Int32Array(w * h), boxes = [];
  for (let p0 = 0; p0 < w * h; p0++) {
    if (label[p0] || a[p0 * 4 + 3] < 30) continue;
    const id = boxes.length + 1, b = [w, h, 0, 0, 0], stack = [p0];
    label[p0] = id;
    while (stack.length) {
      const p = stack.pop(), px = p % w, py = (p / w) | 0;
      b[0] = Math.min(b[0], px); b[1] = Math.min(b[1], py); b[2] = Math.max(b[2], px); b[3] = Math.max(b[3], py); b[4]++;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = px + dx, ny = py + dy, q = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && !label[q] && a[q * 4 + 3] >= 30) { label[q] = id; stack.push(q); }
      }
    }
    boxes.push(b);
  }
  const good = boxes.map((b, i) => ({ b, id: i + 1 })).filter(o => o.b[4] > w * h * .0012);
  if (good.length < 2) return [c];
  return good.slice(0, 60).map(({ b, id }) => {
    const x0 = Math.max(0, Math.floor((b[0] - 1) / k)), y0 = Math.max(0, Math.floor((b[1] - 1) / k));
    const out = newCanvas(Math.min(c.width - x0, (b[2] - b[0] + 3) / k), Math.min(c.height - y0, (b[3] - b[1] + 3) / k)), o = out.getContext('2d', { willReadFrequently: true });
    o.drawImage(c, -x0, -y0);
    // Drop pieces of a neighbour that reach into this box.
    const d = o.getImageData(0, 0, out.width, out.height);
    for (let y = 0; y < out.height; y++) for (let q = 0; q < out.width; q++) {
      const l = label[Math.min(h - 1, ((y + y0) * k) | 0) * w + Math.min(w - 1, ((q + x0) * k) | 0)];
      if (l && l !== id) d.data[(y * out.width + q) * 4 + 3] = 0;
    }
    o.putImageData(d, 0, 0);
    return out;
  });
}

let motifCount = 0;
function makeMotif(c, extra = {}) {
  const x = c.getContext('2d', { willReadFrequently: true }), box = trimBox(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  if (!box) return null;
  const img = newCanvas(box[2], box[3]);
  img.getContext('2d').drawImage(c, -box[0], -box[1]);
  const k = Math.min(1, 256 / Math.max(img.width, img.height)), thumb = newCanvas(img.width * k, img.height * k), t = thumb.getContext('2d', { willReadFrequently: true });
  t.imageSmoothingQuality = 'high';
  t.drawImage(img, 0, 0, thumb.width, thumb.height);
  let mid = null;
  if (Math.max(img.width, img.height) > 900) { const q = 640 / Math.max(img.width, img.height); mid = newCanvas(img.width * q, img.height * q); const c = mid.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, mid.width, mid.height); }
  // Main hue, weighted by how vivid each pixel is.
  const d = t.getImageData(0, 0, thumb.width, thumb.height).data;
  let hx = 0, hy = 0;
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] < 128) continue;
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]], M = Math.max(r, g, b), s = M - Math.min(r, g, b);
    if (!s) continue;
    const a = (M === r ? (g - b) / s : M === g ? 2 + (b - r) / s : 4 + (r - g) / s) * Math.PI / 3;
    hx += Math.cos(a) * s; hy += Math.sin(a) * s;
  }
  return { id: 'm' + Date.now().toString(36) + (motifCount++), role: 'normal', ...extra, img, thumb, mid, w: img.width, h: img.height, hue: (Math.atan2(hy, hx) * 180 / Math.PI + 360) % 360 };
}

async function readMotifs(file, split) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const limit = split ? 3600 : 1700, k = Math.min(1, limit / Math.max(im.naturalWidth, im.naturalHeight));
    const c = newCanvas(im.naturalWidth * k, im.naturalHeight * k), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height);
    if (clearBackdrop(d, c.width, c.height)) x.putImageData(d, 0, 0);
    return (split ? splitParts(c) : [c]).map(p => makeMotif(p)).filter(Boolean);
  } finally { URL.revokeObjectURL(url); }
}

// ---- samples ----
// Each shape: [path in a 100 x 100 box, colour, stroke direction in degrees]
const SAMPLES = [
  { shapes: [['M50 8C76 8 93 27 92 50C92 75 74 92 50 92C25 92 8 74 8 50C8 26 26 8 50 8Z', '#b87961', 60]] },
  { shapes: [['M50 4C70 20 74 40 72 58C70 80 62 92 50 96C38 92 30 80 28 58C26 40 30 20 50 4Z', '#78866b', 100]] },
  { shapes: [['M16 18C38 12 62 12 84 18C89 40 88 62 83 83C62 88 38 88 17 83C12 62 11 40 16 18Z', '#c6a36b', 35]] },
  { shapes: [['M8 66C12 32 34 16 52 16C74 16 90 34 92 66C64 74 36 74 8 66Z', '#8e6f7c', 50]] },
  { shapes: [['M50 10C64 34 78 58 92 84C64 91 36 91 8 84C22 58 36 34 50 10Z', '#6f8794', 80]] },
  { small: true, shapes: [['M50 20C68 20 80 33 80 50C80 68 67 80 50 80C33 80 20 67 20 50C20 32 33 20 50 20Z', '#d9b98a', 40]] },
  { small: true, shapes: [['M50 6C60 26 74 40 92 50C74 60 60 74 50 94C40 74 26 60 8 50C26 40 40 26 50 6Z', '#49583f', 120]] },
];
function sampleMotifs() {
  return SAMPLES.map((s, n) => {
    const S = 700, c = newCanvas(S, S), x = c.getContext('2d', { willReadFrequently: true }), rng = makeRng(n + 11);
    for (const [path, color, dir, turn = 0] of s.shapes) {
      const p = new Path2D(path);
      x.save();
      x.scale(S / 108, S / 108);
      x.translate(4, 4);
      x.translate(50, 50); x.rotate(turn * Math.PI / 180); x.translate(-50, -50);
      x.save();
      x.clip(p);
      x.globalAlpha = .9;
      x.fillStyle = color;
      x.fill(p);
      x.translate(50, 50);
      x.rotate((dir + (rng() - .5) * 12) * Math.PI / 180);
      x.lineCap = 'round';
      for (let i = 0; i < 260; i++) {
        const u = (rng() - .5) * 140, v = (rng() - .5) * 140, l = 10 + rng() * 34;
        x.globalAlpha = .12 + rng() * .3;
        x.strokeStyle = shade(color, rng() < .5 ? .35 : -.22);
        x.lineWidth = .5 + rng() * 1.5;
        x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + l / 2, v + (rng() - .5) * 7, u + l, v + (rng() - .5) * 4); x.stroke();
      }
      x.restore();
      x.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        x.save();
        x.translate((rng() - .5) * 1.4, (rng() - .5) * 1.4);
        x.globalAlpha = .55; x.strokeStyle = shade(color, -.34); x.lineWidth = .8 + rng() * .8;
        x.setLineDash([9 + rng() * 20, .8 + rng() * 2]);
        x.stroke(p);
        x.restore();
      }
      x.restore();
    }
    // Paper grain showing through the wax.
    const d = x.getImageData(0, 0, S, S);
    for (let i = 3; i < d.data.length; i += 4) if (d.data[i] && rng() < .14) d.data[i] *= .55 + rng() * .3;
    x.putImageData(d, 0, 0);
    return makeMotif(c, { id: 'shape-' + n, sample: true, role: s.small ? 'small' : 'normal' });
  });
}
