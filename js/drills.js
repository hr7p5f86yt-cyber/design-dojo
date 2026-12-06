/* 練習タブ：目と感覚をきたえるドリル */
'use strict';

DD.drills = [
  { id: 'ab', icon: '⚖️', name: '良い・悪いを見抜く', desc: '2つのレイアウトから良い方を選ぶ（10問）', cat: 'g' },
  { id: 'align', icon: '📐', name: '整列ドリル', desc: '指で動かして、見えない線にそろえる', cat: 'g' },
  { id: 'colormatch', icon: '🎨', name: '色合わせ', desc: 'お手本と同じ色をつくる（5問）', cat: 'a' },
  { id: 'value', icon: '🌗', name: '明度当て', desc: '色の明るさをグレーで当てる（5問）', cat: 'a' },
  { id: 'harmony', icon: '🎡', name: '配色ハーモニー', desc: '補色・トライアドなどを色相環で選ぶ（5問）', cat: 'g' },
  { id: 'contrast', icon: '👓', name: '読める？読めない？', desc: '文字と背景のコントラストを判定（10問）', cat: 'd' },
  { id: 'linespacing', icon: '📝', name: '行間ドリル', desc: '本文と見出しの読みやすい行間を体で覚える（4問）', cat: 'd' },
];

DD.tabs.drill = {
  title: '練習',
  render(el) {
    const prog = DD.progress.get();
    el.appendChild(DD.h('<p class="muted">毎日1つずつ、数分でできるドリルです。スコアは端末に保存されます。</p>'));
    const g = DD.h('<div class="grid"></div>');
    DD.drills.forEach(d => {
      const s = prog.drills[d.id];
      const t = DD.h(`<button class="tile"><b>${d.icon} ${DD.esc(d.name)}</b><span class="muted">${DD.esc(d.desc)}</span>
        <span class="small">${s ? `最高 ${s.best}点・${s.plays}回` : '未挑戦'}</span></button>`);
      t.onclick = () => DD.openDrill(d.id);
      g.appendChild(t);
    });
    el.appendChild(g);
  },
};

DD.openDrill = (id) => {
  const d = DD.drills.find(x => x.id === id);
  DD.push(d.name, (el) => {
    const area = DD.h('<div></div>');
    el.appendChild(area);
    const finish = (score, extra = '') => {
      score = Math.round(DD.clamp(score, 0, 100));
      const rec = DD.progress.drillScore(id, score);
      const cls = score >= 80 ? 'result-good' : score >= 50 ? 'result-mid' : 'result-bad';
      area.innerHTML = '';
      area.appendChild(DD.h(`<div class="card"><div class="score-big ${cls}">${score}点</div>
        <p style="text-align:center" class="muted">最高 ${rec.best}点　/　挑戦 ${rec.plays}回</p>${extra}
        <div class="row" style="justify-content:center"><button class="btn primary" id="again">もう一度</button><button class="btn" id="back">ドリル一覧へ</button></div></div>`));
      DD.$('#again', area).onclick = () => { area.innerHTML = ''; return DD.drillImpl[id](area, finish); };
      DD.$('#back', area).onclick = DD.back;
    };
    return DD.drillImpl[id](area, finish);
  });
};

DD.drillImpl = {};

/* ---------- 良い・悪いを見抜く ---------- */
DD.drillImpl.ab = (el, finish) => {
  const N = 10;
  let n = 0, correct = 0;
  const ids = DD.samples.list.map(s => s.id);
  let queue = DD.shuffle(ids).concat(DD.shuffle(ids)).slice(0, N);
  const missed = [];
  const round = () => {
    el.innerHTML = '';
    const sid = queue[n], s = DD.samples.byId[sid], p = DD.samples.params();
    const goodLeft = Math.random() < 0.5;
    el.appendChild(DD.h(`<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">より良いデザインはどっち？</span></div>`));
    const pick = DD.h('<div class="ab-pick" style="margin-top:8px"><button></button><button></button></div>');
    const [b1, b2] = DD.$$('button', pick);
    b1.appendChild(DD.samples.render(sid, goodLeft, p));
    b2.appendChild(DD.samples.render(sid, !goodLeft, p));
    el.appendChild(pick);
    const fb = DD.h('<div></div>'); el.appendChild(fb);
    const answer = (leftChosen) => {
      if (pick.dataset.done) return; pick.dataset.done = 1;
      const ok = leftChosen === goodLeft;
      if (ok) correct++; else missed.push(s.name);
      (goodLeft ? b1 : b2).classList.add('right');
      if (!ok) (leftChosen ? b1 : b2).classList.add('wrong');
      fb.innerHTML = `<div class="card"><b>${ok ? '⭕ 正解' : '✖ 残念'}：${DD.esc(s.name)}</b><p class="small">${DD.esc(s.good)}</p><p class="small muted">${DD.esc(s.bad)}</p>
        <button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果を見る'}</button></div>`;
      DD.$('#nx', fb).onclick = () => { n++; if (n < N) round(); else finish(correct / N * 100, missed.length ? `<p class="small">見直したい原則：${[...new Set(missed)].map(DD.esc).join('、')}</p>` : ''); };
    };
    b1.onclick = () => answer(true); b2.onclick = () => answer(false);
  };
  round();
};

/* ---------- 整列ドリル ---------- */
DD.drillImpl.align = (el, finish) => {
  const W = 340, H = 460;
  const mode = DD.pick(['left', 'center']);
  const labels = DD.shuffle(['お知らせ', '日時', '会場', '料金', '申し込み', '持ち物', '注意事項']).slice(0, 4);
  const cardW = [200, 150, 230, 170];
  const items = labels.map((t, i) => {
    const w = cardW[i];
    const baseX = mode === 'left' ? 40 : (W - w) / 2;
    return { t, w, h: 56, x: baseX + DD.rand(-28, 28), y: 50 + i * 95 + DD.rand(-22, 22) };
  });
  el.innerHTML = `<p><b>${mode === 'left' ? '左端をそろえて、上下の間隔を均等に' : '中央をそろえて、上下の間隔を均等に'}</b>してください。カードは指で動かせます（吸着なし）。</p>`;
  const c = DD.canvas(W, H); c.style.width = '100%'; c.style.maxWidth = W + 'px'; c.style.height = 'auto';
  const wrap = DD.h('<div class="canvas-wrap"></div>'); wrap.appendChild(c); el.appendChild(wrap);
  const btns = DD.h('<div class="row" style="margin-top:10px"><button class="btn primary" id="ok">採点する</button></div>');
  el.appendChild(btns);
  const ctx = c.getContext('2d');
  let showGuide = false;
  const draw = () => {
    ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, W, H);
    if (showGuide) {
      ctx.strokeStyle = '#e2574c'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
      const gx = mode === 'left' ? avgLeft() : W / 2;
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); ctx.setLineDash([]);
    }
    items.forEach(it => {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9c6bd'; ctx.lineWidth = 1;
      DD.rr(ctx, it.x, it.y, it.w, it.h, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2f6fde'; DD.rr(ctx, it.x, it.y, 5, it.h, 2); ctx.fill();
      ctx.fillStyle = '#222'; ctx.font = '700 15px "Noto Sans JP"'; ctx.textAlign = 'left';
      ctx.fillText(it.t, it.x + 16, it.y + 34);
    });
  };
  const avgLeft = () => items.reduce((a, b) => a + b.x, 0) / items.length;
  let drag = null;
  c.onpointerdown = (e) => {
    const p = DD.pointer(c, e);
    const it = [...items].reverse().find(i => p.x >= i.x && p.x <= i.x + i.w && p.y >= i.y && p.y <= i.y + i.h);
    if (it) { drag = { it, dx: p.x - it.x, dy: p.y - it.y }; c.setPointerCapture(e.pointerId); }
  };
  c.onpointermove = (e) => { if (!drag) return; const p = DD.pointer(c, e); drag.it.x = p.x - drag.dx; drag.it.y = p.y - drag.dy; draw(); };
  c.onpointerup = () => { drag = null; };
  draw();
  DD.samples.ensureFonts().then(draw);
  DD.$('#ok', btns).onclick = () => {
    const xs = items.map(i => mode === 'left' ? i.x : i.x + i.w / 2);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const alignErr = Math.max(...xs.map(x => Math.abs(x - mean)));
    const sorted = [...items].sort((a, b) => a.y - b.y);
    const gaps = sorted.slice(1).map((it, i) => it.y - (sorted[i].y + sorted[i].h));
    const gmean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const gapErr = Math.max(...gaps.map(g => Math.abs(g - gmean)));
    const centerErr = mode === 'center' ? Math.abs(mean - W / 2) : 0;
    const s1 = DD.clamp(100 - alignErr * 6, 0, 100), s2 = DD.clamp(100 - gapErr * 4, 0, 100), s3 = DD.clamp(100 - centerErr * 3, 0, 100);
    const score = mode === 'center' ? s1 * 0.45 + s2 * 0.35 + s3 * 0.2 : s1 * 0.55 + s2 * 0.45;
    showGuide = true; draw();
    finish(score, `<p class="small">揃えのズレ：最大 ${alignErr.toFixed(1)}px　/　間隔のバラつき：最大 ${gapErr.toFixed(1)}px${mode === 'center' ? `　/　画面中央からのズレ ${centerErr.toFixed(1)}px` : ''}<br>1px単位で合わせられるようになると、制作でのズレにも気づけるようになります。</p>`);
    el.prepend(wrap);
  };
};

/* ---------- 色合わせ ---------- */
DD.drillImpl.colormatch = (el, finish) => {
  const N = 5; let n = 0; const scores = [];
  const round = () => {
    const th = DD.randi(0, 359), ts = DD.randi(25, 95), tv = DD.randi(35, 95);
    const target = DD.color.rgbToHex(...DD.color.hsvToRgb(th, ts, tv));
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">右の色を左のお手本に近づけよう</span></div>
      <div class="swatches" style="margin:8px 0"><div class="swatch" style="background:${target}">お手本</div><div class="swatch" id="mine">あなた</div></div>
      <label class="field">色相</label><input type="range" id="h" min="0" max="359" value="${DD.randi(0, 359)}">
      <label class="field">彩度</label><input type="range" id="s" min="0" max="100" value="50">
      <label class="field">明度</label><input type="range" id="v" min="0" max="100" value="60">
      <div class="row" style="margin-top:10px"><button class="btn primary" id="ok">決定</button></div><div id="fb"></div>`;
    const cur = () => DD.color.rgbToHex(...DD.color.hsvToRgb(+DD.$('#h', el).value, +DD.$('#s', el).value, +DD.$('#v', el).value));
    const upd = () => { DD.$('#mine', el).style.background = cur(); };
    DD.$$('input', el).forEach(i => i.oninput = upd); upd();
    DD.$('#ok', el).onclick = () => {
      const de = DD.color.deltaE(target, cur());
      const sc = DD.clamp(100 - de * 2.5, 0, 100); scores.push(sc);
      const [h2, s2, v2] = DD.color.rgbToHsv(...DD.color.hexToRgb(cur()));
      const tips = [];
      let dh = ((h2 - th + 540) % 360) - 180;
      if (Math.abs(dh) > 8 && ts > 15) tips.push(`色相が${dh > 0 ? 'やや先（' + DD.color.hueName(h2) + '寄り）' : 'やや手前'}にずれています（${Math.round(Math.abs(dh))}°）`);
      if (Math.abs(s2 - ts) > 8) tips.push(`彩度が${s2 > ts ? '高すぎ' : '低すぎ'}（${Math.round(Math.abs(s2 - ts))}）`);
      if (Math.abs(v2 - tv) > 6) tips.push(`明度が${v2 > tv ? '明るすぎ' : '暗すぎ'}（${Math.round(Math.abs(v2 - tv))}）`);
      DD.$('#ok', el).disabled = true;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:10px"><b>${Math.round(sc)}点</b>（色差ΔE ${de.toFixed(1)}）<br><span class="small">お手本：色相${th}° 彩度${ts} 明度${tv}　${target}</span>
        <p class="small">${tips.length ? tips.join('<br>') : 'ほぼぴったり！'}</p><button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < N) round(); else finish(scores.reduce((a, b) => a + b, 0) / N, '<p class="small">ΔE（色差）が5以下なら、ほとんど見分けがつかないレベルです。イラストのスポイトに頼らず色を作る練習になります。</p>'); };
    };
  };
  round();
};

/* ---------- 明度当て ---------- */
DD.drillImpl.value = (el, finish) => {
  const N = 5; let n = 0; const scores = [];
  const round = () => {
    const target = DD.color.hsl(DD.randi(0, 359), DD.randi(45, 100), DD.randi(30, 70));
    const L = DD.color.lightness(target);
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">左の色を白黒にしたら、どのくらいの灰色？</span></div>
      <div class="swatches" style="margin:8px 0"><div class="swatch" style="background:${target}">この色</div><div class="swatch" id="g">あなたの灰色</div></div>
      <input type="range" id="v" min="0" max="100" value="50">
      <div class="row between small muted"><span>黒</span><span>白</span></div>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="ok">決定</button></div><div id="fb"></div>`;
    const upd = () => { DD.$('#g', el).style.background = DD.color.gray(+DD.$('#v', el).value); };
    DD.$('#v', el).oninput = upd; upd();
    DD.$('#ok', el).onclick = () => {
      const v = +DD.$('#v', el).value, diff = Math.abs(v - L);
      const sc = DD.clamp(100 - diff * 4, 0, 100); scores.push(sc);
      DD.$('#ok', el).disabled = true;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:10px"><b>${Math.round(sc)}点</b>（正解 L*=${L.toFixed(0)}、あなた ${v}）
        <div class="swatches" style="margin:8px 0"><div class="swatch" style="height:50px;background:${DD.color.gray(L)}">正解の灰色</div><div class="swatch" style="height:50px;background:${DD.color.gray(v)}">あなた</div></div>
        <p class="small">${v > L + 5 ? '実際より明るく感じたようです。鮮やかな色は明るく見えがちです。' : v < L - 5 ? '実際より暗く感じたようです。' : 'いい感覚です！'}</p>
        <button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < N) round(); else finish(scores.reduce((a, b) => a + b, 0) / N, '<p class="small">明度を見抜く力は、イラストの陰影・デザインの読みやすさの両方に効きます。</p>'); };
    };
  };
  round();
};

/* ---------- 配色ハーモニー ---------- */
DD.drillImpl.harmony = (el, finish) => {
  const N = 5; let n = 0; const scores = [];
  const tasks = [
    { name: '補色', targets: [180], hint: '色相環の正反対（180°）' },
    { name: 'トライアドのもう1色', targets: [120, 240], hint: '120°ずつ離れた3色' },
    { name: '分裂補色の1色', targets: [150, 210], hint: '補色の両どなり（150°か210°）' },
    { name: '類似色', targets: [30, 330], hint: 'となり（±30°）' },
  ];
  const round = () => {
    const base = DD.randi(0, 359), task = DD.pick(tasks);
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b></div>
      <p>この色の<b>${task.name}</b>をつくってください。</p>
      <div class="swatches" style="margin:8px 0"><div class="swatch" style="background:${DD.color.hsl(base, 75, 52)}">基準の色</div><div class="swatch" id="mine">あなた</div></div>
      <input type="range" id="h" min="0" max="359" value="${(base + DD.randi(40, 320)) % 360}">
      <div class="row" style="margin-top:10px"><button class="btn primary" id="ok">決定</button><button class="btn sm" id="hint">ヒント</button></div><div id="fb"></div>`;
    const upd = () => { DD.$('#mine', el).style.background = DD.color.hsl(+DD.$('#h', el).value, 75, 52); };
    DD.$('#h', el).oninput = upd; upd();
    DD.$('#hint', el).onclick = () => DD.toast(task.hint);
    DD.$('#ok', el).onclick = () => {
      const h = +DD.$('#h', el).value;
      const off = (h - base + 360) % 360;
      const diff = Math.min(...task.targets.map(t => { const d = Math.abs(off - t); return Math.min(d, 360 - d); }));
      const sc = DD.clamp(100 - diff * 2, 0, 100); scores.push(sc);
      const best = task.targets.map(t => (base + t) % 360);
      DD.$('#ok', el).disabled = true;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:10px"><b>${Math.round(sc)}点</b>（ズレ ${Math.round(diff)}°）
        <div class="row" style="margin:8px 0">${best.map(b => `<span class="badge" style="background:${DD.color.hsl(b, 75, 52)};color:#fff;padding:6px 12px">正解 ${b}°</span>`).join('')}</div>
        <p class="small">${DD.esc(task.hint)}</p><button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < N) round(); else finish(scores.reduce((a, b) => a + b, 0) / N); };
    };
  };
  round();
};

/* ---------- 読める？読めない？ ---------- */
DD.drillImpl.contrast = (el, finish) => {
  const N = 10; let n = 0, correct = 0;
  const round = () => {
    let bg, fg, ratio;
    // 境目付近の問題が多めになるよう調整
    do {
      bg = DD.color.hsl(DD.randi(0, 359), DD.randi(0, 90), DD.randi(10, 95));
      fg = DD.color.hsl(DD.randi(0, 359), DD.randi(0, 90), DD.randi(5, 98));
      ratio = DD.color.contrast(bg, fg);
    } while (ratio < 1.6 || ratio > 12);
    const ok = ratio >= 4.5;
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">本文として十分読みやすい？（基準：コントラスト比4.5以上）</span></div>
      <div style="background:${bg};color:${fg};padding:22px;border-radius:12px;margin:8px 0;line-height:1.7">
      <div style="font-weight:700;font-size:18px">見出しのサンプル</div><div style="font-size:14px">本文の文字はこのくらいの大きさです。小さい文字ほどコントラストが大切です。</div></div>
      <div class="row"><button class="btn primary" id="y">読みやすい</button><button class="btn" id="n">読みにくい</button></div><div id="fb"></div>`;
    const ans = (yes) => {
      DD.$('#y', el).disabled = DD.$('#n', el).disabled = true;
      const right = yes === ok; if (right) correct++;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:10px"><b>${right ? '⭕ 正解' : '✖ 残念'}</b>　コントラスト比 <b>${ratio.toFixed(2)}</b>（${ok ? '基準クリア' : '基準未満'}）
        <p class="small muted">文字色 ${fg} / 背景 ${bg}。4.5以上：本文OK、3以上：大きな見出しならOK、が目安（Webアクセシビリティ基準 WCAG）。</p>
        <button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < N) round(); else finish(correct / N * 100); };
    };
    DD.$('#y', el).onclick = () => ans(true); DD.$('#n', el).onclick = () => ans(false);
  };
  round();
};

/* ---------- 行間ドリル ---------- */
DD.drillImpl.linespacing = (el, finish) => {
  const kinds = DD.shuffle([
    { k: 'body', label: '本文', size: 15, text: 'イラストの展示会を開くことになりました。会場は駅から歩いて5分ほどの小さなギャラリーです。描きためた作品を30点ほど並べる予定なので、ぜひ足を運んでください。', lo: 1.6, hi: 1.85 },
    { k: 'body', label: '本文', size: 13, text: '報告書や企画書の本文は、読む人が疲れないよう適度な行間が必要です。行間が狭いと次の行を見失いやすく、広すぎると文章のまとまりが失われます。', lo: 1.6, hi: 1.85 },
    { k: 'head', label: '大見出し（2行）', size: 30, text: '春の古本市を\nみどり公園で開催', lo: 1.15, hi: 1.4 },
    { k: 'head', label: '大見出し（2行）', size: 34, text: '描くことを、\nもっと自由に。', lo: 1.15, hi: 1.4 },
  ]);
  let n = 0; const scores = [];
  const round = () => {
    const t = kinds[n];
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${kinds.length}</b><span class="badge">${t.label}</span></div>
      <p class="small muted">スライダーで一番読みやすい・きれいに見える行間にしてください（数値は採点後に表示）</p>
      <div id="txt" class="card" style="font-size:${t.size}px;font-weight:${t.k === 'head' ? 900 : 400};white-space:pre-wrap;max-width:${t.k === 'head' ? 420 : 30 * t.size + 30}px">${DD.esc(t.text)}</div>
      <input type="range" id="lh" min="0.9" max="2.6" step="0.01" value="${DD.rand(0.95, 2.5).toFixed(2)}">
      <div class="row" style="margin-top:10px"><button class="btn primary" id="ok">決定</button></div><div id="fb"></div>`;
    const upd = () => { DD.$('#txt', el).style.lineHeight = DD.$('#lh', el).value; };
    DD.$('#lh', el).oninput = upd; upd();
    DD.$('#ok', el).onclick = () => {
      const v = +DD.$('#lh', el).value;
      const diff = v < t.lo ? t.lo - v : v > t.hi ? v - t.hi : 0;
      const sc = DD.clamp(100 - diff * 160, 0, 100); scores.push(sc);
      DD.$('#ok', el).disabled = true;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:10px"><b>${Math.round(sc)}点</b>　あなた：${v.toFixed(2)}倍　目安：${t.lo}〜${t.hi}倍
        <p class="small">${t.k === 'head' ? '大きな見出しは行間を詰めた方がまとまって見えます。' : '和文の本文は1.6〜1.8倍が読みやすい目安です。'}</p>
        <button class="btn primary" id="nx">${n + 1 < kinds.length ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < kinds.length) round(); else finish(scores.reduce((a, b) => a + b, 0) / kinds.length); };
    };
  };
  round();
};
