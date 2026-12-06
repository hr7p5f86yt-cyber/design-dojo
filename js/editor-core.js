/* 制作エディタの土台：データ形式・座標計算・描画・SVG書き出し */
'use strict';

DD.presets = [
  { id: 'sns', name: 'SNS正方形', w: 1080, h: 1080, cat: 'g' },
  { id: 'sns45', name: 'SNS縦 4:5', w: 1080, h: 1350, cat: 'g' },
  { id: 'story', name: 'ストーリー 9:16', w: 1080, h: 1920, cat: 'g' },
  { id: 'poster', name: 'ポスター（B判縦）', w: 1030, h: 1456, cat: 'g' },
  { id: 'a4', name: 'チラシ A4縦', w: 1240, h: 1754, cat: 'g' },
  { id: 'card', name: '名刺 横', w: 1091, h: 661, cat: 'g' },
  { id: 'header', name: 'ヘッダー 3:1', w: 1500, h: 500, cat: 'g' },
  { id: 'slide', name: 'スライド 16:9', w: 1920, h: 1080, cat: 'd' },
  { id: 'a4l', name: '資料 A4横', w: 1754, h: 1240, cat: 'd' },
];

DD.newProject = (preset, name) => ({
  id: DD.uid(), name: name || preset.name + 'の作品', w: preset.w, h: preset.h, preset: preset.id,
  bg: '#ffffff', elements: [], palette: ['#1f2430', '#ffffff', '#e2574c', '#f2efe8', '#2f6fde'],
  grid: { show: true, margin: 8, cols: preset.cat === 'd' ? 12 : 4, gutter: 2, thirds: false },
  created: Date.now(), updated: Date.now(), brief: null, reviews: [],
});

DD.blendModes = [
  ['source-over', '通常'], ['multiply', '乗算'], ['screen', 'スクリーン'], ['overlay', 'オーバーレイ'],
  ['darken', '比較（暗）'], ['lighten', '比較（明）'], ['color-dodge', '覆い焼きカラー'], ['color-burn', '焼き込みカラー'],
  ['soft-light', 'ソフトライト'], ['hard-light', 'ハードライト'], ['difference', '差の絶対値'],
  ['hue', '色相'], ['saturation', '彩度'], ['color', 'カラー'], ['luminosity', '輝度'],
];
DD.typeNames = { text: '文字', rect: '四角', ellipse: '丸', polygon: '多角形', star: '星', line: '線', path: 'パス', compound: '複合パス', image: '画像' };
// パス・複合パスのノード配列（輪郭）一覧
DD.contoursOf = (e) => e.type === 'path' ? [e.nodes || []] : e.type === 'compound' ? (e.contours || []) : [];
DD.isPathLike = (e) => e.type === 'path' || e.type === 'compound';

/* ---------- 色・塗り ---------- */
DD.solidOf = (f) => !f || f === 'none' ? null : typeof f === 'string' ? f : (f.stops && f.stops[0] ? f.stops[0].c : null);
DD.colorsOf = (f) => !f || f === 'none' ? [] : typeof f === 'string' ? [f] : (f.stops || []).map(s => s.c);
DD.makePaint = (ctx, f, w, h) => {
  if (!f || f === 'none') return null;
  if (typeof f === 'string') return f;
  let g;
  if (f.type === 'radial') {
    g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(1, Math.hypot(w, h) / 2));
  } else {
    const a = (f.angle || 0) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
    const L = Math.abs(w / 2 * dx) + Math.abs(h / 2 * dy);
    g = ctx.createLinearGradient(w / 2 - dx * L, h / 2 - dy * L, w / 2 + dx * L, h / 2 + dy * L);
  }
  (f.stops || []).forEach(s => { try { g.addColorStop(DD.clamp(s.o, 0, 1), s.c); } catch (e) {} });
  return g;
};
DD.hexA = (hex, a) => { const [r, g, b] = DD.color.hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };

/* ---------- 座標 ---------- */
DD.geo = {
  center: (e) => ({ x: e.x + e.w / 2, y: e.y + e.h / 2 }),
  // ワールド座標 → 要素の中心を原点としたローカル座標（回転・反転を戻す）
  toLocal(e, p) {
    const c = this.center(e), a = -(e.rot || 0) * Math.PI / 180;
    const dx = p.x - c.x, dy = p.y - c.y;
    let x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a);
    if (e.flipX) x = -x; if (e.flipY) y = -y;
    return { x, y };
  },
  toWorld(e, lx, ly) {
    const c = this.center(e), a = (e.rot || 0) * Math.PI / 180;
    if (e.flipX) lx = -lx; if (e.flipY) ly = -ly;
    return { x: c.x + lx * Math.cos(a) - ly * Math.sin(a), y: c.y + lx * Math.sin(a) + ly * Math.cos(a) };
  },
  corners(e) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => this.toWorld(e, sx * e.w / 2, sy * e.h / 2)); },
  bbox(e) {
    if (!e.rot) return { x: e.x, y: e.y, w: e.w, h: e.h };
    const cs = this.corners(e), xs = cs.map(c => c.x), ys = cs.map(c => c.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  },
  union(list) {
    if (!list.length) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    list.forEach(e => { const b = this.bbox(e); x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h); });
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  },
};

/* ---------- 図形のパス（ローカル座標 0..w, 0..h） ---------- */
DD.shapePoints = (e) => {
  const w = e.w, h = e.h, pts = [];
  if (e.type === 'polygon') {
    const n = Math.max(3, e.sides || 6);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([w / 2 + Math.cos(a) * w / 2, h / 2 + Math.sin(a) * h / 2]); }
  } else if (e.type === 'star') {
    const n = Math.max(3, e.points || 5), r = DD.clamp(e.inner ?? 0.45, 0.05, 1);
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r : 1; pts.push([w / 2 + Math.cos(a) * w / 2 * k, h / 2 + Math.sin(a) * h / 2 * k]); }
  }
  return pts;
};
DD.pathD = (e) => {
  const w = e.w, h = e.h, f = (v) => +v.toFixed(2);
  if (e.type === 'rect') {
    const r = Math.max(0, Math.min(e.radius || 0, w / 2, h / 2));
    if (!r) return `M0 0H${f(w)}V${f(h)}H0Z`;
    return `M${f(r)} 0H${f(w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(w)} ${f(r)}V${f(h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(w - r)} ${f(h)}H${f(r)}A${f(r)} ${f(r)} 0 0 1 0 ${f(h - r)}V${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0Z`;
  }
  if (e.type === 'ellipse') return `M0 ${f(h / 2)}A${f(w / 2)} ${f(h / 2)} 0 1 1 ${f(w)} ${f(h / 2)}A${f(w / 2)} ${f(h / 2)} 0 1 1 0 ${f(h / 2)}Z`;
  if (e.type === 'polygon' || e.type === 'star') return DD.shapePoints(e).map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join('') + 'Z';
  if (e.type === 'line') return `M0 ${f(h / 2)}H${f(w)}`;
  if (e.type === 'path' || e.type === 'compound') {
    const P = (x, y) => f(x * w) + ' ' + f(y * h);
    const closed = e.type === 'compound' ? true : e.closed;
    return DD.contoursOf(e).map(N => {
      if (!N.length) return '';
      let d = 'M' + P(N[0].x, N[0].y);
      const seg = (a, b) => { d += 'C' + P(a.ox, a.oy) + ' ' + P(b.ix, b.iy) + ' ' + P(b.x, b.y); };
      for (let i = 1; i < N.length; i++) seg(N[i - 1], N[i]);
      if (closed && N.length > 2) { seg(N[N.length - 1], N[0]); d += 'Z'; }
      return d;
    }).join('');
  }
  return '';
};
DD.path2d = (e) => new Path2D(DD.pathD(e));
DD.isShape = (e) => ['rect', 'ellipse', 'polygon', 'star', 'path', 'compound', 'line'].includes(e.type);

/* ---------- 画像キャッシュ ---------- */
DD.imgCache = {};
DD.getImg = (src, onload) => {
  let c = DD.imgCache[src];
  if (!c) {
    c = DD.imgCache[src] = { img: new Image(), ok: false, cbs: [] };
    c.img.onload = () => { c.ok = true; c.cbs.forEach(f => f()); c.cbs = []; };
    c.img.src = src;
  }
  if (!c.ok && onload) c.cbs.push(onload);
  return c.ok ? c.img : null;
};

/* ---------- 文字のレイアウト ---------- */
DD.vRotate = 'ー－―…‥〜～（）「」『』【】〔〕〈〉《》()[]{}<>-=→←';
DD.layoutText = (ctx, e) => {
  ctx.font = `${e.weight || 400} ${e.size}px "${e.font || 'Noto Sans JP'}"`;
  const lh = e.lh || 1.5;
  if (e.vertical) {
    const per = Math.max(1, Math.floor((Math.max(e.h, e.size) + (e.ls || 0)) / (e.size + (e.ls || 0))));
    const cols = [];
    String(e.text || '').split('\n').forEach(p => { const ch = [...p]; if (!ch.length) cols.push(''); for (let i = 0; i < ch.length; i += per) cols.push(ch.slice(i, i + per).join('')); });
    e.w = Math.max(e.size, cols.length * e.size * lh);
    return cols;
  }
  const lines = DD.wrapText(ctx, e.text || '', Math.max(10, e.w), e.ls || 0);
  e.h = Math.max(e.size, lines.length * e.size * lh);
  return lines;
};
const textLine = (ctx, text, x, y, sp, align, stroke) => {
  const draw = stroke ? (s, a, b) => ctx.strokeText(s, a, b) : (s, a, b) => ctx.fillText(s, a, b);
  if (!sp) { ctx.textAlign = align || 'left'; draw(text, x, y); return; }
  const chars = [...text];
  const w = ctx.measureText(text).width + sp * (chars.length - 1);
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left';
  for (const ch of chars) { draw(ch, cx, y); cx += ctx.measureText(ch).width + sp; }
};
DD.drawText = (ctx, e, stroke) => {
  const lines = DD.layoutText(ctx, e);
  const lh = e.size * (e.lh || 1.5);
  ctx.textBaseline = 'middle';
  if (e.vertical) {
    const step = e.size + (e.ls || 0);
    const total = e.h;
    lines.forEach((col, ci) => {
      const cx = e.w - lh * ci - lh / 2;
      const chars = [...col];
      const colLen = chars.length * step - (e.ls || 0);
      let y0 = e.align === 'center' ? (total - colLen) / 2 : e.align === 'right' ? total - colLen : 0;
      chars.forEach((ch, i) => {
        const cy = y0 + i * step + e.size / 2;
        ctx.textAlign = 'center';
        if (DD.vRotate.includes(ch)) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 2); stroke ? ctx.strokeText(ch, 0, 0) : ctx.fillText(ch, 0, 0); ctx.restore(); }
        else if ('、。，．'.includes(ch)) { stroke ? ctx.strokeText(ch, cx + e.size * 0.6, cy - e.size * 0.55) : ctx.fillText(ch, cx + e.size * 0.6, cy - e.size * 0.55); }
        else stroke ? ctx.strokeText(ch, cx, cy) : ctx.fillText(ch, cx, cy);
      });
    });
    return;
  }
  const ax = e.align === 'center' ? e.w / 2 : e.align === 'right' ? e.w : 0;
  lines.forEach((l, i) => textLine(ctx, l, ax, i * lh + lh / 2, e.ls || 0, e.align || 'left', stroke));
};

/* ---------- 要素の描画 ---------- */
// pxScale: 1ワールド単位あたりの実ピクセル（影の大きさを合わせるため）
DD.drawElement = (ctx, e, onImg, pxScale = 1) => {
  if (e.type === 'text') { const m = ctx.getTransform(); DD.layoutText(ctx, e); ctx.setTransform(m); }
  ctx.save();
  ctx.globalAlpha = e.opacity ?? 1;
  if (e.blend && e.blend !== 'source-over') ctx.globalCompositeOperation = e.blend;
  const sh = e.shadow;
  const setShadow = (on) => {
    if (on && sh && sh.on) {
      ctx.shadowColor = DD.hexA(sh.color || '#000000', sh.alpha ?? 0.35);
      ctx.shadowOffsetX = (sh.x || 0) * pxScale; ctx.shadowOffsetY = (sh.y || 0) * pxScale; ctx.shadowBlur = (sh.blur || 0) * pxScale;
    } else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }
  };
  const c = DD.geo.center(e);
  ctx.translate(c.x, c.y);
  if (e.rot) ctx.rotate(e.rot * Math.PI / 180);
  if (e.flipX || e.flipY) ctx.scale(e.flipX ? -1 : 1, e.flipY ? -1 : 1);
  ctx.translate(-e.w / 2, -e.h / 2);
  const strokeSetup = () => {
    const sw = e.strokeW || 0;
    ctx.lineWidth = sw; ctx.strokeStyle = DD.makePaint(ctx, e.stroke || '#000000', e.w, e.h);
    ctx.lineCap = e.cap || (e.type === 'line' || e.type === 'path' ? 'round' : 'butt');
    ctx.lineJoin = e.join || 'round';
    ctx.setLineDash(e.dash === 'dash' ? [sw * 3, sw * 2] : e.dash === 'dot' ? [0.01, sw * 2] : []);
    if (e.dash === 'dot') ctx.lineCap = 'round';
  };
  if (DD.isShape(e)) {
    const p = DD.path2d(e);
    const fill = e.type === 'line' ? null : DD.makePaint(ctx, e.fill, e.w, e.h);
    const hasStroke = (e.strokeW || 0) > 0 || e.type === 'line';
    setShadow(true);
    if (hasStroke && e.strokeBehind) { strokeSetup(); ctx.stroke(p); setShadow(false); }
    if (fill) { ctx.fillStyle = fill; ctx.fill(p, e.fillRule || 'nonzero'); setShadow(false); }
    if (hasStroke && !e.strokeBehind) {
      if (e.type === 'line' && !e.strokeW) e.strokeW = 4;
      strokeSetup(); ctx.stroke(p);
      if (e.type === 'line' && e.arrow && e.arrow !== 'none') {
        setShadow(false); ctx.setLineDash([]);
        const s = Math.max(8, e.strokeW * 3.2), y = e.h / 2;
        ctx.fillStyle = ctx.strokeStyle;
        const head = (x, dir) => { ctx.beginPath(); ctx.moveTo(x + dir * s * 0.2, y); ctx.lineTo(x - dir * s, y - s * 0.6); ctx.lineTo(x - dir * s, y + s * 0.6); ctx.closePath(); ctx.fill(); };
        head(e.w, 1); if (e.arrow === 'both') head(0, -1);
      }
    }
  } else if (e.type === 'text') {
    ctx.font = `${e.weight || 400} ${e.size}px "${e.font || 'Noto Sans JP'}"`;
    ctx.fillStyle = DD.makePaint(ctx, e.color || '#222222', e.w, e.h) || '#222';
    setShadow(true);
    if ((e.strokeW || 0) > 0) {
      ctx.lineWidth = e.strokeW * 2; ctx.lineJoin = 'round'; ctx.strokeStyle = e.stroke || '#ffffff';
      DD.drawText(ctx, e, true); setShadow(false);
    }
    DD.drawText(ctx, e, false);
  } else if (e.type === 'image') {
    const img = DD.getImg(e.src, onImg);
    const clipE = { type: e.clip === 'ellipse' ? 'ellipse' : e.clip === 'star' ? 'star' : e.clip === 'polygon' ? 'polygon' : 'rect', w: e.w, h: e.h, radius: e.radius || 0, sides: 6, points: 5, inner: 0.5 };
    const p = DD.path2d(clipE);
    if (sh && sh.on) { setShadow(true); ctx.fillStyle = '#fff'; ctx.fill(p); setShadow(false); }
    ctx.save(); ctx.clip(p);
    if (img) {
      const z = e.zoom || 1;
      const s = Math.max(e.w / img.width, e.h / img.height) * z;
      const sw = e.w / s, shh = e.h / s;
      const px = (img.width - sw) * (0.5 + (e.panX || 0) / 2), py = (img.height - shh) * (0.5 + (e.panY || 0) / 2);
      ctx.drawImage(img, DD.clamp(px, 0, img.width - sw), DD.clamp(py, 0, img.height - shh), sw, shh, 0, 0, e.w, e.h);
    } else { ctx.fillStyle = '#ddd'; ctx.fillRect(0, 0, e.w, e.h); }
    ctx.restore();
    if ((e.strokeW || 0) > 0) { strokeSetup(); ctx.stroke(p); }
  }
  ctx.restore();
};

DD.drawDesign = (ctx, proj, onImg, opt = {}) => {
  if (!opt.transparent) { ctx.fillStyle = proj.bg || '#fff'; ctx.fillRect(0, 0, proj.w, proj.h); }
  proj.elements.forEach(e => { if (!e.hidden) DD.drawElement(ctx, e, onImg, opt.pxScale || 1); });
};

DD.exportDesign = async (proj, scale = 1, type = 'image/png', opt = {}) => {
  await Promise.all(proj.elements.filter(e => e.type === 'text').map(e => DD.fontReady(e.font, e.weight)));
  await Promise.all(proj.elements.filter(e => e.type === 'image').map(e => new Promise(r => { if (DD.getImg(e.src, r)) r(); setTimeout(r, 4000); })));
  const c = document.createElement('canvas');
  c.width = Math.round(proj.w * scale); c.height = Math.round(proj.h * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.beginPath(); ctx.rect(0, 0, proj.w, proj.h); ctx.clip();
  DD.drawDesign(ctx, proj, null, { pxScale: scale, transparent: opt.transparent && type === 'image/png' });
  return new Promise(r => c.toBlob(b => r({ blob: b, url: c.toDataURL(type, 0.85) }), type, 0.92));
};
DD.thumbOf = async (proj) => (await DD.exportDesign(proj, 360 / Math.max(proj.w, proj.h), 'image/jpeg')).url;

/* ---------- SVG書き出し（Illustratorなどで開ける） ---------- */
DD.toSVG = (proj) => {
  const defs = [], body = [];
  const esc = DD.esc;
  let gid = 0;
  const paintAttr = (f, e, attr) => {
    if (!f || f === 'none') return `${attr}="none"`;
    if (typeof f === 'string') return `${attr}="${esc(f)}"`;
    const id = 'g' + (++gid), w = e.w, h = e.h;
    const stops = (f.stops || []).map(s => `<stop offset="${s.o}" stop-color="${esc(s.c)}"/>`).join('');
    if (f.type === 'radial') defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${w / 2}" cy="${h / 2}" r="${Math.hypot(w, h) / 2}">${stops}</radialGradient>`);
    else {
      const a = (f.angle || 0) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), L = Math.abs(w / 2 * dx) + Math.abs(h / 2 * dy);
      defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${w / 2 - dx * L}" y1="${h / 2 - dy * L}" x2="${w / 2 + dx * L}" y2="${h / 2 + dy * L}">${stops}</linearGradient>`);
    }
    return `${attr}="url(#${id})"`;
  };
  const ctx = document.createElement('canvas').getContext('2d');
  proj.elements.forEach(e => {
    if (e.hidden) return;
    const c = DD.geo.center(e);
    const tf = `translate(${c.x} ${c.y})${e.rot ? ` rotate(${e.rot})` : ''}${e.flipX || e.flipY ? ` scale(${e.flipX ? -1 : 1} ${e.flipY ? -1 : 1})` : ''} translate(${-e.w / 2} ${-e.h / 2})`;
    let filter = '';
    if (e.shadow && e.shadow.on) {
      const id = 'f' + (++gid);
      defs.push(`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="${e.shadow.x || 0}" dy="${e.shadow.y || 0}" stdDeviation="${(e.shadow.blur || 0) / 2}" flood-color="${esc(e.shadow.color || '#000')}" flood-opacity="${e.shadow.alpha ?? 0.35}"/></filter>`);
      filter = ` filter="url(#${id})"`;
    }
    const style = e.blend && e.blend !== 'source-over' ? ` style="mix-blend-mode:${e.blend}"` : '';
    const op = (e.opacity ?? 1) < 1 ? ` opacity="${e.opacity}"` : '';
    let inner = '';
    const strokeAttrs = () => {
      const sw = e.strokeW || (e.type === 'line' ? 4 : 0);
      if (!sw) return '';
      const dash = e.dash === 'dash' ? ` stroke-dasharray="${sw * 3} ${sw * 2}"` : e.dash === 'dot' ? ` stroke-dasharray="0.01 ${sw * 2}"` : '';
      return ` ${paintAttr(e.stroke || '#000', e, 'stroke')} stroke-width="${sw}" stroke-linecap="${e.dash === 'dot' ? 'round' : e.cap || (e.type === 'line' || e.type === 'path' ? 'round' : 'butt')}" stroke-linejoin="${e.join || 'round'}"${dash}`;
    };
    if (DD.isShape(e)) {
      inner = `<path d="${DD.pathD(e)}" ${e.type === 'line' ? 'fill="none"' : paintAttr(e.fill, e, 'fill')}${e.fillRule === 'evenodd' ? ' fill-rule="evenodd"' : ''}${strokeAttrs()}${e.strokeBehind ? ' paint-order="stroke"' : ''}/>`;
      if (e.type === 'line' && e.arrow && e.arrow !== 'none') {
        const s = Math.max(8, (e.strokeW || 4) * 3.2), y = e.h / 2, col = esc(DD.solidOf(e.stroke) || '#000');
        const head = (x, d) => `<path d="M${x + d * s * 0.2} ${y}L${x - d * s} ${y - s * 0.6}L${x - d * s} ${y + s * 0.6}Z" fill="${col}"/>`;
        inner += head(e.w, 1) + (e.arrow === 'both' ? head(0, -1) : '');
      }
    } else if (e.type === 'text') {
      const lines = DD.layoutText(ctx, e), lh = e.size * (e.lh || 1.5);
      const fam = `${esc(e.font || 'Noto Sans JP')}, sans-serif`;
      const st = (e.strokeW || 0) > 0 ? ` stroke="${esc(e.stroke || '#fff')}" stroke-width="${e.strokeW * 2}" stroke-linejoin="round" paint-order="stroke"` : '';
      const common = `font-family="${fam}" font-size="${e.size}" font-weight="${e.weight || 400}" ${paintAttr(e.color || '#222', e, 'fill')}${st}${e.ls ? ` letter-spacing="${e.ls}"` : ''}`;
      if (e.vertical) {
        const step = e.size + (e.ls || 0);
        inner = lines.map((col, ci) => { const x = e.w - lh * ci - lh / 2; return [...col].map((ch, i) => `<text x="${x.toFixed(1)}" y="${(i * step + e.size / 2).toFixed(1)}" text-anchor="middle" dominant-baseline="central" ${common}${DD.vRotate.includes(ch) ? ` transform="rotate(90 ${x.toFixed(1)} ${(i * step + e.size / 2).toFixed(1)})"` : ''}>${esc(ch)}</text>`).join(''); }).join('');
      } else {
        const anchor = e.align === 'center' ? 'middle' : e.align === 'right' ? 'end' : 'start';
        const x = e.align === 'center' ? e.w / 2 : e.align === 'right' ? e.w : 0;
        inner = lines.map((l, i) => `<text x="${x}" y="${(i * lh + lh / 2).toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central" ${common}>${esc(l)}</text>`).join('');
      }
    } else if (e.type === 'image') {
      const id = 'c' + (++gid);
      const clipE = { type: e.clip === 'ellipse' ? 'ellipse' : e.clip === 'star' ? 'star' : e.clip === 'polygon' ? 'polygon' : 'rect', w: e.w, h: e.h, radius: e.radius || 0, sides: 6, points: 5, inner: 0.5 };
      defs.push(`<clipPath id="${id}"><path d="${DD.pathD(clipE)}"/></clipPath>`);
      inner = `<image href="${e.src}" x="0" y="0" width="${e.w}" height="${e.h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
      if (e.strokeW > 0) inner += `<path d="${DD.pathD(clipE)}" fill="none"${strokeAttrs()}/>`;
    }
    body.push(`<g transform="${tf}"${op}${filter}${style}>${inner}</g>`);
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${proj.w}" height="${proj.h}" viewBox="0 0 ${proj.w} ${proj.h}">
<defs>${defs.join('')}</defs>
<rect width="${proj.w}" height="${proj.h}" fill="${esc(proj.bg || '#fff')}"/>
${body.join('\n')}
</svg>`;
};

/* ---------- パスの計算 ---------- */
// 点列を間引く（Ramer–Douglas–Peucker）
DD.simplify = (pts, tol) => {
  if (pts.length < 3) return pts;
  const d2 = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy; if (!L) return Math.hypot(p.x - a.x, p.y - a.y); const t = DD.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / L, 0, 1); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
  const rec = (s, e, out) => {
    let mx = 0, idx = -1;
    for (let i = s + 1; i < e; i++) { const d = d2(pts[i], pts[s], pts[e]); if (d > mx) { mx = d; idx = i; } }
    if (mx > tol) { rec(s, idx, out); rec(idx, e, out); } else out.push(pts[e]);
  };
  const out = [pts[0]]; rec(0, pts.length - 1, out); return out;
};
// 点列 → なめらかなベジェのノード（ワールド座標）
DD.smoothNodes = (pts, closed) => {
  const n = pts.length, P = (i) => closed ? pts[(i + n) % n] : pts[DD.clamp(i, 0, n - 1)];
  return pts.map((p, i) => {
    const a = P(i - 1), b = P(i + 1);
    const tx = (b.x - a.x) / 6, ty = (b.y - a.y) / 6;
    const first = !closed && i === 0, last = !closed && i === n - 1;
    return { x: p.x, y: p.y, ix: first ? p.x : p.x - tx, iy: first ? p.y : p.y - ty, ox: last ? p.x : p.x + tx, oy: last ? p.y : p.y + ty, smooth: true };
  });
};
// ワールド座標のノードから path 要素を作る
DD.pathFromNodes = (nodes, closed, style) => {
  const xs = nodes.flatMap(n => [n.x, n.ix, n.ox]), ys = nodes.flatMap(n => [n.y, n.iy, n.oy]);
  let x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  if (w < 1) { x -= 0.5; w = 1; } if (h < 1) { y -= 0.5; h = 1; }
  const N = nodes.map(n => ({ x: (n.x - x) / w, y: (n.y - y) / h, ix: (n.ix - x) / w, iy: (n.iy - y) / h, ox: (n.ox - x) / w, oy: (n.oy - y) / h, smooth: !!n.smooth }));
  return { id: DD.uid(), type: 'path', x, y, w, h, nodes: N, closed: !!closed, opacity: 1, ...style };
};
// ノードを編集した後、枠を中身に合わせ直す
DD.refitPath = (e) => {
  const N = DD.contoursOf(e).flat(); if (!N.length) return;
  const xs = N.flatMap(n => [n.x, n.ix, n.ox]), ys = N.flatMap(n => [n.y, n.iy, n.oy]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
  if (Math.abs(x0) < 1e-4 && Math.abs(y0) < 1e-4 && Math.abs(x1 - 1) < 1e-4 && Math.abs(y1 - 1) < 1e-4) return;
  const nw = Math.max(1, (x1 - x0) * e.w), nh = Math.max(1, (y1 - y0) * e.h);
  // 新しい中心（ローカル、元の中心基準）
  const lcx = ((x0 + x1) / 2 - 0.5) * e.w, lcy = ((y0 + y1) / 2 - 0.5) * e.h;
  const c = DD.geo.toWorld(e, lcx, lcy);
  const sx = (x1 - x0) || 1, sy = (y1 - y0) || 1;
  N.forEach(n => { ['x', 'ix', 'ox'].forEach(k => n[k] = (n[k] - x0) / sx); ['y', 'iy', 'oy'].forEach(k => n[k] = (n[k] - y0) / sy); });
  e.w = nw; e.h = nh; e.x = c.x - nw / 2; e.y = c.y - nh / 2;
};
