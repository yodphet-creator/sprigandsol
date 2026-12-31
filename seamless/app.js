{
  const $ = id => document.getElementById(id);
  const BGS = ['#fff6e3', '#ffffff', '#f7f4ed', '#fde3d3', '#dfeed6', '#dbe9f4', '#f7e6a6', '#e9cdbb', '#e6b8a6', '#b9c9ad', '#e8cf94', '#2f4a35', '#2b2f45'];
  const ROLES = { normal: 'ทั่วไป', hero: 'ชิ้นเด่น', small: 'ชิ้นเล็ก' };
  let motifs = [], byId = {}, scene = { items: [] };
  let S = { style: 'hero', seed: 1, scale: 1, gap: 2, rot: null, bg: '#fff6e3', clear: false, band: '#e98f6b', rep: null, vary: null, clu: null, over: null, den: null, hero: null, flip: null, jit: null, ang: null, warp: null, back: null, tint: null, lay: null };
  const MODS = ['rot', 'vary', 'clu', 'over', 'den', 'hero', 'flip', 'jit', 'ang', 'warp'];
  // Choosing a layout brings its own settings; size, spacing, colours and a repeat you picked stay.
  const useLayout = id => ({ style: id, ...Object.fromEntries(MODS.map(k => [k, null])), lay: picked(id)?.lay || null, rep: isToss(layoutOf(id)) && !layoutOf(id).rep ? S.rep : null, ...carried(id), ...(layoutOf(id).look && id !== S.style ? { ...layoutOf(id).look, clear: false } : {}) });
  // A background made by hand comes along to any layout that has none of its own.
  // A background layout keeps the finish and stroke in use, and leaves its background behind when another arrangement is chosen.
  const carried = id => { const st = layoutOf(id), ground = DECKS.some(k => k.id === S.style); return !isToss(st) || st.deco ? { back: isToss(st) && DECKS.includes(st) ? dressed(st) : null } : ground ? { back: null } : { back: S.back, warp: S.warp }; };
  // Where neighbouring shapes are told apart by colour, one stroke's own colour would melt them together.
  const manyInks = d => d.k === 'bands' || !!d.cols?.length;
  const dressed = st => S.back?.fin ? { ...structuredClone(st.deco), id: st.id, fin: S.back.fin, stroke: S.back.stroke, raw: manyInks(st.deco) ? false : S.back.raw, ...(S.back.fin === 'flat' ? { dry: 0 } : S.back.dry ? { dry: S.back.dry } : {}) } : null;
  const repNow = () => { const st = layoutOf(S.style); return isToss(st) ? S.rep ?? st.rep ?? 'straight' : 'straight'; };
  let shelf = { favs: [], mine: [] }, saves = [], standIn = null;
  const S0 = { ...S };
  let cam = { z: 1, x: 0, y: 0 };
  let ui = { view: 1, again: 2, lines: false, edit: false, tab: 'pattern', mock: 'warmpillow', zoom: 1, backdrop: null, tone: 'none', favs: [], label: { shape: 'none', title: '', lines: 'Seamless Pattern\nDigital Download\n300 DPI PNG', color: '#1f2a24', pos: 'b-l', font: 'classic' } };
  const PICS = [...COVERS, ...MOCKUPS], pic = () => PICS.find(m => m.id === ui.mock);
  const WALLS = ['#f2b8c6', '#a9cfa8', '#f6d37a', '#a8cbe6', '#cdb9e6', '#f0a583', '#efe6d6', '#ffffff', '#33473a', '#c4573c', '#c9a27a', '#8f9a7c', '#7d3038'];
  let past = [], future = [], sel = -1;

  const look = () => ({ bg: S.clear ? null : S.bg, band: S.band });
  const frame = () => new Promise(r => setTimeout(r, 0));
  let toastT;
  const toast = (t, back) => { ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append($('toast')); $('toast').textContent = t; if (back) { const b = document.createElement('button'); b.textContent = 'เลิกทำ'; b.onclick = () => { $('toast').hidden = true; back(); }; $('toast').append(' ', b); } $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, back ? 7000 : 3800); };

  // ---- keep work in this browser ----
  let db = null;
  const openDb = () => new Promise(r => {
    try {
      const q = indexedDB.open('seamless-desk', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => r(q.result);
      q.onerror = q.onblocked = () => r(null);
    } catch { r(null); }
  });
  const dbDo = f => new Promise(r => { try { const t = db.transaction('kv', 'readwrite'); f(t.objectStore('kv')); t.oncomplete = () => r(true); t.onabort = t.onerror = () => r(false); } catch { r(false); } });
  const dbSet = (k, v) => dbDo(s => s.put(v, k));
  const dbGet = k => new Promise(r => { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });

  // Each project has its own layout and motifs. The first one uses the names this tool started with.
  let pid = 'first', projects = [{ id: 'first', name: 'งานแรก', at: 0 }], saveT = 0, writing = Promise.resolve();
  const slot = (k, id = pid) => id === 'first' ? k : k + ':' + id, project = () => projects.find(q => q.id === pid);
  const status = ok => { $('saved').textContent = ok === null ? 'Saving…' : ok ? '✓ Saved' : 'บันทึกไม่ได้'; $('saved').className = ok === false ? 'no' : ''; };
  const write = (k, v) => writing = Promise.all([writing, dbSet(k, v)]).then(([, ok]) => { status(ok); if (!ok) toast('เบราว์เซอร์บันทึกงานไม่ได้ พื้นที่อาจเต็ม ให้กดสำรองเป็นไฟล์ในเมนูโปรเจกต์'); });
  const stateNow = () => ({ S, scene, mock: ui.mock, zoom: ui.zoom, backdrop: ui.backdrop, tone: ui.tone, label: ui.label, saves });
  function flush() {
    if (!saveT) return writing;
    clearTimeout(saveT); saveT = 0;
    const c = newCanvas(96, 96), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 96); x.imageSmoothingQuality = 'high'; x.drawImage(tileOf(kept.tile?.width > 300 ? kept.tile.width : 1200), 0, 0, 96, 96);
    Object.assign(project(), { at: Date.now(), thumb: c.toDataURL('image/jpeg', .8) });
    write(slot('state'), stateNow()); write('favs', ui.favs);
    return write('projects', { pid, list: projects });
  }
  const keep = () => { clearTimeout(saveT); status(null); saveT = setTimeout(later, 700); };
  const later = () => { if (handsOn()) saveT = setTimeout(later, 700); else flush(); };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush());
  const pack = async list => { const out = []; for (const m of list) out.push({ id: m.id, role: m.role, buf: await (m.blob ||= await toBlob(m.img)).arrayBuffer() }); return out; };
  async function keepMotifs() {
    const k = slot('motifs'), mine = motifs, list = await pack(mine.filter(m => !m.sample));
    if (k === slot('motifs') && mine === motifs) await write(k, list);
  }
  // ---- history ----
  const snap = () => JSON.stringify({ S, scene });
  // Each step keeps the state before it and the name of what was done.
  const remember = (n = 'Edit piece') => { past.push({ d: snap(), n }); if (past.length > 60) past.shift(); future = []; };
  function travel(from, to, times = 1) {
    if (!from.length) return;
    for (let i = 0; i < times && from.length; i++) { const { d, n } = from.pop(); to.push({ d: snap(), n }); ({ S, scene } = JSON.parse(d)); }
    sel = -1; controls(); draw(); thumbs();
  }
  // ---- drawing ----
  // Work asked for while a finger moves runs at most once per screen refresh, always with the newest values.
  // On a slow device a costly picture is followed by an equal pause, so the slider itself keeps up with the finger.
  let due = null, tick = 0, cost = 0;
  const paint = () => { tick = 0; const g = due, t = performance.now(); due = null; g?.(); cost = performance.now() - t; };
  const soon = f => { due = f; tick ||= cost > 24 ? setTimeout(paint, cost) : requestAnimationFrame(paint); };
  const calm = () => { due = null; };
  const handsOn = () => !!(drag || live || bkLive || tnLive);
  // The finished tile is kept until something in the pattern changes, so choosing a piece or showing lines costs nothing.
  let kept = { key: '', tile: null };
  function tileOf(T) {
    const key = JSON.stringify([T, scene, look()]);
    if (kept.key !== key) { if (kept.tile) kept.tile.width = 1; kept = { key, tile: renderTile(T, scene, byId, look()) }; }
    return kept.tile;
  }
  // While one piece moves, everything behind it and everything in front of it are two finished pictures.
  let layers = null;
  function layersFor(T) {
    if (layers?.T === T) return layers;
    const rest = scene.items.slice(sel + 1);
    return layers = { T, back: renderTile(T, { ...scene, items: scene.items.slice(0, sel) }, byId, look()), front: rest.length ? renderTile(T, { ...scene, deco: null, items: rest }, byId, { bg: null }) : null };
  }
  const dropLayers = () => { for (const c of [layers?.back, layers?.front]) if (c) c.width = 1; layers = null; };
  let checkT;  const compose = () => { scene = makeScene(motifs, S, scene.items.filter(it => it.l)); sel = -1; };
  // fast: the picture only, nothing is saved or checked. 'low': also smaller, for sliders in motion.
  function draw(fast) {
    const moving = fast && ui.edit && !!drag?.moved && !!scene.items[sel]; if (!moving) dropLayers();
    const c = $('stage'), seam = !ui.edit && ui.view === 'seam', n = ui.edit || seam ? 1 : ui.view, T = seam ? (fast === 'low' ? 1200 : 2400) : Math.floor((fast === 'low' ? 700 : cam.z > 1.4 && !moving ? 2400 : 1200) / n), W = seam ? T / 2 : T * n;
    if (c.width !== W) c.width = c.height = W;
    const tile = moving ? null : tileOf(T), x = c.getContext('2d');
    x.clearRect(0, 0, W, W);
    if (moving) { const l = layersFor(T); x.drawImage(l.back, 0, 0); drawPiece(x, T, scene, scene.items[sel], byId, [0, 0, T, T]); if (l.front) x.drawImage(l.front, 0, 0); }
    else
    // Seam view: the four corners of the tile meet in the middle, at twice the size.
    if (seam) for (const i of [-1, 0]) for (const j of [-1, 0]) x.drawImage(tile, W / 2 + i * T, W / 2 + j * T);
    else for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) x.drawImage(tile, i * T, j * T);
    if (ui.lines) {
      x.lineWidth = W / 600; x.strokeStyle = '#b04a2e'; x.setLineDash([W / 120, W / 150]); x.beginPath();
      for (const v of seam ? [W / 2] : Array.from({ length: n + 1 }, (_, i) => Math.min(W - 1, Math.max(1, i * T)))) { x.moveTo(v, 0); x.lineTo(v, W); x.moveTo(0, v); x.lineTo(W, v); }
      x.stroke(); x.setLineDash([]);
    }
    if (ui.edit && scene.items[sel]) {
      const it = scene.items[sel], [w, h] = sizeOf(it), u = T / Math.max(1, c.getBoundingClientRect().width);
      for (const o of copiesOf(it, scene.rep)) for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) {
        x.save(); x.translate((o.x + p) * T, (o.y + q) * T); x.transform(o.M[0], o.M[2], o.M[1], o.M[3], 0, 0); x.rotate(it.r);
        x.lineWidth = 2 * u; x.strokeStyle = it.l ? '#49583f' : '#b04a2e'; x.setLineDash([6 * u, 4 * u]);
        x.strokeRect(-w * T / 2, -h * T / 2, w * T, h * T); x.setLineDash([]);
        if (!it.l) { x.beginPath(); x.arc(w * T / 2, h * T / 2, 9 * u, 0, 7); x.fillStyle = '#b04a2e'; x.fill(); x.strokeStyle = '#fff'; x.stroke(); }
        x.restore();
      }
    }
    if (fast) return;
    keep();
    clearTimeout(checkT); checkT = setTimeout(prove, 350);
    if (ui.tab === 'mock') drawMock();
  }
  // The seam check waits until the hands are off, so it never gets in the way.
  function prove() {
    if (handsOn()) { checkT = setTimeout(prove, 350); return; }
    if (!motifs.length) { $('seam').className = ''; $('seam').textContent = 'เพิ่ม motifs เพื่อเริ่มทำลาย'; return; }
    const T = kept.tile?.width > 600 ? kept.tile.width : 1200; report(checkSeams(tileOf(T), scene, byId, look()));
  }
  function report(r) {
    $('seam').className = r.ok ? 'ok' : 'no';
    const at = [r.where.x && 'ขอบซ้าย-ขวา', r.where.y && 'ขอบบน-ล่าง', r.where.corner && 'มุม'].filter(Boolean).join(', ');
    $('seam').textContent = r.ok ? '✓ Seamless: ขอบและมุมทั้ง 4 ต่อกันสนิท' : `ไม่ผ่าน: ${at} ไม่ตรง ${r.bad} จุด กด "สุ่มใหม่" แล้วลองอีกครั้ง`;
  }

  // ---- library ----
  // Before there are motifs, plain shapes show how each layout arranges things.
  const actors = () => motifs.length ? [motifs, byId] : (standIn ||= (l => [l, Object.fromEntries(l.map(m => [m.id, m]))])(sampleMotifs()));
  // Choosing a background layout opens its settings, since that is where it becomes one's own.
  function takeLayout(id) { change(useLayout(id)); if (scene.deco && !$('bk-more').hidden) { $('bk-more').open = true; backUi(); } }
  function fillLibrary() {
    const box = $('lib'); box.replaceChildren();
    const card = (id, name, pick, drop) => {
      const d = mk('div', { className: 'card' }), b = mk('button', { type: 'button', onclick: pick }, newCanvas(200, 200), mk('span', { textContent: name })); d.dataset.id = id; d.append(b);
      if (drop) { const h = mk('button', { type: 'button', className: 'fav', textContent: '×', onclick: drop }); h.setAttribute('aria-label', 'ลบสูตร ' + name); d.append(h); }
      box.append(d); sight.observe(d);
    };
    for (const [name, list] of PICKS) { box.append(mk('h3', { textContent: name })); for (const p of list) card(p.id, p.th, () => takeLayout(p.id)); }
    if (shelf.mine.length) box.append(mk('h3', { textContent: 'สูตรของฉัน' }));
    for (const r of shelf.mine) card(r.id, r.name, () => change({ ...S0, ...r.S, seed: S.seed, tint: S.tint }), () => { const old = shelf.mine; shelf.mine = old.filter(k => k !== r); keepShelf(); fillLibrary(); toast('ลบสูตรแล้ว', () => { shelf.mine = old; keepShelf(); fillLibrary(); }); });
    thumbs();
  }
  const keepShelf = () => write('shelf', { favs: shelf.favs, mine: shelf.mine });
  // Small pictures are painted only while they are in sight, one at a time, and never while something is being moved.
  const near = new WeakSet(), done = new WeakSet();
  const sight = new IntersectionObserver(es => {
    let lib = false, mock = false;
    for (const e of es) { if (!e.isIntersecting) { near.delete(e.target); continue; } near.add(e.target); e.target.dataset.mock ? mock = true : lib = true; }
    if (lib) paintCards(); if (mock) moreMocks();
  });
  let thumbT, painting = false;
  function thumbs() {
    for (const d of $('lib').querySelectorAll('.card')) { d.firstChild.setAttribute('aria-pressed', d.dataset.id === S.style); done.delete(d); }
    clearTimeout(thumbT); thumbT = setTimeout(paintCards, 120);
  }
  async function paintCards() {
    if (painting) return; painting = true;
    try {
      for (;;) {
        const d = [...$('lib').querySelectorAll('.card')].find(k => near.has(k) && !done.has(k)); if (!d) break;
        await frame(); if (handsOn()) { await new Promise(r => setTimeout(r, 150)); continue; }
        done.add(d);
        const [cast, by] = actors(), held = scene.items.filter(it => it.l), r = shelf.mine.find(m => m.id === d.dataset.id), s = r ? { ...S0, ...r.S, seed: S.seed, tint: S.tint } : { ...S, ...useLayout(d.dataset.id) };
        const sc = d.dataset.id === S.style && motifs.length ? scene : makeScene(cast, s, held);
        drawPattern(d.querySelector('canvas').getContext('2d'), 200, sc, by, { ...look(), ...(r || layoutOf(s.style).look ? { bg: s.bg, band: s.band } : {}) });
      }
    } finally { painting = false; }
  }

  // ---- controls ----
  // [setting, label, min, max, step, shown as, unit, in the short list, applies to, default]
  const tossOnly = st => isToss(st), drawn = st => st.kind !== 'stripe' && st.kind !== 'gingham' && st.kind !== 'flow', laid = () => S.lay && scene.deco ? S.lay : null;
  const DIALS = [
    ['den', 'Density', 20, 200, 5, 100, '%', 1, tossOnly, st => st.den ?? 1],
    ['scale', 'Scale', 50, 200, 5, 100, '%', 1, () => true, () => 1],
    ['rot', 'Rotation', 0, 180, 5, 1, '°', 1, st => st.kind !== 'stripe', st => laid() ? LAY_ROT : rotOf(st)],
    ['gap', 'Spacing', .5, 8, .5, 1, '', 1, st => st.kind !== 'stripe' && st.kind !== 'gingham', () => 2],
    ['jit', 'Imperfection', 0, 100, 5, 100, '%', 1, drawn, st => st.jit ?? 0],
    ['vary', 'Size mix', 0, 60, 5, 100, '%', 0, drawn, st => st.vary ?? (isToss(st) ? .1 : 0)],
    ['clu', 'Clusters', 0, 100, 5, 100, '%', 0, tossOnly, st => st.clu ?? 0],
    ['over', 'Overlap', 0, 60, 5, 100, '%', 0, tossOnly, st => st.over ?? 0],
    ['hero', 'Hero motifs', 0, 250, 10, 100, '%', 0, st => isToss(st) && st.tiers.length > 1, () => 1],
    ['ang', 'Angle', -180, 180, 5, 1, '°', 0, tossOnly, st => st.ang ?? 0],
    ['flip', 'Random flip', 0, 100, 10, 100, '%', 0, drawn, st => st.flip ?? 0],  ];
  const dials = {}; let live = 0;
  const fillTrack = r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
  for (const [k, name, min, max, step, by, unit, main] of DIALS) {
    const row = document.createElement('div'), t = document.createElement('span'), r = document.createElement('input'), n = document.createElement('input'), z = document.createElement('button');
    row.className = 'sl'; t.textContent = name; row.title = name + (unit ? ' ' + unit : ''); r.type = 'range'; n.type = 'number'; n.inputMode = 'decimal'; z.textContent = '↺'; z.setAttribute('aria-label', 'คืนค่าเดิม: ' + name);
    for (const i of [r, n]) { i.min = min; i.max = max; i.step = step; i.setAttribute('aria-label', name); }
    // While the slider moves the picture follows; the whole move is one step in the history.
    r.oninput = () => { if (!live) remember(name); live = 1; n.value = r.value; fillTrack(r); S[k] = r.value / by; soon(() => { compose(); draw('low'); }); };
    r.onchange = () => { if (!live) remember(name); calm(); live = 0; S[k] = r.value / by; compose(); controls(); draw(); thumbs(); };
    n.onchange = () => change({ [k]: Math.max(min, Math.min(max, +n.value || 0)) / by });
    z.onclick = () => change({ [k]: k in { scale: 1, gap: 1 } ? S0[k] : null });
    row.append(t, n, z, r); $(main ? 'sl-main' : 'sl-more').append(row); dials[k] = { row, r, n, z };
  }
  function controls() {
    const st = layoutOf(S.style), toss = isToss(st);
    $('comp-old').hidden = !!picked(st.id); if (!picked(st.id)) { $('comp-old').value = st.id; $('comp-old').textContent = st.th + ' (แบบเดิม)'; } $('comp').value = st.id; $('style-note').textContent = picked(st.id)?.note || describe(st);
    for (const [k, , , , , by, , , fits, def] of DIALS) { const v = Math.round((S[k] ?? def(st)) * by * 10) / 10, d = dials[k]; d.row.hidden = laid() ? laid() === 'none' || !['scale', 'rot', 'flip'].includes(k) : !fits(st); d.r.value = d.n.value = v; fillTrack(d.r); d.z.disabled = Math.abs(v - def(st) * by) < .06; }
    $('band-l').hidden = !scene.deco && !st.line;
    $('bg').value = S.bg; $('band').value = S.band; $('clearbg').checked = S.clear;
    [...$('bgs').children, ...$('quick').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.c === S.bg && !S.clear));
    $('undo').disabled = !past.length; $('redo').disabled = !future.length;
    $('rep').value = laid() ? 'straight' : repNow(); $('rep').disabled = !toss || !!laid();
    $('rep-note').textContent = laid() ? 'motifs เรียงตามช่องของลายพื้นหลัง จึงต่อแบบตรง' : toss ? REPEATS[repNow()].note : 'การจัดวางนี้มีโครงเต็มผืนอยู่แล้ว จึงต่อแบบตรงได้อย่างเดียว';
    $('seed').value = S.seed;
    $('lines').setAttribute('aria-pressed', ui.lines); $('edit').setAttribute('aria-pressed', ui.edit); $('hand').setAttribute('aria-pressed', !ui.edit);
    const on = ui.tab === 'pattern'; $('tab-tile').setAttribute('aria-selected', on && ui.view === 1); $('tab-repeat').setAttribute('aria-selected', on && ui.view !== 1); $('tab-mock').setAttribute('aria-selected', ui.tab === 'mock');
    $('vn').hidden = ui.view === 1; $('vn').value = ui.again; $('bar-edit').hidden = !ui.edit || !on; $('frame').classList.toggle('edit', ui.edit); aim();    const it = scene.items[sel], held = scene.items.filter(i => i.l).length;
    for (const id of ['e-big', 'e-small', 'e-left', 'e-right', 'e-flip', 'e-copy', 'e-swap', 'e-front', 'e-back', 'e-fade', 'e-del', 'e-lock']) { $(id).hidden = !it; $(id).disabled = !!it?.l && id !== 'e-lock'; }
    $('e-lock').textContent = it?.l ? 'ปลดล็อก' : 'ล็อก'; $('e-fade').textContent = 'ทึบ ' + Math.round((it?.o ?? 1) * 100) + '%'; $('e-hint').hidden = !!it; $('e-free').hidden = !!it || !held; $('e-free').textContent = `ปลดล็อกทั้งหมด (${held})`;
    $('zoom').value = ui.zoom * 100; $('zoom-o').textContent = Math.round(ui.zoom * 100) + '%';
    $('info').textContent = `${outSize()} × ${outSize()} px · ${$('dpi').value} DPI`; $('info').title = `${scene.items.length * (REPEATS[scene.rep] || REPEATS.straight).at.length} ชิ้นต่อผืน · เลขชุดสุ่ม ${S.seed}`;
    $('findings').replaceChildren(); counted(); side(); backUi(); tintUi();
  }
  const counted = () => { const two = n => String(n).padStart(2, '0'); $('count').textContent = `Pattern ${two(projects.length - projects.findIndex(q => q.id === pid))} / ${two(projects.length)}`; };

  // ---- the left side: motifs, layers, layouts, colours or history ----
  const main = document.querySelector('main'), zone = () => main.dataset.s;
  function side() {
    if (zone() === 'layer') {
      $('layer-note').textContent = scene.items.length ? `${scene.items.length} ชิ้น เรียงจากหน้าสุดไปหลังสุด แตะเพื่อเลือก` : 'ยังไม่มีชิ้นในลาย';
      $('layers').replaceChildren(...scene.items.map((it, i) => {
        const li = document.createElement('li'), b = document.createElement('button'), k = document.createElement('button'), m = byId[it.m], c = newCanvas(m.thumb.width, m.thumb.height);
        c.getContext('2d').drawImage(m.thumb, 0, 0); b.append(c, `Motif ${motifs.indexOf(m) + 1}`); b.setAttribute('aria-pressed', i === sel);
        b.onclick = () => { if (ui.tab !== 'pattern') pickTab('pattern'); ui.edit = true; ui.view = 1; sel = i; controls(); draw(true); };
        k.textContent = it.l ? 'ปลดล็อก' : 'ล็อก'; k.style.cssText = 'padding:4px 8px;font-size:13px'; k.onclick = () => { remember(it.l ? 'Unlock' : 'Lock'); it.l = !it.l; controls(); draw(); };
        li.append(b, k); return li;
      }).reverse());
    }
    if (zone() === 'hist') {
      const now = past.length, rows = ['Start', ...past.map(p => p.n), ...future.map(p => p.n).reverse()];
      $('hist').replaceChildren(...rows.map((n, i) => {
        const li = document.createElement('li'), b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-pressed', i === now); if (i > now) b.className = 'later';
        b.onclick = () => i < now ? travel(past, future, now - i) : i > now && travel(future, past, i - now); li.append(b); return li;
      }).reverse());
    }
  }
  function pickSec(s) {
    main.dataset.s = s;
    for (const b of $('secs').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.s === s);
    for (const d of $('shelf').children) d.hidden = d.dataset.s !== s;
    $('shelf').scrollTop = 0; side(); if (s === 'color') tintUi(); if (s === 'lib') thumbs();
  }

  // ---- the background pattern ----
  const PALS = [['#ffffff', '#7fa6e0', '#f2c14e', '#e2725b'], ['#ffecd0', '#45607d', '#d98068', '#f0b84a'], ['#fffaf0', '#d9776a', '#e9a23b', '#7f9f6b'], ['#fff3e0', '#c97b8b', '#f2b6c0', '#8fb58a'], ['#fdf3df', '#7f9468', '#c9a24d', '#b5654a'], ['#fff3dc', '#d9694f', '#f0b84a', '#7da08c'], ['#f7f0ff', '#a58bc9', '#f3a9b8', '#f6d37a'], ['#f3ead8', '#7a4b3a', '#c98a52', '#e6c9a0']];
  const DECKS = PICKS[1][1].map(p => layoutOf(p.id));
  // Only the background is worked out again; pieces moved by hand stay where they are.
  const reback = () => Object.assign(scene, backOf(layoutOf(S.style), S)), freshen = v => { if (isToss(layoutOf(v.S.style))) Object.assign(v.scene, backOf(layoutOf(v.S.style), v.S)); return v; };
  // Pieces that sit in the background's spaces move along with it.
  const relay = () => S.lay ? compose() : reback();
  let bkLive = false;
  function editBack(f, done) {
    if (!bkLive) { remember('Background pattern'); bkLive = true; }
    S.back = structuredClone(S.back || { ...scene.deco, n: scene.n, ...(DECKS.some(k => k.id === S.style) ? { id: S.style } : {}) }); f(S.back); relay();
    if (done) { calm(); bkLive = false; controls(); draw(); thumbs(); } else soon(() => draw('low'));
  }
  const mk = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  const dial = (name, min, max, step, v, set) => {
    const r = mk('input', { type: 'range', min, max, step, value: v }), n = mk('input', { type: 'number', min, max, step, value: v, inputMode: 'decimal' });
    for (const i of [r, n]) i.setAttribute('aria-label', name); fillTrack(r);
    r.oninput = () => { n.value = r.value; fillTrack(r); editBack(b => set(b, +r.value)); }; r.onchange = () => editBack(b => set(b, +r.value), true);
    n.onchange = () => editBack(b => set(b, Math.max(min, Math.min(max, +n.value || 0))), true);
    return mk('div', { className: 'sl' }, mk('span', { textContent: name }), n, r);
  };
  const ink = (name, v, set) => { const i = mk('input', { type: 'color', value: v }); i.setAttribute('aria-label', name); i.oninput = () => editBack(b => set(b, i.value)); i.onchange = () => editBack(b => set(b, i.value), true); return i; };
  function backUi() {
    const st = layoutOf(S.style), toss = isToss(st), d = scene.deco, own = d && typeof d === 'object' && ['brush', 'warp', 'blob'].includes(d.t), box = $('bk-ui');
    $('bk-t').disabled = !toss; $('bk-t').value = S.back ? (DECKS.some(k => k.id === S.back.id) ? S.back.id : S.back.t ? 'mine' : 'none') : own ? (picked(st.id) ? st.id : 'mine') : d ? 'layout' : 'none';
    $('bk-t').querySelector('[value=layout]').hidden = !(st.deco && !own || !toss); $('bk-t').querySelector('[value=mine]').hidden = $('bk-t').value !== 'mine';
    if (!toss) $('bk-t').value = 'layout';
    $('bk-note').textContent = !toss ? 'การจัดวางนี้มีโครงพื้นหลังของตัวเอง เปลี่ยนสีได้ที่ Colors' : S.back?.t && !st.deco ? 'ลายพื้นหลังนี้จะตามไปเมื่อเลือกการจัดวางแบบอิสระอื่น' : '';
    $('lay-l').hidden = !own || !toss; $('lay').value = S.lay || 'free'; for (const o of $('lay').options) o.disabled = d?.k === 'bands' && ['cells', 'skip'].includes(o.value);
    $('bk-more').hidden = !own || !toss; if ($('bk-more').hidden || !$('bk-more').open) return;
    const lined = d.t === 'brush' || d.k === 'bands', parts = [], inks = mk('div', { className: 'cols' }, mk('label', {}, 'พื้น', ink('สีพื้น', S.bg, (b, v) => { S.bg = v; S.clear = false; })));
    const fin = d.fin || (d.t === 'brush' || d.dry ? 'paint' : 'flat'), mine = fin === 'mine';
    parts.push(mk('div', { className: 'seg' }, ...[['flat', 'เรียบ'], ['paint', 'แปรงสี'], ['mine', 'เส้นที่วาดเอง']].map(([k, t]) => { const b = mk('button', { type: 'button', textContent: t, onclick: () => k === 'mine' && !strokeBook.size ? $('stroke-file').click() : editBack(b => finish(b, k), true) }); b.setAttribute('aria-pressed', fin === k); return b; })));
    if (mine) parts.push(strokeUi(d));
    const btn = (textContent, f) => mk('button', { type: 'button', textContent, onclick: () => editBack(f, true) });
    if (!lined) {
      const cols = d.cols || [];
      inks.append(mk('label', {}, 'สี 1', ink('สี 1', S.band, (b, v) => { S.band = v; b.raw = false; })), ...cols.map((c, i) => mk('label', {}, 'สี ' + (i + 2), ink('สี ' + (i + 2), c, (b, v) => { b.cols[i] = v; b.raw = false; }))));
    }
    parts.push(inks);
    const row = mk('div', { className: 'cols' });
    row.append(btn('สลับสีพื้นกับลาย', b => { [S.bg, S.band] = [S.band, S.bg]; S.clear = false; }));
    if (!lined) { if ((d.cols || []).length < 3) row.append(btn('+ เพิ่มสี', b => (b.cols ||= []).push(['#f0b84a', '#8fbfa8', '#f2b6c0'][b.cols.length]))); if (d.cols?.length) row.append(btn('ลดสี', b => b.cols.pop())); }
    parts.push(row);
    if (lined) {
      const dir = mk('select', { onchange: () => editBack(b => b.dir = dir.value, true) }, new Option('แนวตั้ง (ลายทาง)', 'v'), new Option('แนวนอน (ลายทาง)', 'h'), new Option('ตาราง (gingham / plaid)', 'both')); dir.value = d.dir || 'v';
      parts.push(mk('label', { className: 'fl' }, 'ทิศของเส้น', dir));
      d.lines.forEach((l, i) => {
        const head = mk('div', { className: 'row' }, mk('b', { textContent: 'เส้น ' + (i + 1) }), ink('สีเส้น ' + (i + 1), l.c || S.band, (b, v) => { b.raw = false; if (i || l.c) return b.lines[i].c = v; b.lines.forEach((o, k) => { if (k) o.c ||= S.band; }); S.band = v; }));
        if (d.lines.length > 1) { const x = btn('ลบ', b => b.lines.splice(i, 1)); x.setAttribute('aria-label', 'ลบเส้น ' + (i + 1)); head.append(x); }
        if (mine && strokeBook.size > 1) { const pick = mk('select', { onchange: () => editBack(b => b.lines[i].k = pick.value, true) }, ...[...strokeBook.keys()].map((k, n) => new Option('เส้นที่ ' + (n + 1), k))); pick.value = strokeOf(l.k) ? l.k : d.stroke; pick.setAttribute('aria-label', 'ใช้เส้นไหน สำหรับเส้น ' + (i + 1)); head.append(pick); }
        parts.push(mk('div', { className: 'ln' }, head, dial('กว้าง', 2, 100, 1, l.w, (b, v) => b.lines[i].w = v), dial('เว้นหลังเส้น', 0, 100, 1, l.g, (b, v) => b.lines[i].g = v)));
      });
      if (d.lines.length < 6) parts.push(btn('+ เพิ่มเส้น', b => b.lines.push({ w: 10, g: 10, c: ['#f0b84a', '#8fbfa8', '#ec8f7c', '#7fa6e0', '#f2b6c0'][b.lines.length % 5] })));
    }
    const step = lined ? 1 : d.t === 'blob' ? 2 : (d.cols || []).length + 2;
    parts.push(dial(lined ? 'จำนวนชุดเส้น' : d.t === 'blob' ? 'จำนวนจุดต่อแถว' : 'จำนวนช่องต่อแถว', step, lined ? 12 : Math.floor(18 / step) * step, step, scene.n, (b, v) => b.n = v));
    if (d.t === 'blob') parts.push(dial('ขนาดจุด', 10, 50, 1, Math.round(d.r * 100), (b, v) => b.r = v / 100));
    if (d.t === 'brush' && !mine) parts.push(dial('ความคลื่น', 0, 60, 5, Math.round((d.sway || 0) * 100), (b, v) => b.sway = v / 100));
    if (d.t === 'warp') {
      // Both dials show what is on screen; moving one first folds the old overall strength into the two.
      const k = S.warp ?? 1, own = b => { if (S.warp !== null) { b.wave *= k; b.twist = b.twist.map(([x, y, r, a]) => [x, y, r, a * k]); S.warp = null; } };
      parts.push(dial('คลื่น', 0, 200, 5, Math.round(d.wave * k * 100), (b, v) => { own(b); b.wave = v / 100; }), dial('หมุนวน', 0, 250, 5, Math.round(Math.abs(d.twist[0]?.[3] || 0) * k * 100), (b, v) => { own(b); b.twist = b.twist.length ? b.twist.map(([x, y, r, a]) => [x, y, r, (a < 0 ? -1 : 1) * v / 100]) : [[.5, .5, .46, v / 100]]; }));
    }
    if (fin === 'paint') parts.push(dial('รอยแปรงแห้ง', 0, 100, 5, Math.round((d.dry ?? (d.t === 'brush' ? .5 : 0)) * 100), (b, v) => b.dry = v / 100));
    parts.push(dial('ความเข้มของลาย', 10, 100, 1, Math.round((d.al ?? (d.t === 'brush' ? .62 : 1)) * 100), (b, v) => b.al = v / 100));
    if (S.back) parts.push(mk('button', { type: 'button', textContent: st.deco ? 'คืนค่าเดิมของลายนี้' : 'เอาลายพื้นหลังออก', onclick: () => { remember('Background pattern'); S.back = null; S.warp = null; if (!st.deco) S.lay = null; relay(); controls(); draw(); thumbs(); } }));
    box.replaceChildren(...parts);
  }
  $('bk-more').addEventListener('toggle', () => $('bk-more').open && backUi());
  $('bk-t').append(new Option('ไม่มี', 'none'), new Option('ของการจัดวางนี้', 'layout'), new Option('ทำเอง', 'mine'), ...DECKS.map(s => new Option(nameOf(s.id), s.id)));
  // Choosing one here changes the background only: the pieces stay put.
  $('bk-t').onchange = e => {
    const s = DECKS.find(k => k.id === e.target.value); if (!s && e.target.value !== 'none') return backUi();
    remember('Background pattern'); S.back = s ? dressed(s) || { ...structuredClone(s.deco), id: s.id } : { t: '' }; S.warp = null; if (s) Object.assign(S, s.look, { clear: false }); const was = S.lay; if (!s || s.deco.k === 'bands' && was !== 'none') S.lay = null;
    was ? compose() : reback(); if (s) $('bk-more').open = true; controls(); draw(); thumbs();
  };
  for (const p of PALS) {
    const b = mk('button', { type: 'button', onclick: () => editBack(k => { S.bg = p[0]; S.band = p[1]; S.clear = false; k.raw = false; if (k.lines) k.lines.forEach((l, i) => i ? l.c = p[1 + i % 3] : delete l.c); if (k.cols) k.cols = k.cols.map((c, i) => p[2 + i] || c); }, true) }, ...p.map(c => { const i = mk('i'); i.style.background = c; return i; }));
    b.setAttribute('aria-label', 'ชุดสี ' + p.join(' ')); $('bk-pals').append(b);
  }

  $('lay').onchange = e => change({ lay: e.target.value === 'free' ? null : e.target.value });
  // Smooth, painted, or made from the person's own stroke.
  function finish(b, k, id) {
    b.fin = k; if (k === 'flat') b.dry = 0; if (k === 'paint' && !b.dry) b.dry = .5;
    if (k === 'mine') { b.stroke = id || (strokeOf(b.stroke) ? b.stroke : strokeBook.keys().next().value); b.raw ??= !manyInks(b); if (id) b.lines?.forEach(l => delete l.k); }
  }
  function strokeUi(d) {
    const row = mk('div', { className: 'strokes' });
    [...strokeBook.values()].forEach((s, i) => {
      const c = newCanvas(72, 96), x = c.getContext('2d'), k = 60 / s.small.img.width; x.imageSmoothingQuality = 'high'; x.drawImage(s.small.img, 6, 0, 60, s.small.H * k);
      const b = mk('button', { type: 'button', onclick: () => editBack(b => finish(b, 'mine', s.id), true) }, c), del = mk('button', { type: 'button', className: 'x', textContent: '×', onclick: () => dropStroke(s) });
      b.setAttribute('aria-pressed', d.stroke === s.id); b.setAttribute('aria-label', 'ใช้เส้นที่ ' + (i + 1)); del.setAttribute('aria-label', 'ลบเส้นที่ ' + (i + 1)); row.append(mk('div', {}, b, del));
    });
    const raw = mk('input', { type: 'checkbox', checked: !!d.raw, onchange: () => editBack(b => b.raw = raw.checked, true) });
    return mk('div', { className: 'fields' }, row, mk('label', { className: 'chk' }, raw, 'ใช้สีที่วาดมา'), mk('small', { textContent: 'ถ้าเลือกสีเอง เครื่องมือจะย้อมเส้นให้ โดยรอยเทียนหรือรอยแปรงยังอยู่' }));
  }
  const keepStrokes = async () => write('strokes', await Promise.all([...strokeBook.values()].map(async s => ({ id: s.id, buf: await s.blob.arrayBuffer() }))));
  async function readStrokes(list) { for (const { id, buf } of list || []) if (!strokeBook.has(id)) try { const s = await strokeFromFile(new Blob([buf], { type: 'image/png' })); if (s) strokeBook.set(id, { ...s, id }); } catch {} }
  const fresh = () => { dropDeco(); kept.key = ''; mini.key = ''; controls(); draw(); thumbs(); };
  function dropStroke(s) {
    const was = [...strokeBook]; strokeBook.delete(s.id); keepStrokes(); fresh();
    toast('ลบเส้นแล้ว ลายที่ใช้เส้นนี้จะกลับเป็นแบบแปรงสี', () => { strokeBook.clear(); for (const [k, v] of was) strokeBook.set(k, v); keepStrokes(); fresh(); });
  }
  async function addStrokes(files) {
    let last = null, bad = 0;
    for (const f of files) {
      if (strokeBook.size >= 12) { toast('เก็บได้ 12 เส้น ลบบางเส้นก่อน'); break; }
      toast('กำลังอ่านเส้น…'); await frame();
      try { const s = await strokeFromFile(f); if (!s) throw 0; last = 's' + Date.now().toString(36) + strokeBook.size; strokeBook.set(last, { ...s, id: last }); } catch { bad++; }
    }
    if (!last) return bad && toast('อ่านเส้นไม่ได้ ให้ส่งออกเป็น PNG พื้นใส รูปละหนึ่งเส้น');
    await keepStrokes(); if (ui.tab !== 'pattern') pickTab('pattern');
    // With no background to put it on yet, the stroke starts life as a stripe.
    if (!isToss(layoutOf(S.style))) change(useLayout('ground-stripe'));
    else if (!scene.deco || typeof scene.deco !== 'object' || !['brush', 'warp', 'blob'].includes(scene.deco.t)) { remember('Background pattern'); S.back = { ...structuredClone(DECKS[0].deco), id: DECKS[0].id }; S.warp = null; reback(); }
    $('bk-more').open = true; editBack(b => { finish(b, 'mine', last); b.raw = !manyInks(b); }, true);
    toast(bad ? `ใช้เส้นใหม่แล้ว อ่านไม่ได้ ${bad} รูป` : 'ใช้เส้นที่คุณวาดแล้ว ลองเปลี่ยนเป็น Gingham หรือ Plaid ได้');
  }
  $('stroke-add').onclick = () => $('stroke-file').click();
  $('stroke-file').onchange = async e => { const l = [...e.target.files]; await addStrokes(l); e.target.value = ''; };

  // ---- the pattern's own colours ----
  const SETS = [['#fff6e3', '#5b2a26', '#a9432f', '#d9774b', '#6f7f4f', '#e8b04a', '#f2d3a0'], ['#fdf3ea', '#4f5d4a', '#7f9468', '#c97b6b', '#e2a48b', '#b9c4a0', '#f3d9c4'], ['#f4f8fb', '#26405e', '#4f7ea8', '#8fb7cf', '#e0876a', '#f0c27a', '#cfe0e8'], ['#fff5f4', '#7a2f4b', '#c4587a', '#e88fa2', '#8a9a5b', '#f2b98a', '#f7d3d6'],
    ['#fff3dc', '#5a3a22', '#c4532d', '#e88b2e', '#3f7f78', '#f2c14e', '#f5dcaa'], ['#f7f2fb', '#40355e', '#7d68a8', '#b59bd0', '#6f9a8d', '#e6a5b8', '#dccfea'], ['#f7f1e6', '#3b2f28', '#7a5a43', '#a9876a', '#8a8b6c', '#c9a982', '#e6d5bb'], ['#eef4ea', '#1f3d33', '#3f6b4f', '#7da06a', '#c9574a', '#e9b44c', '#cfdcae']];
  let ownColours = null, tnLive = false;
  const coloursNow = () => S.tint || { from: ownColours ||= mainColours(motifs), to: [...ownColours], h: 0, s: 1, l: 0 };
  // Only the colours change; every piece stays exactly where it is.
  function editTint(f, end) {
    if (!tnLive) { remember('Colors'); tnLive = true; }
    const t = structuredClone(coloursNow()); f(t); S.tint = plain(t) ? null : t; if (S.tint) scene.tint = S.tint; else delete scene.tint;
    if (end) { calm(); tnLive = false; controls(); draw(); thumbs(); } else soon(() => { dyeQuick = true; try { draw('low'); } finally { dyeQuick = false; } });
  }
  // Picking one colour first settles the sliders into the list, so the colour picked is the colour seen.
  const settle = k => { k.to = finalColours(k); k.h = k.l = 0; k.s = 1; };
  const tnDials = [['Hue', -180, 180, 5, 'h', 1, 0], ['Saturation', 0, 200, 5, 's', 100, 1], ['Lightness', -50, 50, 5, 'l', 100, 0]].map(([name, min, max, step, k, by, d]) => {
    const r = mk('input', { type: 'range', min, max, step }), n = mk('input', { type: 'number', min, max, step, inputMode: 'decimal' }); for (const i of [r, n]) i.setAttribute('aria-label', name);
    r.oninput = () => { n.value = r.value; fillTrack(r); editTint(t => t[k] = r.value / by); }; r.onchange = () => editTint(t => t[k] = r.value / by, true);
    n.onchange = () => editTint(t => t[k] = Math.max(min, Math.min(max, +n.value || 0)) / by, true);
    $('tn-dials').append(mk('div', { className: 'sl' }, mk('span', { textContent: name }), n, r)); return t => { r.value = n.value = Math.round((t[k] ?? d) * by); fillTrack(r); };
  });
  function tintUi() {
    const t = coloursNow(), seen = finalColours(t), dot = c => { const i = mk('i'); i.style.background = c; return i; };
    $('tn-dots').replaceChildren(...t.from.map((c, i) => dot(seen[i]))); $('tn-go').disabled = !motifs.length;
    if (zone() !== 'color') return;
    $('tn').replaceChildren(...t.from.map((c, i) => {
      const p = mk('input', { type: 'color', value: seen[i] }), b = mk('button', { type: 'button', className: 'was', textContent: '↺', disabled: seen[i] === c, onclick: () => editTint(k => { settle(k); k.to[i] = c; }, true) });
      p.setAttribute('aria-label', 'สีลาย ' + (i + 1)); b.setAttribute('aria-label', 'คืนสีเดิม สีที่ ' + (i + 1)); b.style.background = c; b.style.color = hexLab(c)[0] > .62 ? '#2b2b26' : '#fff';
      p.oninput = () => editTint(k => { settle(k); k.to[i] = p.value; }); p.onchange = () => editTint(k => { settle(k); k.to[i] = p.value; }, true);
      return mk('div', { className: 'one' }, p, b);
    }));
    $('tn-note').textContent = t.from.length ? 'ไฟล์ motifs ต้นฉบับไม่ถูกแก้' : 'เพิ่ม motifs เพื่อดูสีของลาย';
    $('tn-off').disabled = !S.tint; $('tn-mix').disabled = t.from.length < 2; tnDials.forEach(f => f(t));
  }
  $('tn-go').onclick = () => { pickSec('color'); $('shelf').scrollIntoView({ block: 'nearest' }); };
  $('tn-off').onclick = () => editTint(t => { t.to = [...t.from]; t.h = t.l = 0; t.s = 1; }, true);
  // Each press moves every colour one place along the list.
  $('tn-mix').onclick = () => editTint(t => t.to = [...t.to.slice(1), t.to[0]], true);
  for (const [paper, ...set] of SETS) {
    const b = mk('button', { type: 'button', onclick: () => editTint(t => { t.to = spreadColours(t.from, set); t.h = t.l = 0; t.s = 1; if ($('tn-bg').checked) { S.bg = paper; S.clear = false; } }, true) }, ...[paper, ...set].map(c => { const i = mk('i'); i.style.background = c; return i; }));
    b.setAttribute('aria-label', 'ชุดสีลาย ' + set.join(' ')); $('tn-sets').append(b);
  }

  // ---- looking closer ----
  const aim = () => {
    const f = $('frame'), room = Math.max(0, (cam.z - 1) / 2 * f.clientWidth); cam.x = Math.max(-room, Math.min(room, cam.x)); cam.y = Math.max(-room, Math.min(room, cam.y));
    $('stage').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; f.classList.toggle('zoomed', cam.z > 1); $('zoom-t').textContent = Math.round(cam.z * 100) + '%'; $('z-out').disabled = cam.z <= .5; $('z-in').disabled = cam.z >= 4;
  };
  let sharpT;
  const zoomTo = (z, x = cam.x * z / cam.z, y = cam.y * z / cam.z) => { cam = { z: Math.max(.5, Math.min(4, z)), x, y }; aim(); clearTimeout(sharpT); sharpT = setTimeout(() => (cam.z > 1.4) !== ($('stage').width > 1300) && draw(), 200); };
  {
    const f = $('frame'), tips = new Map(); let base = null;
    const mid = () => { const l = [...tips.values()], r = f.getBoundingClientRect(), c = l.reduce((s, p) => [s[0] + p[0] / l.length, s[1] + p[1] / l.length], [0, 0]); return { x: c[0] - r.left - r.width / 2, y: c[1] - r.top - r.height / 2, d: l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) : 0 }; };
    const again = () => { base = tips.size ? { ...cam, m: mid() } : null; };
    // While a piece is selected its own handles are in charge; otherwise the fingers move the view.
    f.addEventListener('pointerdown', e => { if (ui.edit && sel >= 0) return; tips.set(e.pointerId, [e.clientX, e.clientY]); if (!ui.edit && cam.z > 1) try { f.setPointerCapture(e.pointerId); } catch {} again(); });
    f.addEventListener('pointermove', e => {
      if (!tips.has(e.pointerId)) return; tips.set(e.pointerId, [e.clientX, e.clientY]);
      const m = mid(), z = m.d && base.m.d ? Math.max(1, Math.min(4, base.z * m.d / base.m.d)) : cam.z, k = z / base.z;
      if (z > 1 || m.d) zoomTo(z, m.x - (base.m.x - base.x) * k, m.y - (base.m.y - base.y) * k);
    });
    for (const n of ['pointerup', 'pointercancel']) f.addEventListener(n, e => { if (tips.delete(e.pointerId)) again(); });
    f.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomTo(cam.z * Math.exp(-e.deltaY / 300)); }, { passive: false });
  }
  const setView = v => { ui.view = v; if (v !== 1) { ui.again = v; ui.edit = false; } sel = -1; cam = { z: 1, x: 0, y: 0 }; if (ui.tab !== 'pattern') pickTab('pattern'); else controls(); draw(); };

  // ---- variations ----
  const LOCKS = { style: 'การจัดวาง', rep: 'แบบการต่อลาย', scale: 'ขนาดชิ้น', den: 'ความหนาแน่นและระยะห่าง', rot: 'การหมุน', tiers: 'ลำดับชิ้นใหญ่เล็ก', bg: 'สีพื้นหลัง' };
  const locked = { style: true, rep: true, scale: false, den: false, rot: false, tiers: false, bg: true };
  let many = 6, vars = [], varRun = 0;
  const any = l => l[Math.floor(Math.random() * l.length)], between = (a, b, step) => Math.round((a + Math.random() * (b - a)) / step) * step;
  function newVar() {
    const s = { ...S, seed: 1 + Math.floor(Math.random() * 999999) };
    if (!locked.style) Object.assign(s, useLayout(any(PICKS.flatMap(g => locked.bg && g === PICKS[1] ? [] : g[1])).id), locked.bg ? { bg: S.bg, band: S.band, clear: S.clear, back: S.back, warp: S.warp, lay: null } : {}, { ...(locked.rot ? { rot: S.rot } : {}) });
    const st = layoutOf(s.style);
    if (!locked.rep && isToss(st)) s.rep = any(['straight', 'straight', 'drop', 'brick', 'diamond', 'mirror', 'pg', 'p4']);
    if (!locked.scale) s.scale = between(.7, 1.45, .05);
    if (!locked.den) { s.gap = between(1, 4, .5); s.den = between(.7, 1.4, .05); }
    if (!locked.rot) s.rot = any([0, 15, 30, 60, 90, 180]);
    if (!locked.tiers) { s.hero = between(.5, 1.8, .1); s.vary = between(0, .45, .05); }
    if (!locked.bg) { s.bg = any(BGS); s.clear = false; }
    return { S: s, scene: makeScene(motifs, s, structuredClone(scene.items.filter(i => i.l))) };
  }
  const usable = v => v.scene.items.every(i => byId[i.m]);
  function varCard(v, kind) {
    const d = document.createElement('div'), c = newCanvas(420, 420), t = document.createElement('small'), row = document.createElement('div');
    d.className = 'var' + (kind === 'now' ? ' now' : ''); row.className = 'row';
    const T = 210, tile = renderTile(T, v.scene, byId, { bg: v.S.clear ? null : v.S.bg, band: v.S.band }), x = c.getContext('2d');
    for (const i of [0, T]) for (const j of [0, T]) x.drawImage(tile, i, j);
    t.textContent = (kind === 'now' ? 'ลายที่เปิดอยู่ · ' : '') + `${nameOf(v.S.style)} · ${v.S.seed}`;
    const act = (name, f, go) => { const b = document.createElement('button'); b.textContent = name; if (go) b.className = 'go'; b.onclick = f; row.append(b); return b; };
    const use = () => { remember('Variation'); S = { ...S0, ...v.S }; scene = structuredClone(v.scene); sel = -1; pickTab('pattern'); draw(); thumbs(); toast('ใช้ลายนี้แล้ว กดย้อนกลับได้ถ้าเปลี่ยนใจ'); };
    if (kind !== 'now') act('ใช้ลายนี้', use, true);
    if (kind !== 'saved') act('เก็บไว้', e => { if (saves.length >= 24) return toast('เก็บได้ 24 ลาย ลบบางลายก่อน'); saves = [structuredClone(v), ...saves]; e.target.disabled = true; e.target.textContent = 'เก็บแล้ว'; keep(); listSaves(); });
    if (kind === 'new') act('สุ่มช่องนี้', () => { const i = vars.indexOf(v); vars[i] = newVar(); d.replaceWith(varCard(vars[i], 'new')); });
    if (kind === 'saved') act('ลบ', () => { const old = saves; saves = saves.filter(s => s !== v); keep(); listSaves(); toast('ลบแล้ว', () => { saves = old; keep(); listSaves(); }); });
    d.append(c, t, row); return d;
  }
  function listSaves() {
    const good = saves.filter(usable); $('saves').replaceChildren(...good.map(v => varCard(v, 'saved')));
    $('saves-note').textContent = !saves.length ? 'กดเก็บไว้ที่ลายไหนก็ได้ ลายจะอยู่กับโปรเจกต์นี้' : good.length < saves.length ? `${saves.length - good.length} ลายแสดงไม่ได้ เพราะ motif ที่ใช้ถูกลบไปแล้ว` : '';
  }
  async function explore(fresh) {
    const run = ++varRun;
    $('vars').replaceChildren(); listSaves();
    if (!motifs.length) { $('saves-note').textContent = 'เพิ่ม motifs ในแท็บทำลายก่อน'; return; }
    if (fresh) vars = [];
    vars = vars.filter(usable).slice(0, many);
    $('vars').append(varCard({ S: { ...S }, scene: structuredClone(scene) }, 'now'));
    for (let i = 0; i < many; i++) { await frame(); if (run !== varRun) return; vars[i] ||= newVar(); $('vars').append(varCard(vars[i], 'new')); }
  }
  function change(patch, again = true) {
    const k = Object.keys(patch); remember('style' in patch ? nameOf(patch.style) : { seed: 'Shuffle', bg: 'Background', band: 'Background', clear: 'Background', rep: 'Repeat' }[k[0]] || DIALS.find(d => d[0] === k[0])?.[1] || 'Edit');
    Object.assign(S, patch);
    if (again) compose();
    controls(); draw(); thumbs();
  }

  function listMotifs() {
    const box = $('motifs'); box.replaceChildren();
    byId = Object.fromEntries(motifs.map(m => [m.id, m])); ownColours = null;
    for (const m of motifs) {
      const d = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), c = newCanvas(m.thumb.width, m.thumb.height), t = document.createElement('i');
      d.className = 'motif'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'ลบชิ้นนี้');
      c.getContext('2d').drawImage(m.thumb, 0, 0);
      t.textContent = ROLES[m.role]; t.hidden = m.role === 'normal'; b.setAttribute('aria-label', 'Motif ' + (motifs.indexOf(m) + 1) + ' ' + ROLES[m.role]);
      b.append(c, t); d.append(b, x); box.append(d);
      b.onclick = () => { const k = Object.keys(ROLES); m.role = k[(k.indexOf(m.role) + 1) % 3]; motifsChanged(); };
      x.onclick = () => { const old = motifs; motifs = motifs.filter(o => o !== m); motifsChanged(); toast('ลบ motif แล้ว', () => { motifs = old; motifsChanged(); }); };
    }
    $('motif-note').textContent = !motifs.length ? 'ยังไม่มี motifs' : motifs[0].sample ? 'รูปทรงชั่วคราวไว้ดูโครงลาย จะหายไปเมื่อคุณเพิ่ม motifs ของคุณ' : `${motifs.length} ชิ้น เก็บไว้ในเบราว์เซอร์ของเครื่องนี้`;
  }
  // Old layouts point at motifs that may be gone, so the history starts again here.
  function motifsChanged() { past = []; future = []; listMotifs(); S.tint = carryTint(S.tint, motifs); compose(); controls(); draw(); thumbs(); keepMotifs(); }

  async function addFiles(files) {
    files = [...files].filter(f => f.type.startsWith('image/') || /\.(png|jpe?g|webp|heic)$/i.test(f.name));
    if (!files.length) return;
    let added = [], failed = 0;
    for (const f of files) {
      toast(`กำลังอ่าน ${added.length + failed + 1} จาก ${files.length} รูป`);
      try { const got = await readMotifs(f, $('split').checked); got.length ? added.push(...got) : failed++; } catch { failed++; }
      await frame();
    }
    if (added.length) { motifs = motifs.filter(m => !m.sample).concat(added); motifsChanged(); }
    toast(failed ? `เพิ่มแล้ว ${added.length} ชิ้น อ่านไม่ได้ ${failed} รูป ลอง export เป็น PNG` : `เพิ่มแล้ว ${added.length} ชิ้น`);
  }

  // ---- moving pieces by hand ----
  const at = e => { const r = $('stage').getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const sizeOf = it => { const m = byId[it.m], k = it.s / Math.max(m.w, m.h); return [m.w * k, m.h * k]; };
  // Every place a piece shows up on the tile, wrapped edges and repeat copies included.
  const spots = it => copiesOf(it, scene.rep).flatMap(c => [-1, 0, 1].flatMap(p => [-1, 0, 1].map(q => ({ ...c, x: c.x + p, y: c.y + q }))));
  function hit([x, y]) {
    for (let i = scene.items.length - 1; i >= 0; i--) {
      const it = scene.items[i], [w, h] = sizeOf(it), c = Math.cos(-it.r), s = Math.sin(-it.r);
      for (const o of spots(it)) {
        const [dx, dy] = turnBack(o.M, x - o.x, y - o.y);
        if (Math.abs(dx * c - dy * s) < Math.max(.025, w / 2) && Math.abs(dx * s + dy * c) < Math.max(.025, h / 2)) return [i, o];
      }
    }
    return [-1, null];
  }
  const handleAt = ([x, y]) => {
    const it = scene.items[sel]; if (!it || it.l) return null;
    const [w, h] = sizeOf(it), c = Math.cos(it.r), s = Math.sin(it.r), hx = w / 2 * c - h / 2 * s, hy = w / 2 * s + h / 2 * c, near = 22 / $('stage').getBoundingClientRect().width;
    return spots(it).find(o => { const [a, b] = turnBy(o.M, hx, hy); return Math.hypot(x - o.x - a, y - o.y - b) < near; }) || null;
  };
  const size = s => Math.max(.03, Math.min(.9, s));
  let drag = null;
  const fingers = new Map(), stage = $('stage');
  const start = (kind, o, a, b) => { const it = scene.items[sel]; drag = { kind, o, a, b, x: it.x, y: it.y, s: it.s, r: it.r, moved: false }; };
  stage.onpointerdown = e => {
    if (!ui.edit) return;
    const p = at(e); fingers.set(e.pointerId, p);
    try { stage.setPointerCapture(e.pointerId); } catch {}
    if (fingers.size === 2 && scene.items[sel] && !scene.items[sel].l) { const [a, b] = [...fingers.values()], was = drag?.moved; start('pinch', drag?.o || { M: I }, a, b); drag.moved = !!was; return; }
    if (fingers.size > 1) return;
    const grip = handleAt(p);
    if (grip) start('turn', grip, [grip.x, grip.y], p);
    else {
      const [i, o] = hit(p); sel = i; drag = null;
      if (i >= 0 && !scene.items[i].l) start('move', o, p);
    }
    controls(); draw(true);
  };
  stage.onpointermove = e => {
    if (!fingers.has(e.pointerId)) return;
    const p = at(e); fingers.set(e.pointerId, p);
    const it = scene.items[sel]; if (!drag || !it) return;
    const { kind, o, a, b } = drag; if (kind === 'pinch' && fingers.size < 2) return;
    if (!drag.moved) { const from = kind === 'turn' ? b : kind === 'move' ? a : null; if (from && Math.hypot(p[0] - from[0], p[1] - from[1]) < .006) return; remember(kind === 'move' ? 'Move piece' : 'Turn / resize'); drag.moved = true; }
    if (kind === 'move') { const [mx, my] = turnBack(o.M, p[0] - a[0], p[1] - a[1]); it.x = frac(drag.x + mx); it.y = frac(drag.y + my); }
    else {
      // The corner handle turns and resizes around the piece's centre; two fingers do the same.
      const [c, d] = kind === 'turn' ? [a, p] : [...fingers.values()], v0 = [b[0] - a[0], b[1] - a[1]], v1 = [d[0] - c[0], d[1] - c[1]];
      it.s = size(drag.s * Math.hypot(...v1) / Math.max(.005, Math.hypot(...v0)));
      it.r = drag.r + (Math.atan2(v1[1], v1[0]) - Math.atan2(v0[1], v0[0])) * (o.M[0] * o.M[3] - o.M[1] * o.M[2]);
    }
    soon(() => draw(true));
  };
  stage.onpointerup = stage.onpointercancel = e => {
    fingers.delete(e.pointerId);
    const moved = drag?.moved; drag = null;
    if (moved) { calm(); controls(); draw(); }
  };
  const tweak = f => () => { const it = scene.items[sel]; if (!it) return; remember(); f(it); controls(); draw(); };
  const reorder = to => tweak(it => { scene.items.splice(sel, 1); to ? scene.items.push(it) : scene.items.unshift(it); sel = to ? scene.items.length - 1 : 0; });
  $('e-big').onclick = tweak(it => it.s = size(it.s * 1.1));
  $('e-small').onclick = tweak(it => it.s = size(it.s / 1.1));
  $('e-left').onclick = tweak(it => it.r -= Math.PI / 12);
  $('e-right').onclick = tweak(it => it.r += Math.PI / 12);
  $('e-flip').onclick = tweak(it => it.f = !it.f);
  $('e-copy').onclick = tweak(it => { scene.items.push({ ...it, x: frac(it.x + .06), y: frac(it.y + .06) }); sel = scene.items.length - 1; });
  $('e-swap').onclick = tweak(it => it.m = motifs[(motifs.findIndex(m => m.id === it.m) + 1) % motifs.length].id);
  $('e-front').onclick = reorder(true);
  $('e-back').onclick = reorder(false);
  $('e-fade').onclick = tweak(it => it.o = { 1: .75, .75: .5, .5: .25 }[it.o ?? 1] || 1);
  $('e-lock').onclick = tweak(it => { it.l = !it.l; toast(it.l ? 'ล็อกแล้ว ชิ้นนี้จะอยู่ที่เดิมแม้กดสุ่มใหม่' : 'ปลดล็อกแล้ว'); });
  $('e-free').onclick = () => { remember(); scene.items.forEach(it => it.l = false); controls(); draw(); };
  $('e-del').onclick = tweak(() => { scene.items.splice(sel, 1); sel = -1; });
  $('e-add').onclick = () => {
    if (!motifs.length) return toast('เพิ่ม motifs ก่อน');
    remember('Add piece');
    const used = m => scene.items.filter(it => it.m === m.id).length, m = motifs.reduce((a, b) => used(b) < used(a) ? b : a);
    scene.items.push({ m: m.id, x: .5, y: .5, s: .18, r: 0 }); sel = scene.items.length - 1; controls(); draw();
  };
  // ---- mockups ----
  // The many small pictures share one tile, scaled down.
  let mini = { key: '', tile: null };
  const tileFor = T => {
    if (T > 300) return renderTile(T, scene, byId, look());
    const key = JSON.stringify([scene, look()]); if (mini.key !== key) mini = { key, tile: renderTile(600, scene, byId, look(), true) };
    const c = padCanvas(T, T, true), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(mini.tile, 0, 0, T, T); return c;
  };
  const dress = label => ({ tint: S.tint, zoom: ui.zoom, backdrop: ui.backdrop, tone: ui.tone, label: label && ui.label, motifs, paper: S.bg });
  let mockRun = 0, busy = Promise.resolve();
  const failed = e => { console.error(e); toast('สร้างภาพสินค้าไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'); };
  function drawMock(all = true) {
    const run = ++mockRun;
    if (all) for (const k in cards) done.delete(cards[k].card);
    busy = busy.then(async () => {
      if (run !== mockRun) return;
      const wait = setTimeout(() => toast('กำลังโหลดรูปสินค้า…'), 500), c = $('mock');
      let out; try { out = await renderPicture(pic(), 1200, tileFor, dress(true)); } finally { clearTimeout(wait); }
      if (run !== mockRun) return;
      c.width = out.width; c.height = out.height; c.getContext('2d').drawImage(out, 0, 0);
      await smallMocks(run);
    }).catch(failed);
    return busy;
  }
  async function smallMocks(run) {
    for (;;) {
      const m = PICS.find(p => near.has(cards[p.id].card) && !done.has(cards[p.id].card)); if (!m) return;
      await frame();
      if (run !== mockRun || ui.tab !== 'mock') return;
      const t = await renderPicture(m, 260, tileFor, dress(false)), k = $('mk-' + m.id);
      k.width = t.width; k.height = t.height; k.getContext('2d').drawImage(t, 0, 0); done.add(cards[m.id].card);
    }
  }
  const moreMocks = () => { busy = busy.then(() => smallMocks(mockRun)).catch(failed); };
  function pickTab(t) {
    ui.tab = t;
    main.dataset.mode = t; $('right').hidden = t !== 'pattern'; $('panel-mock').hidden = t !== 'mock'; $('panel-explore').hidden = $('explore').hidden = t !== 'explore'; $('view').hidden = t === 'explore';
    $('frame').hidden = $('bar-pattern').hidden = $('info').hidden = t !== 'pattern'; $('mock').hidden = t !== 'mock';
    controls();
    if (t === 'mock') drawMock(); else if (t === 'explore') explore();
  }

  // ---- saving ----
  let downloads = null, ready = null;
  try { window.claude?.use?.('downloads').then(d => downloads = d, () => {}); } catch {}

  function offer(blob, name, title, text) {
    if (ready) URL.revokeObjectURL(ready.url);
    ready = { blob, name, url: URL.createObjectURL(blob) };
    $('done-t').textContent = title; $('done-p').textContent = text; const pic = blob.type.startsWith('image/'); $('done-img').hidden = $('done-tip').hidden = !pic; if (pic) $('done-img').src = ready.url; $('done').showModal();
  }
  const mb = b => (b.size / 1048576).toFixed(1) + ' MB';
  async function working(btn, f) {
    const t = btn.textContent; btn.disabled = true; btn.textContent = 'กำลังสร้างไฟล์…'; await frame(); await frame();
    try { await f(); } catch (e) { console.error(e); toast(e.say || 'สร้างไฟล์ไม่สำเร็จ ลองเลือกขนาดเล็กลง'); }
    btn.disabled = false; btn.textContent = t;
  }
  const outSize = () => $('size').value === 'custom' ? Math.round(Math.max(500, Math.min(6000, +$('size-c').value || 3600))) : +$('size').value;
  const fileName = () => ($('name').value.trim() || project().name).replace(/[\\/:*?"<>|\s]+/g, '-');
  // The final file is drawn again at full size, checked, and only then encoded.
  function finalTile(T, bg) {
    if (!canDraw(T, T)) throw Object.assign(new Error('size'), { say: `เครื่องนี้สร้างภาพ ${T} px ไม่ได้ ลองเลือก 4096 หรือเล็กกว่า` });
    const lk = { ...look(), bg }, tile = renderTile(T, scene, byId, lk), r = checkSeams(tile, scene, byId, lk);
    if (!r.ok) { report(r); tile.width = 1; throw Object.assign(new Error('seam'), { say: 'รอยต่อไม่ผ่าน จึงยังไม่สร้างไฟล์ กดสุ่มใหม่แล้วลองอีกครั้ง' }); }
    return tile;
  }
  async function encode(c, type, dpi) {
    let flat = c;
    if (type === 'image/jpeg') { flat = newCanvas(c.width, c.height); const x = flat.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); }
    const raw = await toBlob(flat, type, .95); if (flat !== c) flat.width = 1; dropDeco(); dropDyed();
    if (!raw) throw new Error('no blob');
    if (raw.type !== type) throw Object.assign(new Error('type'), { say: 'เบราว์เซอร์นี้สร้าง WebP ไม่ได้ ให้เลือก PNG หรือ JPG' });
    return dpi && type !== 'image/webp' ? withDpi(raw, dpi) : raw;
  }
  const stretched = T => new Set(scene.items.filter(it => it.s * T > Math.max(byId[it.m].w, byId[it.m].h) * 1.2).map(it => it.m)).size;
  $('study').onclick = () => {
    if (!motifs.length) return toast('เพิ่ม motifs ก่อน');
    const T = outSize(), st = layoutOf(S.style), q = studyScene(scene, byId), seam = checkSeams(renderTile(1000, scene, byId, look()), scene, byId, look()), out = [], say = (warn, t) => out.push([warn, t]), pc = v => Math.round(v * 100) + '%';
    say(!seam.ok, seam.ok ? 'รอยต่อผ่านทั้ง 4 ขอบและ 4 มุม' : `รอยต่อไม่ตรง ${seam.bad} จุด`);
    const meant = (S.over ?? st.over ?? 0) > 0;
    if (q.overlaps) say(!meant, `มี ${q.overlaps} ชิ้นที่ซ้อนกัน` + (meant ? ' ตามค่าที่ตั้งไว้' : ' ใช้ "ย้ายชิ้นเอง" ขยับออก หรือปล่อยไว้ถ้าตั้งใจ'));
    if (q.hole > .3) say(true, `มีช่องว่างใหญ่ กว้างราว ${pc(q.hole)} ของผืน เมื่อต่อลายอาจเห็นเป็นจังหวะโล่งซ้ำๆ`);
    if (q.cover > .68) say(true, `ลายแน่นมาก พื้นที่ถูกปิด ${pc(q.cover)} ลองเพิ่มระยะห่าง`); else say(false, `ชิ้นลายปิดพื้นที่ ${pc(q.cover)} ของผืน`);
    if (q.uneven > .4) say(true, 'น้ำหนักลายไม่เท่ากันในแต่ละส่วนของผืน เมื่อต่อซ้ำอาจเห็นเป็นแถบเข้มและจาง');
    if (motifs.length > 3 && q.top?.share > .45) say(true, `มี motif เดียวที่ใช้ถึง ${pc(q.top.share)} ของชิ้นทั้งหมด คนดูอาจจับจังหวะซ้ำได้ง่าย`);
    if (q.unused) say(false, `มี ${q.unused} motif ที่ยังไม่ได้ใช้ในลายนี้`);
    const dir = scene.items.reduce((s, i) => [s[0] + Math.cos(i.r), s[1] + Math.sin(i.r)], [0, 0]);
    if (['straight', 'drop', 'drop3', 'drop4', 'brick', 'brick3', 'brick4', 'diamond', 'pm', 'cm'].includes(scene.rep) && Math.hypot(...dir) / scene.items.length > .85) say(false, 'ลายนี้มีด้านบนชัดเจน ควรบอกคนซื้อ เพราะต้องวางผ้าทิศเดียวกันตอนตัด');
    const n = stretched(T); if (n) say(true, `มี ${n} motif ที่ถูกขยายเกินขนาดรูปจริงเมื่อส่งออกที่ ${T} px อาจดูไม่คม`);
    $('findings').replaceChildren(...out.map(([w, t]) => { const li = document.createElement('li'); if (w) li.className = 'warn'; li.textContent = (w ? 'ควรดู: ' : '') + t; return li; }));
  };
  $('save').onclick = () => working($('save'), async () => {
    if (!motifs.length) return toast('เพิ่ม motifs ก่อน');
    const T = outSize(), fmt = $('fmt').value, dpi = +$('dpi').value, tile = finalTile(T, S.clear && fmt !== 'jpg' ? null : S.bg), blob = await encode(tile, { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[fmt], dpi), n = stretched(T);
    tile.width = 1;
    offer(blob, `${fileName()}-${T}.${fmt}`, 'ลายพร้อมใช้ รอยต่อสนิท', `${T} × ${T} px, ` + (fmt === 'webp' ? 'WebP เก็บค่า DPI ไม่ได้, ' : `${dpi} DPI (พิมพ์ได้ ${(T / dpi).toFixed(1)} นิ้ว), `) + mb(blob) + (n ? ` มี ${n} motif ที่ถูกขยายเกินขนาดรูปจริง อาจดูไม่คม ให้ใช้รูปที่ใหญ่ขึ้นหรือลดขนาดชิ้น` : ''));
  });
  $('save-zip').onclick = () => working($('save-zip'), async () => {
    if (!motifs.length) return toast('เพิ่ม motifs ก่อน');
    const T = outSize(), dpi = +$('dpi').value, name = fileName(), files = [], jobs = [];
    const tileJob = (bg, type, end) => async () => { const c = finalTile(T, bg); files.push({ name: `${name}-${end}`, blob: await encode(c, type, dpi) }); c.width = 1; };
    if ($('z-png').checked) jobs.push(tileJob(S.bg, 'image/png', `${T}.png`));
    if ($('z-jpg').checked) jobs.push(tileJob(S.bg, 'image/jpeg', `${T}.jpg`));
    if ($('z-clear').checked) jobs.push(tileJob(null, 'image/png', `transparent-${T}.png`));
    if ($('z-prev').checked) jobs.push(async () => { const t = renderTile(1000, scene, byId, { ...look(), bg: S.bg }), c = newCanvas(2000, 2000), x = c.getContext('2d'); for (const i of [0, 1000]) for (const j of [0, 1000]) x.drawImage(t, i, j); files.push({ name: `${name}-repeat-preview.jpg`, blob: await encode(c, 'image/jpeg') }); c.width = 1; });
    if ($('z-mock').checked) for (const id of ui.favs) jobs.push(async () => { const mk = PICS.find(m => m.id === id), c = await renderPicture(mk, 2400, t => renderTile(t, scene, byId, look()), dress(true)); files.push({ name: `mockups/${name}-${id}.jpg`, blob: await encode(c, 'image/jpeg') }); c.width = 1; });
    if (!jobs.length) return toast($('z-mock').checked ? 'ยังไม่มีภาพใน Favorites' : 'เลือกอย่างน้อยหนึ่งไฟล์');
    for (const [i, job] of jobs.entries()) { $('save-zip').textContent = `กำลังสร้าง ${i + 1}/${jobs.length}…`; await frame(); await frame(); await job(); }
    const zip = await makeZip(files);
    offer(zip, name + '.zip', 'ชุดไฟล์พร้อมแล้ว', `${files.length} ไฟล์, ${mb(zip)}` + ($('z-mock').checked && !ui.favs.length ? ' ไม่มี mockup ในชุดนี้ เพราะยังไม่ได้แตะ ♡ ภาพไหนไว้' : '') + (zip.size > 20 * 1048576 ? ' ใหญ่กว่า 20 MB ซึ่งเกินขนาดต่อไฟล์ที่ Etsy รับ ให้แยก ZIP หรือลดขนาดภาพ' : ''));
  });
  $('save-mock').onclick = () => working($('save-mock'), async () => {
    const mk = pic(), out = await renderPicture(mk, 2400, T => renderTile(T, scene, byId, look()), dress(true));
    const blob = await toBlob(out, 'image/jpeg', .92);
    offer(blob, `mockup-${mk.id}-${S.style}.jpg`, 'ภาพสินค้าพร้อมใช้', `${out.width} × ${out.height} px, ${mb(blob)}`);
  });
  $('done-save').onclick = async () => {
    const { blob, name, url } = ready;
    if (downloads) {
      try { await downloads.save({ filename: name, data: blob }); $('done').close(); toast('บันทึกแล้ว'); }
      catch (e) { toast(e?.code === 'declined' ? 'ยังไม่ได้บันทึก' : blob.type.startsWith('image/') ? 'บันทึกจากปุ่มไม่ได้ ให้แตะภาพค้างไว้แล้วเลือกบันทึก' : 'บันทึกจากปุ่มไม่ได้ ลองเปิดลิงก์นี้ใน Safari หรือ Chrome'); }
      return;
    }
    if (window.claude) return toast('ปุ่มบันทึกยังไม่พร้อม รอสักครู่แล้วลองอีกครั้ง');
    const file = new File([blob], name, { type: blob.type });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  };
  $('done-x').onclick = () => $('done').close();

  // ---- wiring ----
  for (const [name, list] of PICKS) { const g = document.createElement('optgroup'); g.label = name; for (const p of list) g.append(new Option(p.th, p.id)); $('comp').append(g); }
  $('comp').append(Object.assign(new Option('', ''), { id: 'comp-old', hidden: true }));
  $('comp').onchange = e => takeLayout(e.target.value);
  for (const b of $('secs').querySelectorAll('button')) b.onclick = () => pickSec(b.dataset.s);
  // Composition is a page of its own only on phones; anywhere wider it is always in view.
  { const wide = matchMedia('(min-width:740px)'); wide.onchange = () => wide.matches && zone() === 'adj' && pickSec('motif'); } pickSec('motif');
  $('focus').onclick = () => { $('focus').setAttribute('aria-pressed', main.classList.toggle('focus')); aim(); };
  addEventListener('resize', () => aim());
  $('z-in').onclick = () => zoomTo(cam.z * 1.25); $('z-out').onclick = () => zoomTo(cam.z / 1.25); $('zoom-t').onclick = () => zoomTo(1, 0, 0);
  $('hand').onclick = () => { ui.edit = false; sel = -1; controls(); draw(true); };
  $('tab-tile').onclick = $('ex-back').onclick = () => setView(1); $('tab-repeat').onclick = () => setView(ui.again); $('vn').onchange = e => setView(e.target.value === 'seam' ? 'seam' : +e.target.value);
  $('to-export').onclick = () => { controls(); $('export').showModal(); }; $('x-close').onclick = () => $('export').close(); $('count').onclick = () => $('proj').click();  $('recipe').onclick = () => {
    const { seed, clear, tint, ...keepS } = S, name = `${nameOf(S.style)} ${shelf.mine.length + 1}`;
    shelf.mine = [{ id: 'my-' + Date.now().toString(36), name, S: keepS }, ...shelf.mine]; keepShelf(); fillLibrary(); toast(`เก็บสูตร "${name}" แล้ว ดูได้ที่ท้าย Layouts`);
  };
  const wear = k => { document.documentElement.dataset.look = k; $('look').value = k; };
  $('look').onchange = e => { wear(e.target.value); write('look', e.target.value); };
  for (const n of [4, 6, 9, 12]) { const b = document.createElement('button'); b.textContent = n + ' แบบ'; b.setAttribute('aria-pressed', n === many); b.onclick = () => { many = n; for (const o of $('counts').children) o.setAttribute('aria-pressed', o === b); explore(); }; $('counts').append(b); }
  for (const k in LOCKS) { const l = document.createElement('label'), i = document.createElement('input'); l.className = 'chk'; i.type = 'checkbox'; i.checked = locked[k]; i.onchange = () => locked[k] = i.checked; l.append(i, LOCKS[k]); $('locks').append(l); }
  $('gen').onclick = () => explore(true);
  $('tab-explore').onclick = () => pickTab('explore');
  for (const c of BGS) {
    const b = document.createElement('button'); b.className = 'sw'; b.dataset.c = c; b.style.background = c; b.setAttribute('aria-label', 'พื้นหลัง ' + c);
    b.onclick = () => change({ bg: c, clear: false }, false); $('bgs').append(b);
  }
  for (const i of [0, 8, 9, 10]) { const o = $('bgs').children[i], b = o.cloneNode(); b.onclick = o.onclick; $('quick').append(b); }
  const cards = {};
  for (const m of PICS) {
    const card = document.createElement('div'), b = document.createElement('button'), h = document.createElement('button'), c = newCanvas(260, 260), t = document.createElement('span');
    c.id = 'mk-' + m.id; t.textContent = m.th; b.id = 'mb-' + m.id; b.append(c, t);
    card.className = 'card'; card.dataset.mock = 1; cards[m.id] = { card, h }; sight.observe(card); h.className = 'fav'; h.onclick = () => favorite(m); card.append(b, h);
    b.onclick = () => { ui.mock = m.id; markMock(); keep(); drawMock(false); };
  }
  // A favourite's card moves up to its own shelf, and back to its usual place when the heart is taken off.
  const shelve = () => {
    for (const m of PICS) {
      const on = ui.favs.includes(m.id), { card, h } = cards[m.id];
      $(on ? 'favs' : m.draw ? 'covers' : 'mocks').append(card);
      h.textContent = on ? '♥' : '♡'; h.setAttribute('aria-pressed', on); h.setAttribute('aria-label', (on ? 'เอาออกจาก Favorites: ' : 'เพิ่มใน Favorites: ') + m.th);
    }
    $('fav-note').hidden = ui.favs.length > 0;
  };
  function favorite(m) {
    const on = !ui.favs.includes(m.id), mark = $(m.draw ? 'covers' : 'mocks').parentElement, y = mark.getBoundingClientRect().top;
    ui.favs = on ? [...ui.favs, m.id] : ui.favs.filter(i => i !== m.id);
    shelve(); keep();
    if (on) scrollBy(0, mark.getBoundingClientRect().top - y); // keep the list still under the finger
    toast(on ? 'เพิ่มใน Favorites แล้ว' : 'เอาออกจาก Favorites แล้ว');
  }
  shelve();
  const POS = { 't-l': 'บนซ้าย', 't-c': 'บนกลาง', 't-r': 'บนขวา', 'c-c': 'ตรงกลาง', 'b-l': 'ล่างซ้าย', 'b-c': 'ล่างกลาง', 'b-r': 'ล่างขวา' };
  const LOOKS = { none: 'สีเดิม', warm: 'อบอุ่น', autumn: 'ใบไม้ร่วง', film: 'ฟิล์มนุ่ม' };
  const SHAPES = { none: 'ไม่มี', circle: 'วงกลม', plate: 'แผ่นป้าย', band: 'แถบยาว' };
  const markMock = () => {
    PICS.forEach(m => $('mb-' + m.id).setAttribute('aria-pressed', m.id === ui.mock));
    const can = !!pic().draw || !!pic().bg;
    [...$('walls').children].forEach(b => { b.setAttribute('aria-pressed', (b.dataset.c || null) === ui.backdrop); b.disabled = !can; });
    $('wall').disabled = !can; if (ui.backdrop) $('wall').value = ui.backdrop;
    $('wall-note').textContent = !can ? 'ภาพนี้ลายเต็มพื้นที่ จึงไม่มีฉากหลังให้เปลี่ยนสี' : ['c-full', 'c-close', 'c-repeat'].includes(ui.mock) ? 'ภาพนี้ลายเต็มพื้นที่ ถ้าจะเปลี่ยนสีพื้นของลาย ให้ไปที่แท็บทำลาย' : 'แสงและเงาของรูปถ่ายยังอยู่เหมือนเดิม';
    for (const k in LOOKS) { $('lk-' + k).setAttribute('aria-pressed', ui.tone === k); $('lk-' + k).disabled = !!pic().draw; }
    for (const k in SHAPES) $('ls-' + k).setAttribute('aria-pressed', ui.label.shape === k);
    $('label-more').hidden = ui.label.shape === 'none';
    $('l-title').value = ui.label.title; $('l-lines').value = ui.label.lines; $('l-color').value = ui.label.color; $('l-pos').value = ui.label.pos; $('l-font').value = ui.label.font;
  };
  const wall = c => { ui.backdrop = c; markMock(); keep(); drawMock(); };
  const label = patch => { Object.assign(ui.label, patch); keep(); drawMock(false); };
  {
    const b = document.createElement('button'); b.textContent = 'สีเดิม'; b.onclick = () => wall(null); $('walls').append(b);
    for (const c of WALLS) { const s = document.createElement('button'); s.className = 'sw'; s.dataset.c = c; s.style.background = c; s.setAttribute('aria-label', 'สีฉาก ' + c); s.onclick = () => wall(c); $('walls').append(s); }
    for (const k in LOOKS) { const s = document.createElement('button'); s.id = 'lk-' + k; s.textContent = LOOKS[k]; s.onclick = () => { ui.tone = k; markMock(); keep(); drawMock(); }; $('looks').append(s); }
    for (const k in SHAPES) { const s = document.createElement('button'); s.id = 'ls-' + k; s.textContent = SHAPES[k]; s.onclick = () => { label({ shape: k }); markMock(); }; $('shapes').append(s); }
    for (const k in POS) $('l-pos').append(new Option(POS[k], k));
    let t; const typed = f => e => { clearTimeout(t); ui.label[f] = e.target.value; t = setTimeout(() => label({}), 250); };
    $('l-title').oninput = typed('title'); $('l-lines').oninput = typed('lines');
    $('l-color').onchange = e => label({ color: e.target.value }); $('l-pos').onchange = e => label({ pos: e.target.value });
    $('l-font').onchange = e => label({ font: e.target.value });
    $('wall').onchange = e => wall(e.target.value);
  }
  $('tab-mock').onclick = () => pickTab('mock');
  for (const [name, keys] of [['พื้นฐาน', ['straight', 'drop', 'brick', 'diamond', 'mirror']], ['เลื่อนแบบอื่น', ['drop3', 'drop4', 'brick3', 'brick4']], ['สมมาตร', ['p2', 'pm', 'pg', 'cm', 'pmg', 'pgg', 'cmm', 'p4', 'p4m', 'p4g']]]) { const g = document.createElement('optgroup'); g.label = name; for (const k of keys) g.append(new Option(REPEATS[k].th, k)); $('rep').append(g); }
  $('rep').onchange = e => change({ rep: e.target.value });
  $('dpi').onchange = () => controls();
  $('lines').onclick = () => { ui.lines = !ui.lines; controls(); draw(true); };
  $('seed').onchange = e => change({ seed: Math.max(1, Math.min(999999, Math.round(+e.target.value) || 1)) });
  $('size').onchange = () => { $('size-c').hidden = $('size').value !== 'custom'; controls(); };
  $('edit').onclick = () => { ui.edit = true; if (ui.view !== 1) { ui.view = 1; cam = { z: 1, x: 0, y: 0 }; } sel = -1; controls(); draw(); };
  $('add').onclick = () => $('file').click();
  $('file').onchange = async e => { await addFiles(e.target.files); e.target.value = ''; };
  $('clear').onclick = () => {
    if ($('clear').dataset.sure) { delete $('clear').dataset.sure; $('clear').textContent = 'ล้างทั้งหมด'; motifs = []; motifsChanged(); return; }
    $('clear').dataset.sure = 1; $('clear').textContent = 'แตะอีกครั้งเพื่อล้าง';
    setTimeout(() => { delete $('clear').dataset.sure; $('clear').textContent = 'ล้างทั้งหมด'; }, 3500);
  };
  $('shuffle').onclick = () => change({ seed: S.seed + 1 });
  $('undo').onclick = () => travel(past, future);
  $('redo').onclick = () => travel(future, past);
  $('zoom').oninput = e => $('zoom-o').textContent = e.target.value + '%';
  $('zoom').onchange = e => { ui.zoom = e.target.value / 100; keep(); drawMock(); };
  $('bg').onchange = e => change({ bg: e.target.value, clear: false }, false);
  $('band').onchange = e => change({ band: e.target.value }, false);
  $('clearbg').onchange = e => change({ clear: e.target.checked }, false);
  addEventListener('dragover', e => { e.preventDefault(); $('motif-box').classList.add('drop'); });
  addEventListener('dragleave', () => $('motif-box').classList.remove('drop'));
  addEventListener('drop', e => { e.preventDefault(); $('motif-box').classList.remove('drop'); addFiles(e.dataTransfer.files); });
  addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select') || document.querySelector('dialog[open]')) return;
    const it = ui.edit && ui.tab === 'pattern' && scene.items[sel], step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (it && !it.l && step) { e.preventDefault(); const k = e.shiftKey ? .02 : .004; return tweak(i => { i.x = frac(i.x + step[0] * k); i.y = frac(i.y + step[1] * k); })(); }
    if (it && !it.l && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); return $('e-del').click(); }
    if (!(e.ctrlKey || e.metaKey)) return;
    if (it && !it.l && e.key.toLowerCase() === 'd') { e.preventDefault(); return $('e-copy').click(); }
    if (e.key.toLowerCase() !== 'z') return;
    e.preventDefault(); e.shiftKey ? travel(future, past) : travel(past, future);
  });

  // ---- tips ----
  // The pictures use the person's own motifs and are painted one at a time while the window is open.
  let tipTab = 'pattern', tipRun = 0;
  const tipLook = o => { const st = layoutOf(o.style), L = o.look && st.look; return { ...S0, seed: S.seed, tint: S.tint, band: S.band, bg: S.bg, ...(L || {}), ...o, look: undefined }; };
  function tipStrip(kind, cast) {
    const box = mk('div', { className: 'strip' }), px = kind === 'tiny' ? 22 : 56;
    for (const m of cast.slice(0, 24)) {
      const k = px * 2 / Math.max(m.thumb.width, m.thumb.height), c = newCanvas(m.thumb.width * k, m.thumb.height * k), x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingQuality = 'high'; x.drawImage(m.thumb, 0, 0, c.width, c.height); c.style.width = c.width / 2 + 'px';
      if (kind === 'dark') { const d = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 43; d.data[i + 3] = Math.min(255, d.data[i + 3] * 2.5); } x.putImageData(d, 0, 0); }
      if (kind === 'grey') { const d = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i] * .3 + d.data[i + 1] * .59 + d.data[i + 2] * .11; x.putImageData(d, 0, 0); }
      box.append(c);
    }
    return box;
  }
  function tipGo(tip) {
    $('tips').close(); if (ui.tab !== 'pattern') pickTab('pattern');
    if (tip.go === 'color' || tip.go === 'motif') { pickSec(tip.go); $('shelf').scrollIntoView({ block: 'nearest' }); return; }
    if (tip.go === 'far') return setView(4);
    if (tip.fits && (laid() || !tip.fits(layoutOf(S.style)))) return toast('การจัดวางที่ใช้อยู่ปรับค่านี้ไม่ได้ ลองเลือก Hero Tossed ก่อน');
    const p = tip.use(S); change(p.style ? useLayout(p.style) : p); toast('ปรับแล้ว', () => travel(past, future));
  }
  async function showTips() {
    const run = ++tipRun, [cast, by] = actors(), own = motifs.length && !motifs[0].sample, body = $('tips-body'), jobs = [];
    for (const b of $('tips').querySelectorAll('[data-t]')) b.setAttribute('aria-selected', b.dataset.t === tipTab);
    body.replaceChildren(); $('tips').scrollTop = 0;
    if (tipTab === 'motif') {
      const list = mk('ul'); if (own) for (const [ok, t] of reviewMotifs(motifs, S.clear ? null : S.bg)) list.append(mk('li', { className: ok ? 'ok' : 'see' }, mk('span', { textContent: t })));
      body.append(mk('section', {}, mk('h3', { textContent: 'ดูจาก motifs ของคุณ' }), own ? list : mk('p', { textContent: 'เพิ่ม motifs ของคุณก่อน แล้วกลับมาดูคำแนะนำเฉพาะชุดนั้น' }), mk('small', { textContent: 'เป็นแนวทาง ไม่ใช่กฎ ถ้าตั้งใจให้เป็นแบบนั้นก็ปล่อยไว้ได้' })));
    }
    for (const tip of tipTab === 'motif' ? TIPS_MOTIF : TIPS_PATTERN) {
      const d = mk('section', { className: 'tip' }, mk('h3', { textContent: tip.t }), mk('p', { textContent: tip.p }));
      if (tip.pics) d.append(mk('div', { className: 'pair' }, ...tip.pics.map(([cap, o, n = 1]) => { const c = newCanvas(400, 400); jobs.push([c, o, n]); return mk('figure', {}, c, mk('figcaption', { textContent: cap })); })));
      if (tip.strip) d.append(tipStrip(tip.strip, cast));
      if (tip.act) d.append(mk('button', { type: 'button', textContent: tip.act, onclick: () => tipGo(tip) }));
      body.append(d);
    }
    for (const [c, o, n] of jobs) {
      await frame(); if (run !== tipRun || !$('tips').open) return;
      const s = tipLook(o); if (s.bg === 'near') s.bg = finalColours(motifs.length ? coloursNow() : { from: [], to: mainColours(cast), h: 0, s: 1, l: 0 })[0] || '#b87961';
      const T = Math.floor(400 / n), tile = renderTile(T, makeScene(cast, s), by, { bg: s.bg, band: s.band }), x = c.getContext('2d');
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) x.drawImage(tile, i * T, j * T);
      tile.width = 1;
    }
  }
  $('to-tips').onclick = () => { $('tips').showModal(); showTips(); }; $('tips-x').onclick = () => $('tips').close();
  for (const b of $('tips').querySelectorAll('[data-t]')) b.onclick = () => { tipTab = b.dataset.t; showTips(); };

  // ---- projects ----
  const useProject = () => { $('proj-name').textContent = project().name; $('p-name').value = project().name; $('name').placeholder = project().name; };
  async function load() {
    clearTimeout(saveT); saveT = 0;
    const [st, list] = db ? await Promise.all([dbGet(slot('state')), dbGet(slot('motifs'))]) : [];
    motifs = []; past = []; future = []; sel = -1; S = { ...S0 }; scene = { items: [] };
    for (const m of list || []) { try { const got = await pictureToMotif(new Blob([m.buf], { type: 'image/png' }), m); if (got) motifs.push(got); } catch {} }
    if (!motifs.length) motifs = sampleMotifs();
    listMotifs();
    if (st) { S = { ...S, ...st.S }; ui.mock = PICS.some(m => m.id === st.mock) ? st.mock : 'warmpillow'; ui.zoom = st.zoom || 1; ui.backdrop = st.backdrop || null; ui.tone = LOOKS[st.tone] ? st.tone : 'none'; Object.assign(ui.label, st.label); }
    saves = Array.isArray(st?.saves) ? st.saves.map(freshen) : []; vars = [];
    const whole = st?.scene?.items?.length && st.scene.items.every(i => byId[i.m]);
    whole ? (scene = st.scene, freshen({ S, scene })) : compose();
    useProject(); shelve(); markMock(); controls(); draw(); fillLibrary(); if (ui.tab === 'explore') explore();
    return st;
  }
  async function open(id) { await flush(); await writing; pid = id; await load(); listProjects(); }
  const newId = () => 'p' + Date.now().toString(36);
  async function addProject(name, state, list) {
    await flush();
    const id = newId();
    if (state) await write(slot('state', id), state);
    if (list) await write(slot('motifs', id), list);
    projects.unshift({ id, name, at: Date.now() });
    await open(id);
  }
  function listProjects() {
    const box = $('p-list'); box.replaceChildren(); counted();
    for (const q of [...projects].sort((a, b) => b.at - a.at)) {
      const row = document.createElement('div'), im = document.createElement('img'), t = document.createElement('button'), x = document.createElement('button');
      row.className = 'proj'; im.alt = ''; q.thumb ? im.src = q.thumb : im.hidden = true;
      const n = document.createElement('b'), d = document.createElement('small');
      n.textContent = q.name; d.textContent = q.id === pid ? 'กำลังเปิดอยู่' : q.at ? 'แก้ล่าสุด ' + new Date(q.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '';
      t.append(im, n, d); t.setAttribute('aria-pressed', q.id === pid); t.onclick = async () => { if (q.id !== pid) await open(q.id); $('projects').close(); };
      x.textContent = 'ลบ'; x.setAttribute('aria-label', 'ลบ ' + q.name); x.disabled = projects.length < 2;
      x.onclick = async () => {
        if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = 'ลบถาวร?'; setTimeout(() => { delete x.dataset.sure; x.textContent = 'ลบ'; }, 3500); return; }
        projects = projects.filter(o => o !== q);
        if (q.id === pid) { clearTimeout(saveT); saveT = 0; pid = [...projects].sort((a, b) => b.at - a.at)[0].id; await load(); }
        await dbDo(s => { s.delete(slot('state', q.id)); s.delete(slot('motifs', q.id)); });
        await write('projects', { pid, list: projects }); listProjects();
      };
      row.append(t, x); box.append(row);
    }
  }
  $('proj').onclick = async () => { await flush(); listProjects(); $('projects').showModal(); };
  $('p-close').onclick = () => $('projects').close();
  $('p-name').onchange = e => { project().name = e.target.value.trim().slice(0, 60) || project().name; useProject(); keep(); listProjects(); };
  $('p-new').onclick = async () => { await addProject('งานใหม่ ' + (projects.length + 1)); toast('เริ่มโปรเจกต์ใหม่แล้ว'); };
  $('p-copy').onclick = async () => { await addProject(project().name + ' (สำเนา)', structuredClone(stateNow()), await pack(motifs.filter(m => !m.sample))); toast('ทำสำเนาแล้ว'); };
  $('p-out').onclick = () => working($('p-out'), async () => {
    const list = [];
    for (const m of motifs) { const blob = m.blob ||= await toBlob(m.img); list.push({ id: m.id, role: m.role, png: await readAs(blob, 'readAsDataURL') }); }
    const inUse = JSON.stringify([S.back, saves.map(v => v.S.back)]), cuts = []; for (const s of strokeBook.values()) if (inUse.includes(s.id)) cuts.push({ id: s.id, png: await readAs(s.blob, 'readAsDataURL') });
    const blob = new Blob([JSON.stringify({ app: 'seamless-desk', version: 1, name: project().name, state: stateNow(), motifs: list, strokes: cuts })], { type: 'application/json' });
    $('projects').close(); offer(blob, project().name.replace(/[\\/:*?"<>|\s]+/g, '-') + '.json', 'ไฟล์สำรองพร้อมแล้ว', `มี motifs ${list.length} ชิ้นและการจัดวางทั้งหมด, ${mb(blob)} เปิดต่อได้ในเครื่องอื่นด้วยปุ่มนำเข้าไฟล์`);
  });
  $('p-in').onclick = () => $('p-file').click();
  $('p-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const d = JSON.parse(await readAs(f, 'readAsText')), list = [];
      if (d.app !== 'seamless-desk' || !Array.isArray(d.motifs) || !Array.isArray(d.state?.scene?.items)) throw 0;
      for (const m of d.motifs) {
        if (!String(m.png).startsWith('data:image/png;base64,')) throw 0;
        list.push({ id: String(m.id), role: ROLES[m.role] ? m.role : 'normal', buf: Uint8Array.from(atob(m.png.slice(22)), c => c.charCodeAt(0)).buffer });
      }
      if (Array.isArray(d.strokes)) { await readStrokes(d.strokes.filter(s => String(s.png).startsWith('data:image/png;base64,')).map(s => ({ id: String(s.id), buf: Uint8Array.from(atob(s.png.slice(22)), c => c.charCodeAt(0)).buffer }))); await keepStrokes(); }
      await addProject(String(d.name || 'งานที่นำเข้า').slice(0, 60), d.state, list); $('projects').close(); toast(`นำเข้าแล้ว motifs ${list.length} ชิ้น`);
    } catch { toast('เปิดไฟล์นี้ไม่ได้ ให้เลือกไฟล์สำรอง .json จากเครื่องมือนี้'); }
  };

  (async () => {
    Promise.all([document.fonts.load('700 40px Mali', 'Aก'), document.fonts.load('600 40px Mali', 'Aก'), document.fonts.load('700 40px Anuphan', 'Aก'), document.fonts.load('600 40px Anuphan', 'Aก')]).then(() => ui.tab === 'mock' && drawMock(false), () => {});
    db = await openDb();
    try { navigator.storage?.persist?.(); } catch {}
    const [ix, favs, sh, wearing, cuts] = db ? await Promise.all([dbGet('projects'), dbGet('favs'), dbGet('shelf'), dbGet('look'), dbGet('strokes')]) : [];
    await readStrokes(cuts); if (sh) Object.assign(shelf, sh); wear(wearing || 'paper');
    if (ix?.list?.length) { projects = ix.list; pid = projects.some(q => q.id === ix.pid) ? ix.pid : projects[0].id; }
    ui.favs = favs || [];
    const st = await load();
    if (!favs && st?.favs) ui.favs = st.favs;
    ui.favs = ui.favs.filter(i => PICS.some(m => m.id === i)); shelve();
  })();
}
