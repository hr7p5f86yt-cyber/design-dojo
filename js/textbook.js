/* 教科書：色彩と構図をじっくり読む章立ての読み物（図解つき） */
'use strict';

/* ---------- 図の部品 ---------- */
DD.fig = (w, h, draw, caption) => {
  const box = DD.h(`<figure class="tb-fig" style="margin:10px 0"><div class="canvas-wrap" style="background:#fff;padding:0;position:relative"></div>${caption ? `<figcaption class="small muted" style="margin-top:4px">${caption}</figcaption>` : ''}</figure>`);
  const c = DD.canvas(w, h); c.style.width = '100%'; c.style.height = 'auto'; c.style.maxWidth = w + 'px';
  c.style.touchAction = 'pan-y'; // 図の上をなぞってもページをスクロールできるように
  const wrap = DD.$('.canvas-wrap', box);
  wrap.appendChild(c);
  // 狭い画面（iPhone）では図が縮んで文字が小さくなるので、拡大ボタンを付ける
  const zb = DD.h('<button class="fig-zoom" type="button" aria-label="図を拡大">🔍 拡大</button>');
  zb.onclick = () => DD.zoomFig(c, w, caption);
  wrap.appendChild(zb);
  const ctx = c.getContext('2d');
  const run = () => { ctx.save(); ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); draw(ctx, w, h); ctx.restore(); };
  run(); DD.samples.ensureFonts().then(run);
  box.redraw = run; box.canvas = c;
  return box;
};

/* 図の拡大表示：図をいったん全画面に移し、閉じたら元の場所へ戻す。＋−ボタンと2本指で拡大縮小 */
DD.zoomFig = (c, w, caption) => {
  const home = c.parentNode, next = c.nextSibling;
  const saved = { width: c.style.width, maxWidth: c.style.maxWidth, touchAction: c.style.touchAction };
  const ov = DD.h(`<div class="figzoom" role="dialog" aria-label="図の拡大表示">
    <div class="figzoom-bar"><button type="button" data-z="-" aria-label="縮小">−</button><span class="figzoom-pct"></span><button type="button" data-z="+" aria-label="拡大">＋</button><span style="flex:1"></span><button type="button" class="figzoom-close">閉じる</button></div>
    <div class="figzoom-area"></div>
    ${caption ? `<div class="figzoom-cap">${caption}</div>` : ''}
  </div>`);
  const area = DD.$('.figzoom-area', ov), pct = DD.$('.figzoom-pct', ov);
  document.body.appendChild(ov);
  const bodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
  area.appendChild(c);
  c.style.maxWidth = 'none'; c.style.touchAction = 'pan-x pan-y';
  const fit = () => Math.max(0.2, (area.clientWidth - 16) / w);
  const MAX = 3;
  let scale = 1;
  const apply = (s, keepCenter = true) => {
    const cx = area.scrollLeft + area.clientWidth / 2, cy = area.scrollTop + area.clientHeight / 2, old = scale;
    scale = Math.min(MAX, Math.max(Math.min(fit(), 1), s));
    c.style.width = Math.round(w * scale) + 'px';
    pct.textContent = Math.round(scale * 100) + '%';
    if (keepCenter) { const k = scale / old; area.scrollLeft = cx * k - area.clientWidth / 2; area.scrollTop = cy * k - area.clientHeight / 2; }
  };
  // 最初は図の本来の大きさ（文字が設計どおりの大きさで読める）。画面が広ければ画面幅いっぱい
  apply(Math.max(1, fit()), false);
  DD.$$('[data-z]', ov).forEach(b => b.onclick = () => apply(b.dataset.z === '+' ? scale * 1.25 : scale / 1.25));
  // 2本指のピンチ（ページ全体の拡大は無効にしてあるので、ここで自前で行う）
  let pinch = null;
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  area.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { pinch = { d: dist(e.touches), s: scale }; e.preventDefault(); } }, { passive: false });
  area.addEventListener('touchmove', (e) => { if (pinch && e.touches.length === 2) { e.preventDefault(); apply(pinch.s * dist(e.touches) / pinch.d); } }, { passive: false });
  area.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });
  DD.$('.figzoom-close', ov).onclick = () => {
    Object.assign(c.style, saved);
    home.insertBefore(c, next);
    document.body.style.overflow = bodyOverflow;
    ov.parentNode.removeChild(ov);
  };
};
const FT = (ctx, s, x, y, size = 13, opt = {}) => {
  ctx.font = `${opt.weight || 400} ${size}px "Noto Sans JP"`; ctx.fillStyle = opt.color || '#333';
  ctx.textAlign = opt.align || 'center'; ctx.textBaseline = opt.base || 'middle'; ctx.fillText(s, x, y);
};
const FR = (ctx, x, y, w, h, c, r = 0) => { ctx.fillStyle = c; DD.rr(ctx, x, y, w, h, r); ctx.fill(); };
const FC = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
const HSL = (h, s, l) => DD.color.hsl(h, s, l);

DD.tones = [
  { id: 'v', ja: 'ビビッド（さえた）', s: 92, l: 50, p: [3.1, 1.5], feel: '派手・元気・目立つ' },
  { id: 'b', ja: 'ブライト（明るい）', s: 78, l: 63, p: [2.3, 0.6], feel: '明るい・楽しい・健康的' },
  { id: 's', ja: 'ストロング（強い）', s: 68, l: 46, p: [2.3, 1.5], feel: '力強い・情熱的' },
  { id: 'dp', ja: 'ディープ（濃い）', s: 72, l: 32, p: [2.3, 2.4], feel: '深い・伝統的・充実' },
  { id: 'lt', ja: 'ライト（浅い）', s: 62, l: 75, p: [1.5, 0.3], feel: 'さわやか・子どもらしい' },
  { id: 'sf', ja: 'ソフト（柔らかい）', s: 38, l: 63, p: [1.5, 1.1], feel: '穏やか・優しい' },
  { id: 'd', ja: 'ダル（くすんだ）', s: 30, l: 45, p: [1.5, 1.9], feel: '落ち着いた・渋い・大人っぽい' },
  { id: 'dk', ja: 'ダーク（暗い）', s: 42, l: 24, p: [1.5, 2.7], feel: '重厚・男性的・格調' },
  { id: 'p', ja: 'ペール（うすい）', s: 58, l: 87, p: [0.7, 0], feel: '淡い・軽い・可憐' },
  { id: 'ltg', ja: 'ライトグレイッシュ', s: 14, l: 76, p: [0.7, 0.9], feel: '上品・洗練・静か' },
  { id: 'g', ja: 'グレイッシュ（灰みの）', s: 12, l: 50, p: [0.7, 1.8], feel: 'シック・都会的・地味' },
  { id: 'dkg', ja: 'ダークグレイッシュ', s: 14, l: 22, p: [0.7, 2.7], feel: '陰気・重い・男性的' },
];

DD.figs = {
  rgbcmy() {
    return DD.fig(600, 250, (ctx) => {
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 300, 250);
      ctx.globalCompositeOperation = 'lighter';
      FC(ctx, 125, 105, 62, '#ff0000'); FC(ctx, 175, 105, 62, '#00ff00'); FC(ctx, 150, 148, 62, '#0000ff');
      ctx.globalCompositeOperation = 'source-over';
      FT(ctx, '光の三原色 RGB（加法混色）', 150, 232, 13, { color: '#fff' });
      ctx.globalCompositeOperation = 'multiply';
      FC(ctx, 425, 105, 62, '#00ffff'); FC(ctx, 475, 105, 62, '#ff00ff'); FC(ctx, 450, 148, 62, '#ffff00');
      ctx.globalCompositeOperation = 'source-over';
      FT(ctx, '色料の三原色 CMY（減法混色）', 450, 232, 13);
    }, '画面（RGB）は光を足すほど明るく白に、印刷（CMYK）はインクを重ねるほど暗くなります。');
  },
  wheel() {
    return DD.fig(600, 300, (ctx) => {
      const cx = 160, cy = 150, R = 120, r = 62;
      const names = ['赤', '赤橙', '橙', '黄', '黄緑', '緑', '青緑', '水色', '青', '青紫', '紫', '赤紫'];
      for (let i = 0; i < 12; i++) {
        const a0 = (i * 30 - 105) * Math.PI / 180, a1 = ((i + 1) * 30 - 105) * Math.PI / 180;
        ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.arc(cx, cy, r, a1, a0, true); ctx.closePath();
        ctx.fillStyle = HSL(i * 30, 85, 52); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        const am = (a0 + a1) / 2; FT(ctx, names[i], cx + Math.cos(am) * (R + 16), cy + Math.sin(am) * (R + 16), 10);
      }
      // 関係の線
      const pt = (deg, rr) => { const a = (deg - 90) * Math.PI / 180; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
      const [x1, y1] = pt(0, r - 4), [x2, y2] = pt(180, r - 4); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([5, 4]); ctx.beginPath(); [0, 120, 240, 0].forEach((d, i) => { const [x, y] = pt(d, r - 4); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
      const rows = [['同一色相', '0°', '同じ色相で明るさ・鮮やかさだけ変える'], ['類似色相', '30〜60°', 'となりどうし。まとまりやすい'], ['中差色相', '約90°', 'ほどよい変化'], ['対照色相', '120〜150°', 'はっきりした変化・にぎやか'], ['補色', '180°', '最も強い対比（実線）'], ['トライアド', '120°×3', 'バランスの良い3色（点線）']];
      rows.forEach((r2, i) => { FT(ctx, r2[0], 330, 40 + i * 42, 13, { align: 'left', weight: 700 }); FT(ctx, r2[1], 420, 40 + i * 42, 12, { align: 'left', color: '#e2574c', weight: 700 }); FT(ctx, r2[2], 330, 58 + i * 42, 11, { align: 'left', color: '#666' }); });
    }, '12色相環と、色相どうしの距離による関係。');
  },
  warmcool() {
    return DD.fig(600, 170, (ctx) => {
      for (let i = 0; i < 24; i++) FR(ctx, 20 + i * 23.3, 30, 23, 60, HSL(i * 15, 80, 55));
      ctx.fillStyle = 'rgba(226,87,76,.15)'; ctx.fillRect(20, 96, 23.3 * 5, 20); ctx.fillRect(20 + 23.3 * 22, 96, 23.3 * 2, 20);
      ctx.fillStyle = 'rgba(47,111,222,.15)'; ctx.fillRect(20 + 23.3 * 11, 96, 23.3 * 8, 20);
      FT(ctx, '暖色（赤〜黄）', 78, 106, 12, { color: '#b3372d', weight: 700 });
      FT(ctx, '寒色（青緑〜青紫）', 20 + 23.3 * 15, 106, 12, { color: '#24529f', weight: 700 });
      FT(ctx, '中性色（緑・紫）', 20 + 23.3 * 8, 106, 12, { color: '#666' });
      FT(ctx, '暖色は近く・大きく・軽やかに、寒色は遠く・小さく・落ち着いて見えやすい', 300, 145, 12);
    });
  },
  tones() {
    const wrap = DD.h('<div></div>');
    let hue = 0;
    const f = DD.fig(600, 360, (ctx) => {
      // 無彩色の列
      for (let i = 0; i < 7; i++) FR(ctx, 30, 20 + i * 46, 36, 40, DD.color.gray(95 - i * 15), 4);
      FT(ctx, '無彩色', 48, 350, 10, { color: '#888' });
      DD.tones.forEach(t => {
        const x = 100 + t.p[0] * 145, y = 22 + t.p[1] * 100;
        FR(ctx, x - 44, y, 88, 62, HSL(hue, t.s, t.l), 8);
        FT(ctx, t.id, x, y + 22, 15, { weight: 900, color: DD.color.readableOn(HSL(hue, t.s, t.l)) });
        FT(ctx, t.ja.replace(/（.+）/, ''), x, y + 44, 10, { color: DD.color.readableOn(HSL(hue, t.s, t.l)) });
      });
      ctx.strokeStyle = '#aaa'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(85, 345); ctx.lineTo(590, 345); ctx.stroke();
      FT(ctx, '→ 彩度が高い', 520, 335, 10, { color: '#888' });
    }, 'PCCSのトーン図（色相は下のスライダーで変えられます）。縦は明るさ、横は鮮やかさ。');
    const sl = DD.h('<input type="range" min="0" max="359" value="0">');
    sl.oninput = () => { hue = +sl.value; f.redraw(); };
    wrap.appendChild(f); wrap.appendChild(sl);
    return wrap;
  },
  contrasts() {
    return DD.fig(600, 380, (ctx) => {
      const pair = (y, title, bg1, bg2, c1, c2, note) => {
        FT(ctx, title, 20, y + 10, 13, { align: 'left', weight: 700 });
        FR(ctx, 20, y + 24, 130, 70, bg1); FR(ctx, 160, y + 24, 130, 70, bg2);
        FR(ctx, 65, y + 44, 40, 30, c1); FR(ctx, 205, y + 44, 40, 30, c2);
        FT(ctx, note, 310, y + 60, 11, { align: 'left', color: '#555' });
      };
      pair(0, '明度対比', '#111', '#eee', '#888', '#888', '同じ灰色でも、暗い背景では明るく、明るい背景では暗く見える');
      pair(125, '彩度対比', '#8a8f9a', HSL(10, 95, 50), HSL(10, 55, 55), HSL(10, 55, 55), 'くすんだ背景では鮮やかに、鮮やかな背景ではくすんで見える');
      pair(250, '色相対比', HSL(0, 85, 52), HSL(60, 90, 52), HSL(30, 90, 55), HSL(30, 90, 55), '同じ橙でも、赤の上では黄みに、黄の上では赤みに見える');
    }, 'それぞれ左右の小さな四角は「まったく同じ色」です。');
  },
  areaEffect() {
    return DD.fig(600, 170, (ctx) => {
      const c = HSL(200, 55, 60);
      FR(ctx, 30, 30, 30, 30, c); FR(ctx, 90, 20, 200, 120, c);
      FT(ctx, '面積効果：同じ色でも、面積が大きいほど明るく鮮やかに見える', 300, 155, 12);
      FC(ctx, 400, 80, 40, '#fff'); ctx.fillStyle = '#111'; ctx.fillRect(340, 20, 240, 120); FC(ctx, 400, 80, 40, '#fff');
      ctx.fillStyle = '#fff'; ctx.fillRect(460, 20, 120, 120); FC(ctx, 520, 80, 40, '#111');
      FT(ctx, '膨張色（左）と収縮色（右）', 460, 10, 11);
    });
  },
  separation() {
    return DD.fig(600, 170, (ctx) => {
      const a = HSL(0, 80, 52), b = HSL(140, 60, 45);
      FR(ctx, 20, 30, 120, 90, a); FR(ctx, 140, 30, 120, 90, b);
      FT(ctx, '補色が直接接するとチカチカする', 140, 140, 11);
      FR(ctx, 320, 30, 120, 90, a); FR(ctx, 452, 30, 120, 90, b); FR(ctx, 440, 30, 12, 90, '#fff');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0;
      FT(ctx, '間に白（セパレーション）を入れると落ち着く', 446, 140, 11);
    }, 'セパレーション：色と色の境目に無彩色などを挟んで調和させる技法。');
  },
  schemes() {
    return DD.fig(600, 420, (ctx) => {
      const rows = [
        ['ドミナントカラー', '全体を1つの色相で支配してまとめる', [HSL(20, 70, 30), HSL(25, 75, 50), HSL(35, 80, 65), HSL(30, 60, 85), HSL(15, 50, 40)]],
        ['トーンオントーン', '同じ色相で明度の差を大きく', [HSL(210, 60, 20), HSL(210, 60, 40), HSL(210, 60, 60), HSL(210, 60, 80), HSL(210, 60, 93)]],
        ['トーンイントーン', '同じトーンで色相を変える', [HSL(0, 38, 63), HSL(60, 38, 63), HSL(120, 38, 63), HSL(200, 38, 63), HSL(280, 38, 63)]],
        ['カマイユ', 'ほぼ同じ色でごく微妙な差', [HSL(30, 25, 70), HSL(34, 25, 73), HSL(28, 22, 67), HSL(32, 28, 76), HSL(30, 20, 64)]],
        ['トリコロール', '強い3色をはっきり対比', ['#1f3b8c', '#ffffff', '#d62a2a', '#1f3b8c', '#ffffff']],
        ['グラデーション', '色相や明度を段階的に変化', [HSL(260, 60, 35), HSL(300, 60, 45), HSL(340, 65, 55), HSL(15, 75, 60), HSL(40, 85, 65)]],
        ['アクセントカラー', '全体と対照的な色を少しだけ', [HSL(210, 15, 85), HSL(210, 15, 70), HSL(210, 15, 55), HSL(210, 15, 35), HSL(20, 90, 55)]],
      ];
      rows.forEach((r, i) => {
        const y = 12 + i * 58;
        FT(ctx, r[0], 20, y + 14, 13, { align: 'left', weight: 700 });
        FT(ctx, r[1], 20, y + 34, 11, { align: 'left', color: '#666' });
        const ws = i === 6 ? [80, 80, 80, 80, 20] : [68, 68, 68, 68, 68];
        let x = 250; r[2].forEach((c, k) => { FR(ctx, x, y, ws[k], 44, c); x += ws[k]; });
        ctx.strokeStyle = '#ddd'; ctx.strokeRect(250, y, x - 250, 44);
      });
    }, '代表的な配色技法。');
  },
  lightShadow() {
    const wrap = DD.h('<div></div>');
    let warm = 40;
    const f = DD.fig(600, 260, (ctx) => {
      const ball = (cx, title, shadowCol, lightCol) => {
        const base = HSL(350, 55, 60);
        const g = ctx.createRadialGradient(cx - 30, 100, 10, cx, 125, 80);
        g.addColorStop(0, lightCol); g.addColorStop(0.45, base); g.addColorStop(1, shadowCol);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(cx + 18, 205, 70, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, 125, 70, 0, Math.PI * 2); ctx.fill();
        FT(ctx, title, cx, 240, 12);
      };
      ball(150, '影を「黒・灰色」で暗くした', HSL(350, 10, 25), HSL(350, 30, 85));
      const lh = 50 - warm * 0.4; // 光の色相
      ball(450, '光は暖色・影は寒色寄りにした', HSL(350 - warm * 1.6, 45, 30), HSL(lh, 90, 88));
    }, 'スライダーで光の色温度の差を変えられます。影に補色寄り・寒色寄りの色を混ぜると、くすまず空気感が出ます。');
    const sl = DD.h('<input type="range" min="0" max="60" value="40">');
    sl.oninput = () => { warm = +sl.value; f.redraw(); };
    wrap.appendChild(f); wrap.appendChild(sl);
    return wrap;
  },
  aerial() {
    return DD.fig(600, 220, (ctx) => {
      const sky = HSL(205, 60, 85);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, 600, 220);
      const layer = (y, amp, col, seed) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 220);
        for (let x = 0; x <= 600; x += 10) ctx.lineTo(x, y + Math.sin(x / 60 + seed) * amp + Math.sin(x / 23 + seed * 2) * amp / 3);
        ctx.lineTo(600, 220); ctx.fill();
      };
      layer(90, 22, HSL(215, 25, 72), 1);
      layer(120, 20, HSL(200, 30, 55), 2);
      layer(150, 16, HSL(160, 35, 38), 3);
      layer(185, 12, HSL(120, 45, 22), 4);
      FT(ctx, '遠い：青み・明るい・コントラスト小', 140, 40, 12, { color: '#334' });
      FT(ctx, '近い：色が濃い・暗い・コントラスト大', 450, 205, 12, { color: '#fff' });
    }, '空気遠近法：遠くのものほど空の色に近づき、彩度とコントラストが下がります。');
  },
  formats() {
    return DD.fig(600, 190, (ctx) => {
      const fmts = [['正方形 1:1', 96, 96, '安定・静か（SNS）'], ['白銀比 1:1.414', 84, 119, '紙（A判・B判）'], ['黄金比 1:1.618', 76, 123, '整った長方形'], ['16:9', 136, 77, '広がり・映像'], ['縦長 9:16', 70, 124, '高さ・スマホ']];
      let x = 14;
      fmts.forEach(f => {
        FR(ctx, x, 150 - f[2], f[1], f[2], HSL(200, 40, 88)); ctx.strokeStyle = '#5a7da8'; ctx.strokeRect(x, 150 - f[2], f[1], f[2]);
        FT(ctx, f[0], x + f[1] / 2, 165, 11, { weight: 700 }); FT(ctx, f[3], x + f[1] / 2, 181, 10, { color: '#666' });
        x += f[1] + 22;
      });
    });
  },
  compTypes() {
    return DD.fig(600, 470, (ctx) => {
      const list = Object.keys(DD.compDraw);
      list.forEach((k, i) => {
        const col = i % 4, row = Math.floor(i / 4), x = 10 + col * 148, y = 8 + row * 155;
        ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.rect(0, 0, 138, 110); ctx.clip();
        DD.compDraw[k].draw(ctx, 138, 110, 0); ctx.restore();
        ctx.strokeStyle = '#ccc'; ctx.strokeRect(x, y, 138, 110);
        FT(ctx, DD.compDraw[k].name, x + 69, y + 126, 12, { weight: 700 });
      });
    }, '代表的な構図の型。赤い線は骨組み（ガイド）です。');
  },
  leading() {
    return DD.fig(600, 240, (ctx) => {
      // 左：視線の向き
      ctx.fillStyle = HSL(40, 40, 94); ctx.fillRect(0, 0, 290, 200); ctx.fillRect(310, 0, 290, 200);
      const face = (x, y, dir) => { FC(ctx, x, y, 26, HSL(25, 50, 70)); FC(ctx, x + dir * 12, y - 4, 4, '#222'); ctx.fillStyle = HSL(25, 50, 70); ctx.beginPath(); ctx.moveTo(x + dir * 24, y); ctx.lineTo(x + dir * 34, y + 6); ctx.lineTo(x + dir * 22, y + 10); ctx.fill(); };
      face(230, 100, 1); ctx.strokeStyle = '#e2574c'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(262, 100); ctx.lineTo(288, 100); ctx.stroke(); ctx.setLineDash([]);
      FT(ctx, '✖ 向いている方向が詰まっている', 145, 220, 12, { color: '#d64545' });
      face(370, 100, 1); ctx.strokeStyle = '#2e9d5b'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(402, 100); ctx.lineTo(590, 100); ctx.stroke(); ctx.setLineDash([]);
      FT(ctx, '⭕ 向いている方向に空間がある', 455, 220, 12, { color: '#2e9d5b' });
    }, '人物や乗り物の「向き」も視線を動かします。進む方向・見ている方向に空間をとると、自然で開放的になります。');
  },
  leadingLines() {
    return DD.fig(600, 240, (ctx) => {
      ctx.fillStyle = HSL(200, 50, 85); ctx.fillRect(0, 0, 600, 240);
      ctx.fillStyle = HSL(100, 30, 55); ctx.fillRect(0, 120, 600, 120);
      ctx.fillStyle = HSL(30, 25, 75); ctx.beginPath(); ctx.moveTo(150, 240); ctx.lineTo(450, 240); ctx.lineTo(408, 120); ctx.lineTo(396, 120); ctx.fill();
      // 並木
      for (let i = 0; i < 6; i++) { const t = i / 6, x1 = 120 + t * 260, x2 = 480 - t * 60, s = 1 - t * 0.8; FC(ctx, x1, 120 - 40 * s, 26 * s, HSL(120, 35, 32)); FC(ctx, x2, 120 - 40 * s, 26 * s, HSL(120, 35, 32)); }
      FC(ctx, 402, 110, 8, '#e2574c');
      ctx.strokeStyle = 'rgba(226,87,76,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      [[150, 240], [450, 240], [0, 70], [600, 70]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(402, 112); ctx.stroke(); });
      ctx.setLineDash([]);
    }, 'リーディングライン：道・線路・並木などの線が、遠くの主役（赤い点）へ視線を運びます。');
  },
  weight() {
    return DD.fig(600, 230, (ctx) => {
      const row = (y, label, aDraw, bDraw) => {
        FT(ctx, label, 300, y - 6, 12, { weight: 700 });
        ctx.save(); ctx.translate(120, y + 40); aDraw(); ctx.restore();
        FT(ctx, '＞', 300, y + 40, 18, { color: '#e2574c', weight: 900 });
        ctx.save(); ctx.translate(480, y + 40); bDraw(); ctx.restore();
      };
      row(10, '大きい ＞ 小さい', () => FC(ctx, 0, 0, 34, '#888'), () => FC(ctx, 0, 0, 16, '#888'));
      row(110, '暗い・鮮やか ＞ 明るい・くすんだ', () => FC(ctx, 0, 0, 24, HSL(0, 85, 40)), () => FC(ctx, 0, 0, 24, HSL(0, 15, 85)));
    }, '視覚的な重さ：大きい・暗い・鮮やか・複雑・孤立している要素ほど重く感じ、目を引きます。');
  },
  balance() {
    return DD.fig(600, 200, (ctx) => {
      const seesaw = (ox, l, r, lx, rx, label) => {
        ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(ox, 150); ctx.lineTo(ox - 14, 175); ctx.lineTo(ox + 14, 175); ctx.fill();
        ctx.fillStyle = '#555'; ctx.fillRect(ox - 120, 146, 240, 4);
        FC(ctx, ox - lx, 146 - l, l, '#333'); FC(ctx, ox + rx, 146 - r, r, '#333');
        FT(ctx, label, ox, 192, 12);
      };
      seesaw(150, 30, 30, 70, 70, '対称バランス：同じ重さを同じ距離に（安定・格式）');
      seesaw(450, 34, 16, 40, 105, '非対称バランス：重い物は中心近く、軽い物は遠くに（動き）');
    });
  },
  depth() {
    return DD.fig(600, 200, (ctx) => {
      ctx.fillStyle = HSL(40, 40, 95); ctx.fillRect(0, 0, 600, 200);
      FT(ctx, '重なり', 80, 180, 12, { weight: 700 }); FR(ctx, 40, 50, 70, 70, HSL(200, 50, 70), 6); FR(ctx, 70, 75, 70, 70, HSL(10, 70, 60), 6);
      FT(ctx, '大小', 230, 180, 12, { weight: 700 }); FC(ctx, 200, 110, 36, HSL(150, 40, 45)); FC(ctx, 270, 70, 14, HSL(150, 30, 65));
      FT(ctx, '上下の位置', 380, 180, 12, { weight: 700 }); FC(ctx, 380, 140, 18, '#555'); FC(ctx, 380, 60, 18, '#999');
      FT(ctx, '濃淡・ぼかし', 520, 180, 12, { weight: 700 }); FC(ctx, 500, 110, 26, HSL(260, 50, 35)); FC(ctx, 550, 70, 18, HSL(260, 20, 80));
    }, '平面に奥行きを出す4つの手がかり。組み合わせるほど強く効きます。');
  },
  layoutTypes() {
    return DD.fig(600, 190, (ctx) => {
      const L = [
        ['全面＋文字', (x) => { FR(ctx, x, 20, 100, 130, HSL(200, 40, 60)); FR(ctx, x + 10, 110, 60, 10, '#fff'); FR(ctx, x + 10, 126, 40, 6, '#fff'); }],
        ['上下分割', (x) => { FR(ctx, x, 20, 100, 80, HSL(30, 50, 65)); FR(ctx, x + 10, 110, 70, 10, '#333'); FR(ctx, x + 10, 126, 50, 5, '#999'); FR(ctx, x + 10, 136, 60, 5, '#999'); }],
        ['左右分割', (x) => { FR(ctx, x, 20, 50, 130, HSL(150, 35, 55)); FR(ctx, x + 58, 40, 36, 10, '#333'); FR(ctx, x + 58, 60, 34, 5, '#999'); FR(ctx, x + 58, 70, 30, 5, '#999'); }],
        ['余白型', (x) => { FR(ctx, x + 30, 45, 40, 40, HSL(350, 45, 65)); FR(ctx, x + 30, 100, 40, 6, '#333'); }],
        ['グリッド型', (x) => { for (let i = 0; i < 4; i++) FR(ctx, x + 6 + (i % 2) * 46, 26 + Math.floor(i / 2) * 60, 42, 54, HSL(i * 70, 35, 70)); }],
      ];
      L.forEach((l, i) => { const x = 14 + i * 118; FR(ctx, x - 4, 16, 108, 138, '#fafafa'); ctx.strokeStyle = '#ccc'; ctx.strokeRect(x - 4, 16, 108, 138); l[1](x); FT(ctx, l[0], x + 50, 172, 12, { weight: 700 }); });
    }, 'レイアウトの基本型。まず型を選んでから細部を詰めると迷いません。');
  },
};

/* ---------- 構図の型（図・ドリル共用） ---------- */
DD.compDraw = (() => {
  const guide = (ctx) => { ctx.strokeStyle = 'rgba(226,60,60,.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); };
  const end = (ctx) => ctx.setLineDash([]);
  const sky = (ctx, w, h, hue) => { ctx.fillStyle = HSL(hue, 45, 88); ctx.fillRect(0, 0, w, h); };
  const subj = (ctx, x, y, r, hue) => FC(ctx, x, y, r, HSL(hue, 70, 50));
  return {
    hinomaru: { name: '日の丸構図', desc: '主役を中央に置く。力強く分かりやすいが、単調になりやすい', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); subj(ctx, w / 2, h / 2, Math.min(w, h) * 0.24, hue + 180); if (g) { guide(ctx); ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); end(ctx); } } },
    nibun: { name: '二分割構図', desc: '画面を水平線などで半分に分ける。対比や鏡のような静けさ', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); ctx.fillStyle = HSL(hue + 20, 40, 45); ctx.fillRect(0, h / 2, w, h / 2); FC(ctx, w * 0.5, h * 0.3, h * 0.1, HSL(hue + 180, 80, 60)); if (g) { guide(ctx); ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke(); end(ctx); } } },
    sanbun: { name: '三分割構図', desc: '縦横3等分の線や交点に主役・地平線を置く。安定と変化のバランスが良い万能型', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); ctx.fillStyle = HSL(hue + 90, 35, 50); ctx.fillRect(0, h * 2 / 3, w, h / 3); subj(ctx, w * 2 / 3, h / 3, Math.min(w, h) * 0.12, hue + 180); if (g) { guide(ctx); ctx.beginPath(); [1, 2].forEach(k => { ctx.moveTo(w * k / 3, 0); ctx.lineTo(w * k / 3, h); ctx.moveTo(0, h * k / 3); ctx.lineTo(w, h * k / 3); }); ctx.stroke(); end(ctx); } } },
    taikaku: { name: '対角線構図', desc: '主な線を対角線に沿わせる。動き・奥行き・スピード感が出る', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); ctx.fillStyle = HSL(hue + 40, 40, 45); ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w, h * 0.15); ctx.lineTo(w, h); ctx.fill(); FC(ctx, w * 0.3, h * 0.72, Math.min(w, h) * 0.08, HSL(hue + 180, 80, 55)); if (g) { guide(ctx); ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w, 0); ctx.stroke(); end(ctx); } } },
    sankaku: { name: '三角構図', desc: '底辺の広い三角形。安定感・どっしり感（山・人物の全身・集合）', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); ctx.fillStyle = HSL(hue + 120, 30, 40); ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.92); ctx.lineTo(w * 0.5, h * 0.12); ctx.lineTo(w * 0.88, h * 0.92); ctx.fill(); if (g) { guide(ctx); ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.95); ctx.lineTo(w * 0.5, h * 0.08); ctx.lineTo(w * 0.9, h * 0.95); ctx.closePath(); ctx.stroke(); end(ctx); } } },
    gyakusankaku: { name: '逆三角構図', desc: '上が広く下がとがる。不安定さ・緊張感・躍動感', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); ctx.fillStyle = HSL(hue + 150, 45, 42); ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.12); ctx.lineTo(w * 0.9, h * 0.12); ctx.lineTo(w * 0.5, h * 0.9); ctx.fill(); if (g) { guide(ctx); ctx.beginPath(); ctx.moveTo(w * 0.08, h * 0.08); ctx.lineTo(w * 0.92, h * 0.08); ctx.lineTo(w * 0.5, h * 0.95); ctx.closePath(); ctx.stroke(); end(ctx); } } },
    sji: { name: 'S字構図', desc: 'ゆるやかなS字の曲線。やわらかい流れとリズム（川・道・人体）', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue + 60); ctx.strokeStyle = HSL(hue + 200, 55, 50); ctx.lineWidth = Math.min(w, h) * 0.12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 1.05); ctx.bezierCurveTo(w * 1.0, h * 0.75, w * 0.0, h * 0.35, w * 0.62, h * 0.0); ctx.stroke(); if (g) { guide(ctx); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(w * 0.35, h * 1.05); ctx.bezierCurveTo(w * 1.0, h * 0.75, w * 0.0, h * 0.35, w * 0.62, h * 0.0); ctx.stroke(); end(ctx); } } },
    hoshasen: { name: '放射線構図', desc: '1点から線が広がる。集中・爆発・広がり（光・道・建物）', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); const cx = w * 0.62, cy = h * 0.4; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.fillStyle = i % 2 ? HSL(hue + 30, 70, 70) : HSL(hue + 30, 50, 85); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * w * 2, cy + Math.sin(a) * w * 2); ctx.lineTo(cx + Math.cos(a + Math.PI / 8) * w * 2, cy + Math.sin(a + Math.PI / 8) * w * 2); ctx.fill(); } FC(ctx, cx, cy, Math.min(w, h) * 0.08, HSL(hue + 180, 80, 50)); if (g) { guide(ctx); ctx.beginPath(); [0, 1, 2, 3].forEach(k => { const a = k / 4 * Math.PI * 2 + 0.4; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); }); ctx.stroke(); end(ctx); } } },
    tunnel: { name: 'トンネル（額縁）構図', desc: '手前のもので周りを囲む。主役に視線が集中し、奥行きが出る', draw(ctx, w, h, hue, g = true) { ctx.fillStyle = HSL(hue + 200, 20, 22); ctx.fillRect(0, 0, w, h); ctx.fillStyle = HSL(hue, 55, 82); ctx.beginPath(); ctx.ellipse(w / 2, h * 0.55, w * 0.3, h * 0.36, 0, 0, Math.PI * 2); ctx.fill(); FC(ctx, w * 0.5, h * 0.6, Math.min(w, h) * 0.08, HSL(hue + 180, 70, 50)); if (g) { guide(ctx); ctx.beginPath(); ctx.ellipse(w / 2, h * 0.55, w * 0.33, h * 0.4, 0, 0, Math.PI * 2); ctx.stroke(); end(ctx); } } },
    symmetry: { name: 'シンメトリー構図', desc: '左右（上下）対称。格式・安定・静けさ（建築・正面の顔）', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); ctx.fillStyle = HSL(hue + 30, 25, 45); ctx.fillRect(w * 0.3, h * 0.35, w * 0.4, h * 0.65); ctx.beginPath(); ctx.moveTo(w * 0.22, h * 0.38); ctx.lineTo(w * 0.5, h * 0.12); ctx.lineTo(w * 0.78, h * 0.38); ctx.fill(); FC(ctx, w * 0.15, h * 0.7, h * 0.12, HSL(120, 35, 40)); FC(ctx, w * 0.85, h * 0.7, h * 0.12, HSL(120, 35, 40)); if (g) { guide(ctx); ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke(); end(ctx); } } },
    cji: { name: 'C字（円形）構図', desc: '弧で主役を包む。包容力・まとまり・柔らかさ', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue + 40); ctx.strokeStyle = HSL(hue + 120, 40, 40); ctx.lineWidth = Math.min(w, h) * 0.12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(w * 0.55, h * 0.5, Math.min(w, h) * 0.34, Math.PI * 0.35, Math.PI * 1.7); ctx.stroke(); FC(ctx, w * 0.58, h * 0.5, Math.min(w, h) * 0.08, HSL(hue + 180, 75, 55)); if (g) { guide(ctx); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(w * 0.55, h * 0.5, Math.min(w, h) * 0.34, Math.PI * 0.35, Math.PI * 1.7); ctx.stroke(); end(ctx); } } },
    pattern: { name: 'パターン（反復）構図', desc: '同じ形をくり返して画面を埋める。リズムと統一感。1つだけ崩すと強い焦点になる', draw(ctx, w, h, hue, g = true) { sky(ctx, w, h, hue); const n = 5, m = 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) FC(ctx, (i + 0.5) * w / n, (j + 0.5) * h / m, Math.min(w / n, h / m) * 0.32, i === 3 && j === 1 ? HSL(hue + 180, 85, 50) : HSL(hue, 30, 60)); if (g) { guide(ctx); ctx.strokeRect(w * 0.6 + 2, h * 0.25 + 2, w / n - 4, h / m - 4); end(ctx); } } },
  };
})();

/* ---------- 教科書の本文 ---------- */
DD.textbook = [
  { part: '色彩', id: 'c1', title: '1. 色はどうやって見えるのか', sections: [
    { h: '光と色', body: `<p>色は、物そのものに付いているのではなく、<b>光</b>が物に当たって跳ね返り、その光を目と脳が受け取ったときに生まれる感覚です。リンゴが赤く見えるのは、リンゴが光のうち赤い波長を多く反射し、ほかを吸収しているからです。</p><p>だから、同じリンゴでも夕日の下ではオレンジがかり、青白い蛍光灯の下では少し冷たく見えます。<b>色は光によって変わる</b>——これはイラストで光を描くときの大原則になります（第7章）。</p>` },
    { h: '画面の色と印刷の色', body: `<p>スマホやパソコンの画面は、赤（R）・緑（G）・青（B）の光を混ぜて色を作ります（<b>加法混色</b>）。光を足すほど明るくなり、全部重ねると白になります。</p><p>印刷はシアン（C）・マゼンタ（M）・イエロー（Y）のインクに黒（K）を加えた<b>CMYK</b>で色を作ります（<b>減法混色</b>）。インクを重ねるほど光を吸収して暗くなります。</p>`, fig: 'rgbcmy' },
    { h: '実務での注意', body: `<div class="point">画面で見た鮮やかな色（特に蛍光っぽい緑・青・ピンク）は、印刷するとくすみます。チラシやポスターを印刷するときは、彩度が少し落ちる前提で色を選び、可能なら一度試し刷りをしましょう。色コードはWeb用の<b>#RRGGBB</b>（16進数）で指定するのが一般的です。</div>` },
    { h: '色の3属性', body: `<p>どんな色も3つの尺度で説明できます。</p><p>・<b>色相（Hue）</b>：赤・黄・青などの色みの種類<br>・<b>明度（Lightness / Value）</b>：明るさ。白に近いほど高い<br>・<b>彩度（Saturation / Chroma）</b>：鮮やかさ。灰色に近いほど低い</p><p>白・灰・黒のように色みがないものを<b>無彩色</b>、少しでも色みがあるものを<b>有彩色</b>と呼びます。無彩色は明度だけを持ちます。</p><p>このアプリのカラーピッカーやドリルでは、色相を角度（0〜360°）、彩度と明度を0〜100で表しています。</p>` },
  ] },
  { part: '色彩', id: 'c2', title: '2. 色相環と色どうしの関係', sections: [
    { h: '色相環', body: `<p>色相を虹の順に輪にしたものが<b>色相環</b>です。輪の上での距離が、色どうしの「似ている／違う」の度合いを表します。配色を考えるときの地図のようなものです。</p>`, fig: 'wheel' },
    { h: '距離で決まる関係', body: `<p>近い色どうし（類似色相）は自然になじみ、穏やかでまとまった印象になります。遠い色どうし（対照色相・補色）はお互いを引き立て、にぎやかで強い印象になります。</p><div class="point">迷ったら「近い色でまとめて、遠い色を少しだけアクセントに」。これだけで大きく外しません。</div>` },
    { h: '暖色・寒色・中性色', body: `<p>赤〜橙〜黄は<b>暖色</b>、青緑〜青〜青紫は<b>寒色</b>、緑や紫はどちらでもない<b>中性色</b>です。暖色は手前に飛び出して大きく見え（進出色・膨張色）、寒色は奥に引っこんで小さく見えやすい（後退色・収縮色）性質があります。</p>`, fig: 'warmcool' },
  ] },
  { part: '色彩', id: 'c3', title: '3. トーン：明度と彩度の組み合わせ', sections: [
    { h: 'トーンとは', body: `<p>明度と彩度をまとめて「色の調子」として扱う考え方が<b>トーン</b>です。日本でよく使われる<b>PCCS</b>（日本色研配色体系）では、有彩色を12のトーンに分けます。</p><p>トーンの便利なところは、<b>色相が違っても同じトーンなら印象が似る</b>ことです。たとえば「ペール（うすい）」トーンなら、赤でも青でも、淡く優しい印象になります。</p>`, fig: 'tones' },
    { h: 'トーンが持つ印象', body: `<p>${DD.tones.map(t => `<b>${t.id}</b> ${t.ja}：${t.feel}`).join('<br>')}</p>` },
    { h: '使い方', body: `<div class="point">配色の印象は「色相」より「トーン」で決まることが多いです。まず目指す印象（優しい・元気・高級感…）に合うトーンを選び、その中で色相を選ぶと狙いどおりになりやすくなります。</div><p>例：高級感 → ダーク・ディープ・グレイッシュ＋金色系のアクセント／子ども向け → ブライト・ビビッド／ナチュラル → ソフト・ダル・ライトグレイッシュ。</p>` },
  ] },
  { part: '色彩', id: 'c4', title: '4. 色の見え方の錯覚（対比と同化）', sections: [
    { h: '色は周りの色で変わる', body: `<p>同じ色でも、まわりの色によって違って見えます。これを<b>色の対比</b>といいます。デザインでも絵でも「その色単体」ではなく「となりの色との関係」で見え方が決まります。</p>`, fig: 'contrasts' },
    { h: '補色対比と同化', body: `<p><b>補色対比</b>：補色どうしを並べると、お互いがより鮮やかに見えます。ただし同じくらいの明度・彩度の補色が直接接すると、境目がチカチカする（ハレーション）ので注意。</p><p><b>同化</b>：細い線や細かい模様の場合は逆に、まわりの色に<b>近づいて</b>見えます。オレンジのネットに入ったミカンがより赤く見えるのはこの効果です。</p>`, fig: 'separation' },
    { h: '面積効果・膨張と収縮', body: `<p>同じ色でも、面積が大きいほど明るく鮮やかに見えます（<b>面積効果</b>）。小さな色見本で選んだ色を壁一面に塗ると、思ったより派手になるのはこのためです。</p><p>明るい色・暖色は大きく（膨張色）、暗い色・寒色は小さく（収縮色）見えます。白地に黒い丸と、黒地に白い丸を同じ大きさで描くと、白い丸の方が大きく見えます。</p>`, fig: 'areaEffect' },
    { h: 'デザインへの活かし方', body: `<div class="point">・文字色は背景色との<b>明度差</b>で選ぶ（第1章の明度）<br>・補色を使うときは、どちらかの明度か彩度を変えるか、間に白・黒・灰色を挟む<br>・小さな見本で色を決めたら、実際の面積で確認する</div>` },
  ] },
  { part: '色彩', id: 'c5', title: '5. 配色の技法', sections: [
    { h: '色の役割を決める', body: `<p>配色は「何色を使うか」より先に「<b>どの色にどの役割を持たせるか</b>」を決めると迷いません。</p><p>・<b>ベースカラー</b>（約70%）：背景や広い面。主張しすぎない色<br>・<b>メインカラー</b>（約25%）：テーマを表す色。見出しや主要な面<br>・<b>アクセントカラー</b>（約5%）：一番目立たせたい所だけに。全体と対照的な色</p>` },
    { h: '代表的な配色技法', body: `<p>統一感を出す技法（ドミナント・トーンオントーン・トーンイントーン・カマイユ）と、変化を出す技法（トリコロール・アクセント）があります。<b>統一と変化のバランス</b>が配色のすべてと言っても過言ではありません。</p>`, fig: 'schemes' },
    { h: '技法の選び方', body: `<p>・<b>まとまりがほしい</b>：ドミナントカラー（色相をそろえる）かドミナントトーン（トーンをそろえる）<br>・<b>上品・落ち着き</b>：トーンオントーン、カマイユ<br>・<b>楽しい・カラフルだけどまとまって</b>：トーンイントーン（トーンをそろえて色相は自由に）<br>・<b>力強く・はっきり</b>：トリコロール、補色のアクセント<br>・<b>なんだかぼんやりする</b>：アクセントカラーを1色・少量だけ足す</p><div class="point">うまくいかないときは「色数を減らす」「トーンをそろえる」「明度差をつける」の3つを順に試しましょう。</div>` },
  ] },
  { part: '色彩', id: 'c6', title: '6. 色の心理と伝わり方', sections: [
    { h: '色が与える感情', body: `<p>色には、多くの人が共通して感じる印象があります。</p><p>・<b>暖かい／冷たい</b>：色相で決まる（暖色・寒色）<br>・<b>軽い／重い</b>：明度で決まる。明るい色は軽く、暗い色は重い。下に暗い色を置くと安定する<br>・<b>柔らかい／硬い</b>：明度が高く彩度が低いと柔らかく、暗く鮮やかだと硬い<br>・<b>派手／地味</b>：彩度で決まる<br>・<b>興奮／沈静</b>：暖色で鮮やかなほど興奮、寒色でくすむほど落ち着く</p>` },
    { h: '色の連想と業種', body: `<p>赤＝情熱・危険・食欲、青＝信頼・誠実・冷静、緑＝自然・安心・健康、黄＝明るさ・注意、黒＝高級・重厚、白＝清潔・純粋、紫＝高貴・神秘、茶＝温かみ・伝統、などの連想があります。銀行や病院に青や緑、飲食店に暖色が多いのはこのためです。</p><p>ただし連想は文化や時代、文脈で変わります。「この色＝この意味」と決めつけず、目的に合うかで判断しましょう。</p>` },
    { h: '色だけに頼らない', body: `<p>色の見え方には個人差があり（色覚の多様性）、特に赤と緑の区別がつきにくい人は少なくありません。</p><div class="point">グラフや注意書きで「赤は危険」「緑は正常」のように<b>色だけで情報を伝えない</b>。ラベル・形・模様・太さなどを併用し、白黒にしても意味が分かるかを確認しましょう。資料デザインでは特に大切です。</div>` },
  ] },
  { part: '色彩', id: 'c7', title: '7. イラストの色：光と影', sections: [
    { h: '固有色・光の色・影の色', body: `<p>物が本来持っている色を<b>固有色</b>といいます。実際に見える色は「固有色 × 光の色」です。昼の太陽光はやや暖かく、日陰は空の青を受けて青みを帯びます。</p><p>影を単に黒や灰色で暗くすると、色がくすんで「汚れ」に見えがちです。影には<b>固有色の色相を少しずらし（多くは寒色寄り・補色寄り）、彩度を保つ</b>と、透明感と空気感が出ます。</p>`, fig: 'lightShadow' },
    { h: '環境光と反射光', body: `<p>影の部分にも、まわりの物や地面から跳ね返った光（<b>反射光</b>）が入ります。草の上の白いボールの下側がほんのり緑になる、といった現象です。反射光を少し入れると立体感と「その場にいる感じ」が増します。ただし反射光は影の中の光なので、光の当たっている面より明るくしないのがコツです。</p>` },
    { h: '空気遠近法', body: `<p>遠くの物ほど空気の層を通して見えるため、<b>青み・明るさが増し、彩度とコントラストが下がり</b>ます。背景を少し空の色に寄せるだけで、奥行きがぐっと出ます。</p>`, fig: 'aerial' },
    { h: '彩度と明度の配分', body: `<div class="point">・<b>一番鮮やかな色と一番強い明暗差は主役に集める</b>。背景まで鮮やかだと主役が埋もれる<br>・まず白黒（明度）で絵が成立しているか確認してから色をのせる（分析タブの白黒・3階調）<br>・使う色をあらかじめ5〜7色にしぼる<b>限定パレット</b>は、色のまとまりを作る近道（分析タブで好きな絵の色を抽出して参考にできます）</div>` },
  ] },

  { part: '構図', id: 'k1', title: '1. 画面と余白', sections: [
    { h: '画面の形が印象を決める', body: `<p>構図は「枠（フォーマット）」選びから始まっています。正方形は静かで安定、横長は広がりと物語、縦長は高さと上昇感。同じ絵でも枠が変われば印象が変わります。</p>`, fig: 'formats' },
    { h: '余白（ネガティブスペース）', body: `<p>主役のまわりの「何もない空間」も、構図の大事な部品です。余白は主役を目立たせ、視線に休む場所を与え、空気感・静けさ・高級感を生みます。</p><div class="point">余白は「残った所」ではなく「設計する所」。主役と同じくらい、余白の形（大きさ・向き）を意識しましょう。</div>` },
    { h: 'トリミング', body: `<p>写真や絵のどこを切り取るかで、伝わる内容は大きく変わります。</p><p>・<b>寄る（大きく切る）</b>：迫力・感情・ディテールが伝わる<br>・<b>引く（小さく切る）</b>：状況・空間・孤独感が伝わる<br>・人物を切るときは、首・ひじ・ひざ・手首などの<b>関節ちょうど</b>で切らない（切断されたように見える）</p>` },
  ] },
  { part: '構図', id: 'k2', title: '2. 構図の型', sections: [
    { h: '型を知る理由', body: `<p>構図の型は「先人が見つけた、見る人の目が気持ちよく動く配置」のパターンです。型を知っておくと、描き始めのラフで迷わず、うまくいかないときの原因も見つけやすくなります。</p>`, fig: 'compTypes' },
    { h: 'それぞれの特徴', body: `<p>${Object.values(DD.compDraw).map(c => `<b>${c.name}</b>：${c.desc}`).join('<br>')}</p>` },
    { h: '型の使い方', body: `<div class="point">・まずは<b>三分割</b>を基本に。迷ったらこれ<br>・伝えたい感情で選ぶ：安定＝三角・シンメトリー、動き＝対角線・S字、集中＝日の丸・トンネル・放射<br>・型は複数組み合わせてOK（三分割＋対角線、など）<br>・サムネイル（親指サイズのラフ）を3〜5案描いて比べると、良い構図が見つかりやすい</div>` },
  ] },
  { part: '構図', id: 'k3', title: '3. 視線誘導', sections: [
    { h: '目は「強いもの」から動く', body: `<p>人の目は、画面の中で<b>コントラストが一番強い所</b>（明暗差・彩度・大きさ・人の顔・文字）に最初に引き寄せられ、そこから線や形の流れに沿って動きます。視線誘導とは、この動きを設計することです。</p><p>デザインでは、横書きの紙面は左上→右上→左下→右下の<b>Z型</b>、文章の多い画面は左側を縦になぞる<b>F型</b>に読まれやすいと言われます。</p>` },
    { h: 'リーディングライン', body: `<p>道・川・線路・並木・腕・視線などの「線」は、目をその先へ運ぶ働きがあります。線の行き着く先に主役を置くと、自然に主役へ視線が集まります。逆に、線が画面の外へ向かうと視線も外へ逃げます。</p>`, fig: 'leadingLines' },
    { h: '向き（指向性）', body: `<p>人物の顔の向き・視線、乗り物や動物の進行方向、矢印などは「向き」を持ちます。<b>向いている側に空間をとる</b>のが基本です。</p>`, fig: 'leading' },
    { h: '焦点はいくつ？', body: `<div class="point">一番目立つ所（焦点）は基本的に<b>1つ</b>。2つ目、3つ目は順番に弱くしていくと、視線が迷いません。「全部見てほしい」は「どこも見てもらえない」になりがちです。</div>` },
  ] },
  { part: '構図', id: 'k4', title: '4. バランスと重心', sections: [
    { h: '視覚的な重さ', body: `<p>画面上の要素には、見た目の「重さ」があります。重さは大きさだけでなく、明暗・彩度・形の複雑さ・孤立しているか、でも変わります。</p>`, fig: 'weight' },
    { h: '天秤で考える', body: `<p>画面の中心を支点とした天秤をイメージしましょう。<b>対称バランス</b>は安定と格式、<b>非対称バランス</b>は動きと自然さを生みます。非対称でも、重い物を中心近くに、軽い物を遠くに置けば釣り合います（てこの原理）。</p>`, fig: 'balance' },
    { h: '上下の重心', body: `<p>重心が下にあると安定し、上にあると不安定で軽やか・緊張感が出ます。暗い色・重い物を下に置くと落ち着き、上に置くと圧迫感が出ます。</p><div class="point">バランスの確認法：画面を<b>左右反転</b>する、<b>ぼかして</b>大きな形だけを見る（どちらも分析タブでできます）。偏りや重さの片寄りに気づきやすくなります。</div>` },
  ] },
  { part: '構図', id: 'k5', title: '5. 奥行きと動き', sections: [
    { h: '奥行きの手がかり', body: `<p>平面に奥行きを感じさせるには、<b>重なり</b>（手前の物が奥の物を隠す）、<b>大小</b>（遠いほど小さい）、<b>上下</b>（遠いほど画面の上＝地平線に近い）、<b>濃淡</b>（遠いほど薄く・ぼんやり）を組み合わせます。</p>`, fig: 'depth' },
    { h: '前景・中景・遠景', body: `<p>画面を手前（前景）・中ほど（中景）・奥（遠景）の3層で考えると、奥行きが整理されます。主役は中景に置くことが多く、前景に何かを少し入れると（枝・窓枠など）一気に空間が深くなります（トンネル構図の応用）。</p>` },
    { h: '動きを出す', body: `<p>・<b>斜めの線</b>は動き、水平・垂直は静止を感じさせる<br>・少し<b>傾ける</b>と不安定さ・スピード感が出る<br>・動いている物の<b>進む先に空間</b>を<br>・同じ形を<b>少しずつ変えて反復</b>するとリズムと時間の流れが生まれる</p>` },
  ] },
  { part: '構図', id: 'k6', title: '6. デザインのレイアウトへ', sections: [
    { h: 'レイアウトの基本型', body: `<p>ポスターやスライドのレイアウトも、絵の構図と同じ考え方でできています。まずは型から選びましょう。</p>`, fig: 'layoutTypes' },
    { h: 'グリッドで組む', body: `<p>画面を縦の列（カラム）と余白で区切った<b>グリッド</b>を先に引き、すべての要素をその線にそろえるのがプロの方法です。制作タブの「ガイド」でカラム数を設定すると、スマートガイドがカラムにも吸着します。</p><div class="point">ポスター・SNSは2〜4カラム、スライドは12カラム（2・3・4・6等分にも使える）が扱いやすいです。</div>` },
    { h: '絵と文字の関係', body: `<p>イラストを使った告知画像では、絵の<b>空いている所（余白）に文字を置く</b>のが基本です。三分割構図で描いた絵なら、主役の反対側のブロックが文字の居場所になります。文字が絵に重なる場合は、背景が単純な所を選ぶか、半透明の帯を敷いて読みやすさを確保しましょう。</p><div class="point">描く前から「どこに文字が入るか」を決めておくと、告知画像や表紙がぐっとまとまります。</div>` },
  ] },
];

DD.openTextbook = (id) => {
  const ch = DD.textbook.find(c => c.id === id);
  DD.push(ch.title, (el) => {
    el.appendChild(DD.h(`<p class="muted small">教科書・${ch.part}</p>`));
    const toc = DD.h(`<div class="card small">${ch.sections.map((s, i) => `<a href="#" data-i="${i}" style="display:block;color:var(--accent2);padding:2px 0">${i + 1}. ${DD.esc(s.h)}</a>`).join('')}</div>`);
    el.appendChild(toc);
    const secs = ch.sections.map((s, i) => {
      const sec = DD.h(`<section class="lesson-body"><h3>${i + 1}. ${DD.esc(s.h)}</h3>${s.body}</section>`);
      [].concat(s.fig || []).forEach(f => { if (DD.figs[f]) sec.appendChild(DD.figs[f]()); });
      el.appendChild(sec);
      return sec;
    });
    DD.$$('a', toc).forEach(a => a.onclick = (e) => { e.preventDefault(); secs[+a.dataset.i].scrollIntoView({ behavior: 'smooth', block: 'start' }); window.scrollBy(0, -60); });
    // 章ごとの関連ドリル（関係の深いものから順に）
    const related = ({
      c1: ['colormatch', 'value'], c2: ['harmony', 'colormatch'], c3: ['tone', 'value'], c4: ['illusion', 'contrast'], c5: ['harmony', 'tone'], c6: ['contrast'], c7: ['value', 'illusion'],
      k1: ['focal', 'ab'], k2: ['comptype'], k3: ['focal', 'comptype'], k4: ['balance', 'focal'], k5: ['comptype'], k6: ['align', 'ab'],
      d1: ['blendquiz'], d2: ['blendquiz'], d3: ['blendquiz'], d4: ['value'], d5: ['value'],
    }[ch.id] || []).map(id => DD.drills.find(d => d.id === id)).filter(Boolean);
    const nav = DD.h('<div class="row" style="margin:14px 0"></div>');
    const done = DD.h('<button class="btn primary">✓ 読んだ</button>');
    done.onclick = () => { DD.progress.lessonDone('tb-' + ch.id); DD.toast('読了にしました'); done.disabled = true; };
    nav.appendChild(done);
    related.forEach(d => { const b = DD.h(`<button class="btn blue">🎯 ${DD.esc(d.name)}で練習</button>`); b.onclick = () => DD.openDrill(d.id); nav.appendChild(b); });
    const idx = DD.textbook.indexOf(ch);
    if (DD.textbook[idx + 1]) { const b = DD.h(`<button class="btn">次の章 ›</button>`); b.onclick = () => { DD.back(); DD.openTextbook(DD.textbook[idx + 1].id); }; nav.appendChild(b); }
    el.appendChild(nav);
    const qbox = DD.h('<div><label class="field">この章についてAIに質問（任意）</label><textarea placeholder="例：夕焼けの影は何色で塗ればいい？"></textarea></div>');
    el.appendChild(qbox);
    DD.ai.panel(el, 'AIに質問する', async () => {
      const q = DD.$('textarea', qbox).value.trim() || 'この章の要点を3つにまとめ、イラストと仕事の資料での使い方の例を1つずつ挙げてください。';
      const plain = ch.sections.map(s => s.h + '：' + s.body.replace(/<[^>]+>/g, '')).join('\n');
      return [{ text: `教科書「${ch.title}」の内容:\n${plain}\n\n質問: ${q}` }];
    }, { system: DD.ai.system });
  });
};
