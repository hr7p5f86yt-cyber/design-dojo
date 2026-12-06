/* ベクター演算：パスファインダー・アウトライン化・画像トレース・ブラシ
   形をいったん高解像度で塗りつぶし、その輪郭をなぞってパスに戻す方式（マーチングスクエア法） */
'use strict';

DD.vec = {};

/* ---------- 輪郭トレース ---------- */
// alpha: Uint8ClampedArray/Uint8Array（W*H）、th: しきい値。戻り値は輪郭（点の配列）のリスト
DD.vec.trace = (alpha, W, H, th = 128) => {
  const GW = W + 2, GH = H + 2; // 外周に0を足して必ず閉じるように
  const v = new Uint8Array(GW * GH);
  for (let y = 0; y < H; y++) v.set(alpha.subarray ? alpha.subarray(y * W, y * W + W) : Array.prototype.slice.call(alpha, y * W, y * W + W), (y + 1) * GW + 1);
  const val = (x, y) => v[y * GW + x];
  const ins = (x, y) => val(x, y) >= th ? 1 : 0;
  const lerp = (a, b) => { const d = b - a; return d === 0 ? 0.5 : DD.clamp((th - a) / d, 0, 1); };
  const segs = new Map();
  const PAIRS = {
    1: [['L', 'B']], 2: [['B', 'R']], 3: [['L', 'R']], 4: [['T', 'R']], 6: [['T', 'B']], 7: [['T', 'L']],
    8: [['T', 'L']], 9: [['T', 'B']], 11: [['T', 'R']], 12: [['L', 'R']], 13: [['B', 'R']], 14: [['L', 'B']],
  };
  const corners = [[0, 0, 8], [1, 0, 4], [1, 1, 2], [0, 1, 1]];
  for (let y = 0; y < GH - 1; y++) {
    for (let x = 0; x < GW - 1; x++) {
      const tl = val(x, y), tr = val(x + 1, y), br = val(x + 1, y + 1), bl = val(x, y + 1);
      const c = (tl >= th ? 8 : 0) | (tr >= th ? 4 : 0) | (br >= th ? 2 : 0) | (bl >= th ? 1 : 0);
      if (c === 0 || c === 15) continue;
      let pairs = PAIRS[c];
      if (c === 5 || c === 10) {
        const centerIn = (tl + tr + br + bl) / 4 >= th;
        if (c === 5) pairs = centerIn ? [['T', 'L'], ['B', 'R']] : [['T', 'R'], ['L', 'B']];
        else pairs = centerIn ? [['T', 'R'], ['L', 'B']] : [['T', 'L'], ['B', 'R']];
      }
      const pt = {
        T: [x + lerp(tl, tr), y], R: [x + 1, y + lerp(tr, br)], B: [x + lerp(bl, br), y + 1], L: [x, y + lerp(tl, bl)],
      };
      const key = {
        T: (y * GW + x) * 2, B: ((y + 1) * GW + x) * 2, L: (y * GW + x) * 2 + 1, R: (y * GW + x + 1) * 2 + 1,
      };
      const mid = { T: [x + 0.5, y], R: [x + 1, y + 0.5], B: [x + 0.5, y + 1], L: [x, y + 0.5] };
      for (const [a, b] of pairs) {
        const P = mid[a], Q = mid[b]; // 向きの判定は補間前の中点で（しきい値ちょうどの値で点が重なると向きが狂うため）
        // 内側の割合が高い側が左になるように向きを決める
        let lIn = 0, lN = 0, rIn = 0, rN = 0;
        for (const [cx, cy, bit] of corners) {
          const cr = (Q[0] - P[0]) * (y + cy - P[1]) - (Q[1] - P[1]) * (x + cx - P[0]);
          const isIn = c & bit ? 1 : 0;
          if (cr < 0) { lIn += isIn; lN++; } else { rIn += isIn; rN++; }
        }
        const leftFrac = lN ? lIn / lN : 0, rightFrac = rN ? rIn / rN : 0;
        if (leftFrac >= rightFrac) segs.set(key[a], { p: pt[a], next: key[b] });
        else segs.set(key[b], { p: pt[b], next: key[a] });
      }
    }
  }
  const out = [];
  const used = new Set();
  for (const [k0] of segs) {
    if (used.has(k0)) continue;
    const pts = [];
    let k = k0, guard = 0;
    while (!used.has(k) && segs.has(k) && guard++ < 5e6) {
      used.add(k);
      const s = segs.get(k);
      pts.push({ x: s.p[0] - 1, y: s.p[1] - 1 });
      k = s.next;
    }
    if (pts.length > 2) out.push(pts);
  }
  return out;
};

DD.vec.area = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; } return a / 2; };

// 閉じた点列を間引く
DD.vec.simplifyClosed = (pts, tol) => {
  if (pts.length < 8) return pts;
  // 一番遠い2点で2分割してRDP
  let far = 0, fd = 0;
  for (let i = 1; i < pts.length; i++) { const d = (pts[i].x - pts[0].x) ** 2 + (pts[i].y - pts[0].y) ** 2; if (d > fd) { fd = d; far = i; } }
  const a = DD.simplify(pts.slice(0, far + 1), tol);
  const b = DD.simplify(pts.slice(far).concat([pts[0]]), tol);
  return a.slice(0, -1).concat(b.slice(0, -1));
};

// 点列 → ノード（角は角のまま、なめらかな所は曲線に）
DD.vec.fitNodes = (pts, cornerDeg = 38) => {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const v1x = p.x - a.x, v1y = p.y - a.y, v2x = b.x - p.x, v2y = b.y - p.y;
    const l1 = Math.hypot(v1x, v1y) || 1, l2 = Math.hypot(v2x, v2y) || 1;
    const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
    const turn = Math.acos(DD.clamp(cos, -1, 1)) * 180 / Math.PI;
    if (turn > cornerDeg) return { x: p.x, y: p.y, ix: p.x, iy: p.y, ox: p.x, oy: p.y, smooth: false };
    let tx = b.x - a.x, ty = b.y - a.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    return { x: p.x, y: p.y, ix: p.x - tx * l1 / 3, iy: p.y - ty * l1 / 3, ox: p.x + tx * l2 / 3, oy: p.y + ty * l2 / 3, smooth: true };
  });
};

// 輪郭（ワールド座標のノード配列のリスト）→ 複合パス要素
DD.vec.compound = (contours, style) => {
  const all = contours.flat();
  const xs = all.flatMap(n => [n.x, n.ix, n.ox]), ys = all.flatMap(n => [n.y, n.iy, n.oy]);
  let x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  w = Math.max(1, w); h = Math.max(1, h);
  const norm = (n) => ({ x: (n.x - x) / w, y: (n.y - y) / h, ix: (n.ix - x) / w, iy: (n.iy - y) / h, ox: (n.ox - x) / w, oy: (n.oy - y) / h, smooth: n.smooth });
  return { id: DD.uid(), type: 'compound', x, y, w, h, rot: 0, opacity: 1, contours: contours.map(c => c.map(norm)), fillRule: 'evenodd', ...style };
};

// ラスタ（alpha配列）→ 複合パス。map(px,py) でラスタ座標→ワールド座標
DD.vec.rasterToCompound = (alpha, W, H, map, style, opt = {}) => {
  const tol = opt.tol ?? 0.7, minArea = opt.minArea ?? 4;
  const raw = DD.vec.trace(alpha, W, H, opt.th ?? 128).filter(c => Math.abs(DD.vec.area(c)) >= minArea);
  if (!raw.length) return null;
  const contours = raw.map(c => DD.vec.fitNodes(DD.vec.simplifyClosed(c, tol), opt.corner ?? 38).map(nd => {
    const P = map(nd.x, nd.y), I = map(nd.ix, nd.iy), O = map(nd.ox, nd.oy);
    return { x: P.x, y: P.y, ix: I.x, iy: I.y, ox: O.x, oy: O.y, smooth: nd.smooth };
  }));
  return DD.vec.compound(contours, style);
};

const alphaOf = (canvas) => {
  const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const a = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  return a;
};
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

// 形だけ（塗りつぶし）として描くための複製
const asMask = (e, mode = 'fill') => {
  const c = JSON.parse(JSON.stringify(e));
  c.opacity = 1; c.blend = 'source-over'; c.shadow = null;
  if (mode === 'stroke') { c.fill = 'none'; c.stroke = '#000000'; if (c.type === 'text') { c.color = 'rgba(0,0,0,0)'; } }
  else {
    const noFill = !c.fill || c.fill === 'none';
    if (c.type === 'text') { c.color = '#000000'; c.strokeW = 0; }
    else if (c.type === 'image') { c.src = null; c.type = c.clip === 'ellipse' ? 'ellipse' : c.clip === 'polygon' ? 'polygon' : c.clip === 'star' ? 'star' : 'rect'; c.fill = '#000000'; c.strokeW = 0; c.sides = 6; c.points = 5; c.inner = 0.5; }
    else if (c.type === 'line' || noFill) { c.fill = 'none'; c.stroke = '#000000'; c.strokeW = c.strokeW || 4; }
    else { c.fill = '#000000'; c.strokeW = 0; }
  }
  return c;
};

// ワールド座標の範囲を高解像度で描く準備
const worldRaster = (box, maxSide = 1400) => {
  const pad = Math.max(box.w, box.h) * 0.02 + 2;
  const bx = box.x - pad, by = box.y - pad, bw = box.w + pad * 2, bh = box.h + pad * 2;
  let s = maxSide / Math.max(bw, bh);
  if (bw * bh * s * s > 3e6) s = Math.sqrt(3e6 / (bw * bh));
  const c = makeCanvas(bw * s, bh * s);
  return { c, s, bx, by, map: (px, py) => ({ x: bx + px / s, y: by + py / s }) };
};

/* ---------- パスファインダー ---------- */
// op: unite / minusFront / minusBack / intersect / exclude
DD.vec.pathfinder = (op, list) => {
  const box = DD.geo.union(list);
  const R = worldRaster(box);
  const ctx = R.c.getContext('2d');
  ctx.setTransform(R.s, 0, 0, R.s, -R.bx * R.s, -R.by * R.s);
  const drawOne = (e) => DD.drawElement(ctx, asMask(e));
  const ordered = op === 'minusBack' ? [...list].reverse() : list;
  drawOne(ordered[0]);
  ordered.slice(1).forEach(e => {
    ctx.globalCompositeOperation = { unite: 'source-over', minusFront: 'destination-out', minusBack: 'destination-out', intersect: 'destination-in', exclude: 'xor' }[op];
    drawOne(e);
  });
  ctx.globalCompositeOperation = 'source-over';
  const ref = op === 'minusFront' ? list[0] : list[list.length - 1];
  const style = { fill: ref.type === 'text' ? ref.color : (ref.fill && ref.fill !== 'none' ? ref.fill : (ref.stroke || '#000000')), stroke: ref.type === 'text' ? '#000000' : ref.stroke || '#000000', strokeW: ref.type === 'text' || ref.type === 'line' || !ref.fill || ref.fill === 'none' ? 0 : ref.strokeW || 0, shadow: ref.shadow || null, blend: ref.blend, opacity: ref.opacity ?? 1 };
  return DD.vec.rasterToCompound(alphaOf(R.c), R.c.width, R.c.height, R.map, style, { tol: 0.6 });
};

/* ---------- 単体要素をローカル座標で描いてトレース ---------- */
const traceLocal = (e, drawFn, style, opt = {}) => {
  const target = opt.res || 1200;
  let s = target / Math.max(e.w, e.h);
  if (e.w * e.h * s * s > 3e6) s = Math.sqrt(3e6 / (e.w * e.h));
  const pad = (opt.pad || 0) + 2 / s;
  const c = makeCanvas((e.w + pad * 2) * s, (e.h + pad * 2) * s);
  const ctx = c.getContext('2d');
  ctx.setTransform(s, 0, 0, s, pad * s, pad * s);
  drawFn(ctx);
  // ラスタ → 要素のローカル（左上原点）→ ワールド
  const map = (px, py) => { const lx = px / s - pad, ly = py / s - pad; return DD.geo.toWorld(e, lx - e.w / 2, ly - e.h / 2); };
  const out = DD.vec.rasterToCompound(alphaOf(c), c.width, c.height, (px, py) => ({ x: px / s - pad, y: py / s - pad }), style, opt);
  if (!out) return null;
  // ローカルで作った形を、元の要素と同じ回転・反転で配置
  const lcx = out.x + out.w / 2 - e.w / 2, lcy = out.y + out.h / 2 - e.h / 2;
  const wc = DD.geo.toWorld(e, lcx, lcy);
  out.x = wc.x - out.w / 2; out.y = wc.y - out.h / 2;
  out.rot = e.rot || 0; out.flipX = e.flipX; out.flipY = e.flipY;
  void map;
  return out;
};

// 文字のアウトライン化
DD.vec.outlineText = async (e) => {
  await DD.fontReady(e.font, e.weight);
  const tmp = document.createElement('canvas').getContext('2d');
  DD.layoutText(tmp, e);
  const res = DD.clamp(Math.max(e.w, e.h) * Math.max(1, 180 / e.size), 600, 3000);
  const out = traceLocal(e, (ctx) => {
    ctx.font = `${e.weight || 400} ${e.size}px "${e.font || 'Noto Sans JP'}"`;
    ctx.fillStyle = '#000'; DD.drawText(ctx, e, false);
  }, {
    fill: e.color || '#222222', stroke: e.stroke || '#ffffff', strokeW: (e.strokeW || 0) * 2, strokeBehind: (e.strokeW || 0) > 0, join: 'round',
    shadow: e.shadow || null, blend: e.blend, opacity: e.opacity ?? 1, name: 'アウトライン：' + (e.text || '').slice(0, 10),
  }, { res, tol: 0.5, corner: 45, minArea: 2, pad: e.size * 0.3 });
  return out;
};

// 線のアウトライン（線を塗りの形に）
DD.vec.outlineStroke = (e) => {
  const sw = e.strokeW || (e.type === 'line' ? 4 : 0);
  if (!sw) return null;
  const pad = sw * 2;
  const m = asMask(e, 'stroke');
  m.x = 0; m.y = 0; m.rot = 0; m.flipX = m.flipY = false; m.strokeW = sw;
  return traceLocal(e, (ctx) => { DD.drawElement(ctx, m); }, { fill: DD.solidOf(e.stroke) || '#000000', strokeW: 0, opacity: e.opacity ?? 1, blend: e.blend, shadow: e.shadow || null }, { pad, tol: 0.6 });
};

/* ---------- 画像トレース ---------- */
DD.vec.imageTrace = async (e, opt) => {
  const img = await new Promise(r => { const i = DD.getImg(e.src, () => r(DD.getImg(e.src))); if (i) r(i); });
  let s = (opt.res || 700) / Math.max(e.w, e.h);
  const c = makeCanvas(e.w * s, e.h * s);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.scale(s, s);
  const m = JSON.parse(JSON.stringify(e)); m.x = 0; m.y = 0; m.rot = 0; m.flipX = m.flipY = false; m.shadow = null; m.strokeW = 0; m.opacity = 1;
  DD.drawElement(ctx, m);
  const W = c.width, H = c.height, d = ctx.getImageData(0, 0, W, H).data;
  const map = (px, py) => ({ x: px / s, y: py / s });
  const place = (out) => {
    const lcx = out.x + out.w / 2 - e.w / 2, lcy = out.y + out.h / 2 - e.h / 2;
    const wc = DD.geo.toWorld(e, lcx, lcy);
    out.x = wc.x - out.w / 2; out.y = wc.y - out.h / 2; out.rot = e.rot || 0; out.flipX = e.flipX; out.flipY = e.flipY;
    return out;
  };
  const minArea = (opt.noise ?? 4) * (opt.noise ?? 4);
  if (opt.mode === 'mono') {
    const a = new Uint8Array(W * H), th = opt.threshold ?? 128;
    for (let i = 0; i < a.length; i++) { const L = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; a[i] = L < th ? 255 : 0; }
    const out = DD.vec.rasterToCompound(a, W, H, map, { fill: opt.color || '#1f2430', strokeW: 0, name: '画像トレース' }, { tol: opt.tol ?? 0.9, minArea });
    return out ? [place(out)] : [];
  }
  // カラー：k-meansで色をしぼる
  let K = DD.clamp(opt.colors || 4, 2, 10);
  const samples = [];
  const step = Math.max(1, Math.floor(Math.sqrt(W * H / 8000)));
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const i = (y * W + x) * 4; samples.push([d[i], d[i + 1], d[i + 2]]); }
  // k-means++ で初期値を散らす
  const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  let cent = [samples[Math.floor(Math.random() * samples.length)].slice()];
  while (cent.length < K) {
    const ds = samples.map(p => Math.min(...cent.map(c2 => d2(p, c2))));
    const tot = ds.reduce((x, y) => x + y, 0);
    if (!tot) break;
    let r = Math.random() * tot, i = 0;
    while (r > ds[i] && i < ds.length - 1) { r -= ds[i]; i++; }
    cent.push(samples[i].slice());
  }
  for (let it = 0; it < 15; it++) {
    const sum = cent.map(() => [0, 0, 0, 0]);
    samples.forEach(p => { let b = 0, bd = 1e9; cent.forEach((c2, k) => { const dd = (p[0] - c2[0]) ** 2 + (p[1] - c2[1]) ** 2 + (p[2] - c2[2]) ** 2; if (dd < bd) { bd = dd; b = k; } }); const s2 = sum[b]; s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; s2[3]++; });
    cent = sum.map((s2, k) => s2[3] ? [s2[0] / s2[3], s2[1] / s2[3], s2[2] / s2[3]] : cent[k]);
  }
  K = cent.length;
  const lab = new Uint8Array(W * H);
  for (let i = 0; i < lab.length; i++) { let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { const c2 = cent[k], dd = (d[i * 4] - c2[0]) ** 2 + (d[i * 4 + 1] - c2[1]) ** 2 + (d[i * 4 + 2] - c2[2]) ** 2; if (dd < bd) { bd = dd; b = k; } } lab[i] = b; }
  // 明るい色から順に重ねる（背面＝明るい）
  const order = cent.map((c2, k) => ({ k, L: 0.299 * c2[0] + 0.587 * c2[1] + 0.114 * c2[2] })).sort((a, b) => b.L - a.L);
  const res = [];
  order.forEach(({ k, L }, idx) => {
    if (opt.dropWhite && idx === 0 && L > 215) return;
    // 暗い色の下に明るい色が隙間なく敷かれるよう、それより暗い色の領域も含めて塗る
    const darker = new Set(order.slice(idx).map(o => o.k));
    const a = new Uint8Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = darker.has(lab[i]) ? 255 : 0;
    const col = DD.color.rgbToHex(...cent[k]);
    const out = DD.vec.rasterToCompound(a, W, H, map, { fill: col, strokeW: 0, name: 'トレース ' + col }, { tol: opt.tol ?? 0.9, minArea });
    if (out) res.push(place(out));
  });
  return res;
};

/* ---------- ブラシ ---------- */
// pts: [{x,y,p(筆圧0-1),t(時刻)}]（ワールド座標）
DD.vec.brushOutline = (raw, o) => {
  if (raw.length < 2) return null;
  // 間隔をそろえる
  const spacing = Math.max(0.5, o.size / 5);
  const pts = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    const a = pts[pts.length - 1], b = raw[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < spacing) continue;
    const n = Math.floor(d / spacing);
    for (let k = 1; k <= n; k++) { const t = k / n; pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, p: a.p + (b.p - a.p) * t, v: b.v }); }
  }
  if (pts.length < 2) return null;
  // なめらかにする（移動平均）
  const sm = o.smooth ?? 2;
  const P = pts.map((p, i) => {
    let x = 0, y = 0, pr = 0, n = 0;
    for (let k = -sm; k <= sm; k++) { const q = pts[DD.clamp(i + k, 0, pts.length - 1)]; x += q.x; y += q.y; pr += q.p; n++; }
    return { x: x / n, y: y / n, p: pr / n, v: p.v };
  });
  // 長さ
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
  const total = L[L.length - 1] || 1;
  const nib = (o.angle ?? 45) * Math.PI / 180;
  const width = (i) => {
    const s = o.size;
    const t = L[i] / total;
    const taperLen = Math.min(0.3, (s * 4) / total);
    const taper = Math.min(1, t / taperLen, (1 - t) / taperLen);
    switch (o.type) {
      case 'pressure': return s * (0.12 + 0.88 * P[i].p);
      case 'taper': return s * Math.max(0.05, Math.sin(Math.min(1, taper) * Math.PI / 2));
      case 'calligraphy': {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        const dir = Math.atan2(b.y - a.y, b.x - a.x);
        return s * (0.15 + 0.85 * Math.abs(Math.sin(dir - nib)));
      }
      case 'ink': return s * (0.25 + 0.75 * P[i].p) * Math.max(0.1, Math.sin(Math.min(1, taper) * Math.PI / 2));
      default: return s;
    }
  };
  const left = [], right = [];
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const w = width(i) / 2;
    left.push({ x: p.x - ty * w, y: p.y + tx * w }); right.push({ x: p.x + ty * w, y: p.y - tx * w });
  });
  // 丸い端
  const cap = (c, from, w, flip) => {
    const out = [];
    const a0 = Math.atan2(from.y - c.y, from.x - c.x);
    for (let k = 1; k < 6; k++) { const a = a0 + (flip ? -1 : 1) * Math.PI * k / 6; out.push({ x: c.x + Math.cos(a) * w, y: c.y + Math.sin(a) * w }); }
    return out;
  };
  const wEnd = width(P.length - 1) / 2, wStart = width(0) / 2;
  const poly = [...left, ...cap(P[P.length - 1], left[left.length - 1], wEnd, false), ...right.reverse(), ...cap(P[0], right[right.length - 1], wStart, false)];
  return poly;
};

DD.vec.brushElement = (raw, o) => {
  const poly = DD.vec.brushOutline(raw, o);
  if (!poly) return null;
  const simp = DD.vec.simplifyClosed(poly, Math.max(0.15, o.size / 40));
  const nodes = DD.vec.fitNodes(simp, 60);
  const e = DD.pathFromNodes(nodes, true, { fill: o.color, strokeW: 0, rot: 0, name: 'ブラシ', fillRule: 'nonzero' });
  return e;
};
