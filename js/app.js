/* デザイン道場 — 共通処理（画面切替・保存・色計算・キャンバス補助） */
'use strict';

const DD = {
  version: '1.4.0',
  tabs: {},          // tab名 → { title, render(el) }
  stack: [],         // 画面の履歴 { title, render, cleanup }
  current: null,
};

/* ---------- 小物 ---------- */
DD.$ = (sel, root = document) => root.querySelector(sel);
DD.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];
DD.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
DD.esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
DD.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
DD.rand = (a, b) => a + Math.random() * (b - a);
DD.randi = (a, b) => Math.floor(DD.rand(a, b + 1));
DD.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
DD.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
DD.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

DD.toast = (msg, ms = 2200) => {
  const t = DD.$('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(DD._toastTimer);
  DD._toastTimer = setTimeout(() => { t.hidden = true; }, ms);
};

DD.modal = (html, onMount) => {
  const m = DD.$('#modal'), body = DD.$('#modalBody');
  body.innerHTML = html;
  m.hidden = false;
  const close = () => { m.hidden = true; body.innerHTML = ''; };
  m.onclick = (e) => { if (e.target === m) close(); };
  DD.$$('[data-close]', body).forEach(b => b.onclick = close);
  if (onMount) onMount(body, close);
  return close;
};

/* ---------- 保存（localStorage） ---------- */
DD.store = {
  get(key, def) {
    try { const v = localStorage.getItem('dd.' + key); return v == null ? def : JSON.parse(v); }
    catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem('dd.' + key, JSON.stringify(val)); return true; }
    catch (e) { DD.toast('保存できませんでした（容量不足の可能性）'); return false; }
  },
  remove(key) { try { localStorage.removeItem('dd.' + key); } catch (e) {} },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith('dd.')).map(k => k.slice(3)); } catch (e) { return []; } },
};

/* ---------- 保存（IndexedDB：作品・画像など大きいデータ） ---------- */
DD.db = {
  _p: null,
  open() {
    if (this._p) return this._p;
    this._p = new Promise((res, rej) => {
      const r = indexedDB.open('design-dojo', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return this._p;
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('projects', mode);
      const s = t.objectStore('projects');
      const out = fn(s);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  },
  put(p) { return this.tx('readwrite', s => s.put(p)); },
  get(id) { return this.tx('readonly', s => s.get(id)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); },
  all() { return this.tx('readonly', s => s.getAll()); },
};

/* ---------- 進捗 ---------- */
DD.progress = {
  get() { return DD.store.get('progress', { lessons: {}, drills: {}, log: [] }); },
  lessonDone(id) { const p = this.get(); p.lessons[id] = Date.now(); this.log(p, 'lesson', id); DD.store.set('progress', p); },
  drillScore(id, score) {
    const p = this.get();
    const d = p.drills[id] || { best: 0, plays: 0, recent: [] };
    d.best = Math.max(d.best, score); d.plays++; d.recent = [score, ...d.recent].slice(0, 10);
    p.drills[id] = d; this.log(p, 'drill', id, score); DD.store.set('progress', p);
    return d;
  },
  log(p, type, id, score) {
    p.log = [{ t: Date.now(), type, id, score }, ...(p.log || [])].slice(0, 300);
  },
  streak() {
    const days = new Set((this.get().log || []).map(l => new Date(l.t).toDateString()));
    let n = 0; const d = new Date();
    if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
    while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
};

/* ---------- 画面切替 ---------- */
DD.go = (tab) => {
  DD.cleanupAll();
  DD.current = tab;
  DD.stack = [];
  DD.$$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const t = DD.tabs[tab];
  DD.push(t.title, t.render, { root: true });
  DD.store.set('lastTab', tab);
};

DD.push = (title, render, opt = {}) => {
  const view = DD.$('#view');
  const prev = DD.stack[DD.stack.length - 1];
  if (prev && prev.cleanup) { prev.cleanup(); prev.cleanup = null; }
  const entry = { title, render, full: !!opt.full, scroll: 0 };
  if (prev) prev.scroll = window.scrollY;
  DD.stack.push(entry);
  DD.renderTop();
};

DD.back = () => {
  if (DD.stack.length <= 1) return;
  const top = DD.stack.pop();
  if (top.cleanup) top.cleanup();
  DD.renderTop(true);
};

DD.renderTop = (restore) => {
  const view = DD.$('#view');
  const e = DD.stack[DD.stack.length - 1];
  DD.$('#title').textContent = e.title;
  DD.$('#backBtn').hidden = DD.stack.length <= 1;
  DD.$('#topRight').innerHTML = '';
  view.className = e.full ? 'full' : '';
  view.innerHTML = '';
  const cleanup = e.render(view, e);
  e.cleanup = typeof cleanup === 'function' ? cleanup : null;
  window.scrollTo(0, restore ? e.scroll : 0);
};

DD.refresh = () => DD.renderTop(true);

DD.cleanupAll = () => { DD.stack.forEach(s => s.cleanup && s.cleanup()); };

DD.setTopRight = (el) => { const r = DD.$('#topRight'); r.innerHTML = ''; if (el) r.appendChild(el); };

/* ---------- 色の計算 ---------- */
DD.color = {
  hexToRgb(hex) {
    let h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  },
  rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => DD.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); },
  rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0; const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s * 100, l * 100];
  },
  hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  },
  hsl(h, s, l) { const [r, g, b] = this.hslToRgb(h, s, l); return this.rgbToHex(r, g, b); },
  hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360; s /= 100; v /= 100;
    const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return [f(5) * 255, f(3) * 255, f(1) * 255];
  },
  rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return [h, max ? d / max * 100 : 0, max * 100];
  },
  lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); },
  luminance(hex) { const [r, g, b] = this.hexToRgb(hex); return 0.2126 * this.lin(r) + 0.7152 * this.lin(g) + 0.0722 * this.lin(b); },
  contrast(a, b) { const la = this.luminance(a), lb = this.luminance(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); },
  rgbToLab(r, g, b) {
    const R = this.lin(r), G = this.lin(g), B = this.lin(b);
    let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    let y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
    let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    x = f(x); y = f(y); z = f(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  },
  labOf(hex) { return this.rgbToLab(...this.hexToRgb(hex)); },
  deltaE(a, b) { const A = this.labOf(a), B = this.labOf(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); },
  lightness(hex) { return this.labOf(hex)[0]; },        // 知覚明度 L*(0〜100)
  gray(L) { // L*から同じ明度のグレー
    const y = L > 8 ? Math.pow((L + 16) / 116, 3) : L / 903.3;
    const c = y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(y, 1 / 2.4) - 0.055;
    const v = Math.round(DD.clamp(c, 0, 1) * 255);
    return this.rgbToHex(v, v, v);
  },
  hueName(h) {
    const names = ['赤', '橙', '黄', '黄緑', '緑', '青緑', '水色', '青', '青紫', '紫', '赤紫', '赤'];
    const stops = [0, 25, 50, 75, 110, 160, 190, 215, 245, 275, 305, 340, 361];
    for (let i = 0; i < stops.length - 1; i++) if (h >= stops[i] && h < stops[i + 1]) return names[Math.min(i, 11)];
    return '赤';
  },
  readableOn(bg) { return this.contrast(bg, '#ffffff') >= this.contrast(bg, '#1f2430') ? '#ffffff' : '#1f2430'; },
};

/* ---------- キャンバス補助 ---------- */
DD.canvas = (w, h, cssW) => {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.width = (cssW || w) + 'px';
  c.style.aspectRatio = `${w} / ${h}`;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  c.logicalW = w; c.logicalH = h;
  return c;
};

// 角丸の四角
DD.rr = (ctx, x, y, w, h, r) => {
  r = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// 日本語も折り返すテキスト分割（1文字単位＋英単語はなるべくまとめる）
DD.wrapText = (ctx, text, maxW, letterSpacing = 0) => {
  const lines = [];
  const kinsoku = '、。，．・：；？！ー」』）】〉》〕｝]）…‥ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ,.!?)';
  String(text).split('\n').forEach(para => {
    if (para === '') { lines.push(''); return; }
    const tokens = para.match(/[A-Za-z0-9@#%&\-'’.,]+ ?|./gu) || [];
    let line = '';
    const width = s => ctx.measureText(s).width + letterSpacing * [...s].length;
    for (const tk of tokens) {
      const test = line + tk;
      if (width(test) > maxW && line !== '') {
        if (kinsoku.includes(tk[0]) && tk.length === 1) { line = test; continue; } // 行頭禁則：ぶら下げ
        lines.push(line.trimEnd());
        line = tk.trimStart();
        // 長すぎる単語は強制分割
        while (width(line) > maxW && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && width(line.slice(0, cut)) > maxW) cut--;
          lines.push(line.slice(0, cut)); line = line.slice(cut);
        }
      } else line = test;
    }
    lines.push(line.trimEnd());
  });
  return lines;
};

// 文字間付きで1行描画
DD.fillTextSpaced = (ctx, text, x, y, spacing, align) => {
  if (!spacing) { ctx.textAlign = align || 'left'; ctx.fillText(text, x, y); return; }
  const chars = [...text];
  const w = ctx.measureText(text).width + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.textAlign = 'left';
  for (const ch of chars) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + spacing; }
};

DD.fonts = [
  { id: 'Noto Sans JP', name: 'ゴシック（Noto Sans）', weights: [400, 700, 900] },
  { id: 'Noto Serif JP', name: '明朝（Noto Serif）', weights: [400, 700] },
  { id: 'Zen Old Mincho', name: '明朝（Zen Old）', weights: [400, 700] },
  { id: 'M PLUS Rounded 1c', name: '丸ゴシック（M+）', weights: [400, 800] },
  { id: 'Zen Maru Gothic', name: '丸ゴシック（Zen）', weights: [400, 700] },
  { id: 'Dela Gothic One', name: '極太（Dela Gothic）', weights: [400] },
];
DD.fontReady = async (family, weight = 400) => {
  try { await document.fonts.load(`${weight} 24px "${family}"`, 'あAa'); } catch (e) {}
};

// ポインタ位置（キャンバスの論理座標に変換）
DD.pointer = (canvas, e) => {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * canvas.logicalW, y: (e.clientY - r.top) / r.height * canvas.logicalH };
};

DD.downloadBlob = async (blob, filename) => {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

DD.readFileAsDataURL = (file) => new Promise((res, rej) => {
  const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file);
});
DD.loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// 画像を長辺maxにして縮小（AIに送る・保存用）
DD.shrinkImage = async (src, max = 1280, type = 'image/jpeg', q = 0.85) => {
  const img = await DD.loadImage(src);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  const ctx = c.getContext('2d');
  if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(type, q);
};

// 簡易マークダウン → HTML（AIの返答表示用）
DD.md = (text) => {
  const lines = DD.esc(text).split('\n');
  return lines.map(l => {
    if (/^#{1,4}\s/.test(l)) return `<h5>${l.replace(/^#+\s/, '')}</h5>`;
    l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (/^\s*[-*・]\s/.test(l)) return '・' + l.replace(/^\s*[-*・]\s/, '');
    return l;
  }).join('\n').replace(/\n(<h5>)/g, '$1').replace(/(<\/h5>)\n/g, '$1');
};

/* ---------- 起動 ---------- */
DD.start = () => {
  DD.$$('#tabbar button').forEach(b => b.onclick = () => DD.go(b.dataset.tab));
  DD.$('#backBtn').onclick = DD.back;
  const last = DD.store.get('lastTab', 'learn');
  DD.go(DD.tabs[last] ? last : 'learn');
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
};
