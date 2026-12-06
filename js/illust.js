/* デジタルイラスト編：レイヤー分けしたキャラクター絵で、描画モード・クリッピング・マスクなどを体験する */
'use strict';

DD.illust = (() => {
  const P = (d) => new Path2D(d);
  // 300×300 の座標で描いたキャラクターの部品
  const shapes = {
    face: (() => { const p = new Path2D(); p.ellipse(150, 138, 58, 64, 0, 0, Math.PI * 2); return p; })(),
    hairBack: P('M80 140C75 70 120 52 150 52C185 52 228 70 222 140L232 236C206 248 194 222 190 200L110 200C106 222 94 248 68 236Z'),
    neck: P('M135 180L165 180L166 222L134 222Z'),
    body: P('M58 300C64 246 100 222 134 214L166 214C200 222 236 246 242 300Z'),
    collar: P('M134 214L150 246L166 214L176 218L150 262L124 218Z'),
    bangs: P('M86 132C82 70 124 58 150 58C184 58 220 72 216 132L203 108L194 130L180 98L166 124L151 92L138 124L122 100L110 130L99 110Z'),
    eyeL: (() => { const p = new Path2D(); p.ellipse(127, 150, 9.5, 13, 0, 0, Math.PI * 2); return p; })(),
    eyeR: (() => { const p = new Path2D(); p.ellipse(173, 150, 9.5, 13, 0, 0, Math.PI * 2); return p; })(),
    mouth: P('M141 178Q150 186 159 178'),
    // 影（わざと少しはみ出すように描いてある）
    shForehead: P('M88 112C110 146 192 146 214 112L214 100L88 100Z'),
    shNeck: (() => { const p = new Path2D(); p.ellipse(150, 204, 44, 15, 0, 0, Math.PI * 2); return p; })(),
    shBody: P('M36 300C58 252 108 232 140 224L122 300Z'),
    shHair: P('M82 150C80 190 86 220 74 236L92 238C104 214 106 190 100 150Z'),
    shFaceSide: P('M186 108C206 128 208 170 186 196C200 170 200 136 186 108Z'),
    // 光
    hairRing: P('M104 84C124 70 176 70 196 84L192 92C174 80 126 80 108 92Z'),
    rim: P('M204 112C214 136 212 168 200 188C206 166 208 138 204 112Z'),
    sparkL: (() => { const p = new Path2D(); p.arc(131, 144, 3.6, 0, Math.PI * 2); p.moveTo(126, 157); p.arc(124, 157, 1.8, 0, Math.PI * 2); return p; })(),
    sparkR: (() => { const p = new Path2D(); p.arc(177, 144, 3.6, 0, Math.PI * 2); p.moveTo(172, 157); p.arc(170, 157, 1.8, 0, Math.PI * 2); return p; })(),
    blushL: (() => { const p = new Path2D(); p.ellipse(116, 170, 11, 6, 0, 0, Math.PI * 2); return p; })(),
    blushR: (() => { const p = new Path2D(); p.ellipse(184, 170, 11, 6, 0, 0, Math.PI * 2); return p; })(),
  };
  const colors = { skin: '#f6d9c4', hair: '#5b6fb0', cloth: '#f2f0ea', collar: '#d9534f', eye: '#3b3f7a', bgTop: '#cfe3f2', bgBot: '#fdf1df', line: '#3a2b2e' };

  const layerDraw = {
    bg(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, colors.bgTop); g.addColorStop(1, colors.bgBot);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 300, 300);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; [[40, 50, 18], [260, 70, 26], [250, 250, 14], [30, 230, 10]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
    },
    flat(ctx) {
      ctx.fillStyle = colors.hair; ctx.fill(shapes.hairBack);
      ctx.fillStyle = colors.cloth; ctx.fill(shapes.body);
      ctx.fillStyle = colors.collar; ctx.fill(shapes.collar);
      ctx.fillStyle = colors.skin; ctx.fill(shapes.neck); ctx.fill(shapes.face);
      ctx.fillStyle = colors.hair; ctx.fill(shapes.bangs);
      ctx.fillStyle = colors.eye; ctx.fill(shapes.eyeL); ctx.fill(shapes.eyeR);
    },
    shadow(ctx, col) {
      ctx.fillStyle = col;
      ['shForehead', 'shNeck', 'shBody', 'shHair', 'shFaceSide'].forEach(k => ctx.fill(shapes[k]));
    },
    light(ctx, col) {
      ctx.fillStyle = col;
      ['hairRing', 'rim'].forEach(k => ctx.fill(shapes[k]));
      ctx.fillStyle = '#ffffff'; ctx.fill(shapes.sparkL); ctx.fill(shapes.sparkR);
    },
    blush(ctx) { ctx.fillStyle = 'rgba(240,120,130,.55)'; ctx.fill(shapes.blushL); ctx.fill(shapes.blushR); },
    line(ctx, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ['hairBack', 'body', 'collar', 'face', 'bangs', 'eyeL', 'eyeR'].forEach(k => ctx.stroke(shapes[k]));
      ctx.beginPath(); ctx.moveTo(136, 198); ctx.lineTo(134.5, 216); ctx.moveTo(164, 198); ctx.lineTo(165.5, 216); ctx.stroke();
      ctx.lineWidth = 2.2; ctx.stroke(shapes.mouth);
    },
  };

  const mk = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.scale(W / 300, H / 300); return [c, x]; };

  // レイヤーを1枚ずつ作る（W,H は実ピクセル）
  const layers = (W, H, o) => {
    const L = {};
    [L.bg] = mk(W, H); layerDraw.bg(L.bg.getContext('2d'));
    const [f, fx] = mk(W, H); layerDraw.flat(fx); L.flat = f;
    const [s, sx] = mk(W, H); layerDraw.shadow(sx, o.shadowColor || '#9a86c8'); L.shadow = s;
    const [l, lx] = mk(W, H); layerDraw.light(lx, o.lightColor || '#fff3b0'); L.light = l;
    const [b, bx] = mk(W, H); layerDraw.blush(bx); L.blush = b;
    const [ln, lnx] = mk(W, H); layerDraw.line(lnx, o.lineColor || colors.line); L.line = ln;
    return L;
  };
  // クリッピング：layer を base の不透明部分だけに切り抜いた複製
  const clipTo = (layer, base) => {
    const c = document.createElement('canvas'); c.width = layer.width; c.height = layer.height;
    const x = c.getContext('2d'); x.drawImage(layer, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(base, 0, 0);
    return c;
  };
  const overlayLayer = (W, H, paint) => {
    const [c, x] = mk(W, H);
    if (paint === 'grad') { const g = x.createLinearGradient(0, 0, 300, 300); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, '#5a3cc8'); x.fillStyle = g; }
    else if (paint === 'radial') { const g = x.createRadialGradient(230, 60, 10, 230, 60, 260); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#ff7a3c00'); x.fillStyle = g; }
    else x.fillStyle = paint;
    x.fillRect(0, 0, 300, 300);
    return c;
  };

  /* o: { bg, flat, shadow:{mode,color,opacity,clip}, light:{...}, blush, line:{color,trace}, overlay:{mode,paint,opacity,clip}, gradMap:[[pos,hex],...], hsl:{h,s,l} } */
  const compose = (canvas, o = {}) => {
    const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const L = layers(W, H, { shadowColor: o.shadow?.color, lightColor: o.light?.color, lineColor: o.line?.color });
    const put = (img, mode = 'source-over', op = 1) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = op; ctx.drawImage(img, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    if (o.bg !== false) put(L.bg);
    if (o.flat !== false) put(L.flat);
    // 色調補正系（線画より下）
    const charOnly = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    if (o.shadow && o.shadow.on !== false) put(o.shadow.clip === false ? L.shadow : clipTo(L.shadow, L.flat), o.shadow.mode || 'multiply', o.shadow.opacity ?? 1);
    if (o.blush) put(clipTo(L.blush, L.flat), 'multiply', 1);
    if (o.light && o.light.on !== false) put(o.light.clip === false ? L.light : clipTo(L.light, L.flat), o.light.mode || 'screen', o.light.opacity ?? 1);
    if (o.line !== false && o.lineFirst) put(L.line);
    if (o.overlay && o.overlay.on !== false) {
      let ov = overlayLayer(W, H, o.overlay.paint || 'grad');
      if (o.overlay.clip) ov = clipTo(ov, L.flat);
      put(ov, o.overlay.mode || 'overlay', o.overlay.opacity ?? 1);
    }
    if (o.line !== false && !o.lineFirst) {
      if (o.line && o.line.trace) {
        // 色トレス：線を下の色の濃い版にする
        const t = charOnly(), tx = t.getContext('2d');
        tx.drawImage(L.flat, 0, 0); tx.globalCompositeOperation = 'multiply'; tx.fillStyle = '#7a5a6a'; tx.fillRect(0, 0, W, H);
        tx.globalCompositeOperation = 'multiply'; tx.drawImage(L.flat, 0, 0);
        tx.globalCompositeOperation = 'destination-in'; tx.drawImage(L.line, 0, 0);
        tx.globalCompositeOperation = 'destination-in'; tx.drawImage(L.flat, 0, 0);
        put(L.line, 'source-over', 0.35); put(t);
      } else put(L.line);
    }
    void charOnly;
    if (o.gradMap || o.hsl) {
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      let lut = null;
      if (o.gradMap) {
        lut = new Uint8Array(256 * 3);
        const st = o.gradMap.map(([p, c]) => [p, DD.color.hexToRgb(c)]);
        for (let i = 0; i < 256; i++) {
          const t = i / 255; let k = 0; while (k < st.length - 2 && t > st[k + 1][0]) k++;
          const [p0, c0] = st[k], [p1, c1] = st[k + 1]; const u = DD.clamp((t - p0) / ((p1 - p0) || 1), 0, 1);
          for (let j = 0; j < 3; j++) lut[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * u;
        }
      }
      const amt = o.gradMapAmount ?? 1;
      for (let i = 0; i < d.length; i += 4) {
        let r = d[i], g = d[i + 1], b = d[i + 2];
        if (o.hsl) {
          let [h, s, l] = DD.color.rgbToHsl(r, g, b);
          h += o.hsl.h || 0; s = DD.clamp(s * (1 + (o.hsl.s || 0) / 100), 0, 100); l = DD.clamp(l + (o.hsl.l || 0) * 0.5, 0, 100);
          [r, g, b] = DD.color.hslToRgb(h, s, l);
        }
        if (lut) { const Y = Math.round(0.299 * r + 0.587 * g + 0.114 * b); r += (lut[Y * 3] - r) * amt; g += (lut[Y * 3 + 1] - g) * amt; b += (lut[Y * 3 + 2] - b) * amt; }
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
      ctx.putImageData(img, 0, 0);
    }
    ctx.restore();
    return L;
  };

  // 図にキャラクター（1枚）を描いた canvas を返す
  const view = (size, o, label) => {
    const wrap = DD.h(`<figure style="margin:0;text-align:center"></figure>`);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas'); c.width = Math.round(size * dpr); c.height = Math.round(size * dpr);
    c.style.width = '100%'; c.style.maxWidth = size + 'px'; c.style.borderRadius = '8px'; c.style.border = '1px solid var(--line)';
    compose(c, o);
    wrap.appendChild(c);
    if (label) wrap.appendChild(DD.h(`<figcaption class="small" style="margin-top:4px">${label}</figcaption>`));
    wrap.canvas = c; wrap.redraw = (o2) => compose(c, o2);
    return wrap;
  };
  const row = (items, cols) => { const g = DD.h(`<div style="display:grid;grid-template-columns:repeat(${cols || items.length},1fr);gap:8px;margin:10px 0"></div>`); items.forEach(i => g.appendChild(i)); return g; };
  const full = { shadow: { mode: 'multiply' }, light: { mode: 'screen' }, blush: true };

  return { shapes, colors, compose, view, row, full, layers, layerDraw };
})();

DD.blendNames = Object.fromEntries(DD.blendModes);
DD.blendNames.lighter = '加算（発光）';

/* ---------- デジタルイラスト編の図 ---------- */
const IL = DD.illust;
Object.assign(DD.figs, {
  layerStack() {
    const px = 240;
    const L = IL.layers(px, px, {});
    const shadowC = (() => { const t = document.createElement('canvas'); t.width = px; t.height = px; const x = t.getContext('2d'); x.drawImage(L.shadow, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(L.flat, 0, 0); return t; })();
    const res = document.createElement('canvas'); res.width = px * 2; res.height = px * 2; IL.compose(res, IL.full);
    const list = [[L.line, '線画（通常）'], [L.light, '光（スクリーン）'], [shadowC, '影（乗算・クリッピング）'], [L.flat, 'ベタ塗り（通常）'], [L.bg, '背景（通常）']];
    return DD.fig(600, 330, (ctx) => {
      list.slice().reverse().forEach(([img, name], i) => {
        const y = 250 - i * 52;
        ctx.save(); ctx.translate(80, y - 10); ctx.transform(1, 0, -0.55, 0.5, 0, 0);
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 0, 150, 150);
        ctx.drawImage(img, 0, 0, 150, 150);
        ctx.strokeStyle = '#8a9aa8'; ctx.lineWidth = 1.5; ctx.strokeRect(0, 0, 150, 150);
        ctx.restore();
        FT(ctx, name, 300, y + 32, 12, { align: 'left', weight: 700 });
        ctx.strokeStyle = '#ccc'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(240, y + 32); ctx.lineTo(295, y + 32); ctx.stroke(); ctx.setLineDash([]);
      });
      ctx.drawImage(res, 455, 90, 135, 135); ctx.strokeStyle = '#ccc'; ctx.strokeRect(455, 90, 135, 135);
      FT(ctx, '重ねた結果', 522, 245, 12, { weight: 700 });
      FT(ctx, '↑ 上のレイヤーほど手前', 300, 14, 11, { align: 'left', color: '#888' });
    }, '透明なフィルムを重ねるイメージ。上にあるレイヤーが手前に見えます。');
  },
  layerToggle() {
    const box = DD.h(`<div class="card"><div class="row small" id="chk">
      ${[['bg', '背景'], ['flat', 'ベタ塗り'], ['shadow', '影'], ['light', '光'], ['blush', '頬の赤み'], ['line', '線画']].map(([k, n]) => `<label class="row" style="gap:4px"><input type="checkbox" data-k="${k}" checked> ${n}</label>`).join('')}</div></div>`);
    const v = IL.view(300, IL.full);
    box.insertBefore(v, box.firstChild);
    const upd = () => {
      const on = Object.fromEntries(DD.$$('[data-k]', box).map(i => [i.dataset.k, i.checked]));
      v.redraw({ bg: on.bg, flat: on.flat, shadow: on.shadow ? { mode: 'multiply' } : { on: false }, light: on.light ? { mode: 'screen' } : { on: false }, blush: on.blush, line: on.line });
    };
    DD.$$('[data-k]', box).forEach(i => i.onchange = upd);
    box.appendChild(DD.h('<p class="small muted" style="margin:6px 0 0">チェックを外すとそのレイヤーが非表示になります。どのレイヤーが何を担当しているか確かめましょう。</p>'));
    return box;
  },
  clipDemo() {
    return IL.row([
      IL.view(240, { shadow: { mode: 'multiply', clip: false }, light: { on: false } }, '✖ クリッピングなし：影がはみ出す'),
      IL.view(240, { shadow: { mode: 'multiply', clip: true }, light: { on: false } }, '⭕ クリッピングあり：塗りの範囲内だけ'),
    ]);
  },
  maskDemo() {
    const size = 200;
    const a = IL.view(size, IL.full, '① 元の絵');
    const m = DD.h('<figure style="margin:0;text-align:center"></figure>');
    const mc = DD.canvas(size, size); mc.style.width = '100%'; mc.style.maxWidth = size + 'px'; mc.style.borderRadius = '8px'; mc.style.border = '1px solid var(--line)';
    const mx = mc.getContext('2d'); const g = mx.createLinearGradient(0, size * 0.45, 0, size); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); mx.fillStyle = g; mx.fillRect(0, 0, size, size);
    m.appendChild(mc); m.appendChild(DD.h('<figcaption class="small" style="margin-top:4px">② マスク（白＝見える／黒＝隠す）</figcaption>'));
    const r = IL.view(size, IL.full, '③ 結果：下に向かって消える');
    const rc = r.canvas, rx = rc.getContext('2d');
    rx.save(); rx.globalCompositeOperation = 'destination-in';
    const g2 = rx.createLinearGradient(0, rc.height * 0.45, 0, rc.height); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    rx.fillStyle = g2; rx.fillRect(0, 0, rc.width, rc.height); rx.restore();
    rc.style.background = 'repeating-conic-gradient(#0001 0 25%, transparent 0 50%) 50% / 14px 14px';
    return IL.row([a, m, r]);
  },
  blendPlayground() {
    const modes = ['source-over', 'multiply', 'screen', 'overlay', 'soft-light', 'hard-light', 'lighter', 'color-dodge', 'color-burn', 'darken', 'lighten', 'difference', 'hue', 'saturation', 'color', 'luminosity'];
    const box = DD.h(`<div class="card"><div class="editor half" style="align-items:start"><div id="v"></div><div>
      <label class="field">上のレイヤーの描画モード</label><select id="m">${modes.map(m => `<option value="${m}" ${m === 'overlay' ? 'selected' : ''}>${DD.blendNames[m]}</option>`).join('')}</select>
      <label class="field">重ねるもの</label><select id="p"><option value="grad">夕焼けグラデーション</option><option value="radial">右上からの光</option><option value="#3c5ad6">青一色</option><option value="#ff7a3c">オレンジ一色</option><option value="#8a8a8a">灰色</option></select>
      <label class="field">不透明度 <span id="ov">100%</span></label><input type="range" id="o" min="0" max="1" step="0.05" value="1">
      <label class="row small" style="margin-top:8px"><input type="checkbox" id="c"> キャラクターだけにクリッピング</label>
      <p class="small" id="desc" style="margin-top:8px"></p></div></div></div>`);
    const v = IL.view(300, { ...IL.full, overlay: { mode: 'overlay', paint: 'grad' } });
    DD.$('#v', box).appendChild(v);
    const desc = {
      'source-over': 'そのまま上に重なります（下は隠れる）。', multiply: '色を掛け合わせて暗くします。白は透明のように消え、影に最適。',
      screen: '明るくします（乗算の逆）。黒は消えます。光・空気感・もやに。', overlay: '暗い所はより暗く、明るい所はより明るく。全体の色味とコントラストを同時に変えたいときに。',
      'soft-light': 'オーバーレイの弱い版。自然に色味を足したいときに。', 'hard-light': 'オーバーレイの強い版。上のレイヤーの明暗が強く出ます。',
      lighter: '色の値を足し算。まぶしく白飛びするほど明るくなり、発光・きらめきに。', 'color-dodge': '下の色を明るく鮮やかに。光の芯や反射に（強すぎ注意）。',
      'color-burn': '下の色を暗く鮮やかに。濃い影や焦げたような色に。', darken: '上下で暗い方の色を残します。', lighten: '上下で明るい方の色を残します。',
      difference: '色の差を表示。下絵と清書のずれ確認などに使われます。', hue: '下の明るさ・鮮やかさのまま、色相だけ上の色に。', saturation: '鮮やかさだけを上の色に合わせます。',
      color: '下の明るさを保ったまま色だけ置き換え。白黒の絵に色をのせる（グリザイユ画法）ときに。', luminosity: '明るさだけを上の色に合わせます。',
    };
    const upd = () => {
      const m = DD.$('#m', box).value, o = +DD.$('#o', box).value;
      DD.$('#ov', box).textContent = Math.round(o * 100) + '%';
      DD.$('#desc', box).textContent = desc[m];
      v.redraw({ ...IL.full, overlay: { mode: m, paint: DD.$('#p', box).value, opacity: o, clip: DD.$('#c', box).checked } });
    };
    DD.$$('select,input', box).forEach(i => i.oninput = i.onchange = upd); upd();
    return box;
  },
  blendGallery() {
    const ms = ['source-over', 'multiply', 'screen', 'overlay', 'soft-light', 'lighter', 'color-dodge', 'darken', 'difference', 'color', 'hue', 'luminosity'];
    const items = ms.map(m => IL.view(150, { ...IL.full, overlay: { mode: m, paint: 'grad', opacity: 0.8 } }, DD.blendNames[m]));
    const g = IL.row(items, 4);
    g.style.gridTemplateColumns = 'repeat(auto-fill, minmax(110px, 1fr))';
    return g;
  },
  shadowModes() {
    return IL.row([
      IL.view(200, { shadow: { on: false }, light: { on: false } }, '影なし'),
      IL.view(200, { shadow: { mode: 'source-over', color: '#8c8c8c', opacity: 0.5 }, light: { on: false } }, '✖ 灰色を通常で：くすむ'),
      IL.view(200, { shadow: { mode: 'multiply', color: '#9a86c8' }, light: { on: false } }, '⭕ 紫を乗算：透明感'),
    ]);
  },
  lightModes() {
    return IL.row([
      IL.view(200, { shadow: { mode: 'multiply' }, light: { mode: 'screen', color: '#ffd76a' }, overlay: { mode: 'screen', paint: 'radial', opacity: 0.6 } }, 'スクリーン：やわらかい光'),
      IL.view(200, { shadow: { mode: 'multiply' }, light: { mode: 'lighter', color: '#ffb040' }, overlay: { mode: 'lighter', paint: 'radial', opacity: 0.6 } }, '加算（発光）：まぶしい光'),
      IL.view(200, { shadow: { mode: 'multiply' }, light: { mode: 'color-dodge', color: '#ffb040' }, overlay: { mode: 'color-dodge', paint: 'radial', opacity: 0.6 } }, '覆い焼き：鮮やかな光'),
    ]);
  },
  paintSteps() {
    const steps = [
      ['線画', { bg: false, flat: false, shadow: { on: false }, light: { on: false } }, '下描きをもとに清書した線。レイヤーを分けておくと後で色を変えられます。'],
      ['ベタ塗り', { bg: false, shadow: { on: false }, light: { on: false } }, '線画の下に新しいレイヤーを作り、パーツごとに単色で塗ります（はみ出さないことが大事）。'],
      ['影（乗算）', { bg: false, shadow: { mode: 'multiply' }, light: { on: false } }, 'ベタ塗りにクリッピングした乗算レイヤーに、紫〜青系の色で影を塗ります。'],
      ['光（スクリーン）', { bg: false, shadow: { mode: 'multiply' }, light: { mode: 'screen' }, blush: true }, 'スクリーンレイヤーで髪のツヤや輪郭の光（リムライト）を。頬の赤みは乗算で。'],
      ['背景と色調（オーバーレイ）', { ...IL.full, overlay: { mode: 'overlay', paint: 'grad', opacity: 0.45 } }, '背景を入れ、オーバーレイで全体を夕方の色味に。絵全体の空気がそろいます。'],
      ['仕上げ（加算・色トレス）', { ...IL.full, light: { mode: 'lighter', color: '#ffcf70' }, overlay: { mode: 'overlay', paint: 'grad', opacity: 0.45 }, line: { trace: true } }, '光を加算で少し発光させ、線画の色を周りになじませて（色トレス）完成。'],
    ];
    const box = DD.h(`<div class="card"><div class="editor half" style="align-items:start"><div id="v"></div><div>
      <b id="t"></b><p class="small" id="d"></p><input type="range" id="s" min="0" max="${steps.length - 1}" value="0">
      <div class="row between small muted"><span>1. 線画</span><span>6. 仕上げ</span></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" id="prev">‹ 前</button><button class="btn sm primary" id="next">次 ›</button></div></div></div></div>`);
    const v = IL.view(300, steps[0][1]);
    DD.$('#v', box).appendChild(v);
    const go = (i) => { i = DD.clamp(i, 0, steps.length - 1); DD.$('#s', box).value = i; DD.$('#t', box).textContent = `${i + 1}. ${steps[i][0]}`; DD.$('#d', box).textContent = steps[i][2]; v.redraw(steps[i][1]); };
    DD.$('#s', box).oninput = (e) => go(+e.target.value);
    DD.$('#prev', box).onclick = () => go(+DD.$('#s', box).value - 1);
    DD.$('#next', box).onclick = () => go(+DD.$('#s', box).value + 1);
    go(0);
    return box;
  },
  gradMap() {
    const presets = {
      none: null,
      sunset: [[0, '#2a1240'], [0.45, '#c23a5c'], [0.8, '#f6a04c'], [1, '#fff1c8']],
      night: [[0, '#070a1f'], [0.5, '#2c3e8a'], [0.85, '#7fb4e0'], [1, '#eaf6ff']],
      sepia: [[0, '#2b1a10'], [0.6, '#a5774a'], [1, '#f6ead2']],
      mint: [[0, '#10302c'], [0.5, '#3a9a88'], [1, '#e8fff4']],
    };
    const box = DD.h(`<div class="card"><div class="editor half" style="align-items:start"><div id="v"></div><div>
      <label class="field">グラデーションマップ</label><select id="g"><option value="none">なし</option><option value="sunset" selected>夕焼け</option><option value="night">夜</option><option value="sepia">セピア</option><option value="mint">ミント</option></select>
      <label class="field">効き具合 <span id="av">60%</span></label><input type="range" id="a" min="0" max="1" step="0.05" value="0.6">
      <div id="bar" style="height:16px;border-radius:8px;margin-top:10px"></div>
      <p class="small" style="margin-top:8px">絵の<b>明るさ</b>を、選んだグラデーションの色に置き換えます。暗い所は左の色、明るい所は右の色に。不透明度（効き具合）を下げて重ねるのが定番です。</p></div></div></div>`);
    const v = IL.view(300, IL.full);
    DD.$('#v', box).appendChild(v);
    const upd = () => {
      const p = presets[DD.$('#g', box).value], a = +DD.$('#a', box).value;
      DD.$('#av', box).textContent = Math.round(a * 100) + '%';
      DD.$('#bar', box).style.background = p ? `linear-gradient(90deg, ${p.map(([o, c]) => `${c} ${o * 100}%`).join(',')})` : 'var(--line)';
      v.redraw({ ...IL.full, gradMap: p || undefined, gradMapAmount: a });
    };
    DD.$$('select,input', box).forEach(i => i.oninput = i.onchange = upd); upd();
    return box;
  },
  adjustDemo() {
    const box = DD.h(`<div class="card"><div class="editor half" style="align-items:start"><div id="v"></div><div>
      <label class="field">色相 <span id="hv">0°</span></label><input type="range" id="h" min="-180" max="180" value="0">
      <label class="field">彩度 <span id="sv">0</span></label><input type="range" id="s" min="-100" max="100" value="0">
      <label class="field">明度 <span id="lv">0</span></label><input type="range" id="l" min="-60" max="60" value="0">
      <button class="btn sm" id="r" style="margin-top:8px">元に戻す</button>
      <p class="small" style="margin-top:8px">「色相・彩度・明度」補正は、描いた後から全体（または1レイヤー）の色を調整する機能です。彩度を少し下げて落ち着かせる、色相をずらして季節感を変える、などに使います。</p></div></div></div>`);
    const v = IL.view(260, IL.full);
    DD.$('#v', box).appendChild(v);
    let t = null;
    const upd = () => {
      const h = +DD.$('#h', box).value, s = +DD.$('#s', box).value, l = +DD.$('#l', box).value;
      DD.$('#hv', box).textContent = h + '°'; DD.$('#sv', box).textContent = s; DD.$('#lv', box).textContent = l;
      clearTimeout(t); t = setTimeout(() => v.redraw({ ...IL.full, hsl: { h, s, l } }), 30);
    };
    DD.$$('input', box).forEach(i => i.oninput = upd);
    DD.$('#r', box).onclick = () => { DD.$$('input', box).forEach(i => i.value = 0); upd(); };
    return box;
  },
  lineTrace() {
    return IL.row([
      IL.view(220, IL.full, '線画が黒のまま：くっきり・少し硬い'),
      IL.view(220, { ...IL.full, line: { trace: true } }, '色トレス：線がなじんで柔らかい'),
    ]);
  },
  opacityDemo() {
    return IL.row([0.25, 0.5, 1].map(o => IL.view(160, { shadow: { mode: 'multiply', opacity: o }, light: { on: false } }, `影レイヤー 不透明度${o * 100}%`)));
  },
});

/* ---------- デジタルイラスト編の本文 ---------- */
DD.textbook.push(
  { part: 'デジタル', id: 'd1', title: '1. レイヤーの基本', sections: [
    { h: 'レイヤーとは', body: `<p>レイヤーは「透明なフィルム」です。線画・塗り・影・光・背景を別々のフィルムに描いて重ねることで、<b>あとから一部だけ直せる</b>のがデジタルの最大の強みです。</p><p>重ね順は<b>上のレイヤーほど手前</b>。線画は塗りより上、背景は一番下に置くのが基本です。</p>`, fig: 'layerStack' },
    { h: '基本のレイヤー分け', body: `<p>キャラクターを描くときの代表的な分け方です（上から順に）。</p><p>・<b>線画</b>（通常）<br>・<b>光・ハイライト</b>（スクリーン／加算）<br>・<b>影</b>（乗算、ベタ塗りにクリッピング）<br>・<b>ベタ塗り</b>（パーツごとに分けても可：肌・髪・服…）<br>・<b>背景</b></p><div class="point">迷ったら「あとで別々に直したくなるもの」はレイヤーを分ける。ただし増やしすぎると管理が大変なので、名前を付けてフォルダにまとめましょう。</div>`, fig: 'layerToggle' },
    { h: '不透明度', body: `<p>レイヤーの<b>不透明度</b>を下げると、描いた内容が薄くなります。影を強く塗りすぎたときは、消して塗り直すより不透明度を下げて調整する方が早くて自然です。</p>`, fig: 'opacityDemo' },
  ] },
  { part: 'デジタル', id: 'd2', title: '2. クリッピングとマスク', sections: [
    { h: 'クリッピング（クリッピングマスク）', body: `<p>上のレイヤーを、<b>すぐ下のレイヤーの塗られている範囲だけ</b>に表示する機能です。ベタ塗りの上に影レイヤーをクリッピングすれば、はみ出しを気にせず大胆に影を塗れます。</p><p>アプリによって「下のレイヤーでクリッピング」（CLIP STUDIO PAINT）、「クリッピングマスク」（Procreate・アイビスペイント・Photoshop）などと呼ばれます。</p>`, fig: 'clipDemo' },
    { h: '透明部分の保護（アルファロック）', body: `<p>レイヤーそのものの「描いてある部分」だけに描けるようにする機能です。線画の色を部分的に変える（色トレス）ときによく使います。クリッピングとの違いは、<b>別レイヤーにせず同じレイヤーに描き込む</b>点です。</p>` },
    { h: 'レイヤーマスク', body: `<p>消しゴムで消す代わりに、<b>白黒の「見える範囲の地図」</b>で隠す機能です。白い所は見え、黒い所は隠れ、灰色は半透明になります。元の絵は消えていないので、何度でもやり直せます（非破壊編集）。</p>`, fig: 'maskDemo' },
    { h: '使い分け', body: `<div class="point">・影や光をパーツの中だけに塗る → <b>クリッピング</b><br>・線画や1枚の塗りの色を部分的に変える → <b>透明部分の保護</b><br>・絵や効果をなめらかに消す・一部だけ隠す → <b>レイヤーマスク</b></div>` },
  ] },
  { part: 'デジタル', id: 'd3', title: '3. 描画モード（合成モード）', sections: [
    { h: '描画モードとは', body: `<p>上のレイヤーの色を、下の色と<b>どう混ぜるか</b>を決める設定です。「通常」は上の色でそのまま覆い隠しますが、他のモードでは計算して混ぜ合わせます。下の操作パネルで実際に試してみましょう。</p>`, fig: 'blendPlayground' },
    { h: 'よく使うモード一覧', body: `<p>同じグラデーション（オレンジ→紫）を、モードだけ変えて重ねた結果です。</p>`, fig: 'blendGallery' },
    { h: '暗くする系：乗算・焼き込み・比較（暗）', body: `<p><b>乗算</b>は絵の具を重ね塗りするように暗くなるモードで、白は影響しません。影塗りの定番です。影を灰色の「通常」で塗るとくすみますが、<b>紫や青みの色を乗算</b>で重ねると透明感のある影になります（色彩編・第7章の「影の色」）。</p>`, fig: 'shadowModes' },
    { h: '明るくする系：スクリーン・加算・覆い焼き', body: `<p><b>スクリーン</b>は乗算の逆で、やわらかく明るくなります。<b>加算（発光）</b>は色の値を足し算するので、強く白飛びしてまぶしい光に。<b>覆い焼き</b>は下の色を鮮やかにしながら明るくします。</p><div class="point">光の芯や魔法のエフェクトは加算・覆い焼き、空気感やもやはスクリーン、と使い分けると表現が広がります。</div>`, fig: 'lightModes' },
    { h: 'コントラスト系と色系', body: `<p><b>オーバーレイ・ソフトライト</b>は、明るい所はより明るく、暗い所はより暗くしながら色味を加えます。仕上げに全体の雰囲気（夕方・夜・朝）を作るのに便利です。</p><p><b>カラー・色相・彩度・輝度</b>は、明るさや色みの一部だけを入れ替えるモード。白黒で明暗を描いてから<b>カラー</b>モードで色をのせる「グリザイユ画法」は、明度設計の練習にもなります。</p>` },
  ] },
  { part: 'デジタル', id: 'd4', title: '4. 光と影の塗り方レシピ', sections: [
    { h: '6ステップで塗る', body: `<p>ここまでの機能を組み合わせた、キャラクター塗りの基本の流れです。スライダーや「次」ボタンで1段階ずつ見てみましょう。</p>`, fig: 'paintSteps' },
    { h: '影の色の選び方', body: `<p>・肌の影：赤み〜紫寄りの色を乗算（例：#c89ab0〜#9a86c8）<br>・髪や服の影：固有色を少し寒色にずらした色を乗算<br>・影の境目：光源に近い所はくっきり、遠い所はぼかすと立体感が出る</p><div class="point">影レイヤーは1枚の色でまとめて塗ると統一感が出ます。色を変えたくなったら、透明部分を保護して上から塗り替えるか、レイヤーの色相を補正しましょう。</div>` },
    { h: '光とツヤ', body: `<p>髪の「天使の輪」、目のハイライト、輪郭の光（リムライト）はスクリーンや加算で。光の色を<b>白ではなく、光源の色（夕日ならオレンジ）</b>にすると、絵の世界の光の色がそろいます。</p>` },
    { h: '線画の色トレス', body: `<p>線画を黒のままにすると、くっきりしますが少し硬い印象になります。線画の色を周りの塗りの濃い色に変える<b>色トレス</b>をすると、絵がやわらかくなじみます。</p>`, fig: 'lineTrace' },
  ] },
  { part: 'デジタル', id: 'd5', title: '5. 色調補正と仕上げ', sections: [
    { h: '色相・彩度・明度の補正', body: `<p>描き終わった後でも、色をまとめて調整できます。「なんだか派手すぎる」ときは彩度を少し下げるだけで落ち着きます。</p>`, fig: 'adjustDemo' },
    { h: 'グラデーションマップ', body: `<p>絵の明るさに応じて色を割り当て直す補正です。全体を一気に夕焼けや夜の色にできるほか、不透明度を下げて重ねると、バラバラだった色に統一感が出ます。</p>`, fig: 'gradMap' },
    { h: '仕上げのチェックリスト', body: `<div class="point">・<b>白黒にして</b>主役が一番目立っているか（分析タブの「白黒」「3階調」）<br>・<b>左右反転</b>して形のゆがみがないか<br>・<b>縮小して</b>（スマホの一覧サイズで）パッと見て何の絵か分かるか<br>・光の色と影の色が、絵の中の光源と合っているか<br>・不要なレイヤーや、はみ出しが残っていないか</div><p>分析タブに完成した絵を読み込めば、白黒・3階調・左右反転・ぼかし・色の抽出ですぐ確認できます。</p>` },
  ] },
);

/* ---------- ドリル：描画モード当て ---------- */
DD.drills.push({ id: 'blendquiz', icon: '🧪', name: '描画モード当て', desc: '重ねた結果を見て、どの描画モードか答える（8問）', cat: 'a' });
DD.drillImpl.blendquiz = (el, finish) => {
  const N = 8; let n = 0, correct = 0;
  const pool = ['multiply', 'screen', 'overlay', 'lighter', 'darken', 'difference', 'color', 'soft-light', 'luminosity', 'source-over'];
  const paints = [['grad', '夕焼けグラデーション'], ['#3c5ad6', '青一色'], ['#ff7a3c', 'オレンジ一色'], ['radial', '右上からの光']];
  const round = () => {
    const m = DD.pick(pool), [paint, pname] = DD.pick(paints);
    const opts = DD.shuffle([m, ...DD.shuffle(pool.filter(x => x !== m)).slice(0, 3)]);
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">上に「${pname}」を重ねたら右のようになりました。描画モードは？</span></div><div id="imgs"></div><div id="opts"></div><div id="fb"></div>`;
    DD.$('#imgs', el).appendChild(IL.row([IL.view(150, IL.full, '下（元の絵）'), IL.view(150, { ...IL.full, overlay: { mode: m, paint } }, '結果')]));
    opts.forEach(o => {
      const b = DD.h(`<button class="btn quiz-opt">${DD.esc(DD.blendNames[o])}</button>`);
      b.onclick = () => {
        if (el.dataset.lock) return; el.dataset.lock = 1;
        const ok = o === m; if (ok) correct++;
        b.classList.add(ok ? 'right' : 'wrong'); if (!ok) DD.$$('#opts button', el)[opts.indexOf(m)].classList.add('right');
        const hint = { multiply: '全体が暗くなり、白い所に色が付いています（乗算）。', screen: '全体が明るくなり、暗い所が持ち上がっています（スクリーン）。', overlay: '明暗のメリハリが強くなりながら色味が加わっています（オーバーレイ）。', lighter: '強く白飛びするほど明るくなっています（加算）。', darken: '上下で暗い方の色が残っています（比較・暗）。', difference: '色が反転したような不思議な色になっています（差の絶対値）。', color: '明るさはそのままで色だけが置き換わっています（カラー）。', 'soft-light': 'ほんのり色味とコントラストが加わっています（ソフトライト）。', luminosity: '色みはそのままで明るさだけが変わっています（輝度）。', 'source-over': '上の色で完全に覆われています（通常）。' }[m];
        DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:8px"><b>${ok ? '⭕ 正解' : '✖ 残念'}：${DD.esc(DD.blendNames[m])}</b><p class="small">${hint}</p><button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
        DD.$('#nx', el).onclick = () => { delete el.dataset.lock; n++; if (n < N) round(); else finish(correct / N * 100, '<p class="small">教科書「デジタルイラスト 3. 描画モード」の操作パネルで、自分でも試してみましょう。</p>'); };
      };
      DD.$('#opts', el).appendChild(b);
    });
  };
  round();
};
