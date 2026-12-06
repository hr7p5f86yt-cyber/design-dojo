/* 制作タブ：作品一覧とIllustrator風エディタ */
'use strict';

/* ---------- 制作タブ（作品一覧） ---------- */
DD.tabs.create = {
  title: '制作',
  render(el) {
    el.appendChild(DD.h(`<div class="card"><b>新しく作る</b><p class="small muted">「お題で制作」は、架空の依頼（クライアント・目的・文章）に沿ってデザインする実践練習です。完成したら自動チェックとAI講評を受けられます。</p>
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
  DD.modal(`<h3 style="margin-top:0">サイズを選ぶ</h3><div class="grid" id="ps"></div>
    <details style="margin-top:10px"><summary>サイズを指定する</summary><div class="row" style="margin-top:8px;flex-wrap:nowrap"><input type="number" id="cw" value="1200" style="width:100px"> × <input type="number" id="ch" value="800" style="width:100px"> px <button class="btn sm" id="cok">作る</button></div></details>
    <button class="btn" data-close style="margin-top:12px">閉じる</button>`, (body, close) => {
    DD.presets.filter(p => !onlyCat || p.cat === onlyCat).forEach(p => {
      const b = DD.h(`<button class="tile"><b>${DD.esc(p.name)}</b><span class="muted">${p.w}×${p.h}</span><span class="badge ${p.cat === 'd' ? 'cat-d' : 'cat-g'}">${p.cat === 'd' ? '資料' : 'グラフィック'}</span></button>`);
      b.onclick = () => { close(); cb(p); };
      DD.$('#ps', body).appendChild(b);
    });
    DD.$('#cok', body).onclick = () => {
      const w = DD.clamp(+DD.$('#cw', body).value || 1000, 50, 6000), h = DD.clamp(+DD.$('#ch', body).value || 1000, 50, 6000);
      close(); cb({ id: 'custom', name: `カスタム ${w}×${h}`, w, h, cat: w / h > 1.3 ? 'd' : 'g' });
    };
  });
};

/* ---------- エディタ本体 ---------- */
DD.openEditor = (proj) => {
  DD.push(proj.name, (el) => {
    const G = DD.geo;
    let selIds = [];
    let tool = 'select';
    let view = { z: 1, ox: 0, oy: 0 };
    let guides = [], marquee = null, act = null;
    let pen = null, pencil = null, hover = null, brushPts = null;
    const brush = DD.store.get('brush', { type: 'pressure', size: 0, color: '', smooth: 2, angle: 45 });
    const brushOpt = () => ({ ...brush, size: brush.size || Math.max(2, Math.round(Math.min(proj.w, proj.h) / 70)), color: brush.color || proj.palette[0] || '#1f2430' });
    let direct = null;          // { id, idx } 選択中のアンカー
    let addMode = false;        // タッチ用：追加選択
    let tab = 'prop';
    const hist = [JSON.stringify(proj.elements)]; let hi = 0;
    let saveTimer = null, commitTimer = null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    proj.grid = proj.grid || { show: true, margin: 8, cols: 4, gutter: 2, thirds: false };

    const tools = [
      ['select', '↖', '選択', 'V'], ['direct', '◇', 'アンカー', 'A'], ['pen', '✒', 'ペン', 'P'], ['pencil', '✎', '鉛筆', 'N'], ['brush', '🖌', 'ブラシ', 'B'],
      ['text', 'T', '文字', 'T'], ['eyedrop', '💧', 'スポイト', 'I'], ['hand', '✋', '手のひら', 'H'],
    ];
    el.innerHTML = `
      <div class="toolbar" id="tools">
        ${tools.map(t => `<button class="btn tool" data-tool="${t[0]}" title="${t[2]}（${t[3]}）"><b>${t[1]}</b><span class="small">${t[2]}</span></button>`).join('')}
        <button class="btn tool" id="shapeBtn"><b>▭</b><span class="small">図形▾</span></button>
        <button class="btn tool" id="imgBtn"><b>🖼</b><span class="small">画像</span></button>
      </div>
      <div class="toolbar" id="acts">
        <button class="btn" id="undo" title="元に戻す">↶</button><button class="btn" id="redo" title="やり直し">↷</button>
        <button class="btn" id="addMode" title="タップで追加選択">＋選択</button>
        <button class="btn" id="fitBtn">全体</button>
        <button class="btn" id="gridBtn">▦ ガイド</button>
        <button class="btn blue" id="reviewBtn">✅ 講評</button>
        <button class="btn" id="exportBtn">⤓ 書き出し</button>
      </div>
      <div class="row" id="penBar" hidden style="margin-bottom:8px"><span class="small muted" id="penMsg"></span><button class="btn sm primary" id="penDone">完了</button><button class="btn sm" id="penClose">閉じて完了</button><button class="btn sm" id="penCancel">取り消し</button></div>
      <div class="row" id="brushBar" hidden style="margin-bottom:8px;flex-wrap:nowrap;overflow-x:auto">
        <select id="bType" style="width:auto"><option value="pressure">筆圧</option><option value="ink">ペン（筆圧＋入り抜き）</option><option value="taper">入り抜き</option><option value="calligraphy">カリグラフィ</option><option value="marker">マーカー（一定）</option></select>
        <span class="small muted">太さ</span><input type="range" id="bSize" min="1" max="200" style="width:110px"><span class="small" id="bSizeV"></span>
        <input type="color" id="bColor"><span class="small muted">なめらか</span><input type="range" id="bSm" min="0" max="6" style="width:70px"></div>
      <div class="editor">
        <div><div id="stage" class="stage"></div>
          <p class="muted small" style="margin:6px 2px" id="hint"></p></div>
        <div class="stack"><div class="seg" id="ptabs"><button data-t="prop">プロパティ</button><button data-t="layer">レイヤー</button><button data-t="palette">パレット</button></div><div id="side" class="stack"></div></div>
      </div>
      <input type="file" accept="image/*" id="imgIn" hidden>`;

    const stage = DD.$('#stage', el), side = DD.$('#side', el);
    const canvas = document.createElement('canvas');
    stage.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const hitCtx = document.createElement('canvas').getContext('2d');
    let CW = 300, CH = 300;

    const find = (id) => proj.elements.find(e => e.id === id);
    const sels = () => proj.elements.filter(e => selIds.includes(e.id));
    const one = () => { const s = sels(); return s.length === 1 ? s[0] : null; };
    const U = () => Math.min(proj.w, proj.h);
    const m0 = () => U() * proj.grid.margin / 100;
    const toWorld = (sx, sy) => ({ x: (sx - view.ox) / view.z, y: (sy - view.oy) / view.z });
    const evWorld = (ev) => { const r = canvas.getBoundingClientRect(); return toWorld(ev.clientX - r.left, ev.clientY - r.top); };
    const expand = (ids) => { const gs = new Set(proj.elements.filter(e => ids.includes(e.id) && e.group).map(e => e.group)); return proj.elements.filter(e => ids.includes(e.id) || (e.group && gs.has(e.group))).map(e => e.id); };
    const palette0 = () => proj.palette[0] || '#1f2430';

    /* ---- 表示 ---- */
    const resize = () => {
      CW = stage.clientWidth; CH = stage.clientHeight;
      canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
      canvas.style.width = CW + 'px'; canvas.style.height = CH + 'px';
      draw();
    };
    const fitView = () => {
      const z = Math.min((CW - 40) / proj.w, (CH - 40) / proj.h);
      view = { z, ox: (CW - proj.w * z) / 2, oy: (CH - proj.h * z) / 2 };
      draw();
    };
    const zoomAt = (sx, sy, nz) => {
      nz = DD.clamp(nz, 0.02, 40);
      const w = toWorld(sx, sy);
      view.z = nz; view.ox = sx - w.x * nz; view.oy = sy - w.y * nz;
      draw();
    };

    const handleList = () => {
      if (tool !== 'select') return null;
      const s = sels(); if (!s.length) return null;
      const single = s.length === 1 ? s[0] : null;
      const R = 30 / view.z;
      if (single) {
        const e = single, hw = e.w / 2, hh = e.h / 2;
        let ks = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
        if (e.type === 'line') ks = ['e', 'w'];
        const pos = { nw: [-hw, -hh], n: [0, -hh], ne: [hw, -hh], e: [hw, 0], se: [hw, hh], s: [0, hh], sw: [-hw, hh], w: [-hw, 0] };
        const hs = ks.map(k => ({ k, ...G.toWorld(e, ...pos[k]) }));
        hs.push({ k: 'rot', ...G.toWorld(e, 0, -hh - R * (e.flipY ? -1 : 1)) });
        return { single: e, hs, poly: G.corners(e) };
      }
      const b = G.union(s);
      const pos = { nw: [b.x, b.y], n: [b.x + b.w / 2, b.y], ne: [b.x + b.w, b.y], e: [b.x + b.w, b.y + b.h / 2], se: [b.x + b.w, b.y + b.h], s: [b.x + b.w / 2, b.y + b.h], sw: [b.x, b.y + b.h], w: [b.x, b.y + b.h / 2] };
      const hs = Object.entries(pos).map(([k, [x, y]]) => ({ k, x, y }));
      hs.push({ k: 'rot', x: b.x + b.w / 2, y: b.y - R });
      return { box: b, hs, poly: [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }] };
    };

    const nodeWorld = (e, n, part = '') => G.toWorld(e, (n[part ? part[0] + 'x' : 'x'] - 0.5) * e.w, (n[part ? part[0] + 'y' : 'y'] - 0.5) * e.h);

    const draw = (clean) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dark = matchMedia('(prefers-color-scheme: dark)').matches;
      const pb = dark ? '#2a2d35' : '#dddad3';
      ctx.fillStyle = pb; ctx.fillRect(0, 0, CW, CH);
      ctx.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * view.ox, dpr * view.oy);
      const px = 1 / view.z;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 12 * dpr; ctx.fillStyle = proj.bg; ctx.fillRect(0, 0, proj.w, proj.h); ctx.restore();
      DD.drawDesign(ctx, proj, () => draw(), { pxScale: view.z * dpr });
      // アートボードの外を薄く
      ctx.save(); ctx.fillStyle = dark ? 'rgba(42,45,53,.7)' : 'rgba(221,218,211,.7)';
      ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 2e5); ctx.rect(0, 0, proj.w, proj.h); ctx.fill('evenodd'); ctx.restore();
      if (clean) return;
      // ガイド
      if (proj.grid.show) {
        const g = proj.grid, m = m0();
        ctx.save(); ctx.lineWidth = px; ctx.strokeStyle = 'rgba(47,111,222,.55)'; ctx.setLineDash([6 * px, 4 * px]);
        ctx.strokeRect(m, m, proj.w - 2 * m, proj.h - 2 * m);
        if (g.cols > 1) {
          const gut = proj.w * g.gutter / 100, cw = (proj.w - 2 * m - gut * (g.cols - 1)) / g.cols;
          ctx.fillStyle = 'rgba(47,111,222,.06)';
          for (let i = 0; i < g.cols; i++) ctx.fillRect(m + i * (cw + gut), m, cw, proj.h - 2 * m);
        }
        if (g.thirds) {
          ctx.strokeStyle = 'rgba(226,87,76,.5)'; ctx.beginPath();
          [1, 2].forEach(k => { ctx.moveTo(proj.w * k / 3, 0); ctx.lineTo(proj.w * k / 3, proj.h); ctx.moveTo(0, proj.h * k / 3); ctx.lineTo(proj.w, proj.h * k / 3); });
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save(); ctx.strokeStyle = '#ff2d55'; ctx.lineWidth = px;
      guides.forEach(g => { ctx.beginPath(); if (g.x != null) { ctx.moveTo(g.x, -1e4); ctx.lineTo(g.x, 1e4); } else { ctx.moveTo(-1e4, g.y); ctx.lineTo(1e4, g.y); } ctx.stroke(); });
      ctx.restore();
      if (marquee) { ctx.save(); ctx.fillStyle = 'rgba(47,111,222,.1)'; ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = px; const r = normRect(marquee); ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.restore(); }
      const poly = (pts) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke(); };
      // 選択表示
      const H = handleList();
      ctx.save(); ctx.lineWidth = 1.5 * px; ctx.strokeStyle = '#2f6fde';
      if (H) {
        if (sels().length > 1) { ctx.setLineDash([4 * px, 3 * px]); sels().forEach(e => poly(G.corners(e))); ctx.setLineDash([]); }
        poly(H.poly);
        const top = H.hs.find(h => h.k === 'n') || H.hs[0], rot = H.hs.find(h => h.k === 'rot');
        if (top && rot) { ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(rot.x, rot.y); ctx.stroke(); }
        const hs = 11 * px;
        H.hs.forEach(h => {
          ctx.fillStyle = '#fff';
          if (h.k === 'rot') { ctx.beginPath(); ctx.arc(h.x, h.y, hs * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
          else { ctx.fillRect(h.x - hs / 2, h.y - hs / 2, hs, hs); ctx.strokeRect(h.x - hs / 2, h.y - hs / 2, hs, hs); }
        });
      } else if (tool === 'direct') {
        sels().forEach(e => {
          ctx.setLineDash([4 * px, 3 * px]); poly(G.corners(e)); ctx.setLineDash([]);
          if (!DD.isPathLike(e)) return;
          const many = DD.contoursOf(e).reduce((n, c) => n + c.length, 0) > 400;
          DD.contoursOf(e).forEach((nodes, ci) => nodes.forEach((n, i) => {
            const mine = direct && direct.id === e.id && direct.ci === ci;
            const p = nodeWorld(e, n), active = mine && direct.idx === i;
            if (many && !mine) return;
            if (active || (mine && Math.abs(direct.idx - i) === 1)) {
              ['in', 'out'].forEach(part => { const q = nodeWorld(e, n, part); if (Math.hypot(q.x - p.x, q.y - p.y) < 0.5 * px) return; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.fillStyle = '#2f6fde'; ctx.beginPath(); ctx.arc(q.x, q.y, 5 * px, 0, Math.PI * 2); ctx.fill(); });
            }
            const s = (active ? 12 : 9) * px;
            ctx.fillStyle = active ? '#2f6fde' : '#fff';
            if (n.smooth) { ctx.beginPath(); ctx.arc(p.x, p.y, s / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
            else { ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s); }
          }));
        });
      }
      // ペン
      if (pen && pen.nodes.length) {
        ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = 1.5 * px;
        const N = pen.nodes;
        ctx.beginPath(); ctx.moveTo(N[0].x, N[0].y);
        for (let i = 1; i < N.length; i++) ctx.bezierCurveTo(N[i - 1].ox, N[i - 1].oy, N[i].ix, N[i].iy, N[i].x, N[i].y);
        if (hover && !act) { const L = N[N.length - 1]; ctx.bezierCurveTo(L.ox, L.oy, hover.x, hover.y, hover.x, hover.y); }
        ctx.stroke();
        N.forEach((n, i) => {
          if (n.smooth) { ctx.beginPath(); ctx.moveTo(n.ix, n.iy); ctx.lineTo(n.ox, n.oy); ctx.stroke(); [[n.ix, n.iy], [n.ox, n.oy]].forEach(([x, y]) => { ctx.fillStyle = '#2f6fde'; ctx.beginPath(); ctx.arc(x, y, 4 * px, 0, Math.PI * 2); ctx.fill(); }); }
          const s = (i === 0 ? 12 : 8) * px; ctx.fillStyle = i === 0 ? '#ffd23f' : '#fff'; ctx.fillRect(n.x - s / 2, n.y - s / 2, s, s); ctx.strokeRect(n.x - s / 2, n.y - s / 2, s, s);
        });
      }
      if (brushPts && brushPts.length > 1) {
        const poly = DD.vec.brushOutline(brushPts, brushOpt());
        if (poly) { ctx.fillStyle = brushOpt().color; ctx.beginPath(); poly.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill(); }
      }
      if (pencil && pencil.length > 1) {
        ctx.strokeStyle = palette0(); ctx.lineWidth = Math.max(2, U() / 250); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); pencil.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
      }
      ctx.restore();
    };
    const normRect = (m) => ({ x: Math.min(m.x0, m.x1), y: Math.min(m.y0, m.y1), w: Math.abs(m.x1 - m.x0), h: Math.abs(m.y1 - m.y0) });

    /* ---- 履歴・保存 ---- */
    const commit = () => {
      const snap = JSON.stringify(proj.elements);
      if (snap === hist[hi]) return;
      hist.splice(hi + 1); hist.push(snap); if (hist.length > 100) hist.shift(); hi = hist.length - 1;
      scheduleSave();
    };
    const commitSoon = () => { clearTimeout(commitTimer); commitTimer = setTimeout(commit, 500); };
    const scheduleSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 900); };
    const save = async () => {
      proj.updated = Date.now();
      try { proj.thumb = await DD.thumbOf(proj); } catch (e) {}
      try { await DD.db.put(proj); } catch (e) { DD.toast('保存に失敗しました'); }
    };
    const restore = (s) => { proj.elements = JSON.parse(s); selIds = selIds.filter(id => find(id)); direct = null; panel(); draw(); scheduleSave(); };
    const undo = () => { if (hi > 0) restore(hist[--hi]); };
    const redo = () => { if (hi < hist.length - 1) restore(hist[++hi]); };

    /* ---- 追加 ---- */
    const viewCenter = () => toWorld(CW / 2, CH / 2);
    const add = (type, extra = {}) => {
      const u = U(), c = viewCenter();
      const sizes = { text: [u * 0.6, 100], rect: [u * 0.4, u * 0.28], ellipse: [u * 0.3, u * 0.3], polygon: [u * 0.3, u * 0.3], star: [u * 0.3, u * 0.3], line: [u * 0.4, 20], image: [u * 0.5, u * 0.5] };
      const [w, h] = sizes[type] || [u * 0.3, u * 0.3];
      let e = { id: DD.uid(), type, x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2), w: Math.round(w), h: Math.round(h), opacity: 1, rot: 0 };
      if (type === 'text') Object.assign(e, { text: 'テキスト', font: 'Noto Sans JP', weight: 700, size: Math.round(u / 16), lh: 1.5, ls: 0, color: palette0(), align: 'left', strokeW: 0, stroke: '#ffffff' });
      if (['rect', 'ellipse', 'polygon', 'star'].includes(type)) Object.assign(e, { fill: proj.palette[2] || '#e2574c', stroke: palette0(), strokeW: 0, radius: 0, sides: 6, points: 5, inner: 0.45 });
      if (type === 'line') Object.assign(e, { stroke: palette0(), strokeW: Math.max(2, Math.round(u / 200)), arrow: 'none' });
      if (type === 'image') Object.assign(e, { clip: 'rect', radius: 0, strokeW: 0, stroke: '#ffffff', zoom: 1, panX: 0, panY: 0 });
      Object.assign(e, extra);
      proj.elements.push(e); selIds = [e.id]; direct = null;
      commit(); panel(); draw();
      if (type === 'text') DD.fontReady(e.font, e.weight).then(() => draw());
      return e;
    };

    /* ---- ペン・鉛筆の確定 ---- */
    const finishPen = (close) => {
      if (pen && pen.nodes.length >= 2) {
        const closed = close && pen.nodes.length >= 3;
        const e = DD.pathFromNodes(pen.nodes, closed, { fill: closed ? (proj.palette[3] || '#f2efe8') : 'none', stroke: palette0(), strokeW: Math.max(2, Math.round(U() / 250)), rot: 0 });
        proj.elements.push(e); selIds = [e.id]; commit();
      }
      pen = null; hover = null; updateBars(); panel(); draw();
    };

    /* ---- ヒットテスト ---- */
    const hitEl = (p, list = proj.elements) => {
      const tol = 8 / view.z;
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i]; if (e.hidden || e.locked) continue;
        const l = G.toLocal(e, p), lx = l.x + e.w / 2, ly = l.y + e.h / 2;
        if (lx < -tol || ly < -tol || lx > e.w + tol || ly > e.h + tol) continue;
        if (DD.isShape(e) && e.type !== 'rect') {
          const path = DD.path2d(e);
          const filled = e.type !== 'line' && e.fill && e.fill !== 'none';
          if (filled && hitCtx.isPointInPath(path, lx, ly, e.fillRule || 'nonzero')) return e;
          hitCtx.lineWidth = Math.max(e.strokeW || 0, 16 / view.z);
          if (hitCtx.isPointInStroke(path, lx, ly)) return e;
          
          if (e.type === 'line') continue;
          if (!filled) continue;
          continue;
        }
        if (e.type === 'rect' && (!e.fill || e.fill === 'none') && !(e.strokeW > 0)) continue;
        return e;
      }
      return null;
    };

    /* ---- スナップ ---- */
    const snapLines = (skipIds) => {
      const xs = [0, proj.w / 2, proj.w], ys = [0, proj.h / 2, proj.h];
      const m = m0(); xs.push(m, proj.w - m); ys.push(m, proj.h - m);
      if (proj.grid.thirds) { xs.push(proj.w / 3, proj.w * 2 / 3); ys.push(proj.h / 3, proj.h * 2 / 3); }
      if (proj.grid.show && proj.grid.cols > 1) {
        const gut = proj.w * proj.grid.gutter / 100, cw = (proj.w - 2 * m - gut * (proj.grid.cols - 1)) / proj.grid.cols;
        for (let i = 1; i < proj.grid.cols; i++) xs.push(m + i * (cw + gut) - gut, m + i * (cw + gut));
      }
      proj.elements.forEach(o => { if (skipIds.includes(o.id) || o.hidden) return; const b = G.bbox(o); xs.push(b.x, b.x + b.w / 2, b.x + b.w); ys.push(b.y, b.y + b.h / 2, b.y + b.h); });
      return { xs, ys };
    };
    const snap1 = (vals, cands, thr) => {
      let best = null;
      vals.forEach(v => cands.forEach(c => { const d = c - v; if (Math.abs(d) <= thr && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, c }; }));
      return best;
    };

    /* ---- ポインタ ---- */
    const pointers = new Map();
    let pinch = null, lastTap = { t: 0, id: null };

    canvas.addEventListener('pointerdown', (ev) => {
      canvas.setPointerCapture(ev.pointerId);
      const r = canvas.getBoundingClientRect();
      pointers.set(ev.pointerId, { x: ev.clientX - r.left, y: ev.clientY - r.top });
      if (pointers.size === 2) {
        if (act && act.snap) { act.snap.forEach(s => Object.assign(find(s.id) || {}, s)); }
        act = null; marquee = null; guides = []; pencil = null;
        const [a, b] = [...pointers.values()];
        pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: { ...view } };
        draw(); return;
      }
      if (pointers.size > 2) return;
      const p = evWorld(ev);
      const t = tool;
      const multi = addMode || ev.shiftKey;
      const snapSel = () => sels().map(e => JSON.parse(JSON.stringify(e)));

      if (t === 'hand' || ev.button === 1) { act = { mode: 'pan', s0: { x: ev.clientX, y: ev.clientY }, v0: { ...view } }; return; }
      if (t === 'eyedrop') { eyedrop(ev); return; }
      if (t === 'text') {
        const e = add('text', { x: Math.round(p.x), y: Math.round(p.y - U() / 32) });
        setTool('select'); focusText(); return;
      }
      if (t === 'pencil') { pencil = [p]; act = { mode: 'pencil' }; return; }
      if (t === 'brush') { brushPts = [{ ...p, p: penPressure(ev), t: ev.timeStamp }]; act = { mode: 'brush' }; return; }
      if (t === 'pen') {
        if (!pen) pen = { nodes: [] };
        const N = pen.nodes;
        if (N.length >= 2 && Math.hypot(N[0].x - p.x, N[0].y - p.y) < 14 / view.z) { finishPen(true); return; }
        const n = { x: p.x, y: p.y, ix: p.x, iy: p.y, ox: p.x, oy: p.y, smooth: false };
        N.push(n); act = { mode: 'pen', n }; updateBars(); draw(); return;
      }
      if (t === 'direct') {
        // アンカー・ハンドル
        for (const e of sels().filter(DD.isPathLike).reverse()) {
          const tol = 16 / view.z;
          const CS = DD.contoursOf(e);
          if (direct && direct.id === e.id) {
            const nodes = CS[direct.ci] || [];
            for (let i = 0; i < nodes.length; i++) {
              const n = nodes[i];
              if (Math.abs(direct.idx - i) > 1) continue;
              for (const part of ['out', 'in']) { const q = nodeWorld(e, n, part); if (Math.hypot(q.x - p.x, q.y - p.y) < tol && Math.hypot(q.x - nodeWorld(e, n).x, q.y - nodeWorld(e, n).y) > 0.5 / view.z) { act = { mode: 'node', e, ci: direct.ci, idx: i, part, snap: snapSel() }; return; } }
            }
          }
          for (let ci = 0; ci < CS.length; ci++) for (let i = 0; i < CS[ci].length; i++) {
            const q = nodeWorld(e, CS[ci][i]);
            if (Math.hypot(q.x - p.x, q.y - p.y) < tol) {
              const now = Date.now();
              if (direct && direct.id === e.id && direct.ci === ci && direct.idx === i && now - lastTap.t < 350) toggleSmooth(e, ci, i);
              lastTap = { t: now };
              direct = { id: e.id, ci, idx: i }; act = { mode: 'node', e, ci, idx: i, part: 'node', snap: snapSel() }; panel(); draw(); return;
            }
          }
        }
        const e = hitEl(p);
        if (e) { selIds = multi ? [...new Set([...selIds, e.id])] : [e.id]; direct = null; act = { mode: 'move', p0: p, snap: snapSel() }; panel(); }
        else { if (!multi) { selIds = []; direct = null; panel(); } marquee = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, multi }; act = { mode: 'marquee' }; }
        draw(); return;
      }
      // 選択ツール
      const H = handleList();
      if (H) {
        const tol = (ev.pointerType === 'mouse' ? 10 : 22) / view.z;
        const h = H.hs.find(h => Math.hypot(h.x - p.x, h.y - p.y) < tol);
        if (h) {
          const s = snapSel();
          if (h.k === 'rot') {
            const c = H.single ? G.center(H.single) : { x: H.box.x + H.box.w / 2, y: H.box.y + H.box.h / 2 };
            act = { mode: 'rotate', c, a0: Math.atan2(p.y - c.y, p.x - c.x), snap: s };
          } else act = { mode: 'resize', k: h.k, single: !!H.single, box: H.box, snap: s, p0: p };
          return;
        }
      }
      const e = hitEl(p);
      if (e) {
        const ids = expand([e.id]);
        const now = Date.now();
        if (now - lastTap.t < 350 && lastTap.id === e.id) {
          if (e.type === 'text') focusText();
          if (e.type === 'path') { setTool('direct'); selIds = [e.id]; }
        }
        lastTap = { t: now, id: e.id };
        if (multi) {
          const has = ids.every(id => selIds.includes(id));
          selIds = has ? selIds.filter(id => !ids.includes(id)) : [...new Set([...selIds, ...ids])];
        } else if (!selIds.includes(e.id)) selIds = ids;
        panel();
        act = { mode: 'move', p0: p, snap: snapSel() };
      } else {
        if (!multi && selIds.length) { selIds = []; panel(); }
        marquee = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, multi }; act = { mode: 'marquee' };
      }
      draw();
    });

    canvas.addEventListener('pointermove', (ev) => {
      const r = canvas.getBoundingClientRect();
      if (pointers.has(ev.pointerId)) pointers.set(ev.pointerId, { x: ev.clientX - r.left, y: ev.clientY - r.top });
      if (pinch && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const z = DD.clamp(pinch.v0.z * d / pinch.d0, 0.02, 40);
        const w = { x: (pinch.m0.x - pinch.v0.ox) / pinch.v0.z, y: (pinch.m0.y - pinch.v0.oy) / pinch.v0.z };
        view = { z, ox: m.x - w.x * z, oy: m.y - w.y * z }; draw(); return;
      }
      const p = evWorld(ev);
      if (!act) { if (pen) { hover = p; draw(); } return; }
      const thr = 7 / view.z;
      if (act.mode === 'pan') { view.ox = act.v0.ox + ev.clientX - act.s0.x; view.oy = act.v0.oy + ev.clientY - act.s0.y; draw(); return; }
      if (act.mode === 'brush') {
        const L = brushPts[brushPts.length - 1];
        const d = Math.hypot(L.x - p.x, L.y - p.y);
        if (d > 1 / view.z) {
          const coal = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
          (coal.length ? coal : [ev]).forEach(ce => { const q = evWorld(ce); brushPts.push({ ...q, p: penPressure(ce, Math.hypot(q.x - L.x, q.y - L.y) / Math.max(1, ce.timeStamp - L.t) * view.z), t: ce.timeStamp }); });
          draw();
        }
        return;
      }
      if (act.mode === 'pencil') { const L = pencil[pencil.length - 1]; if (Math.hypot(L.x - p.x, L.y - p.y) > 2 / view.z) { pencil.push(p); draw(); } return; }
      if (act.mode === 'pen') {
        const n = act.n;
        if (Math.hypot(p.x - n.x, p.y - n.y) > 4 / view.z) { n.ox = p.x; n.oy = p.y; n.ix = 2 * n.x - p.x; n.iy = 2 * n.y - p.y; n.smooth = true; }
        draw(); return;
      }
      if (act.mode === 'marquee') { marquee.x1 = p.x; marquee.y1 = p.y; draw(); return; }
      guides = [];
      if (act.mode === 'move') {
        let dx = p.x - act.p0.x, dy = p.y - act.p0.y;
        const b0 = G.union(act.snap);
        const { xs, ys } = snapLines(act.snap.map(s => s.id));
        const nx = b0.x + dx, ny = b0.y + dy;
        const bx = snap1([nx, nx + b0.w / 2, nx + b0.w], xs, thr), by = snap1([ny, ny + b0.h / 2, ny + b0.h], ys, thr);
        if (bx) { dx += bx.d; guides.push({ x: bx.c }); } if (by) { dy += by.d; guides.push({ y: by.c }); }
        act.snap.forEach(s => { const e = find(s.id); e.x = Math.round((s.x + dx) * 10) / 10; e.y = Math.round((s.y + dy) * 10) / 10; });
      } else if (act.mode === 'rotate') {
        let deg = (Math.atan2(p.y - act.c.y, p.x - act.c.x) - act.a0) * 180 / Math.PI;
        act.snap.forEach(s => {
          const e = find(s.id);
          let nr = ((s.rot || 0) + deg) % 360;
          if (ev.shiftKey) nr = Math.round(nr / 15) * 15;
          else { const k = Math.round(nr / 45) * 45; if (Math.abs(nr - k) < 3) nr = k; }
          const used = nr - (s.rot || 0);
          e.rot = Math.round(((nr + 540) % 360 - 180) * 10) / 10;
          if (act.snap.length > 1) {
            const a = used * Math.PI / 180, c0 = G.center(s), dx = c0.x - act.c.x, dy = c0.y - act.c.y;
            const cx = act.c.x + dx * Math.cos(a) - dy * Math.sin(a), cy = act.c.y + dx * Math.sin(a) + dy * Math.cos(a);
            e.x = cx - s.w / 2; e.y = cy - s.h / 2;
          }
        });
      } else if (act.mode === 'resize') {
        resizeTo(p, ev.shiftKey, thr);
      } else if (act.mode === 'node') {
        const e = act.e, s = act.snap.find(x => x.id === e.id), n = DD.contoursOf(e)[act.ci][act.idx], n0 = DD.contoursOf(s)[act.ci][act.idx];
        const l = G.toLocal(e, p), nx = l.x / e.w + 0.5, ny = l.y / e.h + 0.5;
        if (act.part === 'node') {
          const dx = nx - n0.x, dy = ny - n0.y;
          Object.assign(n, { x: n0.x + dx, y: n0.y + dy, ix: n0.ix + dx, iy: n0.iy + dy, ox: n0.ox + dx, oy: n0.oy + dy });
        } else {
          const a = act.part === 'out' ? 'o' : 'i', b = a === 'o' ? 'i' : 'o';
          n[a + 'x'] = nx; n[a + 'y'] = ny;
          if (n.smooth) { n[b + 'x'] = 2 * n.x - nx; n[b + 'y'] = 2 * n.y - ny; }
        }
      }
      draw(); updatePos();
    });

    const endPointer = (ev) => {
      pointers.delete(ev.pointerId);
      if (pinch) { if (pointers.size < 2) pinch = null; if (!pointers.size) draw(); return; }
      if (!act) return;
      const m = act.mode;
      if (m === 'brush') {
        if (brushPts.length > 1) {
          const e = DD.vec.brushElement(brushPts, brushOpt());
          if (e) { proj.elements.push(e); selIds = []; commit(); }
        } else {
          const o = brushOpt(), q = brushPts[0];
          proj.elements.push({ id: DD.uid(), type: 'ellipse', x: q.x - o.size / 2, y: q.y - o.size / 2, w: o.size, h: o.size, fill: o.color, strokeW: 0, rot: 0, opacity: 1, name: 'ブラシ' }); commit();
        }
        brushPts = null;
      } else if (m === 'pencil') {
        if (pencil.length > 2) {
          let pts = DD.simplify(pencil, 1.6 / view.z);
          const closed = pts.length > 4 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 18 / view.z;
          if (closed) pts = pts.slice(0, -1);
          const e = DD.pathFromNodes(DD.smoothNodes(pts, closed), closed, { fill: 'none', stroke: palette0(), strokeW: Math.max(2, Math.round(U() / 250)), cap: 'round', rot: 0 });
          proj.elements.push(e); selIds = [e.id]; commit(); panel();
        }
        pencil = null;
      } else if (m === 'marquee') {
        const r = normRect(marquee);
        if (r.w > 3 / view.z || r.h > 3 / view.z) {
          const hit = proj.elements.filter(e => { if (e.hidden || e.locked) return false; const b = G.bbox(e); return b.x < r.x + r.w && b.x + b.w > r.x && b.y < r.y + r.h && b.y + b.h > r.y; }).map(e => e.id);
          const ids = tool === 'direct' ? hit : expand(hit);
          selIds = marquee.multi ? [...new Set([...selIds, ...ids])] : ids;
          panel();
        }
        marquee = null;
      } else if (m === 'node') {
        DD.refitPath(act.e); commit(); panel();
      } else if (m !== 'pan' && m !== 'pen') commit();
      act = null; guides = []; draw(); updatePos();
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', () => { if (pen && !act) { hover = null; draw(); } });
    canvas.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const r = canvas.getBoundingClientRect();
      if (ev.ctrlKey || ev.metaKey) zoomAt(ev.clientX - r.left, ev.clientY - r.top, view.z * Math.exp(-ev.deltaY * 0.01));
      else { view.ox -= ev.deltaX; view.oy -= ev.deltaY; draw(); }
    }, { passive: false });
    // Safariのピンチ（トラックパッド）
    canvas.addEventListener('gesturestart', (e) => e.preventDefault());

    const resizeTo = (p, keep, thr) => {
      const k = act.k;
      if (act.single) {
        const s = act.snap[0], e = find(s.id);
        const l = G.toLocal(s, p);
        let L = -s.w / 2, R = s.w / 2, T = -s.h / 2, B = s.h / 2;
        if (k.includes('e')) R = l.x; if (k.includes('w')) L = l.x;
        if (k.includes('s')) B = l.y; if (k.includes('n')) T = l.y;
        const corner = k.length === 2;
        if ((keep || (corner && (s.type === 'image' || s.type === 'text' || s.keepRatio))) && corner) {
          const sc = Math.max((R - L) / s.w, (B - T) / s.h);
          if (k.includes('e')) R = L + s.w * sc; else L = R - s.w * sc;
          if (k.includes('s')) B = T + s.h * sc; else T = B - s.h * sc;
        }
        if (!s.rot) { // 回転していなければ端をスナップ
          const { xs, ys } = snapLines([s.id]);
          const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
          const sxv = (v) => (s.flipX ? -v : v) + cx, syv = (v) => (s.flipY ? -v : v) + cy;
          if (!corner || !keep) {
            if (k.includes('e')) { const b = snap1([sxv(R)], xs, thr); if (b) { R += s.flipX ? -b.d : b.d; guides.push({ x: b.c }); } }
            if (k.includes('w')) { const b = snap1([sxv(L)], xs, thr); if (b) { L += s.flipX ? -b.d : b.d; guides.push({ x: b.c }); } }
            if (k.includes('s')) { const b = snap1([syv(B)], ys, thr); if (b) { B += s.flipY ? -b.d : b.d; guides.push({ y: b.c }); } }
            if (k.includes('n')) { const b = snap1([syv(T)], ys, thr); if (b) { T += s.flipY ? -b.d : b.d; guides.push({ y: b.c }); } }
          }
        }
        let w = Math.max(4, R - L), h = Math.max(4, B - T);
        if (R - L < 4) { if (k.includes('w')) L = R - 4; else R = L + 4; }
        if (B - T < 4) { if (k.includes('n')) T = B - 4; else B = T + 4; }
        if (s.type === 'text') {
          if (corner) { const sc = w / s.w; e.size = Math.max(4, Math.round(s.size * sc * 10) / 10); e.ls = (s.ls || 0) * sc; }
          if (s.vertical) { if (k === 'e' || k === 'w') return; } else { if (k === 'n' || k === 's') return; }
        }
        if (s.type === 'line') { T = -s.h / 2; B = s.h / 2; h = s.h; }
        const c = G.toWorld(s, (L + R) / 2, (T + B) / 2);
        e.w = Math.round(w * 10) / 10; e.h = Math.round(h * 10) / 10; e.x = c.x - e.w / 2; e.y = c.y - e.h / 2;
      } else {
        const b = act.box;
        let x1 = b.x, y1 = b.y, x2 = b.x + b.w, y2 = b.y + b.h;
        if (k.includes('e')) x2 = Math.max(x1 + 4, p.x); if (k.includes('w')) x1 = Math.min(x2 - 4, p.x);
        if (k.includes('s')) y2 = Math.max(y1 + 4, p.y); if (k.includes('n')) y1 = Math.min(y2 - 4, p.y);
        let sx = (x2 - x1) / b.w, sy = (y2 - y1) / b.h;
        if ((keep || true) && k.length === 2) { const sc = Math.max(sx, sy); sx = sy = sc; if (k.includes('w')) x1 = x2 - b.w * sc; if (k.includes('n')) y1 = y2 - b.h * sc; }
        const ax = k.includes('w') ? b.x + b.w : b.x, ay = k.includes('n') ? b.y + b.h : b.y;
        const nax = k.includes('w') ? x2 : x1, nay = k.includes('n') ? y2 : y1;
        act.snap.forEach(s => {
          const e = find(s.id), c = G.center(s);
          const ncx = nax + (c.x - ax) * sx, ncy = nay + (c.y - ay) * sy;
          e.w = Math.max(2, s.w * sx); e.h = Math.max(2, s.h * sy); e.x = ncx - e.w / 2; e.y = ncy - e.h / 2;
          if (s.type === 'text') e.size = Math.max(4, s.size * Math.sqrt(sx * sy));
          if (s.strokeW && k.length === 2) e.strokeW = s.strokeW * Math.sqrt(sx * sy);
        });
      }
    };

    // 筆圧：Apple Pencilは本物の筆圧、指・マウスは速さから推定（ゆっくり＝太く）
    const penPressure = (ev, speed) => {
      if (ev.pointerType === 'pen' && ev.pressure > 0) return DD.clamp(ev.pressure, 0.05, 1);
      if (speed == null) return 0.6;
      return DD.clamp(1 - speed / 2.5, 0.25, 1);
    };
    const toggleSmooth = (e, ci, i) => {
      const N = DD.contoursOf(e)[ci], n = N[i], len = N.length;
      if (n.smooth) { n.smooth = false; n.ix = n.ox = n.x; n.iy = n.oy = n.y; }
      else {
        const a = N[(i - 1 + len) % len], b = N[(i + 1) % len];
        const tx = (b.x - a.x) / 6, ty = (b.y - a.y) / 6;
        Object.assign(n, { smooth: true, ix: n.x - tx, iy: n.y - ty, ox: n.x + tx, oy: n.y + ty });
      }
      commit(); draw();
    };

    const eyedrop = (ev) => {
      draw(true);
      const r = canvas.getBoundingClientRect();
      const x = Math.round((ev.clientX - r.left) * dpr), y = Math.round((ev.clientY - r.top) * dpr);
      const d = ctx.getImageData(x, y, 1, 1).data;
      const hex = DD.color.rgbToHex(d[0], d[1], d[2]);
      draw();
      const s = sels();
      if (s.length) {
        s.forEach(e => { if (e.type === 'text') e.color = hex; else if (e.type === 'line' || (e.type === 'path' && (!e.fill || e.fill === 'none'))) e.stroke = hex; else if (e.type !== 'image') e.fill = hex; });
        commit(); panel(); draw();
      }
      if (!proj.palette.includes(hex)) { proj.palette.push(hex); if (proj.palette.length > 16) proj.palette.shift(); scheduleSave(); if (tab === 'palette') panel(); }
      DD.toast(`${hex} を取得${s.length ? 'して適用' : 'しパレットに追加'}しました`);
    };

    /* ---- ツール切替 ---- */
    const hints = {
      select: 'タップで選択・ドラッグで移動。□で拡大縮小、○で回転。何もない所をドラッグで範囲選択。2本指でズーム・移動。',
      direct: 'パスのアンカー（□・○）を動かして形を編集。○のハンドルで曲がり具合を調整。アンカーをダブルタップで角⇔なめらかを切替。',
      pen: 'タップで直線のアンカー、押したままドラッグで曲線。最初の点（黄色）をタップすると閉じます。',
      pencil: '指やペンでなぞるとパスになります。始点近くで終えると閉じた形になります。',
      brush: 'なぞると太さの変わる線（塗りの形）を描きます。Apple Pencilは筆圧、指はなぞる速さで太さが変わります。種類・太さ・色は上のバーで。',
      text: 'タップした所に文字を置きます。',
      eyedrop: 'タップした所の色を取って、選択中の要素に適用（パレットにも追加）します。',
      hand: 'ドラッグで画面を移動します。',
    };
    const setTool = (t) => {
      if (pen && t !== 'pen') finishPen(false);
      tool = t; direct = null;
      DD.$$('[data-tool]', el).forEach(b => b.classList.toggle('on', b.dataset.tool === t));
      DD.$('#hint', el).textContent = hints[t] || '';
      canvas.style.cursor = { hand: 'grab', pen: 'crosshair', pencil: 'crosshair', brush: 'crosshair', eyedrop: 'crosshair', text: 'text' }[t] || 'default';
      updateBars(); draw(); panel();
    };
    const updateBars = () => {
      DD.$('#brushBar', el).hidden = tool !== 'brush';
      if (tool === 'brush') {
        const o = brushOpt();
        DD.$('#bType', el).value = o.type; DD.$('#bSize', el).value = o.size; DD.$('#bSizeV', el).textContent = o.size + 'px';
        DD.$('#bColor', el).value = /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : '#1f2430'; DD.$('#bSm', el).value = o.smooth;
      }
      const show = tool === 'pen';
      DD.$('#penBar', el).hidden = !show;
      DD.$('#penMsg', el).textContent = pen && pen.nodes.length ? `アンカー ${pen.nodes.length}個` : 'ペン：タップで点を打つ';
    };
    DD.$$('[data-tool]', el).forEach(b => b.onclick = () => setTool(b.dataset.tool));
    const saveBrush = () => DD.store.set('brush', brush);
    DD.$('#bType', el).onchange = (ev) => { brush.type = ev.target.value; saveBrush(); };
    DD.$('#bSize', el).oninput = (ev) => { brush.size = +ev.target.value; DD.$('#bSizeV', el).textContent = brush.size + 'px'; saveBrush(); };
    DD.$('#bColor', el).oninput = (ev) => { brush.color = ev.target.value; saveBrush(); };
    DD.$('#bSm', el).oninput = (ev) => { brush.smooth = +ev.target.value; saveBrush(); };
    DD.$('#penDone', el).onclick = () => finishPen(false);
    DD.$('#penClose', el).onclick = () => finishPen(true);
    DD.$('#penCancel', el).onclick = () => { pen = null; updateBars(); draw(); };
    DD.$('#shapeBtn', el).onclick = () => {
      DD.modal(`<h3 style="margin-top:0">図形を追加</h3><div class="grid" id="sh"></div><button class="btn" data-close style="margin-top:10px">閉じる</button>`, (body, close) => {
        [['rect', '▭ 四角'], ['rect-r', '▢ 角丸四角'], ['ellipse', '◯ 丸'], ['polygon', '⬡ 多角形'], ['tri', '△ 三角'], ['star', '☆ 星'], ['line', '― 線'], ['arrow', '→ 矢印']].forEach(([k, n]) => {
          const b = DD.h(`<button class="tile" style="min-height:60px"><b>${n}</b></button>`);
          b.onclick = () => {
            close(); setTool('select');
            if (k === 'rect-r') add('rect', { radius: Math.round(U() / 30) });
            else if (k === 'tri') add('polygon', { sides: 3 });
            else if (k === 'arrow') add('line', { arrow: 'end' });
            else add(k);
          };
          DD.$('#sh', body).appendChild(b);
        });
      });
    };
    DD.$('#imgBtn', el).onclick = () => { replaceTarget = null; DD.$('#imgIn', el).click(); };
    let replaceTarget = null;
    DD.$('#imgIn', el).onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      const src = await DD.shrinkImage(await DD.readFileAsDataURL(f), 2000, f.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9);
      const img = await DD.loadImage(src);
      if (replaceTarget) { const e = find(replaceTarget); if (e) { e.src = src; commit(); draw(); } replaceTarget = null; }
      else {
        const u = U() * 0.6, s = u / Math.max(img.width, img.height);
        setTool('select'); add('image', { src, w: Math.round(img.width * s), h: Math.round(img.height * s), keepRatio: true });
        const e = one(); const c = viewCenter(); e.x = c.x - e.w / 2; e.y = c.y - e.h / 2; draw();
      }
      ev.target.value = '';
    };

    /* ---- 操作 ---- */
    const removeSel = () => { if (!selIds.length) return; proj.elements = proj.elements.filter(e => !selIds.includes(e.id)); selIds = []; direct = null; commit(); panel(); draw(); };
    const dupSel = (offset = 20) => {
      const s = sels(); if (!s.length) return;
      const gmap = {};
      const copies = s.map(e => { const c = JSON.parse(JSON.stringify(e)); c.id = DD.uid(); c.x += offset; c.y += offset; if (c.group) c.group = gmap[c.group] || (gmap[c.group] = DD.uid()); return c; });
      const maxIdx = Math.max(...s.map(e => proj.elements.indexOf(e)));
      proj.elements.splice(maxIdx + 1, 0, ...copies);
      selIds = copies.map(c => c.id); commit(); panel(); draw();
    };
    const copySel = () => { DD._clip = JSON.stringify(sels()); DD.toast('コピーしました'); };
    const paste = () => {
      if (!DD._clip) return;
      const list = JSON.parse(DD._clip); const gmap = {};
      list.forEach(c => { c.id = DD.uid(); c.x += 20; c.y += 20; if (c.group) c.group = gmap[c.group] || (gmap[c.group] = DD.uid()); });
      proj.elements.push(...list); selIds = list.map(c => c.id); DD._clip = JSON.stringify(list); commit(); panel(); draw();
    };
    const group = () => { const s = sels(); if (s.length < 2) return DD.toast('2つ以上選んでください'); const g = DD.uid(); s.forEach(e => e.group = g); commit(); panel(); DD.toast('グループにしました'); };
    const ungroup = () => { sels().forEach(e => delete e.group); commit(); panel(); DD.toast('グループを解除しました'); };
    const arrange = (how) => {
      const s = sels(); if (!s.length) return;
      const rest = proj.elements.filter(e => !selIds.includes(e.id));
      if (how === 'front') proj.elements = [...rest, ...s];
      else if (how === 'back') proj.elements = [...s, ...rest];
      else {
        const idxs = s.map(e => proj.elements.indexOf(e));
        const dir = how === 'up' ? 1 : -1;
        const order = dir > 0 ? [...s].reverse() : s;
        order.forEach(e => { const i = proj.elements.indexOf(e), j = i + dir; if (j < 0 || j >= proj.elements.length || selIds.includes(proj.elements[j].id)) return; [proj.elements[i], proj.elements[j]] = [proj.elements[j], proj.elements[i]]; });
      }
      commit(); panel(); draw();
    };
    const alignSel = (how, toBoard) => {
      const s = sels(); if (!s.length) return;
      const ref = toBoard || s.length === 1 ? (how.length === 1 && 'lrtb'.includes(how) && s.length === 1 ? { x: m0(), y: m0(), w: proj.w - 2 * m0(), h: proj.h - 2 * m0() } : { x: 0, y: 0, w: proj.w, h: proj.h }) : G.union(s);
      const groups = {}; s.forEach(e => { const k = e.group || e.id; (groups[k] = groups[k] || []).push(e); });
      Object.values(groups).forEach(list => {
        const b = G.union(list); let dx = 0, dy = 0;
        if (how === 'l') dx = ref.x - b.x; if (how === 'c') dx = ref.x + ref.w / 2 - (b.x + b.w / 2); if (how === 'r') dx = ref.x + ref.w - (b.x + b.w);
        if (how === 't') dy = ref.y - b.y; if (how === 'm') dy = ref.y + ref.h / 2 - (b.y + b.h / 2); if (how === 'b') dy = ref.y + ref.h - (b.y + b.h);
        list.forEach(e => { e.x += dx; e.y += dy; });
      });
      commit(); draw(); updatePos();
    };
    const distribute = (axis) => {
      const s = sels(); const groups = {}; s.forEach(e => { const k = e.group || e.id; (groups[k] = groups[k] || []).push(e); });
      const items = Object.values(groups).map(list => ({ list, b: G.union(list) }));
      if (items.length < 3) return DD.toast('3つ以上選ぶと等間隔にできます');
      const P = axis === 'h' ? 'x' : 'y', S = axis === 'h' ? 'w' : 'h';
      items.sort((a, b) => a.b[P] - b.b[P]);
      const first = items[0].b, last = items[items.length - 1].b;
      const total = items.reduce((n, it) => n + it.b[S], 0);
      const gap = (last[P] + last[S] - first[P] - total) / (items.length - 1);
      let pos = first[P];
      items.forEach(it => { const d = pos - it.b[P]; it.list.forEach(e => e[P] += d); pos += it.b[S] + gap; });
      commit(); draw(); updatePos();
    };
    const toPath = () => {
      const s = sels().filter(e => ['rect', 'ellipse', 'polygon', 'star'].includes(e.type));
      if (!s.length) return DD.toast('四角・丸・多角形・星をパスに変換できます');
      s.forEach(e => {
        let N;
        if (e.type === 'ellipse') {
          const k = 0.5523 / 2;
          N = [{ x: 0.5, y: 0, ix: 0.5 - k, iy: 0, ox: 0.5 + k, oy: 0, smooth: true }, { x: 1, y: 0.5, ix: 1, iy: 0.5 - k, ox: 1, oy: 0.5 + k, smooth: true }, { x: 0.5, y: 1, ix: 0.5 + k, iy: 1, ox: 0.5 - k, oy: 1, smooth: true }, { x: 0, y: 0.5, ix: 0, iy: 0.5 + k, ox: 0, oy: 0.5 - k, smooth: true }];
        } else {
          const pts = e.type === 'rect' ? [[0, 0], [e.w, 0], [e.w, e.h], [0, e.h]] : DD.shapePoints(e);
          N = pts.map(([x, y]) => { const nx = x / e.w, ny = y / e.h; return { x: nx, y: ny, ix: nx, iy: ny, ox: nx, oy: ny, smooth: false }; });
        }
        e.type = 'path'; e.nodes = N; e.closed = true; delete e.radius;
        DD.refitPath(e);
      });
      commit(); panel(); draw(); DD.toast('パスに変換しました。アンカーツールで形を変えられます');
    };

    const busy = async (msg, fn) => { DD.toast(msg, 60000); await new Promise(r => setTimeout(r, 30)); try { await fn(); } catch (err) { console.warn(err); DD.toast('うまく変換できませんでした'); return; } if (DD.$('#toast').textContent === msg) DD.$('#toast').hidden = true; };
    const runPathfinder = (op) => busy('計算中…', () => {
      const list = proj.elements.filter(e => selIds.includes(e.id) && !e.hidden);
      if (list.length < 2) return DD.toast('2つ以上選んでください');
      const out = DD.vec.pathfinder(op, list);
      const idx = Math.min(...list.map(e => proj.elements.indexOf(e)));
      proj.elements = proj.elements.filter(e => !selIds.includes(e.id));
      if (!out) { selIds = []; commit(); panel(); draw(); DD.toast('重なりがないため形が残りませんでした'); return; }
      proj.elements.splice(idx, 0, out); selIds = [out.id]; commit(); panel(); draw();
      DD.toast({ unite: '合体しました', minusFront: '前面で型抜きしました', minusBack: '背面で型抜きしました', intersect: '交差部分を残しました', exclude: '重なりを抜きました' }[op]);
    });
    const outlineTexts = () => busy('アウトライン化中…', async () => {
      const ts = sels().filter(e => e.type === 'text');
      const newIds = [];
      for (const t of ts) {
        const out = await DD.vec.outlineText(t);
        if (!out) continue;
        if (t.group) out.group = t.group;
        proj.elements.splice(proj.elements.indexOf(t), 1, out); newIds.push(out.id);
      }
      selIds = selIds.filter(id => find(id)).concat(newIds); commit(); panel(); draw();
      DD.toast('文字をパスにしました（もう文字の打ち直しはできません）');
    });
    const outlineStrokes = () => busy('アウトライン化中…', () => {
      const list = sels().filter(e => e.type !== 'text' && e.type !== 'image');
      const newIds = [];
      list.forEach(e => {
        const out = DD.vec.outlineStroke(e); if (!out) return;
        const i = proj.elements.indexOf(e);
        const hasFill = e.type !== 'line' && e.fill && e.fill !== 'none';
        if (hasFill) { e.strokeW = 0; proj.elements.splice(i + 1, 0, out); }
        else proj.elements.splice(i, 1, out);
        if (e.group) out.group = e.group;
        newIds.push(out.id);
      });
      selIds = selIds.filter(id => find(id)).concat(newIds); commit(); panel(); draw();
    });
    const imageTraceDialog = (e) => {
      DD.modal(`<h3 style="margin-top:0">画像トレース</h3>
        <p class="small muted">画像（線画やイラスト）を、拡大しても荒れないベクターの形に変換します。</p>
        <div class="seg" id="tm"><button data-m="mono" class="on">モノクロ（線画向け）</button><button data-m="color">カラー</button></div>
        <div id="monoOpt"><label class="field">しきい値（大きいほど薄い線も拾う） <span id="thv">140</span></label><input type="range" id="th" min="20" max="240" value="140">
          <label class="field">色</label><input type="color" id="tc" value="${proj.palette[0] || '#1f2430'}"></div>
        <div id="colorOpt" hidden><label class="field">色数 <span id="kv">4</span></label><input type="range" id="k" min="2" max="8" value="4">
          <label class="row small" style="margin-top:6px"><input type="checkbox" id="dw" checked> 白っぽい背景を除く</label></div>
        <label class="field">ノイズ除去（小さい点を消す） <span id="nzv">3</span></label><input type="range" id="nz" min="0" max="15" value="3">
        <label class="field">細かさ</label><select id="tr"><option value="500">ざっくり（軽い）</option><option value="800" selected>ふつう</option><option value="1200">細かい（重い）</option></select>
        <label class="row small" style="margin-top:6px"><input type="checkbox" id="hide" checked> 元の画像を非表示にする</label>
        <div class="row" style="margin-top:12px"><button class="btn primary" id="go">トレース</button><button class="btn" data-close>キャンセル</button></div>`, (body, close) => {
        let mode = 'mono';
        DD.$$('#tm button', body).forEach(b => b.onclick = () => { mode = b.dataset.m; DD.$$('#tm button', body).forEach(x => x.classList.toggle('on', x === b)); DD.$('#monoOpt', body).hidden = mode !== 'mono'; DD.$('#colorOpt', body).hidden = mode !== 'color'; });
        [['th', 'thv'], ['k', 'kv'], ['nz', 'nzv']].forEach(([a, b]) => DD.$('#' + a, body).oninput = (ev) => DD.$('#' + b, body).textContent = ev.target.value);
        DD.$('#go', body).onclick = () => {
          const opt = { mode, threshold: +DD.$('#th', body).value, color: DD.$('#tc', body).value, colors: +DD.$('#k', body).value, dropWhite: DD.$('#dw', body).checked, noise: +DD.$('#nz', body).value, res: +DD.$('#tr', body).value };
          const hide = DD.$('#hide', body).checked;
          close();
          busy('トレース中…（数秒かかります）', async () => {
            const outs = await DD.vec.imageTrace(e, opt);
            if (!outs.length) { DD.toast('形が見つかりませんでした。しきい値を変えてみてください'); return; }
            const g = outs.length > 1 ? DD.uid() : null;
            outs.forEach(o => { if (g) o.group = g; });
            proj.elements.splice(proj.elements.indexOf(e) + 1, 0, ...outs);
            if (hide) e.hidden = true;
            selIds = outs.map(o => o.id); commit(); panel(); draw();
            DD.toast(`${outs.length}色のベクターに変換しました`);
          });
        };
      });
    };

    /* ---- キーボード ---- */
    const onKey = (ev) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      const cmd = ev.metaKey || ev.ctrlKey, k = ev.key.toLowerCase();
      if (cmd && k === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo(); return; }
      if (cmd && k === 'c') { ev.preventDefault(); copySel(); return; }
      if (cmd && k === 'x') { ev.preventDefault(); copySel(); removeSel(); return; }
      if (cmd && k === 'v') { ev.preventDefault(); paste(); return; }
      if (cmd && k === 'd') { ev.preventDefault(); dupSel(); return; }
      if (cmd && k === 'g') { ev.preventDefault(); ev.shiftKey ? ungroup() : group(); return; }
      if (cmd && k === 'a') { ev.preventDefault(); selIds = proj.elements.filter(e => !e.locked && !e.hidden).map(e => e.id); panel(); draw(); return; }
      if (cmd && (k === '0')) { ev.preventDefault(); fitView(); return; }
      if (cmd && (k === '=' || k === '+')) { ev.preventDefault(); zoomAt(CW / 2, CH / 2, view.z * 1.25); return; }
      if (cmd && k === '-') { ev.preventDefault(); zoomAt(CW / 2, CH / 2, view.z / 1.25); return; }
      if (k === 'enter' && pen) { finishPen(false); return; }
      if (k === 'escape') { if (pen) finishPen(false); else { selIds = []; direct = null; panel(); draw(); } return; }
      if (!cmd && !ev.altKey) {
        const map = { v: 'select', a: 'direct', p: 'pen', n: 'pencil', b: 'brush', t: 'text', i: 'eyedrop', h: 'hand' };
        if (map[k]) { setTool(map[k]); return; }
        if (k === 'm') { setTool('select'); add('rect'); return; }
        if (k === 'l') { setTool('select'); add('ellipse'); return; }
      }
      const step = ev.shiftKey ? 10 : 1;
      const mv = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[k];
      if (mv && selIds.length) { ev.preventDefault(); sels().forEach(e => { e.x += mv[0]; e.y += mv[1]; }); draw(); updatePos(); commitSoon(); }
      if ((k === 'backspace' || k === 'delete') && selIds.length) {
        ev.preventDefault();
        if (tool === 'direct' && direct) deleteNode(); else removeSel();
      }
    };
    document.addEventListener('keydown', onKey);
    const deleteNode = () => {
      const e = find(direct.id); if (!e || !DD.isPathLike(e)) return;
      const N = DD.contoursOf(e)[direct.ci];
      if (N.length <= 2) {
        if (e.type === 'compound' && e.contours.length > 1) e.contours.splice(direct.ci, 1); else { removeSel(); return; }
      } else N.splice(direct.idx, 1);
      direct = null; DD.refitPath(e); commit(); panel(); draw();
    };
    const focusText = () => { tab = 'prop'; panel(); setTimeout(() => { const ta = DD.$('#ptext', side); if (ta) { ta.focus(); ta.select(); } }, 50); };

    /* ---- パネル ---- */
    let updatePos = () => {};
    const colorInputs = (val, onChange) => {
      const wrap = DD.h(`<div class="row" style="flex-wrap:nowrap"><input type="color"><input type="text" style="font-size:13px;padding:5px"></div>`);
      const [c, t] = DD.$$('input', wrap);
      const set = (v) => { c.value = /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'; t.value = v || ''; };
      set(val);
      c.oninput = () => { t.value = c.value; onChange(c.value); };
      t.onchange = () => { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t.value)) { c.value = t.value.length === 4 ? '#' + [...t.value.slice(1)].map(x => x + x).join('') : t.value; onChange(c.value); } };
      return wrap;
    };
    const live = (fn) => { fn(); draw(); updatePos(); commitSoon(); };
    const forSel = (fn) => sels().forEach(fn);

    const panel = () => {
      DD.$$('#ptabs button', el).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
      side.innerHTML = '';
      updatePos = () => {};
      if (tab === 'layer') return side.appendChild(layersPanel());
      if (tab === 'palette') return side.appendChild(palettePanel());
      if (proj.brief) side.appendChild(briefCard());
      const s = sels();
      if (!s.length) { side.appendChild(boardPanel()); return; }
      side.appendChild(transformPanel(s));
      side.appendChild(alignPanel(s));
      side.appendChild(appearancePanel(s));
      const typed = typePanel(s); if (typed) side.appendChild(typed);
      side.appendChild(arrangePanel(s));
    };
    DD.$$('#ptabs button', el).forEach(b => b.onclick = () => { tab = b.dataset.t; panel(); });

    const briefCard = () => {
      const b = proj.brief;
      const c = DD.h(`<details class="panel"><summary><b>📝 お題：${DD.esc(b.title)}</b></summary>
        <p class="small" style="margin:4px 0">${DD.esc(b.client || '')}${b.purpose ? '｜' + DD.esc(b.purpose) : ''}</p>
        ${b.target ? `<p class="small muted" style="margin:2px 0">対象：${DD.esc(b.target)}</p>` : ''}
        ${(b.requirements || []).length ? `<ul class="small" style="padding-left:18px;margin:6px 0">${b.requirements.map(r => `<li>${DD.esc(r)}</li>`).join('')}</ul>` : ''}
        <pre class="small" style="white-space:pre-wrap;font-family:inherit;background:var(--bg);padding:6px;border-radius:6px">${DD.esc((b.copy || []).join('\n'))}</pre>
        <button class="btn sm" id="placeCopy">文章をまとめて配置</button></details>`);
      if (!proj.elements.length) c.open = true;
      DD.$('#placeCopy', c).onclick = () => {
        const u = U(); let y = m0(); const ids = [];
        (b.copy || []).forEach((t, i) => {
          const e = add('text', { text: t, x: m0(), y, w: proj.w - 2 * m0(), size: Math.round(u / (i === 0 ? 14 : 28)), weight: i === 0 ? 700 : 400 });
          DD.layoutText(hitCtx, e); y += e.h + u * 0.02; ids.push(e.id);
        });
        selIds = ids; panel(); draw();
        DD.toast('文章を配置しました。大きさ・位置・色を整えましょう');
      };
      return c;
    };

    const boardPanel = () => {
      const g = proj.grid;
      const c = DD.h(`<div class="panel"><h4>アートボード</h4>
        <label>名前</label><input type="text" id="pname" value="${DD.esc(proj.name)}">
        <label>背景色</label><div id="bgc"></div>
        <div class="two"><div><label>幅</label><input type="number" id="aw" value="${proj.w}"></div><div><label>高さ</label><input type="number" id="ah" value="${proj.h}"></div></div>
        <h4 style="margin-top:12px">ガイド</h4>
        <div class="three"><div><label>余白(短辺%)</label><input type="number" id="gm" value="${g.margin}" min="0" max="30"></div>
        <div><label>カラム</label><select id="gc">${[1, 2, 3, 4, 6, 12].map(n => `<option ${n === g.cols ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div><label>溝(幅%)</label><input type="number" id="gg" value="${g.gutter}" min="0" max="10" step="0.5"></div></div>
        <label class="row" style="margin-top:8px;font-size:13px;color:var(--ink)"><input type="checkbox" id="gt" ${g.thirds ? 'checked' : ''}> 三分割線</label>
        <p class="small muted" style="margin-top:8px">ショートカット：V選択 A アンカー P ペン N 鉛筆 T 文字 I スポイト H 手のひら M 四角 L 丸／⌘C⌘V⌘D⌘G（⇧で解除）⌘Z、矢印で移動</p></div>`);
      DD.$('#pname', c).onchange = (ev) => { proj.name = ev.target.value || '無題'; DD.$('#title').textContent = proj.name; scheduleSave(); };
      DD.$('#bgc', c).appendChild(colorInputs(proj.bg, (v) => { proj.bg = v; draw(); scheduleSave(); }));
      DD.$('#aw', c).onchange = (ev) => { proj.w = DD.clamp(+ev.target.value || proj.w, 50, 6000); fitView(); scheduleSave(); };
      DD.$('#ah', c).onchange = (ev) => { proj.h = DD.clamp(+ev.target.value || proj.h, 50, 6000); fitView(); scheduleSave(); };
      DD.$('#gm', c).oninput = (ev) => { g.margin = +ev.target.value || 0; draw(); scheduleSave(); };
      DD.$('#gc', c).onchange = (ev) => { g.cols = +ev.target.value; draw(); scheduleSave(); };
      DD.$('#gg', c).oninput = (ev) => { g.gutter = +ev.target.value || 0; draw(); scheduleSave(); };
      DD.$('#gt', c).onchange = (ev) => { g.thirds = ev.target.checked; draw(); scheduleSave(); };
      return c;
    };

    const transformPanel = (s) => {
      const e = s.length === 1 ? s[0] : null;
      const c = DD.h(`<div class="panel"><h4>変形 ${e ? `（${DD.typeNames[e.type]}）` : `（${s.length}個）`}</h4><div class="two" id="pos"></div>
        <div class="row" style="margin-top:8px"><button class="btn sm" id="fx">⇋ 左右反転</button><button class="btn sm" id="fy">⇵ 上下反転</button><button class="btn sm" id="r90">↻ 90°</button>
        ${e && (e.type === 'image' || DD.isShape(e)) ? `<label class="row small" style="color:var(--ink)"><input type="checkbox" id="kr" ${e.keepRatio ? 'checked' : ''}> 縦横比を固定</label>` : ''}</div></div>`);
      const pos = DD.$('#pos', c);
      updatePos = () => {
        if (!pos.isConnected) return;
        const cur = sels(); if (!cur.length) return;
        const one1 = cur.length === 1 ? cur[0] : null;
        const b = one1 ? { x: one1.x, y: one1.y, w: one1.w, h: one1.h } : G.union(cur);
        const fields = [['x', 'X', b.x], ['y', 'Y', b.y], ['w', '幅', b.w], ['h', '高さ', b.h]];
        if (one1) fields.push(['rot', '回転°', one1.rot || 0]);
        const active = document.activeElement && pos.contains(document.activeElement) ? document.activeElement.dataset.p : null;
        if (active) { fields.forEach(([k, , v]) => { const i = DD.$(`[data-p=${k}]`, pos); if (i && k !== active) i.value = Math.round(v * 10) / 10; }); return; }
        pos.innerHTML = fields.map(([k, l, v]) => `<div><label>${l}</label><input type="number" data-p="${k}" value="${Math.round(v * 10) / 10}"></div>`).join('');
        DD.$$('[data-p]', pos).forEach(i => i.onchange = () => {
          const v = +i.value, k = i.dataset.p, cur2 = sels();
          if (cur2.length === 1) {
            const t = cur2[0];
            if (k === 'w' || k === 'h') { const c0 = G.center(t); if (t.keepRatio) { const r = t.w / t.h; if (k === 'w') { t.w = v; t.h = v / r; } else { t.h = v; t.w = v * r; } } else t[k] = Math.max(1, v); t.x = c0.x - t.w / 2; t.y = c0.y - t.h / 2; }
            else t[k] = v;
          } else {
            const bb = G.union(cur2);
            if (k === 'x' || k === 'y') { const d = v - bb[k]; cur2.forEach(t => t[k] += d); }
            else { const sc = v / bb[k]; cur2.forEach(t => { if (k === 'w') { t.x = bb.x + (t.x - bb.x) * sc; t.w *= sc; } else { t.y = bb.y + (t.y - bb.y) * sc; t.h *= sc; } }); }
          }
          draw(); commit(); updatePos();
        });
      };
      updatePos();
      DD.$('#fx', c).onclick = () => { const bb = G.union(s); s.forEach(t => { t.flipX = !t.flipX; t.rot = -(t.rot || 0); if (s.length > 1) t.x = bb.x + bb.w - (t.x - bb.x) - t.w; }); commit(); draw(); };
      DD.$('#fy', c).onclick = () => { const bb = G.union(s); s.forEach(t => { t.flipY = !t.flipY; t.rot = -(t.rot || 0); if (s.length > 1) t.y = bb.y + bb.h - (t.y - bb.y) - t.h; }); commit(); draw(); };
      DD.$('#r90', c).onclick = () => {
        const bb = G.union(s), cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
        s.forEach(t => { const c0 = G.center(t); t.rot = (((t.rot || 0) + 90 + 180) % 360) - 180; if (s.length > 1) { const nx = cx - (c0.y - cy), ny = cy + (c0.x - cx); t.x = nx - t.w / 2; t.y = ny - t.h / 2; } });
        commit(); draw(); updatePos();
      };
      const kr = DD.$('#kr', c); if (kr) kr.onchange = () => { e.keepRatio = kr.checked; commit(); };
      return c;
    };

    const alignPanel = (s) => {
      const multi = s.length > 1;
      const c = DD.h(`<div class="panel"><h4>整列 ${multi ? '（選択範囲に対して）' : '（アートボードに対して）'}</h4>
        <div class="row">${[['l', '⇤左'], ['c', '↔中央'], ['r', '右⇥'], ['t', '⤒上'], ['m', '↕中央'], ['b', '下⤓']].map(([k, n]) => `<button class="btn sm" data-al="${k}">${n}</button>`).join('')}</div>
        ${multi ? `<div class="row" style="margin-top:6px"><button class="btn sm" id="dh">横に等間隔</button><button class="btn sm" id="dv">縦に等間隔</button><label class="small row" style="color:var(--ink)"><input type="checkbox" id="tob"> アートボード基準</label></div>` : '<p class="small muted" style="margin:4px 0 0">左・右・上・下は余白ガイドにそろえます</p>'}</div>`);
      DD.$$('[data-al]', c).forEach(b => b.onclick = () => alignSel(b.dataset.al, DD.$('#tob', c)?.checked));
      if (multi) { DD.$('#dh', c).onclick = () => distribute('h'); DD.$('#dv', c).onclick = () => distribute('v'); }
      return c;
    };

    const appearancePanel = (s) => {
      const e = s[0];
      const c = DD.h('<div class="panel"><h4>アピアランス</h4></div>');
      const fillable = s.some(x => ['rect', 'ellipse', 'polygon', 'star', 'path', 'compound'].includes(x.type));
      const isText = e.type === 'text';
      // 塗り
      if (fillable || isText) {
        const key = isText ? 'color' : 'fill';
        const f = e[key];
        const mode = !f || f === 'none' ? 'none' : typeof f === 'string' ? 'solid' : f.type === 'radial' ? 'radial' : 'linear';
        const box = DD.h(`<div><label>${isText ? '文字色' : '塗り'}</label><select id="fm">${(isText ? [['solid', '単色'], ['linear', '線形グラデーション'], ['radial', '円形グラデーション']] : [['none', 'なし'], ['solid', '単色'], ['linear', '線形グラデーション'], ['radial', '円形グラデーション']]).map(([v, n]) => `<option value="${v}" ${v === mode ? 'selected' : ''}>${n}</option>`).join('')}</select><div id="fv" style="margin-top:6px"></div></div>`);
        const fv = DD.$('#fv', box);
        const setAll = (v) => forSel(x => { if (x.type === 'text') x.color = JSON.parse(JSON.stringify(v)); else if (['rect', 'ellipse', 'polygon', 'star', 'path', 'compound'].includes(x.type)) x.fill = JSON.parse(JSON.stringify(v)); });
        const renderFv = () => {
          fv.innerHTML = '';
          const cur = e[key];
          if (!cur || cur === 'none') return;
          if (typeof cur === 'string') { fv.appendChild(colorInputs(cur, (v) => live(() => setAll(v)))); return; }
          cur.stops.forEach((st, i) => {
            const row = DD.h(`<div style="margin-top:4px"><span class="small muted">${i === 0 ? '始点' : '終点'}</span></div>`);
            row.appendChild(colorInputs(st.c, (v) => live(() => { cur.stops[i].c = v; setAll(cur); })));
            fv.appendChild(row);
          });
          if (cur.type !== 'radial') {
            const a = DD.h(`<div><label>角度 <span>${cur.angle || 0}°</span></label><input type="range" min="0" max="360" value="${cur.angle || 0}"></div>`);
            DD.$('input', a).oninput = (ev) => live(() => { cur.angle = +ev.target.value; DD.$('span', a).textContent = cur.angle + '°'; setAll(cur); });
            fv.appendChild(a);
          }
          const sw = DD.h('<button class="btn sm" style="margin-top:6px">⇄ 色を入れ替え</button>');
          sw.onclick = () => { cur.stops.reverse(); cur.stops.forEach((s2, i) => s2.o = i ? 1 : 0); setAll(cur); commit(); draw(); renderFv(); };
          fv.appendChild(sw);
        };
        DD.$('#fm', box).onchange = (ev) => {
          const v = ev.target.value, base = DD.solidOf(e[key]) || proj.palette[2] || '#e2574c';
          const next = v === 'none' ? 'none' : v === 'solid' ? base : { type: v, angle: 90, stops: [{ o: 0, c: base }, { o: 1, c: DD.color.hsl(DD.color.rgbToHsl(...DD.color.hexToRgb(base))[0] + 40, 70, 55) }] };
          setAll(next); commit(); draw(); renderFv();
        };
        renderFv();
        c.appendChild(box);
      }
      // 線（文字は縁取り）
      const strokable = s.some(x => x.type !== 'text');
      if (isText) {
        const box = DD.h(`<div><label>縁取り（太さ）</label><input type="number" min="0" id="tsw" value="${e.strokeW || 0}"><div id="tsc" style="margin-top:4px"></div></div>`);
        DD.$('#tsw', box).oninput = (ev) => live(() => forSel(x => x.strokeW = Math.max(0, +ev.target.value)));
        DD.$('#tsc', box).appendChild(colorInputs(e.stroke || '#ffffff', (v) => live(() => forSel(x => x.stroke = v))));
        c.appendChild(box);
      } else if (strokable) {
        const box = DD.h(`<div><label>線</label><div id="sc"></div>
          <div class="three" style="margin-top:4px"><div><label>太さ</label><input type="number" min="0" step="0.5" id="sw" value="${e.strokeW || 0}"></div>
          <div><label>種類</label><select id="sd">${[['', '実線'], ['dash', '破線'], ['dot', '点線']].map(([v, n]) => `<option value="${v}" ${(e.dash || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div><label>角</label><select id="sj">${[['round', '丸'], ['miter', 'とがり'], ['bevel', '面取り']].map(([v, n]) => `<option value="${v}" ${(e.join || 'round') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
          ${['line', 'path'].includes(e.type) ? `<label>線端</label><select id="sk">${[['round', '丸'], ['butt', 'なし'], ['square', '四角']].map(([v, n]) => `<option value="${v}" ${(e.cap || 'round') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}</div>`);
        DD.$('#sc', box).appendChild(colorInputs(DD.solidOf(e.stroke) || '#000000', (v) => live(() => forSel(x => x.stroke = v))));
        DD.$('#sw', box).oninput = (ev) => live(() => forSel(x => x.strokeW = Math.max(0, +ev.target.value)));
        DD.$('#sd', box).onchange = (ev) => live(() => forSel(x => x.dash = ev.target.value));
        DD.$('#sj', box).onchange = (ev) => live(() => forSel(x => x.join = ev.target.value));
        const sk = DD.$('#sk', box); if (sk) sk.onchange = (ev) => live(() => forSel(x => x.cap = ev.target.value));
        c.appendChild(box);
      }
      // 不透明度・描画モード・影
      const fx = DD.h(`<div>
        <label>不透明度 <span id="opv">${Math.round((e.opacity ?? 1) * 100)}%</span></label><input type="range" min="0" max="1" step="0.01" id="op" value="${e.opacity ?? 1}">
        <label>描画モード</label><select id="bm">${DD.blendModes.map(([v, n]) => `<option value="${v}" ${(e.blend || 'source-over') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <label class="row" style="margin-top:8px;font-size:13px;color:var(--ink)"><input type="checkbox" id="shOn" ${e.shadow?.on ? 'checked' : ''}> ドロップシャドウ</label>
        <div id="shv" ${e.shadow?.on ? '' : 'hidden'}><div class="three"><div><label>X</label><input type="number" data-sh="x" value="${e.shadow?.x ?? 8}"></div><div><label>Y</label><input type="number" data-sh="y" value="${e.shadow?.y ?? 8}"></div><div><label>ぼかし</label><input type="number" data-sh="blur" min="0" value="${e.shadow?.blur ?? 16}"></div></div>
        <label>濃さ</label><input type="range" min="0" max="1" step="0.05" data-sh="alpha" value="${e.shadow?.alpha ?? 0.35}"><div id="shc"></div></div></div>`);
      DD.$('#op', fx).oninput = (ev) => live(() => { forSel(x => x.opacity = +ev.target.value); DD.$('#opv', fx).textContent = Math.round(ev.target.value * 100) + '%'; });
      DD.$('#bm', fx).onchange = (ev) => live(() => forSel(x => x.blend = ev.target.value));
      const shDefault = () => ({ on: true, x: Math.round(U() / 120), y: Math.round(U() / 120), blur: Math.round(U() / 60), alpha: 0.35, color: '#000000' });
      DD.$('#shOn', fx).onchange = (ev) => { forSel(x => { x.shadow = x.shadow || shDefault(); x.shadow.on = ev.target.checked; }); commit(); draw(); panel(); };
      DD.$$('[data-sh]', fx).forEach(i => i.oninput = () => live(() => forSel(x => { x.shadow = x.shadow || shDefault(); x.shadow[i.dataset.sh] = +i.value; })));
      DD.$('#shc', fx).appendChild(colorInputs(e.shadow?.color || '#000000', (v) => live(() => forSel(x => { x.shadow = x.shadow || shDefault(); x.shadow.color = v; }))));
      c.appendChild(fx);
      return c;
    };

    const typePanel = (s) => {
      if (s.length !== 1) return null;
      const e = s[0];
      if (e.type === 'text') {
        const f = DD.fonts.find(x => x.id === e.font) || DD.fonts[0];
        const c = DD.h(`<div class="panel"><h4>文字</h4><textarea id="ptext">${DD.esc(e.text)}</textarea>
          <label>書体</label><select id="tf">${DD.fonts.map(x => `<option value="${x.id}" ${x.id === e.font ? 'selected' : ''}>${x.name}</option>`).join('')}</select>
          <div class="three"><div><label>太さ</label><select id="tw">${f.weights.map(w => `<option ${w === e.weight ? 'selected' : ''}>${w}</option>`).join('')}</select></div>
          <div><label>大きさ</label><input type="number" id="ts" value="${Math.round(e.size * 10) / 10}"></div>
          <div><label>行間(倍)</label><input type="number" step="0.05" id="tl" value="${e.lh}"></div></div>
          <div class="two"><div><label>字間(px)</label><input type="number" id="tls" value="${Math.round((e.ls || 0) * 10) / 10}"></div>
          <div><label>揃え</label><div class="seg" id="al">${['left', 'center', 'right'].map(a => `<button data-a="${a}" class="${(e.align || 'left') === a ? 'on' : ''}">${e.vertical ? { left: '上', center: '中', right: '下' }[a] : { left: '左', center: '中', right: '右' }[a]}</button>`).join('')}</div></div></div>
          <label class="row" style="margin-top:8px;font-size:13px;color:var(--ink)"><input type="checkbox" id="tv" ${e.vertical ? 'checked' : ''}> 縦書き</label></div>`);
        DD.$('#ptext', c).oninput = (ev) => live(() => { e.text = ev.target.value; });
        DD.$('#tf', c).onchange = (ev) => { e.font = ev.target.value; const ff = DD.fonts.find(x => x.id === e.font); if (!ff.weights.includes(+e.weight)) e.weight = ff.weights[ff.weights.length - 1]; DD.fontReady(e.font, e.weight).then(() => { draw(); updatePos(); }); commit(); draw(); panel(); };
        DD.$('#tw', c).onchange = (ev) => { e.weight = +ev.target.value; DD.fontReady(e.font, e.weight).then(() => draw()); commit(); draw(); };
        DD.$('#ts', c).oninput = (ev) => live(() => { e.size = Math.max(4, +ev.target.value || e.size); });
        DD.$('#tl', c).oninput = (ev) => live(() => { e.lh = Math.max(0.6, +ev.target.value || 1.5); });
        DD.$('#tls', c).oninput = (ev) => live(() => { e.ls = +ev.target.value || 0; });
        DD.$$('#al button', c).forEach(b => b.onclick = () => { e.align = b.dataset.a; DD.$$('#al button', c).forEach(x => x.classList.toggle('on', x === b)); commit(); draw(); });
        DD.$('#tv', c).onchange = (ev) => {
          const c0 = G.center(e);
          e.vertical = ev.target.checked;
          if (e.vertical) { e.h = Math.max(e.size * 4, e.w); } else { e.w = Math.max(e.size * 4, e.h); }
          DD.layoutText(hitCtx, e); e.x = c0.x - e.w / 2; e.y = c0.y - e.h / 2;
          commit(); draw(); panel();
        };
        return c;
      }
      if (e.type === 'rect') {
        const c = DD.h(`<div class="panel"><h4>四角</h4><label>角の丸み</label><input type="number" min="0" id="rr" value="${e.radius || 0}"></div>`);
        DD.$('#rr', c).oninput = (ev) => live(() => { e.radius = Math.max(0, +ev.target.value); });
        return c;
      }
      if (e.type === 'polygon' || e.type === 'star') {
        const c = DD.h(`<div class="panel"><h4>${DD.typeNames[e.type]}</h4><div class="two">
          <div><label>${e.type === 'star' ? '角の数' : '辺の数'}</label><input type="number" min="3" max="40" id="pn" value="${e.type === 'star' ? e.points || 5 : e.sides || 6}"></div>
          ${e.type === 'star' ? `<div><label>内側の比率</label><input type="number" min="0.05" max="1" step="0.05" id="pi" value="${e.inner ?? 0.45}"></div>` : ''}</div></div>`);
        DD.$('#pn', c).oninput = (ev) => live(() => { const v = DD.clamp(+ev.target.value || 3, 3, 40); if (e.type === 'star') e.points = v; else e.sides = v; });
        const pi = DD.$('#pi', c); if (pi) pi.oninput = (ev) => live(() => { e.inner = DD.clamp(+ev.target.value, 0.05, 1); });
        return c;
      }
      if (e.type === 'line') {
        const c = DD.h(`<div class="panel"><h4>線</h4><label>矢印</label><select id="ar">${[['none', 'なし'], ['end', '終点'], ['both', '両端']].map(([v, n]) => `<option value="${v}" ${(e.arrow || 'none') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`);
        DD.$('#ar', c).onchange = (ev) => live(() => { e.arrow = ev.target.value; });
        return c;
      }
      if (e.type === 'path') {
        const c = DD.h(`<div class="panel"><h4>パス（アンカー ${e.nodes.length}個）</h4>
          <label class="row" style="font-size:13px;color:var(--ink)"><input type="checkbox" id="pc" ${e.closed ? 'checked' : ''}> 閉じたパス</label>
          <div class="row" style="margin-top:6px"><button class="btn sm" id="pd">◇ アンカーを編集</button>${tool === 'direct' && direct ? '<button class="btn sm" id="nd">選択アンカーを削除</button><button class="btn sm" id="ns">角⇔なめらか</button>' : ''}<button class="btn sm" id="sm">なめらかにする</button></div></div>`);
        DD.$('#pc', c).onchange = (ev) => { e.closed = ev.target.checked; if (e.closed && (!e.fill || e.fill === 'none')) e.fill = 'none'; commit(); draw(); };
        DD.$('#pd', c).onclick = () => setTool('direct');
        const nd = DD.$('#nd', c); if (nd) nd.onclick = deleteNode;
        const ns = DD.$('#ns', c); if (ns) ns.onclick = () => { toggleSmooth(e, direct.ci, direct.idx); panel(); };
        DD.$('#sm', c).onclick = () => {
          const pts = e.nodes.map(n => ({ x: n.x, y: n.y }));
          const sm = DD.smoothNodes(pts, e.closed);
          e.nodes = sm; commit(); draw();
        };
        return c;
      }
      if (e.type === 'compound') {
        const n = e.contours.reduce((a, c2) => a + c2.length, 0);
        const c = DD.h(`<div class="panel"><h4>複合パス（輪郭 ${e.contours.length}個・アンカー ${n}個）</h4>
          <label>塗りのルール</label><select id="fr"><option value="evenodd" ${e.fillRule !== 'nonzero' ? 'selected' : ''}>交互（穴をあける）</option><option value="nonzero" ${e.fillRule === 'nonzero' ? 'selected' : ''}>全部塗る</option></select>
          <div class="row" style="margin-top:6px"><button class="btn sm" id="pd">◇ アンカーを編集</button>${tool === 'direct' && direct ? '<button class="btn sm" id="nd">選択アンカーを削除</button><button class="btn sm" id="ns">角⇔なめらか</button>' : ''}<button class="btn sm" id="rel">複合パスを解除</button></div></div>`);
        DD.$('#fr', c).onchange = (ev) => { e.fillRule = ev.target.value; commit(); draw(); };
        DD.$('#pd', c).onclick = () => setTool('direct');
        const nd = DD.$('#nd', c); if (nd) nd.onclick = deleteNode;
        const ns = DD.$('#ns', c); if (ns) ns.onclick = () => { toggleSmooth(e, direct.ci, direct.idx); panel(); };
        DD.$('#rel', c).onclick = () => {
          const i = proj.elements.indexOf(e);
          const parts = e.contours.map(nodes => {
            const wn = nodes.map(n => { const P = nodeWorld(e, n), I = nodeWorld(e, n, 'in'), O = nodeWorld(e, n, 'out'); return { x: P.x, y: P.y, ix: I.x, iy: I.y, ox: O.x, oy: O.y, smooth: n.smooth }; });
            const { id, type, x, y, w, h, contours, rot, flipX, flipY, ...style } = e;
            return DD.pathFromNodes(wn, true, { ...style, rot: 0 });
          });
          proj.elements.splice(i, 1, ...parts); selIds = parts.map(x => x.id); commit(); panel(); draw();
        };
        return c;
      }
      if (e.type === 'image') {
        const c = DD.h(`<div class="panel"><h4>画像</h4>
          <label>切り抜きの形（マスク）</label><select id="ic">${[['rect', '四角'], ['ellipse', '丸'], ['polygon', '六角形'], ['star', '星']].map(([v, n]) => `<option value="${v}" ${(e.clip || 'rect') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <label>角の丸み</label><input type="number" min="0" id="ir" value="${e.radius || 0}">
          <label>拡大（トリミング） <span id="izv">${Math.round((e.zoom || 1) * 100)}%</span></label><input type="range" min="1" max="4" step="0.01" id="iz" value="${e.zoom || 1}">
          <div class="two"><div><label>左右の位置</label><input type="range" min="-1" max="1" step="0.01" id="ipx" value="${e.panX || 0}"></div><div><label>上下の位置</label><input type="range" min="-1" max="1" step="0.01" id="ipy" value="${e.panY || 0}"></div></div>
          <div class="row" style="margin-top:6px"><button class="btn sm" id="irep">画像を差し替え</button><button class="btn sm" id="itr">🪄 画像トレース（ベクター化）</button></div></div>`);
        DD.$('#ic', c).onchange = (ev) => live(() => { e.clip = ev.target.value; });
        DD.$('#ir', c).oninput = (ev) => live(() => { e.radius = Math.max(0, +ev.target.value); });
        DD.$('#iz', c).oninput = (ev) => live(() => { e.zoom = +ev.target.value; DD.$('#izv', c).textContent = Math.round(e.zoom * 100) + '%'; });
        DD.$('#ipx', c).oninput = (ev) => live(() => { e.panX = +ev.target.value; });
        DD.$('#ipy', c).oninput = (ev) => live(() => { e.panY = +ev.target.value; });
        DD.$('#irep', c).onclick = () => { replaceTarget = e.id; DD.$('#imgIn', el).click(); };
        DD.$('#itr', c).onclick = () => imageTraceDialog(e);
        return c;
      }
      return null;
    };

    const arrangePanel = (s) => {
      const grouped = s.some(e => e.group);
      const shapes = s.filter(e => e.type !== 'image' || true);
      const pf = s.length >= 2 ? `<h4>パスファインダー</h4><div class="row" style="margin-bottom:10px">
        <button class="btn sm" data-pf="unite" title="すべてを1つの形に">⊕ 合体</button><button class="btn sm" data-pf="minusFront" title="一番後ろの形から、前の形を切り抜く">⊖ 前面で型抜き</button>
        <button class="btn sm" data-pf="minusBack" title="一番前の形から、後ろの形を切り抜く">背面で型抜き</button><button class="btn sm" data-pf="intersect" title="重なっている所だけ残す">⊗ 交差</button><button class="btn sm" data-pf="exclude" title="重なっている所を抜く">⊘ 中マド</button></div>` : '';
      const conv = [];
      if (s.some(e => e.type === 'text')) conv.push('<button class="btn sm" id="otx">文字をアウトライン化</button>');
      if (s.some(e => e.type !== 'text' && e.type !== 'image' && ((e.strokeW || 0) > 0 || e.type === 'line'))) conv.push('<button class="btn sm" id="ost">線をアウトライン</button>');
      void shapes;
      const c = DD.h(`<div class="panel">${pf}${conv.length ? `<h4>変換</h4><div class="row" style="margin-bottom:10px">${conv.join('')}</div>` : ''}<h4>重ね順・その他</h4>
        <div class="row"><button class="btn sm" data-ar="front">最前面</button><button class="btn sm" data-ar="up">前面へ</button><button class="btn sm" data-ar="down">背面へ</button><button class="btn sm" data-ar="back">最背面</button></div>
        <div class="row" style="margin-top:6px">
          ${s.length > 1 ? '<button class="btn sm" id="grp">グループ化</button>' : ''}${grouped ? '<button class="btn sm" id="ugrp">グループ解除</button>' : ''}
          ${s.some(e => ['rect', 'ellipse', 'polygon', 'star'].includes(e.type)) ? '<button class="btn sm" id="tp">パスに変換</button>' : ''}
          <button class="btn sm" id="cp">コピー</button><button class="btn sm" id="ps" ${DD._clip ? '' : 'disabled'}>貼り付け</button>
          <button class="btn sm" id="dup">複製</button><button class="btn sm" id="lk">ロック</button><button class="btn sm" id="del" style="color:var(--bad)">削除</button></div></div>`);
      DD.$$('[data-ar]', c).forEach(b => b.onclick = () => arrange(b.dataset.ar));
      DD.$$('[data-pf]', c).forEach(b => b.onclick = () => runPathfinder(b.dataset.pf));
      const otx = DD.$('#otx', c); if (otx) otx.onclick = outlineTexts;
      const ost = DD.$('#ost', c); if (ost) ost.onclick = outlineStrokes;
      const gb = DD.$('#grp', c); if (gb) gb.onclick = group;
      const ub = DD.$('#ugrp', c); if (ub) ub.onclick = ungroup;
      const tp = DD.$('#tp', c); if (tp) tp.onclick = toPath;
      DD.$('#cp', c).onclick = () => { copySel(); panel(); };
      DD.$('#ps', c).onclick = paste;
      DD.$('#dup', c).onclick = () => dupSel();
      DD.$('#lk', c).onclick = () => { forSel(e => e.locked = true); selIds = []; commit(); panel(); draw(); DD.toast('ロックしました（レイヤーで解除）'); };
      DD.$('#del', c).onclick = removeSel;
      return c;
    };

    const palettePanel = () => {
      const c = DD.h(`<div class="panel"><h4>パレット（タップで選択中に適用・長押しで削除）</h4><div class="palette" id="pal"></div>
        <div class="row" style="margin-top:8px"><button class="btn sm" id="gen">配色を作る</button><button class="btn sm" id="padd">＋選択中の色</button><button class="btn sm" id="pana">分析で保存した色</button></div>
        <p class="small muted" style="margin-top:8px">文字は文字色、線・開いたパスは線の色、それ以外は塗りに適用します。スポイトで取った色もここに追加されます。</p></div>`);
      const pal = DD.$('#pal', c);
      proj.palette.forEach((col, i) => {
        const b = DD.h(`<button style="background:${col}" title="${col}"></button>`);
        let pressT;
        b.onpointerdown = () => { pressT = setTimeout(() => { pressT = null; if (confirm(`${col} をパレットから外しますか？`)) { proj.palette.splice(i, 1); scheduleSave(); panel(); } }, 600); };
        b.onpointerup = () => {
          if (!pressT) return; clearTimeout(pressT);
          const s = sels(); if (!s.length) { DD.toast(col); return; }
          s.forEach(e => { if (e.type === 'text') e.color = col; else if (e.type === 'line' || (e.type === 'path' && (!e.fill || e.fill === 'none'))) e.stroke = col; else if (e.type !== 'image') e.fill = col; });
          commit(); draw();
        };
        pal.appendChild(b);
      });
      DD.$('#padd', c).onclick = () => { const e = one(); const col = e ? DD.solidOf(e.type === 'text' ? e.color : e.fill) || DD.solidOf(e.stroke) : proj.bg; if (col && !proj.palette.includes(col)) { proj.palette.push(col); scheduleSave(); panel(); } };
      DD.$('#gen', c).onclick = () => DD.paletteMaker(proj.palette[2] || '#e2574c', (cols) => { proj.palette = cols; scheduleSave(); panel(); });
      DD.$('#pana', c).onclick = () => { const p = DD.store.get('analyzedPalette', null); if (!p) return DD.toast('分析タブで「この色をパレットとして使う」を押すと使えます'); proj.palette = [...new Set([...proj.palette, ...p])]; scheduleSave(); panel(); };
      return c;
    };

    const layersPanel = () => {
      const c = DD.h('<div class="panel"><h4>レイヤー（上が前面）</h4><div class="layers"></div><p class="small muted" style="margin-top:6px">ダブルタップで名前を変更</p></div>');
      const L = DD.$('.layers', c);
      const label = (e) => e.name || ({ text: 'T ' + (e.text || '').split('\n')[0].slice(0, 16) }[e.type] || ({ rect: '▭ 四角', ellipse: '◯ 丸', polygon: '⬡ 多角形', star: '☆ 星', line: '― 線', path: '✒ パス', compound: '◈ 複合パス', image: '🖼 画像' }[e.type]));
      [...proj.elements].reverse().forEach(e => {
        const d = DD.h(`<div class="${selIds.includes(e.id) ? 'on' : ''}" style="display:flex;align-items:center;gap:6px">
          ${e.group ? '<span class="small">⛓</span>' : ''}<span style="flex:1;overflow:hidden;text-overflow:ellipsis">${DD.esc(label(e))}</span>
          <button class="btn sm" data-v style="padding:2px 6px">${e.hidden ? '🙈' : '👁'}</button><button class="btn sm" data-l style="padding:2px 6px">${e.locked ? '🔒' : '🔓'}</button></div>`);
        let last = 0;
        d.onclick = (ev) => {
          if (ev.target.closest('button')) return;
          const now = Date.now();
          if (now - last < 350) { const n = prompt('レイヤー名', e.name || ''); if (n != null) { e.name = n; commit(); panel(); } return; }
          last = now;
          if (e.locked) return DD.toast('ロック中です（🔒で解除）');
          selIds = addMode ? [...new Set([...selIds, e.id])] : [e.id]; panel(); draw();
        };
        DD.$('[data-v]', d).onclick = () => { e.hidden = !e.hidden; if (e.hidden) selIds = selIds.filter(i => i !== e.id); commit(); panel(); draw(); };
        DD.$('[data-l]', d).onclick = () => { e.locked = !e.locked; if (e.locked) selIds = selIds.filter(i => i !== e.id); commit(); panel(); draw(); };
        L.appendChild(d);
      });
      if (!proj.elements.length) L.innerHTML = '<p class="small muted">まだ要素がありません</p>';
      return c;
    };

    /* ---- ツールバー ---- */
    DD.$('#undo', el).onclick = undo;
    DD.$('#redo', el).onclick = redo;
    DD.$('#addMode', el).onclick = () => { addMode = !addMode; DD.$('#addMode', el).classList.toggle('on', addMode); DD.toast(addMode ? 'タップで追加選択・選択解除できます' : '追加選択をオフにしました'); };
    DD.$('#fitBtn', el).onclick = fitView;
    DD.$('#gridBtn', el).onclick = () => { proj.grid.show = !proj.grid.show; DD.$('#gridBtn', el).classList.toggle('on', proj.grid.show); draw(); scheduleSave(); };
    DD.$('#gridBtn', el).classList.toggle('on', proj.grid.show);
    DD.$('#exportBtn', el).onclick = () => {
      DD.modal(`<h3 style="margin-top:0">書き出し</h3><div class="stack">
        <button class="btn" data-x="png1">PNG（等倍 ${proj.w}×${proj.h}）</button>
        <button class="btn" data-x="png2">PNG（2倍・高画質）</button>
        <button class="btn" data-x="pngt">PNG（背景を透明に）</button>
        <button class="btn" data-x="jpg">JPEG（軽い）</button>
        <button class="btn" data-x="svg">SVG（Illustrator・Affinity・Figmaなどで編集できる）</button></div>
        <p class="small muted">SVGの文字は書体名で保存されるので、開く側に同じフォントがないと別の書体で表示されます。</p>
        <button class="btn" data-close style="margin-top:8px">閉じる</button>`, (body, close) => {
        const name = (proj.name || 'design').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'design';
        DD.$$('[data-x]', body).forEach(b => b.onclick = async () => {
          close(); DD.toast('書き出し中…');
          const x = b.dataset.x;
          if (x === 'svg') { DD.downloadBlob(new Blob([DD.toSVG(proj)], { type: 'image/svg+xml' }), name + '.svg'); return; }
          const r = await DD.exportDesign(proj, x === 'png2' ? 2 : 1, x === 'jpg' ? 'image/jpeg' : 'image/png', { transparent: x === 'pngt' });
          DD.downloadBlob(r.blob, name + (x === 'jpg' ? '.jpg' : '.png'));
        });
      });
    };
    DD.$('#reviewBtn', el).onclick = async () => { if (pen) finishPen(false); selIds = []; draw(); await save(); DD.openReview(proj); };

    Promise.all(proj.elements.filter(e => e.type === 'text').map(e => DD.fontReady(e.font, e.weight))).then(() => draw());
    document.fonts && document.fonts.ready.then(() => draw());

    let fitted = false;
    const ro = new ResizeObserver(() => { resize(); if (!fitted && CW > 50) { fitted = true; fitView(); } });
    ro.observe(stage);
    setTool('select');
    requestAnimationFrame(() => { resize(); if (CW > 50) { fitted = true; fitView(); } });
    DD.db.put(proj).catch(() => {});

    return () => {
      ro.disconnect();
      document.removeEventListener('keydown', onKey);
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
      <button data-m="mono" class="on">同系色</button><button data-m="analog">類似色</button><button data-m="comp">補色</button><button data-m="triad">トライアド</button><button data-m="tone">トーンイン</button></div></div>
    <div id="prev" style="margin:12px 0"></div>
    <div class="row"><button class="btn primary" id="ok">このパレットを使う</button><button class="btn" data-close>キャンセル</button></div>`, (body, close) => {
    let mode = 'mono', cols = [];
    const C = DD.color;
    const make = () => {
      const [h, s] = C.rgbToHsl(...C.hexToRgb(DD.$('#base', body).value));
      const sat = Math.max(45, s);
      const acc = C.hsl(h, sat, 52);
      if (mode === 'tone') {
        cols = [C.hsl(h, 20, 20), C.hsl(h, 15, 97), C.hsl(h, 38, 63), C.hsl(h + 120, 38, 63), C.hsl(h + 240, 38, 63)];
      } else {
        const second = { mono: h, analog: h + 30, comp: h + 180, triad: h + 120 }[mode];
        cols = [C.hsl(h, 25, 16), C.hsl(h, 20, 97), acc, C.hsl(second, mode === 'mono' ? 35 : 45, mode === 'mono' ? 88 : 85), C.hsl(second, Math.min(70, sat), mode === 'mono' ? 35 : 45)];
      }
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
