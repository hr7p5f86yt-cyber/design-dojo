/* 制作タブ：キャンバスエディタ（テキスト・図形・画像、スマートガイド、グリッド、配色、書き出し） */
'use strict';

DD.presets = [
  { id: 'sns', name: 'SNS正方形', w: 1080, h: 1080, cat: 'g' },
  { id: 'sns45', name: 'SNS縦 4:5', w: 1080, h: 1350, cat: 'g' },
  { id: 'poster', name: 'ポスター（B判縦）', w: 1030, h: 1456, cat: 'g' },
  { id: 'a4', name: 'チラシ A4縦', w: 1240, h: 1754, cat: 'g' },
  { id: 'card', name: '名刺 横', w: 1091, h: 661, cat: 'g' },
  { id: 'slide', name: 'スライド 16:9', w: 1920, h: 1080, cat: 'd' },
  { id: 'a4l', name: '資料 A4横', w: 1754, h: 1240, cat: 'd' },
];

DD.newProject = (preset, name) => ({
  id: DD.uid(), name: name || preset.name + 'の作品', w: preset.w, h: preset.h, preset: preset.id,
  bg: '#ffffff', elements: [], palette: ['#1f2430', '#ffffff', '#e2574c', '#f2efe8', '#2f6fde'],
  grid: { show: true, margin: 8, cols: preset.cat === 'd' ? 12 : 4, gutter: 2, thirds: false },
  created: Date.now(), updated: Date.now(), brief: null, reviews: [],
});

/* ---------- 描画（エディタ・書き出し・講評で共用） ---------- */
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

DD.layoutText = (ctx, e) => {
  ctx.font = `${e.weight || 400} ${e.size}px "${e.font || 'Noto Sans JP'}"`;
  const lines = DD.wrapText(ctx, e.text || '', Math.max(10, e.w), e.ls || 0);
  e.h = Math.max(e.size, lines.length * e.size * (e.lh || 1.5));
  return lines;
};

DD.drawElement = (ctx, e, onImg) => {
  ctx.save();
  ctx.globalAlpha = e.opacity ?? 1;
  if (e.type === 'rect') {
    DD.rr(ctx, e.x, e.y, e.w, e.h, e.radius || 0);
    if (e.fill && e.fill !== 'none') { ctx.fillStyle = e.fill; ctx.fill(); }
    if (e.strokeW > 0) { ctx.strokeStyle = e.stroke; ctx.lineWidth = e.strokeW; ctx.stroke(); }
  } else if (e.type === 'ellipse') {
    ctx.beginPath(); ctx.ellipse(e.x + e.w / 2, e.y + e.h / 2, Math.abs(e.w / 2), Math.abs(e.h / 2), 0, 0, Math.PI * 2);
    if (e.fill && e.fill !== 'none') { ctx.fillStyle = e.fill; ctx.fill(); }
    if (e.strokeW > 0) { ctx.strokeStyle = e.stroke; ctx.lineWidth = e.strokeW; ctx.stroke(); }
  } else if (e.type === 'line') {
    ctx.beginPath(); ctx.moveTo(e.x, e.y + e.h / 2); ctx.lineTo(e.x + e.w, e.y + e.h / 2);
    ctx.strokeStyle = e.stroke; ctx.lineWidth = e.strokeW || 4; ctx.lineCap = 'round'; ctx.stroke();
  } else if (e.type === 'text') {
    const lines = DD.layoutText(ctx, e);
    ctx.fillStyle = e.color || '#222';
    ctx.textBaseline = 'middle';
    const lh = e.size * (e.lh || 1.5);
    const ax = e.align === 'center' ? e.x + e.w / 2 : e.align === 'right' ? e.x + e.w : e.x;
    lines.forEach((l, i) => DD.fillTextSpaced(ctx, l, ax, e.y + i * lh + lh / 2, e.ls || 0, e.align || 'left'));
  } else if (e.type === 'image') {
    const img = DD.getImg(e.src, onImg);
    DD.rr(ctx, e.x, e.y, e.w, e.h, e.radius || 0); ctx.clip();
    if (img) {
      // object-fit: cover
      const s = Math.max(e.w / img.width, e.h / img.height);
      const sw = e.w / s, sh = e.h / s;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, e.x, e.y, e.w, e.h);
    } else { ctx.fillStyle = '#ddd'; ctx.fillRect(e.x, e.y, e.w, e.h); }
  }
  ctx.restore();
};

DD.drawDesign = (ctx, proj, onImg) => {
  ctx.fillStyle = proj.bg || '#fff';
  ctx.fillRect(0, 0, proj.w, proj.h);
  proj.elements.forEach(e => { if (!e.hidden) DD.drawElement(ctx, e, onImg); });
};

// 画像として書き出し（全画像の読み込みを待つ）
DD.exportDesign = async (proj, scale = 1, type = 'image/png') => {
  await Promise.all(proj.elements.filter(e => e.type === 'text').map(e => DD.fontReady(e.font, e.weight)));
  await Promise.all(proj.elements.filter(e => e.type === 'image').map(e => new Promise(r => { DD.getImg(e.src, r) ? r() : null; setTimeout(r, 4000); })));
  const c = document.createElement('canvas');
  c.width = Math.round(proj.w * scale); c.height = Math.round(proj.h * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  DD.drawDesign(ctx, proj);
  return new Promise(r => c.toBlob(b => r({ blob: b, url: c.toDataURL(type, 0.85) }), type, 0.9));
};

DD.thumbOf = async (proj) => {
  const s = 360 / Math.max(proj.w, proj.h);
  const r = await DD.exportDesign(proj, s, 'image/jpeg');
  return r.url;
};

/* ---------- 制作タブ（作品一覧） ---------- */
DD.tabs.create = {
  title: '制作',
  render(el) {
    el.appendChild(DD.h(`<div class="card"><b>新しく作る</b><p class="small muted">「お題で制作」は、架空の依頼（クライアント・目的・文章）に沿ってデザインする実践練習です。仕事に近い流れで、完成したら自動チェックとAI講評を受けられます。</p>
      <div class="row"><button class="btn primary" id="brief">📝 お題で制作</button><button class="btn" id="free">＋ 自由に作る</button></div></div>`));
    DD.$('#brief', el).onclick = () => DD.chooseBrief();
    DD.$('#free', el).onclick = () => DD.choosePreset((p) => DD.openEditor(DD.newProject(p)));
    el.appendChild(DD.h('<h3>作品</h3>'));
    const g = DD.h('<div class="grid"><p class="muted">読み込み中…</p></div>');
    el.appendChild(g);
    DD.db.all().then(list => {
      g.innerHTML = '';
      if (!list.length) { g.innerHTML = '<p class="muted">まだ作品がありません。</p>'; return; }
      list.sort((a, b) => b.updated - a.updated).forEach(p => {
        const last = (p.reviews || [])[0];
        const t = DD.h(`<div class="tile" style="padding:8px">
          <div style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;background:var(--bg);border-radius:8px;overflow:hidden">${p.thumb ? `<img src="${p.thumb}" style="max-width:100%;max-height:100%">` : ''}</div>
          <b style="font-size:13px;margin-top:6px">${DD.esc(p.name)}</b>
          <span class="muted small">${new Date(p.updated).toLocaleDateString()}${last ? `・${last.score}点` : ''}</span>
          <div class="row"><button class="btn sm" data-a="open">開く</button><button class="btn sm" data-a="dup">複製</button><button class="btn sm" data-a="del">🗑</button></div></div>`);
        t.querySelector('[data-a=open]').onclick = () => DD.openEditor(p);
        t.querySelector('img')?.addEventListener('click', () => DD.openEditor(p));
        t.querySelector('[data-a=dup]').onclick = async () => { const c = JSON.parse(JSON.stringify(p)); c.id = DD.uid(); c.name += '（コピー）'; c.updated = Date.now(); await DD.db.put(c); DD.refresh(); };
        t.querySelector('[data-a=del]').onclick = async () => { if (confirm(`「${p.name}」を削除しますか？`)) { await DD.db.del(p.id); DD.refresh(); } };
        g.appendChild(t);
      });
    }).catch(() => { g.innerHTML = '<p class="muted">作品を読み込めませんでした（プライベートブラウズでは保存できません）</p>'; });
  },
};

DD.choosePreset = (cb, onlyCat) => {
  DD.modal(`<h3 style="margin-top:0">サイズを選ぶ</h3><div class="grid" id="ps"></div><button class="btn" data-close style="margin-top:12px">閉じる</button>`, (body, close) => {
    DD.presets.filter(p => !onlyCat || p.cat === onlyCat).forEach(p => {
      const b = DD.h(`<button class="tile"><b>${DD.esc(p.name)}</b><span class="muted">${p.w}×${p.h}</span><span class="badge ${p.cat === 'd' ? 'cat-d' : 'cat-g'}">${p.cat === 'd' ? '資料' : 'グラフィック'}</span></button>`);
      b.onclick = () => { close(); cb(p); };
      DD.$('#ps', body).appendChild(b);
    });
  });
};

/* ---------- エディタ本体 ---------- */
DD.openEditor = (proj) => {
  DD.push(proj.name, (el) => {
    let sel = null;           // 選択中の要素id
    let zoom = 0;             // 0=画面に合わせる
    let guides = [];          // スマートガイド
    const hist = [JSON.stringify(proj.elements)]; let hi = 0;
    let saveTimer = null, commitTimer = null;

    el.innerHTML = `
      <div class="toolbar">
        <button class="btn" data-add="text">＋文字</button>
        <button class="btn" data-add="rect">＋四角</button>
        <button class="btn" data-add="ellipse">＋丸</button>
        <button class="btn" data-add="line">＋線</button>
        <button class="btn" data-add="image">＋画像</button>
        <button class="btn" id="undo">↶</button><button class="btn" id="redo">↷</button>
        <button class="btn" id="gridBtn">▦ ガイド</button>
        <select id="zoom" style="width:auto"><option value="0">全体</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select>
        <button class="btn blue" id="reviewBtn">✅ 講評</button>
        <button class="btn" id="exportBtn">⤓ 書き出し</button>
      </div>
      <div class="editor">
        <div><div class="canvas-wrap" id="stage" style="overflow:auto;max-height:62vh;justify-content:flex-start;align-items:flex-start;padding:10px"></div>
          <p class="muted small" style="margin:6px 2px">要素をタップで選択、ドラッグで移動、角の■で大きさ変更。赤い線はスマートガイド（ほかの要素や余白にそろう位置）です。</p></div>
        <div class="stack" id="side"></div>
      </div>
      <input type="file" accept="image/*" id="imgIn" hidden>`;

    const stage = DD.$('#stage', el), side = DD.$('#side', el);
    const canvas = document.createElement('canvas');
    stage.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let scale = 1, dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const find = (id) => proj.elements.find(e => e.id === id);
    const selected = () => find(sel);

    const fit = () => {
      const availW = Math.max(200, stage.clientWidth - 20);
      const availH = Math.max(240, window.innerHeight * 0.62 - 20);
      const fitScale = Math.min(availW / proj.w, availH / proj.h);
      scale = zoom ? fitScale * zoom : fitScale;
      canvas.style.width = proj.w * scale + 'px';
      canvas.style.height = proj.h * scale + 'px';
      canvas.width = Math.round(proj.w * scale * dpr);
      canvas.height = Math.round(proj.h * scale * dpr);
      stage.style.justifyContent = zoom ? 'flex-start' : 'center';
      draw();
    };

    /* ---- 描画 ---- */
    const draw = () => {
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      ctx.clearRect(0, 0, proj.w, proj.h);
      DD.drawDesign(ctx, proj, draw);
      const px = 1 / scale; // 画面上の1px
      // ガイド（余白・カラム・三分割）
      if (proj.grid.show) {
        const g = proj.grid, m = Math.min(proj.w, proj.h) * g.margin / 100;
        ctx.save(); ctx.lineWidth = px;
        ctx.strokeStyle = 'rgba(47,111,222,.55)'; ctx.setLineDash([6 * px, 4 * px]);
        ctx.strokeRect(m, m, proj.w - 2 * m, proj.h - 2 * m);
        if (g.cols > 1) {
          const gut = proj.w * g.gutter / 100, cw = (proj.w - 2 * m - gut * (g.cols - 1)) / g.cols;
          ctx.fillStyle = 'rgba(47,111,222,.06)';
          for (let i = 0; i < g.cols; i++) ctx.fillRect(m + i * (cw + gut), m, cw, proj.h - 2 * m);
        }
        if (g.thirds) {
          ctx.strokeStyle = 'rgba(226,87,76,.5)';
          [1, 2].forEach(k => {
            ctx.beginPath(); ctx.moveTo(proj.w * k / 3, 0); ctx.lineTo(proj.w * k / 3, proj.h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, proj.h * k / 3); ctx.lineTo(proj.w, proj.h * k / 3); ctx.stroke();
          });
        }
        ctx.restore();
      }
      // スマートガイド
      ctx.save(); ctx.strokeStyle = '#ff2d55'; ctx.lineWidth = px;
      guides.forEach(g => { ctx.beginPath(); if (g.x != null) { ctx.moveTo(g.x, 0); ctx.lineTo(g.x, proj.h); } else { ctx.moveTo(0, g.y); ctx.lineTo(proj.w, g.y); } ctx.stroke(); });
      ctx.restore();
      // 選択枠
      const s = selected();
      if (s) {
        ctx.save(); ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = 2 * px;
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        const hs = 12 * px;
        ctx.fillStyle = '#fff';
        handles(s).forEach(h => { ctx.fillRect(h.x - hs / 2, h.y - hs / 2, hs, hs); ctx.strokeRect(h.x - hs / 2, h.y - hs / 2, hs, hs); });
        ctx.restore();
      }
    };
    const handles = (s) => s.type === 'text' || s.type === 'line'
      ? [{ k: 'w', x: s.x, y: s.y + s.h / 2 }, { k: 'e', x: s.x + s.w, y: s.y + s.h / 2 }]
      : [{ k: 'nw', x: s.x, y: s.y }, { k: 'ne', x: s.x + s.w, y: s.y }, { k: 'sw', x: s.x, y: s.y + s.h }, { k: 'se', x: s.x + s.w, y: s.y + s.h }];

    /* ---- 履歴・保存 ---- */
    const commit = () => {
      const snap = JSON.stringify(proj.elements);
      if (snap === hist[hi]) return;
      hist.splice(hi + 1); hist.push(snap); if (hist.length > 80) hist.shift(); hi = hist.length - 1;
      scheduleSave();
    };
    const commitSoon = () => { clearTimeout(commitTimer); commitTimer = setTimeout(commit, 500); };
    const scheduleSave = () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 900);
    };
    const save = async () => {
      proj.updated = Date.now();
      try { proj.thumb = await DD.thumbOf(proj); } catch (e) {}
      try { await DD.db.put(proj); } catch (e) { DD.toast('保存に失敗しました'); }
    };
    const undo = () => { if (hi > 0) { hi--; proj.elements = JSON.parse(hist[hi]); if (!selected()) sel = null; panel(); draw(); scheduleSave(); } };
    const redo = () => { if (hi < hist.length - 1) { hi++; proj.elements = JSON.parse(hist[hi]); panel(); draw(); scheduleSave(); } };

    /* ---- 要素の追加 ---- */
    const m0 = () => Math.min(proj.w, proj.h) * proj.grid.margin / 100;
    const add = (type, extra = {}) => {
      const u = Math.min(proj.w, proj.h);
      const base = { id: DD.uid(), type, x: m0(), y: m0(), opacity: 1 };
      let e;
      if (type === 'text') e = { ...base, w: proj.w - 2 * m0(), h: 100, text: 'テキスト', font: 'Noto Sans JP', weight: 700, size: Math.round(u / 16), lh: 1.5, ls: 0, color: proj.palette[0] || '#222', align: 'left' };
      if (type === 'rect') e = { ...base, w: u * 0.4, h: u * 0.25, fill: proj.palette[3] || '#eee', stroke: '#222222', strokeW: 0, radius: 0 };
      if (type === 'ellipse') e = { ...base, w: u * 0.3, h: u * 0.3, fill: proj.palette[2] || '#e2574c', stroke: '#222222', strokeW: 0 };
      if (type === 'line') e = { ...base, w: u * 0.4, h: 20, stroke: proj.palette[0] || '#222', strokeW: Math.max(2, Math.round(u / 200)) };
      if (type === 'image') e = { ...base, w: u * 0.5, h: u * 0.5, radius: 0, ...extra };
      Object.assign(e, extra);
      proj.elements.push(e); sel = e.id;
      commit(); panel(); draw();
      if (type === 'text') DD.fontReady(e.font, e.weight).then(draw);
      return e;
    };
    DD.$$('[data-add]', el).forEach(b => b.onclick = () => {
      if (b.dataset.add === 'image') DD.$('#imgIn', el).click(); else add(b.dataset.add);
    });
    DD.$('#imgIn', el).onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      const src = await DD.shrinkImage(await DD.readFileAsDataURL(f), 1600, f.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88);
      const img = await DD.loadImage(src);
      const u = Math.min(proj.w, proj.h) * 0.6, s = u / Math.max(img.width, img.height);
      add('image', { src, w: img.width * s, h: img.height * s, x: (proj.w - img.width * s) / 2, y: (proj.h - img.height * s) / 2 });
      ev.target.value = '';
    };

    /* ---- ポインタ操作 ---- */
    let act = null, lastTap = 0;
    const toProj = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; };
    const hit = (p) => [...proj.elements].reverse().find(e => !e.hidden && !e.locked && p.x >= e.x - 4 / scale && p.x <= e.x + e.w + 4 / scale && p.y >= e.y - 4 / scale && p.y <= e.y + e.h + 4 / scale);

    canvas.onpointerdown = (ev) => {
      const p = toProj(ev);
      const s = selected();
      if (s) {
        const hs = 22 / scale;
        const h = handles(s).find(h => Math.abs(h.x - p.x) < hs && Math.abs(h.y - p.y) < hs);
        if (h) { act = { mode: 'resize', k: h.k, e: s, start: { ...s }, p0: p }; canvas.setPointerCapture(ev.pointerId); return; }
      }
      const e = hit(p);
      if (e) {
        const now = Date.now();
        if (sel === e.id && e.type === 'text' && now - lastTap < 350) { const ta = DD.$('#ptext', side); if (ta) { ta.focus(); ta.select(); } }
        lastTap = now;
        if (sel !== e.id) { sel = e.id; panel(); }
        act = { mode: 'move', e, start: { ...e }, p0: p };
        canvas.setPointerCapture(ev.pointerId);
      } else {
        if (sel) { sel = null; panel(); }
        if (zoom) act = { mode: 'pan', c0: { x: ev.clientX, y: ev.clientY }, s0: { l: stage.scrollLeft, t: stage.scrollTop } };
      }
      draw();
    };

    const snapCandidates = (skip) => {
      const xs = [0, proj.w / 2, proj.w], ys = [0, proj.h / 2, proj.h];
      const m = m0(); xs.push(m, proj.w - m); ys.push(m, proj.h - m);
      if (proj.grid.thirds) { xs.push(proj.w / 3, proj.w * 2 / 3); ys.push(proj.h / 3, proj.h * 2 / 3); }
      if (proj.grid.show && proj.grid.cols > 1) {
        const gut = proj.w * proj.grid.gutter / 100, cw = (proj.w - 2 * m - gut * (proj.grid.cols - 1)) / proj.grid.cols;
        for (let i = 1; i < proj.grid.cols; i++) { xs.push(m + i * (cw + gut) - gut, m + i * (cw + gut)); }
      }
      proj.elements.forEach(o => { if (o.id === skip || o.hidden) return; xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); });
      return { xs, ys };
    };
    const snap1 = (vals, cands, thr) => {
      let best = null;
      vals.forEach((v, i) => cands.forEach(c => { const d = c - v; if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, c, i }; }));
      return best;
    };

    canvas.onpointermove = (ev) => {
      if (!act) return;
      if (act.mode === 'pan') { stage.scrollLeft = act.s0.l - (ev.clientX - act.c0.x); stage.scrollTop = act.s0.t - (ev.clientY - act.c0.y); return; }
      const p = toProj(ev), dx = p.x - act.p0.x, dy = p.y - act.p0.y, e = act.e, st = act.start;
      const thr = 7 / scale;
      guides = [];
      if (act.mode === 'move') {
        let nx = st.x + dx, ny = st.y + dy;
        const { xs, ys } = snapCandidates(e.id);
        const bx = snap1([nx, nx + e.w / 2, nx + e.w], xs, thr);
        const by = snap1([ny, ny + e.h / 2, ny + e.h], ys, thr);
        if (bx) { nx += bx.d; guides.push({ x: bx.c }); }
        if (by) { ny += by.d; guides.push({ y: by.c }); }
        e.x = Math.round(nx); e.y = Math.round(ny);
      } else {
        const k = act.k; let { x, y, w, h } = st;
        const { xs, ys } = snapCandidates(e.id);
        if (k.includes('e')) { w = st.w + dx; const b = snap1([x + w], xs, thr); if (b) { w += b.d; guides.push({ x: b.c }); } }
        if (k.includes('w')) { x = st.x + dx; const b = snap1([x], xs, thr); if (b) { x += b.d; guides.push({ x: b.c }); } w = st.x + st.w - x; }
        if (k.includes('s')) { h = st.h + dy; const b = snap1([y + h], ys, thr); if (b) { h += b.d; guides.push({ y: b.c }); } }
        if (k.includes('n')) { y = st.y + dy; const b = snap1([y], ys, thr); if (b) { y += b.d; guides.push({ y: b.c }); } h = st.y + st.h - y; }
        if (e.type === 'image' && e.keepRatio !== false && k.length === 2) { // 縦横比を保つ
          const r = st.w / st.h;
          if (Math.abs(w / st.w) > Math.abs(h / st.h)) { const nh = w / r; if (k.includes('n')) y = st.y + st.h - nh; h = nh; }
          else { const nw = h * r; if (k.includes('w')) x = st.x + st.w - nw; w = nw; }
        }
        if (w < 8) w = 8; if (h < 8 && e.type !== 'text') h = 8;
        Object.assign(e, { x: Math.round(x), y: Math.round(y), w: Math.round(w) });
        if (e.type !== 'text' && e.type !== 'line') e.h = Math.round(h);
      }
      draw(); updatePos();
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      if (act && act.mode !== 'pan') commit();
      act = null; guides = []; draw();
    };

    /* ---- キーボード（iPad＋キーボード用） ---- */
    const onKey = (ev) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      const s = selected();
      if ((ev.metaKey || ev.ctrlKey) && ev.key === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
      if (!s) return;
      const step = ev.shiftKey ? 10 : 1;
      const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
      if (mv) { ev.preventDefault(); s.x += mv[0]; s.y += mv[1]; draw(); updatePos(); commitSoon(); }
      if (ev.key === 'Backspace' || ev.key === 'Delete') { ev.preventDefault(); removeSel(); }
      if ((ev.metaKey || ev.ctrlKey) && ev.key === 'd') { ev.preventDefault(); dupSel(); }
    };
    document.addEventListener('keydown', onKey);

    const removeSel = () => { proj.elements = proj.elements.filter(e => e.id !== sel); sel = null; commit(); panel(); draw(); };
    const dupSel = () => { const s = selected(); if (!s) return; const c = { ...JSON.parse(JSON.stringify(s)), id: DD.uid(), x: s.x + 20, y: s.y + 20 }; proj.elements.splice(proj.elements.indexOf(s) + 1, 0, c); sel = c.id; commit(); panel(); draw(); };

    /* ---- 右パネル ---- */
    let updatePos = () => {};
    const colorField = (label, key, e) => `<label>${label}</label><div class="row" style="flex-wrap:nowrap"><input type="color" data-k="${key}" value="${/^#[0-9a-f]{6}$/i.test(e[key]) ? e[key] : '#000000'}"><input type="text" data-k="${key}" value="${DD.esc(e[key])}" style="font-size:13px;padding:5px"></div>`;
    const panel = () => {
      side.innerHTML = '';
      const s = selected();
      if (proj.brief) side.appendChild(briefCard());
      if (s) side.appendChild(propPanel(s)); else side.appendChild(boardPanel());
      side.appendChild(palettePanel());
      side.appendChild(layersPanel());
    };

    const briefCard = () => {
      const b = proj.brief;
      const c = DD.h(`<div class="panel"><h4>📝 お題</h4><b>${DD.esc(b.title)}</b>
        <p class="small" style="margin:4px 0">${DD.esc(b.client || '')}${b.purpose ? '｜' + DD.esc(b.purpose) : ''}</p>
        ${b.target ? `<p class="small muted" style="margin:2px 0">対象：${DD.esc(b.target)}</p>` : ''}
        ${(b.requirements || []).length ? `<ul class="small" style="padding-left:18px;margin:6px 0">${b.requirements.map(r => `<li>${DD.esc(r)}</li>`).join('')}</ul>` : ''}
        <details class="small"><summary>入れる文章</summary><pre style="white-space:pre-wrap;font-family:inherit">${DD.esc((b.copy || []).join('\n'))}</pre></details>
        <button class="btn sm" id="placeCopy" style="margin-top:6px">文章をまとめて配置</button></div>`);
      DD.$('#placeCopy', c).onclick = () => {
        const u = Math.min(proj.w, proj.h); let y = m0();
        (b.copy || []).forEach((t, i) => {
          const e = add('text', { text: t, y, size: Math.round(u / (i === 0 ? 14 : 28)), weight: i === 0 ? 700 : 400 });
          DD.layoutText(ctx, e); y += e.h + u * 0.02;
        });
        sel = null; panel(); draw();
        DD.toast('文章を配置しました。大きさ・位置・色を整えましょう');
      };
      return c;
    };

    const boardPanel = () => {
      const g = proj.grid;
      const c = DD.h(`<div class="panel"><h4>作品の設定</h4>
        <label>名前</label><input type="text" id="pname" value="${DD.esc(proj.name)}">
        ${colorField('背景色', 'bg', proj)}
        <p class="small muted" style="margin:6px 0 0">${proj.w} × ${proj.h}px</p>
        <h4 style="margin-top:12px">ガイド</h4>
        <div class="two"><div><label>余白（短辺の%）</label><input type="number" id="gm" value="${g.margin}" min="0" max="30"></div>
        <div><label>カラム数</label><select id="gc">${[1, 2, 3, 4, 6, 12].map(n => `<option ${n === g.cols ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
        <label class="row" style="margin-top:8px;font-size:13px;color:var(--ink)"><input type="checkbox" id="gt" ${g.thirds ? 'checked' : ''}> 三分割線を表示</label></div>`);
      DD.$('#pname', c).onchange = (ev) => { proj.name = ev.target.value || '無題'; DD.$('#title').textContent = proj.name; scheduleSave(); };
      DD.$$('[data-k=bg]', c).forEach(i => i.oninput = () => { proj.bg = i.value; DD.$$('[data-k=bg]', c).forEach(o => { if (o !== i) o.value = i.value; }); draw(); scheduleSave(); });
      DD.$('#gm', c).oninput = (ev) => { g.margin = +ev.target.value || 0; draw(); scheduleSave(); };
      DD.$('#gc', c).onchange = (ev) => { g.cols = +ev.target.value; draw(); scheduleSave(); };
      DD.$('#gt', c).onchange = (ev) => { g.thirds = ev.target.checked; draw(); scheduleSave(); };
      return c;
    };

    const propPanel = (e) => {
      const names = { text: '文字', rect: '四角', ellipse: '丸', line: '線', image: '画像' };
      const c = DD.h(`<div class="panel"><h4>${names[e.type]}の設定</h4>
        ${e.type === 'text' ? `<textarea id="ptext">${DD.esc(e.text)}</textarea>
          <label>書体</label><select data-k="font">${DD.fonts.map(f => `<option value="${f.id}" ${f.id === e.font ? 'selected' : ''}>${f.name}</option>`).join('')}</select>
          <div class="three"><div><label>太さ</label><select data-k="weight" data-num>${(DD.fonts.find(f => f.id === e.font) || DD.fonts[0]).weights.map(w => `<option ${w === e.weight ? 'selected' : ''}>${w}</option>`).join('')}</select></div>
          <div><label>大きさ</label><input type="number" data-k="size" data-num value="${e.size}"></div>
          <div><label>行間(倍)</label><input type="number" step="0.05" data-k="lh" data-num value="${e.lh}"></div></div>
          <div class="two"><div><label>字間(px)</label><input type="number" data-k="ls" data-num value="${e.ls || 0}"></div>
          <div><label>揃え</label><div class="seg" id="al">${['left', 'center', 'right'].map(a => `<button data-a="${a}" class="${e.align === a ? 'on' : ''}">${{ left: '左', center: '中', right: '右' }[a]}</button>`).join('')}</div></div></div>
          ${colorField('文字色', 'color', e)}` : ''}
        ${e.type === 'rect' || e.type === 'ellipse' ? `${colorField('塗り', 'fill', e)}${colorField('線の色', 'stroke', e)}
          <div class="two"><div><label>線の太さ</label><input type="number" data-k="strokeW" data-num value="${e.strokeW || 0}"></div>
          ${e.type === 'rect' ? `<div><label>角の丸み</label><input type="number" data-k="radius" data-num value="${e.radius || 0}"></div>` : ''}</div>` : ''}
        ${e.type === 'line' ? `${colorField('線の色', 'stroke', e)}<label>太さ</label><input type="number" data-k="strokeW" data-num value="${e.strokeW}">` : ''}
        ${e.type === 'image' ? `<label>角の丸み</label><input type="number" data-k="radius" data-num value="${e.radius || 0}">
          <label class="row" style="font-size:13px;color:var(--ink)"><input type="checkbox" id="kr" ${e.keepRatio !== false ? 'checked' : ''}> 縦横比を保つ（外すとトリミング枠として使えます）</label>` : ''}
        <label>不透明度 <span id="opv">${Math.round((e.opacity ?? 1) * 100)}%</span></label><input type="range" min="0" max="1" step="0.05" data-k="opacity" data-num value="${e.opacity ?? 1}">
        <div class="three" id="pos"></div>
        <h4 style="margin-top:10px">位置をそろえる（作品に対して）</h4>
        <div class="row" id="aligns">
          <button class="btn sm" data-al="l">左</button><button class="btn sm" data-al="c">左右中央</button><button class="btn sm" data-al="r">右</button>
          <button class="btn sm" data-al="t">上</button><button class="btn sm" data-al="m">上下中央</button><button class="btn sm" data-al="b">下</button>
        </div>
        <p class="small muted" style="margin:4px 0 0">左・右・上・下は余白ガイドの線にそろえます</p>
        <div class="row" style="margin-top:10px">
          <button class="btn sm" id="fw">前面へ</button><button class="btn sm" id="bw">背面へ</button>
          <button class="btn sm" id="dup">複製</button><button class="btn sm" id="del" style="color:var(--bad)">削除</button></div></div>`);
      const pos = DD.$('#pos', c);
      updatePos = () => {
        const s = selected(); if (!s || !pos.isConnected) return;
        pos.innerHTML = ['x', 'y', 'w'].concat(s.type === 'text' || s.type === 'line' ? [] : ['h']).map(k => `<div><label>${{ x: 'X', y: 'Y', w: '幅', h: '高さ' }[k]}</label><input type="number" data-p="${k}" value="${Math.round(s[k])}"></div>`).join('');
        DD.$$('[data-p]', pos).forEach(i => i.onchange = () => { s[i.dataset.p] = +i.value; draw(); commit(); });
      };
      updatePos();
      const ta = DD.$('#ptext', c);
      if (ta) ta.oninput = () => { e.text = ta.value; draw(); updatePos(); commitSoon(); };
      DD.$$('[data-k]', c).forEach(i => {
        const ev = i.tagName === 'SELECT' ? 'onchange' : 'oninput';
        i[ev] = () => {
          let v = i.value; if (i.dataset.num !== undefined) v = +v;
          if (i.type === 'text' && i.dataset.k && !/^#?[0-9a-f]{3,6}$/i.test(v) && v !== 'none') return;
          e[i.dataset.k] = v;
          DD.$$(`[data-k=${i.dataset.k}]`, c).forEach(o => { if (o !== i && o.type !== 'range') o.value = v; });
          if (i.dataset.k === 'opacity') DD.$('#opv', c).textContent = Math.round(v * 100) + '%';
          if (i.dataset.k === 'font') {
            const f = DD.fonts.find(f => f.id === v); if (!f.weights.includes(e.weight)) e.weight = f.weights[f.weights.length - 1];
            DD.fontReady(v, e.weight).then(() => { draw(); updatePos(); }); panel();
          }
          if (i.dataset.k === 'weight') DD.fontReady(e.font, v).then(draw);
          draw(); updatePos(); commitSoon();
        };
      });
      DD.$$('#al button', c).forEach(b => b.onclick = () => { e.align = b.dataset.a; DD.$$('#al button', c).forEach(x => x.classList.toggle('on', x === b)); draw(); commit(); });
      const kr = DD.$('#kr', c); if (kr) kr.onchange = () => { e.keepRatio = kr.checked; commit(); };
      DD.$$('[data-al]', c).forEach(b => b.onclick = () => {
        const m = m0();
        ({ l: () => e.x = m, c: () => e.x = (proj.w - e.w) / 2, r: () => e.x = proj.w - m - e.w, t: () => e.y = m, m: () => e.y = (proj.h - e.h) / 2, b: () => e.y = proj.h - m - e.h })[b.dataset.al]();
        e.x = Math.round(e.x); e.y = Math.round(e.y); draw(); updatePos(); commit();
      });
      DD.$('#fw', c).onclick = () => { const i = proj.elements.indexOf(e); if (i < proj.elements.length - 1) { proj.elements.splice(i, 1); proj.elements.splice(i + 1, 0, e); commit(); panel(); draw(); } };
      DD.$('#bw', c).onclick = () => { const i = proj.elements.indexOf(e); if (i > 0) { proj.elements.splice(i, 1); proj.elements.splice(i - 1, 0, e); commit(); panel(); draw(); } };
      DD.$('#dup', c).onclick = dupSel;
      DD.$('#del', c).onclick = removeSel;
      return c;
    };

    const palettePanel = () => {
      const c = DD.h(`<div class="panel"><h4>パレット ${sel ? '（タップで選択中の要素に適用）' : ''}</h4><div class="palette" id="pal"></div>
        <div class="row" style="margin-top:8px"><button class="btn sm" id="gen">配色を作る</button><button class="btn sm" id="padd">＋色を追加</button></div></div>`);
      const pal = DD.$('#pal', c);
      proj.palette.forEach((col, i) => {
        const b = DD.h(`<button style="background:${col}" title="${col}"></button>`);
        let pressT;
        b.onpointerdown = () => { pressT = setTimeout(() => { pressT = null; if (confirm(`${col} をパレットから外しますか？`)) { proj.palette.splice(i, 1); scheduleSave(); panel(); } }, 600); };
        b.onpointerup = () => {
          if (!pressT) return; clearTimeout(pressT);
          const s = selected();
          if (!s) { DD.toast(`${col}（長押しで削除）`); return; }
          const key = s.type === 'text' ? 'color' : s.type === 'line' ? 'stroke' : s.type === 'image' ? null : 'fill';
          if (key) { s[key] = col; commit(); panel(); draw(); }
        };
        pal.appendChild(b);
      });
      DD.$('#padd', c).onclick = () => {
        const s = selected();
        const col = s ? (s.color || s.fill || s.stroke) : proj.bg;
        if (col && !proj.palette.includes(col)) { proj.palette.push(col); scheduleSave(); panel(); }
      };
      DD.$('#gen', c).onclick = () => DD.paletteMaker(proj.palette[2] || '#e2574c', (cols) => { proj.palette = cols; scheduleSave(); panel(); });
      return c;
    };

    const layersPanel = () => {
      const c = DD.h('<div class="panel"><h4>レイヤー（上が前面）</h4><div class="layers"></div></div>');
      const L = DD.$('.layers', c);
      const label = (e) => ({ text: '文字：' + (e.text || '').split('\n')[0].slice(0, 14), rect: '■ 四角', ellipse: '● 丸', line: '― 線', image: '🖼 画像' }[e.type]);
      [...proj.elements].reverse().forEach(e => {
        const d = DD.h(`<div class="${e.id === sel ? 'on' : ''}">${e.hidden ? '🙈 ' : ''}${e.locked ? '🔒 ' : ''}${DD.esc(label(e))}</div>`);
        d.onclick = () => { sel = e.id; panel(); draw(); };
        L.appendChild(d);
      });
      if (!proj.elements.length) L.innerHTML = '<p class="small muted">まだ要素がありません</p>';
      const s = selected();
      if (s) {
        const r = DD.h(`<div class="row" style="margin-top:6px"><button class="btn sm" id="hide">${s.hidden ? '表示' : '非表示'}</button><button class="btn sm" id="lock">ロック</button></div>`);
        DD.$('#hide', r).onclick = () => { s.hidden = !s.hidden; commit(); panel(); draw(); };
        DD.$('#lock', r).onclick = () => { s.locked = true; sel = null; commit(); panel(); draw(); DD.toast('ロックしました（レイヤーからタップで解除）'); };
        c.appendChild(r);
      }
      // ロック解除
      DD.$$('.layers div', c).forEach((d, i) => {
        const e = [...proj.elements].reverse()[i];
        if (e && e.locked) d.onclick = () => { e.locked = false; sel = e.id; commit(); panel(); draw(); };
      });
      return c;
    };

    /* ---- ツールバー ---- */
    DD.$('#undo', el).onclick = undo;
    DD.$('#redo', el).onclick = redo;
    DD.$('#gridBtn', el).onclick = () => { proj.grid.show = !proj.grid.show; DD.$('#gridBtn', el).classList.toggle('on', proj.grid.show); draw(); scheduleSave(); };
    DD.$('#gridBtn', el).classList.toggle('on', proj.grid.show);
    DD.$('#zoom', el).onchange = (ev) => { zoom = +ev.target.value; fit(); };
    DD.$('#exportBtn', el).onclick = async () => {
      DD.toast('画像を作成中…');
      const r = await DD.exportDesign(proj, 1, 'image/png');
      DD.downloadBlob(r.blob, (proj.name || 'design').replace(/[^\p{L}\p{N} ._-]/gu, '') + '.png');
    };
    DD.$('#reviewBtn', el).onclick = async () => { sel = null; draw(); await save(); DD.openReview(proj); };

    // フォント読み込み後に再描画
    Promise.all(proj.elements.filter(e => e.type === 'text').map(e => DD.fontReady(e.font, e.weight))).then(draw);
    document.fonts && document.fonts.ready.then(draw);

    const onResize = () => fit();
    window.addEventListener('resize', onResize);
    panel();
    requestAnimationFrame(fit);
    DD.db.put(proj).catch(() => {});

    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      clearTimeout(commitTimer); commit();
      clearTimeout(saveTimer); save();
    };
  }, { full: true });
};

/* ---------- 配色メーカー ---------- */
DD.paletteMaker = (baseHex, onApply) => {
  DD.modal(`<h3 style="margin-top:0">配色を作る</h3>
    <p class="small muted">アクセント色を選び、組み合わせ方を選ぶと、ベース・メイン・アクセントの5色パレットを作ります。</p>
    <div class="row"><input type="color" id="base" value="${baseHex}"><div class="seg" id="mode">
      <button data-m="mono" class="on">同系色</button><button data-m="analog">類似色</button><button data-m="comp">補色</button><button data-m="triad">トライアド</button></div></div>
    <div id="prev" style="margin:12px 0"></div>
    <div class="row"><button class="btn primary" id="ok">このパレットを使う</button><button class="btn" data-close>キャンセル</button></div>`, (body, close) => {
    let mode = 'mono', cols = [];
    const C = DD.color;
    const make = () => {
      const [h, s] = C.rgbToHsl(...C.hexToRgb(DD.$('#base', body).value));
      const sat = Math.max(45, s);
      const acc = C.hsl(h, sat, 52);
      const second = { mono: h, analog: h + 30, comp: h + 180, triad: h + 120 }[mode];
      cols = [C.hsl(h, 25, 16), C.hsl(h, 20, 97), acc, C.hsl(second, mode === 'mono' ? 35 : 45, mode === 'mono' ? 88 : 85), C.hsl(second, Math.min(70, sat), mode === 'mono' ? 35 : 45)];
      DD.$('#prev', body).innerHTML = `<div style="display:flex;border-radius:10px;overflow:hidden;height:56px">${cols.map(c => `<div style="flex:1;background:${c}"></div>`).join('')}</div>
        <div class="row small muted" style="justify-content:space-around;margin-top:4px">${['文字', '背景', 'アクセント', 'サブ背景', 'サブ'].map(x => `<span>${x}</span>`).join('')}</div>
        <div style="background:${cols[1]};border:1px solid var(--line);border-radius:10px;padding:14px;margin-top:10px">
          <div style="color:${cols[0]};font-weight:900;font-size:18px">見出しのサンプル</div>
          <div style="background:${cols[3]};color:${cols[0]};border-radius:8px;padding:8px;margin:8px 0;font-size:13px">サブ背景の上の文字（コントラスト ${C.contrast(cols[3], cols[0]).toFixed(1)}）</div>
          <span style="background:${cols[2]};color:${C.readableOn(cols[2])};padding:5px 12px;border-radius:99px;font-size:13px;font-weight:700">ボタン</span>
          <span style="color:${cols[4]};font-size:13px;margin-left:8px;font-weight:700">サブ色の文字</span></div>`;
    };
    DD.$('#base', body).oninput = make;
    DD.$$('#mode button', body).forEach(b => b.onclick = () => { mode = b.dataset.m; DD.$$('#mode button', body).forEach(x => x.classList.toggle('on', x === b)); make(); });
    DD.$('#ok', body).onclick = () => { onApply(cols); close(); };
    make();
  });
};
