/* 教科書の追加図解（シーンや人物を描いて、直感的に分かるように） */
'use strict';

/* ---------- 共通の絵の部品 ---------- */
DD.art = {
  // 簡単な風景（空・山・丘・木・太陽）
  scene(ctx, x, y, w, h, p) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p.sky[0]); g.addColorStop(1, p.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (p.sun) FC(ctx, w * 0.75, h * 0.28, Math.min(w, h) * 0.1, p.sun);
    const hill = (yy, amp, col, k) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h); for (let i = 0; i <= 20; i++) { const xx = i / 20 * w; ctx.lineTo(xx, yy + Math.sin(i / 3 + k) * amp); } ctx.lineTo(w, h); ctx.fill(); };
    hill(h * 0.5, h * 0.08, p.far, 1);
    hill(h * 0.66, h * 0.05, p.mid, 2.5);
    hill(h * 0.82, h * 0.03, p.near, 4);
    // 木
    const tx = w * 0.25, ty = h * 0.78;
    ctx.fillStyle = p.trunk || '#5a4030'; ctx.fillRect(tx - w * 0.012, ty - h * 0.14, w * 0.024, h * 0.14);
    FC(ctx, tx, ty - h * 0.19, Math.min(w, h) * 0.1, p.tree);
    // 家
    if (p.house) { ctx.fillStyle = p.house; ctx.fillRect(w * 0.6, h * 0.66, w * 0.12, h * 0.1); ctx.fillStyle = p.roof || p.house; ctx.beginPath(); ctx.moveTo(w * 0.585, h * 0.665); ctx.lineTo(w * 0.66, h * 0.59); ctx.lineTo(w * 0.735, h * 0.665); ctx.fill(); }
    ctx.restore();
  },
  // 人物（シンプルなシルエット）。dir=1で右向き
  person(ctx, cx, footY, h, col, opt = {}) {
    ctx.save(); ctx.translate(cx, footY); if (opt.tilt) ctx.rotate(opt.tilt); ctx.scale(opt.dir === -1 ? -1 : 1, 1);
    const u = h / 8;
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = u * 0.9;
    FC(ctx, 0, -h + u, u * 0.95, opt.skin || col);
    if (opt.face !== false) { ctx.fillStyle = opt.eye || '#fff'; ctx.beginPath(); ctx.arc(u * 0.45, -h + u * 0.9, u * 0.14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = col; }
    ctx.beginPath(); ctx.moveTo(-u * 0.9, -h + u * 2.1); ctx.lineTo(u * 0.9, -h + u * 2.1); ctx.lineTo(u * 1.1, -u * 3.4); ctx.lineTo(-u * 1.1, -u * 3.4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-u * 0.5, -u * 3.5); ctx.lineTo(-u * 0.7 + (opt.walk ? -u * 0.6 : 0), 0); ctx.moveTo(u * 0.5, -u * 3.5); ctx.lineTo(u * 0.7 + (opt.walk ? u * 0.8 : 0), 0); ctx.stroke();
    ctx.lineWidth = u * 0.6;
    ctx.beginPath(); ctx.moveTo(-u * 0.9, -h + u * 2.4); ctx.lineTo(-u * 1.3 + (opt.walk ? u * 0.6 : 0), -u * 4.2); ctx.moveTo(u * 0.9, -h + u * 2.4); ctx.lineTo(u * 1.3 + (opt.walk ? -u * 0.4 : 0), -u * 4.2); ctx.stroke();
    ctx.restore();
  },
  // 光の当たったリンゴ
  apple(ctx, x, y, r, base, light, shadow) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, light); g.addColorStop(0.5, base); g.addColorStop(1, shadow);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x + r * 0.2, y + r * 0.95, r * 0.9, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(x, y - r * 0.8); ctx.lineTo(x + r * 0.1, y - r * 1.15); ctx.stroke();
    ctx.fillStyle = '#4e9a3c'; ctx.beginPath(); ctx.ellipse(x + r * 0.3, y - r * 1.05, r * 0.25, r * 0.1, -0.4, 0, Math.PI * 2); ctx.fill();
  },
  // 文字の帯（ダミーの文章行）
  lines(ctx, x, y, w, n, col, gap = 10, hh = 4) { for (let i = 0; i < n; i++) FR(ctx, x, y + i * gap, i === n - 1 ? w * 0.6 : w, hh, col, 2); },
  arrow(ctx, x1, y1, x2, y2, col = '#e2574c', wdt = 3) {
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1), s = wdt * 3.5;
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - 0.4) * s, y2 - Math.sin(a - 0.4) * s); ctx.lineTo(x2 - Math.cos(a + 0.4) * s, y2 - Math.sin(a + 0.4) * s); ctx.fill(); ctx.restore();
  },
  label(ctx, s, x, y, good) { FT(ctx, (good === true ? '⭕ ' : good === false ? '✖ ' : '') + s, x, y, 12, { weight: 700, color: good === true ? '#2e9d5b' : good === false ? '#d64545' : '#333' }); },
};
const A = DD.art;
const toneScene = (hue, s, l) => ({
  sky: [HSL(hue + 190, s * 0.8, Math.min(95, l + 22)), HSL(hue + 170, s * 0.7, Math.min(97, l + 30))], sun: HSL(hue + 40, s, Math.min(92, l + 20)),
  far: HSL(hue + 150, s * 0.6, l + 8), mid: HSL(hue + 100, s * 0.8, l), near: HSL(hue + 80, s, l - 10), tree: HSL(hue + 110, s, l - 14),
  trunk: HSL(hue + 20, s * 0.5, Math.max(10, l - 28)), house: HSL(hue, s, l + 4), roof: HSL(hue + 340, s, l - 12),
});

Object.assign(DD.figs, {
  appleLight() {
    return DD.fig(600, 220, (ctx) => {
      const L = [['昼の太陽光', '#fffdf5', HSL(0, 75, 48), HSL(5, 60, 78), HSL(250, 35, 25)], ['夕日', '#ffd9b0', HSL(15, 85, 50), HSL(35, 90, 72), HSL(300, 35, 22)], ['青白い蛍光灯', '#eef6ff', HSL(352, 50, 46), HSL(200, 30, 85), HSL(220, 30, 25)]];
      L.forEach((l, i) => {
        const x = 100 + i * 200;
        FR(ctx, x - 90, 10, 180, 180, l[1], 10);
        A.apple(ctx, x, 105, 50, l[2], l[3], l[4]);
        FT(ctx, l[0], x, 205, 12, { weight: 700 });
      });
    }, '同じリンゴでも、光の色が変わると見える色が変わります。');
  },
  screenVsPrint() {
    return DD.fig(600, 170, (ctx) => {
      const cols = ['#00e676', '#00b0ff', '#ff4081', '#ffea00'];
      const dull = ['#3fae6e', '#2a9bd1', '#e0457f', '#f3e03a'];
      FT(ctx, '画面（RGB）', 150, 18, 12, { weight: 700 }); FT(ctx, '印刷すると（CMYK）', 450, 18, 12, { weight: 700 });
      cols.forEach((c, i) => { FR(ctx, 30 + i * 62, 35, 54, 100, c, 6); FR(ctx, 330 + i * 62, 35, 54, 100, dull[i], 6); });
      A.arrow(ctx, 285, 85, 318, 85, '#999', 2);
      FT(ctx, '蛍光っぽい鮮やかな色ほど、印刷でくすみやすい', 300, 155, 11, { color: '#666' });
    });
  },
  attributes3() {
    return DD.fig(600, 230, (ctx) => {
      const row = (y, label, f) => { FT(ctx, label, 16, y + 22, 12, { align: 'left', weight: 700 }); for (let i = 0; i < 10; i++) FR(ctx, 110 + i * 48, y, 44, 44, f(i), 6); };
      row(10, '色相（色み）', i => HSL(i * 36, 80, 52));
      row(80, '明度（明るさ）', i => HSL(210, 60, 8 + i * 9.5));
      row(150, '彩度（鮮やかさ）', i => HSL(210, i * 11, 50));
      FT(ctx, '赤→黄→緑→青…', 590, 62, 10, { align: 'right', color: '#888' });
      FT(ctx, '暗い → 明るい', 590, 132, 10, { align: 'right', color: '#888' });
      FT(ctx, 'くすむ（灰色） → 鮮やか', 590, 202, 10, { align: 'right', color: '#888' });
    });
  },
  distancePairs() {
    return DD.fig(600, 230, (ctx) => {
      const card = (x, bg, acc, title, note) => {
        FR(ctx, x, 10, 170, 180, bg, 10);
        FC(ctx, x + 85, 80, 42, acc);
        FR(ctx, x + 25, 140, 120, 10, acc, 4); FR(ctx, x + 45, 158, 80, 6, acc, 3);
        FT(ctx, title, x + 85, 207, 12, { weight: 700 }); FT(ctx, note, x + 85, 223, 10, { color: '#666' });
      };
      card(15, HSL(200, 55, 82), HSL(220, 60, 45), '類似色（近い色）', '穏やか・まとまる');
      card(215, HSL(200, 55, 82), HSL(30, 90, 55), '補色（反対の色）', '強い・目を引く');
      card(415, HSL(200, 55, 82), HSL(320, 55, 55), '対照色（遠めの色）', 'にぎやか・変化');
    }, '同じ背景（水色）に、近い色・遠い色を合わせたときの印象の違い。');
  },
  toneMoods() {
    return DD.fig(600, 250, (ctx) => {
      const sets = [['ペール', 50, 82, '淡い・優しい'], ['ビビッド', 85, 52, '元気・派手'], ['ダーク', 40, 25, '重厚・静か'], ['グレイッシュ', 12, 55, '落ち着き・都会的']];
      sets.forEach((t, i) => {
        const x = 8 + i * 148;
        A.scene(ctx, x, 8, 140, 190, toneScene(30, t[1], t[2]));
        FT(ctx, t[0], x + 70, 214, 13, { weight: 700 }); FT(ctx, t[3], x + 70, 234, 11, { color: '#666' });
      });
    }, '同じ絵でもトーン（明るさ×鮮やかさ）を変えるだけで、まったく違う雰囲気になります。');
  },
  toneThemes() {
    return DD.fig(600, 230, (ctx) => {
      const cards = [
        ['高級感', HSL(30, 20, 14), HSL(40, 55, 58), HSL(30, 15, 70), 'ダーク＋金色'],
        ['子ども向け', HSL(50, 90, 75), HSL(200, 85, 52), HSL(350, 85, 60), 'ブライト・ビビッド'],
        ['ナチュラル', HSL(40, 35, 90), HSL(100, 25, 45), HSL(25, 35, 55), 'ソフト・ダル'],
      ];
      cards.forEach((c, i) => {
        const x = 15 + i * 197;
        FR(ctx, x, 10, 175, 180, c[1], 10);
        FT(ctx, c[0], x + 87, 60, 22, { weight: 900, color: c[2] });
        FR(ctx, x + 40, 92, 95, 3, c[3]);
        A.lines(ctx, x + 30, 110, 115, 3, c[3], 12, 5);
        FR(ctx, x + 50, 152, 75, 22, c[2], 11);
        FT(ctx, c[4], x + 87, 208, 11, { color: '#666' });
      });
    });
  },
  textOnBg() {
    return DD.fig(600, 200, (ctx) => {
      const ex = [[HSL(50, 90, 60), '#ffffff', false, '黄色地に白'], [HSL(220, 60, 45), HSL(0, 70, 50), false, '青地に赤（明度が近い）'], [HSL(220, 60, 25), '#ffffff', true, '濃紺に白'], [HSL(50, 90, 65), HSL(220, 40, 20), true, '黄色地に紺']];
      ex.forEach((e, i) => {
        const x = 10 + i * 148;
        FR(ctx, x, 10, 140, 120, e[0], 8);
        FT(ctx, '見出し', x + 70, 55, 22, { weight: 900, color: e[1] }); FT(ctx, '本文の文字です', x + 70, 90, 12, { color: e[1] });
        A.label(ctx, e[3], x + 70, 150, e[2]);
        FT(ctx, `コントラスト比 ${DD.color.contrast(e[0], e[1]).toFixed(1)}`, x + 70, 172, 10, { color: '#888' });
      });
    });
  },
  roles70255() {
    return DD.fig(600, 260, (ctx) => {
      const base = HSL(40, 30, 92), main = HSL(210, 40, 30), acc = HSL(15, 85, 55);
      // 部屋のイラスト
      FR(ctx, 20, 10, 300, 230, base, 10);
      FR(ctx, 20, 180, 300, 60, HSL(40, 20, 82), 0);
      FR(ctx, 60, 120, 150, 70, main, 8); FR(ctx, 50, 150, 170, 40, main, 8);
      FR(ctx, 90, 130, 30, 22, acc, 4);
      FR(ctx, 230, 60, 60, 80, HSL(200, 30, 80), 4); ctx.strokeStyle = main; ctx.lineWidth = 3; ctx.strokeRect(230, 60, 60, 80);
      FC(ctx, 270, 175, 14, acc);
      // 凡例
      [[base, 'ベース 70%', '壁・床・背景'], [main, 'メイン 25%', 'ソファ・額縁'], [acc, 'アクセント 5%', 'クッション・小物']].forEach((r, i) => {
        FR(ctx, 350, 40 + i * 65, 40, 40, r[0], 6); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1; ctx.strokeRect(350, 40 + i * 65, 40, 40);
        FT(ctx, r[1], 400, 55 + i * 65, 13, { align: 'left', weight: 700 }); FT(ctx, r[2], 400, 73 + i * 65, 11, { align: 'left', color: '#666' });
      });
    }, 'インテリアと同じで、広い所は控えめな色、小物にだけ強い色を使うとまとまります。');
  },
  schemeApplied() {
    return DD.fig(600, 250, (ctx) => {
      const sets = [
        ['トーンオントーン', toneScene(180, 45, 55), '青緑系で明暗差'],
        ['トーンイントーン', { sky: [HSL(210, 38, 75), HSL(210, 38, 82)], sun: HSL(50, 38, 75), far: HSL(280, 38, 68), mid: HSL(150, 38, 63), near: HSL(100, 38, 58), tree: HSL(20, 38, 58), house: HSL(340, 38, 66), roof: HSL(240, 38, 55) }, 'ソフトトーンで多色'],
        ['アクセント', { sky: [HSL(220, 10, 80), HSL(220, 10, 88)], far: HSL(220, 8, 68), mid: HSL(220, 8, 58), near: HSL(220, 8, 46), tree: HSL(220, 8, 36), house: HSL(220, 8, 70), roof: HSL(5, 90, 52) }, '灰色＋赤い屋根だけ'],
      ];
      sets.forEach((t, i) => { const x = 10 + i * 197; A.scene(ctx, x, 8, 188, 190, t[1]); FT(ctx, t[0], x + 94, 216, 13, { weight: 700 }); FT(ctx, t[2], x + 94, 236, 11, { color: '#666' }); });
    }, '同じ風景を、3つの配色技法で塗り分けた例。');
  },
  emotions() {
    return DD.fig(600, 240, (ctx) => {
      // 軽い・重い
      FT(ctx, '軽い ／ 重い', 100, 15, 12, { weight: 700 });
      FR(ctx, 30, 40, 60, 60, HSL(200, 50, 88), 6); FR(ctx, 110, 40, 60, 60, HSL(220, 40, 20), 6);
      FT(ctx, '明るい色', 60, 115, 10, { color: '#666' }); FT(ctx, '暗い色', 140, 115, 10, { color: '#666' });
      // 柔らかい・硬い
      FT(ctx, '柔らかい ／ 硬い', 300, 15, 12, { weight: 700 });
      FC(ctx, 260, 70, 32, HSL(340, 50, 85)); FR(ctx, 310, 40, 60, 60, HSL(220, 70, 30), 0);
      FT(ctx, '明るい・くすみ', 260, 115, 10, { color: '#666' }); FT(ctx, '暗い・鮮やか', 340, 115, 10, { color: '#666' });
      // 暖かい・冷たい部屋
      FT(ctx, '暖かい ／ 冷たい', 500, 15, 12, { weight: 700 });
      FR(ctx, 430, 40, 65, 60, HSL(30, 70, 70), 6); FC(ctx, 462, 70, 10, HSL(45, 100, 80));
      FR(ctx, 505, 40, 65, 60, HSL(205, 50, 65), 6); FC(ctx, 537, 70, 10, HSL(190, 60, 90));
      // 興奮・沈静
      FT(ctx, '興奮 ／ 沈静', 300, 145, 12, { weight: 700 });
      for (let i = 0; i < 7; i++) ctx.fillStyle = HSL(0 + i * 6, 90, 52), ctx.beginPath(), ctx.moveTo(150 + i * 14, 225), ctx.lineTo(160 + i * 14, 165 + (i % 2) * 20), ctx.lineTo(170 + i * 14, 225), ctx.fill();
      ctx.fillStyle = HSL(210, 25, 60); ctx.beginPath(); ctx.moveTo(340, 225); for (let i = 0; i <= 10; i++) ctx.lineTo(340 + i * 12, 200 + Math.sin(i / 1.5) * 6); ctx.lineTo(460, 225); ctx.fill();
    });
  },
  associations() {
    return DD.fig(600, 170, (ctx) => {
      const list = [['赤', HSL(0, 80, 50), '情熱・食欲・危険'], ['橙', HSL(28, 90, 55), '元気・親しみ'], ['黄', HSL(50, 95, 55), '明るさ・注意'], ['緑', HSL(130, 45, 42), '自然・安心'], ['青', HSL(215, 70, 45), '信頼・冷静'], ['紫', HSL(275, 45, 45), '高貴・神秘'], ['黒', '#222', '高級・重厚'], ['白', '#fff', '清潔・純粋']];
      list.forEach((c, i) => {
        const x = 8 + i * 74;
        FR(ctx, x, 10, 66, 90, c[1], 8); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1; DD.rr(ctx, x, 10, 66, 90, 8); ctx.stroke();
        FT(ctx, c[0], x + 33, 55, 20, { weight: 900, color: DD.color.readableOn(c[1]) });
        c[2].split('・').forEach((w, k) => FT(ctx, w, x + 33, 118 + k * 15, 10, { color: '#555' }));
      });
    });
  },
  colorblind() {
    return DD.fig(600, 260, (ctx) => {
      const sim = (hex) => { const [r, g, b] = DD.color.hexToRgb(hex); return DD.color.rgbToHex(0.625 * r + 0.375 * g, 0.7 * r + 0.3 * g, 0.3 * g + 0.7 * b); };
      const draw = (x, title, f, labels) => {
        FT(ctx, title, x + 135, 14, 12, { weight: 700 });
        const vals = [60, 85, 45, 70];
        const cols = [HSL(0, 65, 52), HSL(95, 42, 50), HSL(0, 65, 52), HSL(95, 42, 50)];
        vals.forEach((v, i) => {
          FR(ctx, x + 20 + i * 62, 200 - v * 1.8, 44, v * 1.8, f(cols[i]), 3);
          if (labels) FT(ctx, i % 2 ? '正常' : '異常', x + 42 + i * 62, 190 - v * 1.8, 10, { weight: 700, color: '#333' });
          if (labels && i % 2 === 0) { ctx.save(); ctx.beginPath(); ctx.rect(x + 20 + i * 62, 200 - v * 1.8, 44, v * 1.8); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; for (let k = -20; k < 30; k++) { ctx.beginPath(); ctx.moveTo(x + 20 + i * 62 + k * 10, 200); ctx.lineTo(x + 20 + i * 62 + k * 10 + 60, 140); ctx.stroke(); } ctx.restore(); }
        });
      };
      draw(10, '色だけで区別（色覚の多様性の見え方）', (c) => sim(c), false);
      FR(ctx, 30, 30, 12, 12, HSL(0, 65, 52), 2); FT(ctx, '本来は 赤＝異常', 46, 36, 10, { align: 'left', color: '#555' });
      FR(ctx, 150, 30, 12, 12, HSL(95, 42, 50), 2); FT(ctx, '緑＝正常', 166, 36, 10, { align: 'left', color: '#555' });
      draw(310, '模様とラベルを足すと誰でも分かる', (c) => sim(c), true);
      FT(ctx, '※赤と緑が見分けにくい場合の見え方を再現しています', 300, 245, 10, { color: '#888' });
    });
  },
  bounceLight() {
    return DD.fig(600, 220, (ctx) => {
      const ball = (cx, bounce) => {
        FR(ctx, cx - 140, 140, 280, 60, HSL(110, 50, 45), 0);
        const g = ctx.createRadialGradient(cx - 25, 70, 6, cx, 95, 60);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#e9e9ef'); g.addColorStop(1, '#7d7f95');
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(cx + 10, 150, 55, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, 95, 52, 0, Math.PI * 2); ctx.fill();
        if (bounce) { ctx.save(); ctx.beginPath(); ctx.arc(cx, 95, 52, 0, Math.PI * 2); ctx.clip(); const b = ctx.createLinearGradient(0, 147, 0, 115); b.addColorStop(0, 'rgba(110,200,90,.65)'); b.addColorStop(1, 'rgba(110,200,90,0)'); ctx.fillStyle = b; ctx.fillRect(cx - 60, 100, 120, 50); ctx.restore(); }
      };
      ball(150, false); ball(450, true);
      A.label(ctx, '反射光なし：のっぺり', 150, 212); A.label(ctx, '芝生の緑が下側に映り、その場にいる感じ', 450, 212);
    });
  },
  focusSat() {
    return DD.fig(600, 240, (ctx) => {
      const draw = (x, allSat) => {
        A.scene(ctx, x, 10, 280, 190, allSat ? { sky: [HSL(200, 90, 60), HSL(190, 90, 70)], sun: HSL(50, 100, 55), far: HSL(280, 80, 55), mid: HSL(120, 90, 45), near: HSL(90, 95, 40), tree: HSL(140, 90, 35), house: HSL(50, 95, 55), roof: HSL(300, 90, 50) } : toneScene(200, 18, 62));
        A.person(ctx, x + 175, 180, 80, HSL(0, 85, 50), { skin: HSL(25, 70, 75) });
      };
      draw(10, true); draw(310, false);
      A.label(ctx, '全部鮮やか：主役が埋もれる', 150, 225, false); A.label(ctx, '背景をおさえて主役だけ鮮やか', 450, 225, true);
    });
  },
  negativeSpace() {
    return DD.fig(600, 240, (ctx) => {
      const draw = (x, tight) => {
        FR(ctx, x, 10, 280, 190, HSL(40, 35, 92), 6);
        const s = tight ? 1.6 : 0.85;
        ctx.save(); ctx.beginPath(); ctx.rect(x, 10, 280, 190); ctx.clip();
        A.apple(ctx, tight ? x + 140 : x + 190, tight ? 110 : 120, 50 * s, HSL(0, 75, 48), HSL(5, 60, 78), HSL(330, 40, 25));
        if (tight) { FT(ctx, '季節のりんご', x + 140, 30, 16, { weight: 900 }); }
        else { FT(ctx, '季節のりんご', x + 30, 60, 18, { weight: 900, align: 'left' }); FT(ctx, '甘くて香りの良い秋の味', x + 30, 84, 10, { align: 'left', color: '#666' }); }
        ctx.restore();
      };
      draw(10, true); draw(310, false);
      A.label(ctx, '余白なし：窮屈で安っぽい', 150, 222, false); A.label(ctx, '余白あり：上品で主役が引き立つ', 450, 222, true);
    });
  },
  cropping() {
    return DD.fig(600, 250, (ctx) => {
      const crop = (x, title, good, y0, y1) => {
        FR(ctx, x, 10, 180, 200, HSL(200, 30, 90), 6);
        ctx.save(); ctx.beginPath(); ctx.rect(x, 10, 180, 200); ctx.clip();
        const sc = 200 / (y1 - y0);
        ctx.translate(x + 90, 10 - y0 * sc); ctx.scale(sc, sc);
        A.person(ctx, 0, 300, 300, HSL(220, 40, 35), { skin: HSL(25, 60, 70), face: true });
        ctx.restore();
        A.label(ctx, title, x + 90, 232, good);
      };
      crop(10, '首で切る：不自然', false, -12, 80);
      crop(210, '胸から上：自然', true, -12, 150);
      crop(410, 'ひざで切る：切断感', false, -12, 238);
    }, '人物は関節（首・ひじ・ひざ・手首）ちょうどで切らないのが基本です。');
  },
  thumbnails() {
    return DD.fig(600, 200, (ctx) => {
      const thumbs = [['三分割', 0.66, 0.66], ['日の丸', 0.5, 0.5], ['対角線', 0.3, 0.75], ['大きく寄る', 0.5, 0.75]];
      thumbs.forEach((t, i) => {
        const x = 12 + i * 148;
        FR(ctx, x, 10, 136, 150, '#f6f4ef', 4); ctx.strokeStyle = '#999'; ctx.lineWidth = 1.5; ctx.strokeRect(x, 10, 136, 150);
        ctx.save(); ctx.beginPath(); ctx.rect(x, 10, 136, 150); ctx.clip();
        ctx.strokeStyle = '#888'; ctx.beginPath(); ctx.moveTo(x, 10 + 150 * (i === 2 ? 0.4 : 0.72)); ctx.lineTo(x + 136, 10 + 150 * (i === 2 ? 0.95 : 0.72)); ctx.stroke();
        A.person(ctx, x + 136 * t[1], 10 + 150 * t[2] + (i === 3 ? 120 : 0), i === 3 ? 240 : 70, '#444', { face: false });
        ctx.restore();
        FT(ctx, t[0], x + 68, 178, 12, { weight: 700 });
      });
    }, 'サムネイル（親指サイズのラフ）を何案も描いて比べると、良い構図が見つかります。');
  },
  zfPattern() {
    return DD.fig(600, 250, (ctx) => {
      // Z型ポスター
      FR(ctx, 30, 10, 200, 210, '#fff', 4); ctx.strokeStyle = '#ccc'; ctx.strokeRect(30, 10, 200, 210);
      FR(ctx, 45, 25, 90, 18, HSL(15, 80, 55), 3); FC(ctx, 195, 45, 22, HSL(200, 60, 55));
      A.lines(ctx, 45, 150, 90, 3, '#bbb', 10); FR(ctx, 150, 180, 65, 26, HSL(15, 80, 55), 13);
      A.arrow(ctx, 60, 60, 190, 60); A.arrow(ctx, 190, 60, 60, 160); A.arrow(ctx, 60, 165, 185, 192);
      FT(ctx, 'Z型：ポスター・チラシ', 130, 238, 12, { weight: 700 });
      // F型
      FR(ctx, 330, 10, 220, 210, '#fff', 4); ctx.strokeStyle = '#ccc'; ctx.strokeRect(330, 10, 220, 210);
      for (let i = 0; i < 4; i++) { FR(ctx, 345, 25 + i * 48, 60, 10, '#555', 2); A.lines(ctx, 345, 41 + i * 48, 190, 2, '#ccc', 8); }
      ctx.fillStyle = 'rgba(226,87,76,.18)'; ctx.fillRect(340, 20, 200, 22); ctx.fillRect(340, 68, 130, 22); ctx.fillRect(340, 20, 30, 190);
      FT(ctx, 'F型：文章の多い資料・Web', 440, 238, 12, { weight: 700 });
    });
  },
  focalCount() {
    return DD.fig(600, 230, (ctx) => {
      const draw = (x, many) => {
        FR(ctx, x, 10, 280, 180, HSL(40, 25, 90), 6);
        for (let i = 0; i < 9; i++) { const cx = x + 30 + (i % 5) * 55 + (i > 4 ? 27 : 0), cy = 60 + Math.floor(i / 5) * 80; FC(ctx, cx, cy, 16, many ? HSL(i * 40, 85, 52) : (i === 6 ? HSL(5, 85, 52) : HSL(40, 10, 70))); }
      };
      draw(10, true); draw(310, false);
      A.label(ctx, '全部が主張：どこを見ればいい？', 150, 212, false); A.label(ctx, '焦点は1つ：すぐ目が行く', 450, 212, true);
    });
  },
  gravity() {
    return DD.fig(600, 230, (ctx) => {
      const draw = (x, low) => {
        FR(ctx, x, 10, 240, 180, HSL(40, 30, 94), 6);
        FR(ctx, x + 20, low ? 130 : 25, 200, 45, HSL(220, 35, 25), 4);
        FC(ctx, x + 120, low ? 75 : 145, 22, HSL(200, 40, 75));
      };
      draw(30, true); draw(330, false);
      A.label(ctx, '重い色が下：安定・落ち着き', 150, 212, true); A.label(ctx, '重い色が上：圧迫感・緊張感', 450, 212);
    });
  },
  layers3() {
    return DD.fig(600, 260, (ctx) => {
      A.scene(ctx, 10, 10, 580, 220, { sky: [HSL(205, 55, 82), HSL(200, 45, 90)], far: HSL(215, 25, 75), mid: HSL(160, 30, 55), near: HSL(110, 40, 38), tree: HSL(120, 35, 30) });
      A.person(ctx, 330, 175, 60, HSL(10, 60, 45), { skin: HSL(25, 60, 70) });
      // 前景の枝
      ctx.strokeStyle = HSL(30, 40, 20); ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(590, 20); ctx.quadraticCurveTo(500, 50, 440, 30); ctx.stroke();
      for (let i = 0; i < 7; i++) { ctx.fillStyle = HSL(110, 45, 22); ctx.beginPath(); ctx.ellipse(460 + i * 18, 40 + (i % 2) * 14, 14, 7, 0.5, 0, Math.PI * 2); ctx.fill(); }
      const tag = (x, y, s) => { FR(ctx, x - 34, y - 11, 68, 22, 'rgba(255,255,255,.85)', 11); FT(ctx, s, x, y, 11, { weight: 700 }); };
      tag(120, 95, '遠景'); tag(330, 200, '中景（主役）'); tag(520, 75, '前景');
      FT(ctx, '手前に何かを少し入れると、一気に奥行きが出る', 300, 250, 11, { color: '#666' });
    });
  },
  motion() {
    return DD.fig(600, 220, (ctx) => {
      FR(ctx, 10, 10, 280, 170, HSL(200, 30, 93), 6); FR(ctx, 310, 10, 280, 170, HSL(200, 30, 93), 6);
      A.person(ctx, 150, 160, 120, HSL(220, 50, 40), { skin: HSL(25, 60, 70) });
      A.person(ctx, 440, 165, 120, HSL(10, 70, 50), { skin: HSL(25, 60, 70), tilt: 0.3, walk: true });
      for (let i = 0; i < 3; i++) FR(ctx, 340, 90 + i * 18, 40 - i * 8, 4, HSL(10, 50, 70), 2);
      A.label(ctx, 'まっすぐ立つ：静止・安定', 150, 202); A.label(ctx, '傾け＋進む方向に空間：動き', 450, 202);
    });
  },
  gridDemo() {
    return DD.fig(600, 280, (ctx) => {
      const draw = (x, grid) => {
        FR(ctx, x, 10, 200, 250, '#fff', 4); ctx.strokeStyle = '#ccc'; ctx.strokeRect(x, 10, 200, 250);
        if (grid) { ctx.fillStyle = 'rgba(47,111,222,.08)'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 16 + i * 43, 26, 38, 218); }
        FR(ctx, x + 16, 26, 168, 90, HSL(200, 45, 70), 3);
        FR(ctx, x + 16, 128, 120, 14, '#333', 2);
        A.lines(ctx, x + 16, 152, 80, 4, '#bbb', 9, 4); A.lines(ctx, x + 102, 152, 82, 4, '#bbb', 9, 4);
        FR(ctx, x + 16, 200, 38, 38, HSL(20, 70, 65), 3); FR(ctx, x + 59, 200, 38, 38, HSL(50, 70, 65), 3); FR(ctx, x + 102, 200, 82, 38, HSL(150, 40, 65), 3);
      };
      draw(60, false); draw(340, true);
      FT(ctx, '完成', 160, 273, 12, { weight: 700 }); FT(ctx, '4カラムのグリッドを表示すると…', 440, 273, 12, { weight: 700 });
    }, 'すべての端がグリッドの線にそろっているので、整って見えます。');
  },
  textOnArt() {
    return DD.fig(600, 250, (ctx) => {
      const draw = (x, good) => {
        A.scene(ctx, x, 10, 280, 200, { sky: [HSL(210, 50, 80), HSL(200, 40, 92)], sun: HSL(45, 90, 70), far: HSL(220, 25, 70), mid: HSL(150, 30, 55), near: HSL(110, 40, 40), tree: HSL(120, 35, 30), house: HSL(30, 40, 75), roof: HSL(5, 60, 50) });
        if (good) { FT(ctx, '春のスケッチ会', x + 20, 45, 22, { weight: 900, align: 'left', color: HSL(220, 40, 20) }); FT(ctx, '4.20 SUN  川辺の森', x + 20, 72, 12, { align: 'left', color: HSL(220, 40, 25), weight: 700 }); }
        else { FT(ctx, '春のスケッチ会', x + 140, 160, 22, { weight: 900, color: '#fff' }); FT(ctx, '4.20 SUN  川辺の森', x + 140, 185, 12, { color: HSL(50, 80, 70), weight: 700 }); }
      };
      draw(10, false); draw(310, true);
      A.label(ctx, '絵の細かい所に文字：読めない', 150, 232, false); A.label(ctx, '空（余白）に文字：読めて絵も活きる', 450, 232, true);
    });
  },
});

/* ---------- 各節に図を割り当てる ---------- */
(() => {
  const map = {
    c1: { '光と色': 'appleLight', '実務での注意': 'screenVsPrint', '色の3属性': 'attributes3' },
    c2: { '距離で決まる関係': 'distancePairs' },
    c3: { 'トーンが持つ印象': 'toneMoods', '使い方': 'toneThemes' },
    c4: { 'デザインへの活かし方': 'textOnBg' },
    c5: { '色の役割を決める': 'roles70255', '技法の選び方': 'schemeApplied' },
    c6: { '色が与える感情': 'emotions', '色の連想と業種': 'associations', '色だけに頼らない': 'colorblind' },
    c7: { '環境光と反射光': 'bounceLight', '彩度と明度の配分': 'focusSat' },
    k1: { '余白（ネガティブスペース）': 'negativeSpace', 'トリミング': 'cropping' },
    k2: { '型の使い方': 'thumbnails' },
    k3: { '目は「強いもの」から動く': 'zfPattern', '焦点はいくつ？': 'focalCount' },
    k4: { '上下の重心': 'gravity' },
    k5: { '前景・中景・遠景': 'layers3', '動きを出す': 'motion' },
    k6: { 'グリッドで組む': 'gridDemo', '絵と文字の関係': 'textOnArt' },
  };
  Object.entries(map).forEach(([cid, secs]) => {
    const ch = DD.textbook.find(c => c.id === cid); if (!ch) return;
    ch.sections.forEach(s => { const f = secs[s.h]; if (f) s.fig = s.fig ? [].concat(s.fig, f) : f; });
  });
})();
