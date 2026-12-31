// File helpers: print size inside PNG and JPG, a plain ZIP, and project files.

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xEDB88320 : n >>> 1; return n; });
const crc32 = (b, from = 0, to = b.length) => { let c = -1; for (let i = from; i < to; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const toBlob = (c, type = 'image/png', q) => new Promise(r => c.toBlob(r, type, q));

// Pixels stay the same; this only tells a print program how large the picture is meant to be.
async function withDpi(blob, dpi) {
  const b = new Uint8Array(await blob.arrayBuffer());
  if (blob.type === 'image/jpeg') {
    if (b[2] === 0xFF && b[3] === 0xE0 && b[6] === 0x4A) { b[13] = 1; b[14] = b[16] = dpi >> 8; b[15] = b[17] = dpi & 255; }
    return new Blob([b], { type: blob.type });
  }
  const c = new Uint8Array(21), v = new DataView(c.buffer), perMetre = Math.round(dpi / .0254);
  v.setUint32(0, 9); c.set([112, 72, 89, 115], 4); v.setUint32(8, perMetre); v.setUint32(12, perMetre); c[16] = 1;
  v.setUint32(17, crc32(c, 4, 17));
  return new Blob([b.subarray(0, 33), c, b.subarray(33)], { type: 'image/png' });
}

// files: [{ name, blob }]. Pictures are already compressed, so they are stored as they are.
async function makeZip(files) {
  const enc = new TextEncoder(), parts = [], dir = [], now = new Date();
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  let at = 0, dirSize = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(new Uint8Array(await f.blob.arrayBuffer())), size = f.blob.size;
    const head = (sig, extra) => {
      const h = new Uint8Array(sig === 0x04034b50 ? 30 : 46), v = new DataView(h.buffer), o = sig === 0x04034b50 ? 4 : 6;
      v.setUint32(0, sig, true); if (o === 6) v.setUint16(4, 20, true);
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, day, true);
      v.setUint32(o + 10, crc, true); v.setUint32(o + 14, size, true); v.setUint32(o + 18, size, true); v.setUint16(o + 22, name.length, true);
      if (o === 6) v.setUint32(42, extra, true);
      return h;
    };
    parts.push(head(0x04034b50), name, f.blob); dir.push(head(0x02014b50, at), name);
    at += 30 + name.length + size; dirSize += 46 + name.length;
  }
  const end = new Uint8Array(22), v = new DataView(end.buffer);
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, dirSize, true); v.setUint32(16, at, true);
  return new Blob([...parts, ...dir, end], { type: 'application/zip' });
}

// Phones and tablets cap how big a canvas may be. Past the cap it stays silently empty, so try it.
function canDraw(w, h) {
  const c = newCanvas(w, h), x = c.getContext('2d');
  let ok = false;
  try { x.fillRect(c.width - 1, c.height - 1, 1, 1); ok = x.getImageData(c.width - 1, c.height - 1, 1, 1).data[3] === 255; } catch {}
  c.width = c.height = 1;
  return ok;
}

const readAs = (blob, how) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r[how](blob); });

async function pictureToMotif(blob, extra) {
  const im = new Image(), url = URL.createObjectURL(blob);
  try {
    im.src = url; await im.decode();
    const c = newCanvas(im.naturalWidth, im.naturalHeight);
    c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0);
    const got = makeMotif(c, { role: extra.role });
    return got && { ...got, id: extra.id, blob };
  } finally { URL.revokeObjectURL(url); }
}
