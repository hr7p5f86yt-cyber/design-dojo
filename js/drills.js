/* 練習タブ：目と感覚をきたえるドリル */
'use strict';

DD.drills = [
  { id: 'ab', icon: '⚖️', name: '良い・悪いを見抜く', desc: '2つのレイアウトから良い方を選ぶ（10問）', cat: 'g' },
  { id: 'align', icon: '📐', name: '整列ドリル', desc: '指で動かして、見えない線にそろえる', cat: 'g' },
  { id: 'colormatch', icon: '🎨', name: '色合わせ', desc: 'お手本と同じ色をつくる（5問）', cat: 'a' },
  { id: 'value', icon: '🌗', name: '明度当て', desc: '色の明るさをグレーで当てる（5問）', cat: 'a' },
  { id: 'harmony', icon: '🎡', name: '配色ハーモニー', desc: '補色・トライアドなどを色相環で選ぶ（5問）', cat: 'a' },
  { id: 'contrast', icon: '👓', name: '読める？読めない？', desc: '文字と背景のコントラストを判定（10問）', cat: 'd' },
  { id: 'linespacing', icon: '📝', name: '行間ドリル', desc: '本文と見出しの読みやすい行間を体で覚える（4問）', cat: 'd' },
  { id: 'tone', icon: '🧪', name: 'トーン当て', desc: '色を見て、PCCSのトーンを答える（10問）', cat: 'a' },
  { id: 'illusion', icon: '👁', name: '色の錯覚（対比）', desc: '背景にだまされずに明るさを比べる（8問）', cat: 'a' },
  { id: 'comptype', icon: '🖼', name: '構図の型当て', desc: '絵を見て、何構図かを答える（10問）', cat: 'k' },
  { id: 'focal', icon: '📍', name: '主役の配置', desc: '向きと三分割を意識して主役を置く（5問）', cat: 'k' },
  { id: 'balance', icon: '⚖', name: '視覚的バランス', desc: '重さの違う形を置いて画面を釣り合わせる（5問）', cat: 'k' },
];

DD.tabs.drill = {
  title: '練習',
  render(el) {
    const prog = DD.progress.get();
    el.appendChild(DD.h('<p class="muted">毎日1つずつ、数分でできるドリルです。スコアは端末に保存されます。</p>'));
    const groups = [['g', '🧩 レイアウト・原則'], ['a', '🎨 色彩'], ['k', '🖼 構図'], ['d', '📊 文字・資料']];
    groups.forEach(([cat, label]) => {
    el.appendChild(DD.h(`<h3>${label}</h3>`));
    const g = DD.h('<div class="grid"></div>');
    DD.drills.filter(d => d.cat === cat).forEach(d => {
      const s = prog.drills[d.id];
      const t = DD.h(`<button class="tile"><b>${d.icon} ${DD.esc(d.name)}</b><span class="muted">${DD.esc(d.desc)}</span>
        <span class="small">${s ? `最高 ${s.best}点・${s.plays}回` : '未挑戦'}</span></button>`);
      t.onclick = () => DD.openDrill(d.id);
      g.appendChild(t);
    });
    el.appendChild(g);
    });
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

/* ---------- トーン当て ---------- */
DD.drillImpl.tone = (el, finish) => {
  const N = 10; let n = 0, correct = 0;
  const round = () => {
    const t = DD.pick(DD.tones), hue = DD.randi(0, 359);
    const col = DD.color.hsl(hue, DD.clamp(t.s + DD.rand(-4, 4), 0, 100), DD.clamp(t.l + DD.rand(-3, 3), 0, 100));
    const opts = DD.shuffle([t, ...DD.shuffle(DD.tones.filter(x => x !== t)).slice(0, 3)]);
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">この色のトーンは？</span></div>
      <div class="swatch" style="background:${col};height:140px;margin:8px 0"></div><div id="opts"></div><div id="fb"></div>`;
    opts.forEach(o => {
      const b = DD.h(`<button class="btn quiz-opt"><b>${o.id}</b>　${DD.esc(o.ja)}</button>`);
      b.onclick = () => {
        if (el.dataset.lock) return; el.dataset.lock = 1;
        const ok = o === t; if (ok) correct++;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) DD.$$('#opts button', el)[opts.indexOf(t)].classList.add('right');
        const same = DD.tones.map(x => `<span title="${x.ja}" style="display:inline-block;width:34px;height:26px;border-radius:5px;background:${DD.color.hsl(hue, x.s, x.l)};${x === t ? 'outline:3px solid var(--accent)' : ''}"></span>`).join(' ');
        DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:8px"><b>${ok ? '⭕ 正解' : '✖ 残念'}：${t.id} ${DD.esc(t.ja)}</b><p class="small">印象：${t.feel}</p><p class="small muted">同じ色相の12トーン（枠が正解）</p><div>${same}</div>
          <button class="btn primary" id="nx" style="margin-top:10px">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
        DD.$('#nx', el).onclick = () => { delete el.dataset.lock; n++; if (n < N) round(); else finish(correct / N * 100, '<p class="small">トーンを見分けられると、配色の「印象」をねらって作れるようになります。教科書「色彩3. トーン」もどうぞ。</p>'); };
      };
      DD.$('#opts', el).appendChild(b);
    });
  };
  round();
};

/* ---------- 色の錯覚（明度対比） ---------- */
DD.drillImpl.illusion = (el, finish) => {
  const N = 8; let n = 0, correct = 0;
  const round = () => {
    const kind = DD.pick(['light', 'light', 'hue']);
    const hue = DD.randi(0, 359), baseL = DD.randi(40, 62);
    const r = Math.random(); const diff = r < 0.4 ? 0 : (r < 0.7 ? 1 : -1) * DD.randi(4, 8);
    const darkLeft = Math.random() < 0.5;
    const bgA = kind === 'light' ? DD.color.hsl(hue, 10, 10) : DD.color.hsl(hue + 150, 70, 40);
    const bgB = kind === 'light' ? DD.color.hsl(hue, 10, 92) : DD.color.hsl(hue + 30, 70, 75);
    // 背景が暗い側にある四角は明るく見えるので、実際は暗くする方向に差をつけて惑わせる
    const lA = baseL + diff, lB = baseL;
    const cA = DD.color.hsl(hue, 35, lA), cB = DD.color.hsl(hue, 35, lB);
    const L = darkLeft ? [bgA, cA] : [bgB, cB], R = darkLeft ? [bgB, cB] : [bgA, cA];
    const ans = Math.abs(lA - lB) < 0.5 ? 'same' : ((darkLeft ? lA > lB : lB > lA) ? 'left' : 'right');
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">真ん中の四角、明るいのはどっち？</span></div>
      <div style="display:flex;gap:0;margin:8px 0;border-radius:12px;overflow:hidden">
        <div style="flex:1;height:170px;background:${L[0]};display:flex;align-items:center;justify-content:center"><div style="width:70px;height:70px;background:${L[1]}"></div></div>
        <div style="flex:1;height:170px;background:${R[0]};display:flex;align-items:center;justify-content:center"><div style="width:70px;height:70px;background:${R[1]}"></div></div></div>
      <div class="row"><button class="btn" data-a="left">左が明るい</button><button class="btn" data-a="same">同じ</button><button class="btn" data-a="right">右が明るい</button></div><div id="fb"></div>`;
    DD.$$('[data-a]', el).forEach(b => b.onclick = () => {
      if (el.dataset.lock) return; el.dataset.lock = 1;
      const ok = b.dataset.a === ans; if (ok) correct++;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:8px"><b>${ok ? '⭕ 正解' : '✖ 残念'}：${{ left: '左が明るい', right: '右が明るい', same: 'まったく同じ色' }[ans]}</b>
        <div class="row" style="margin:8px 0"><div style="width:70px;height:50px;background:${L[1]}"></div><div style="width:70px;height:50px;background:${R[1]}"></div><span class="small muted">背景をはずして並べるとこうなります</span></div>
        <p class="small">${kind === 'light' ? '暗い背景の上の色は明るく、明るい背景の上の色は暗く見えます（明度対比）。' : '背景の色によって明るさや色みの感じ方が変わります（色相対比・明度対比）。'}色を選ぶときは、実際に置く背景の上で確認しましょう。</p>
        <button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { delete el.dataset.lock; n++; if (n < N) round(); else finish(correct / N * 100); };
    });
  };
  round();
};

/* ---------- 構図の型当て ---------- */
DD.drillImpl.comptype = (el, finish) => {
  const N = 10; let n = 0, correct = 0;
  const keys = Object.keys(DD.compDraw);
  const round = () => {
    const k = DD.pick(keys), hue = DD.randi(0, 359), C = DD.compDraw[k];
    const opts = DD.shuffle([k, ...DD.shuffle(keys.filter(x => x !== k)).slice(0, 3)]);
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b><span class="muted small">これは何構図？</span></div><div id="pic" style="margin:8px 0"></div><div id="opts"></div><div id="fb"></div>`;
    const c = DD.canvas(330, 240); c.style.width = '100%'; c.style.maxWidth = '420px'; c.style.height = 'auto'; c.style.borderRadius = '10px';
    DD.$('#pic', el).appendChild(c);
    const draw = (g) => { const ctx = c.getContext('2d'); ctx.save(); ctx.clearRect(0, 0, 330, 240); C.draw(ctx, 330, 240, hue, g); ctx.restore(); };
    draw(false);
    opts.forEach(o => {
      const b = DD.h(`<button class="btn quiz-opt">${DD.esc(DD.compDraw[o].name)}</button>`);
      b.onclick = () => {
        if (el.dataset.lock) return; el.dataset.lock = 1;
        const ok = o === k; if (ok) correct++;
        b.classList.add(ok ? 'right' : 'wrong'); if (!ok) DD.$$('#opts button', el)[opts.indexOf(k)].classList.add('right');
        draw(true);
        DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:8px"><b>${ok ? '⭕ 正解' : '✖ 残念'}：${DD.esc(C.name)}</b><p class="small">${DD.esc(C.desc)}</p><button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
        DD.$('#nx', el).onclick = () => { delete el.dataset.lock; n++; if (n < N) round(); else finish(correct / N * 100, '<p class="small">好きなイラストや写真を見たとき「何構図かな？」と考えるクセをつけると、構図の引き出しが増えます。</p>'); };
      };
      DD.$('#opts', el).appendChild(b);
    });
  };
  round();
};

/* ---------- 主役の配置 ---------- */
DD.drillImpl.focal = (el, finish) => {
  const N = 5; let n = 0; const scores = [];
  const W = 360, H = 250;
  const round = () => {
    const dir = DD.pick([1, -1]); // 1=右向き
    const kind = DD.pick(['bird', 'person', 'boat']);
    const hue = DD.randi(0, 359);
    const hz = kind === 'boat' ? H * DD.pick([2 / 3, 1 / 3]) : H * 2 / 3;
    let sx = W / 2 + DD.rand(-30, 30), sy = kind === 'bird' ? H * 0.3 : hz - 18;
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b></div>
      <p class="small">${{ bird: '空を飛ぶ鳥', person: '歩いている人', boat: '進んでいる船' }[kind]}（${dir > 0 ? '右' : '左'}向き）を、動きが感じられる位置へドラッグしてください。</p>
      <div class="canvas-wrap" id="st"></div><div class="row" style="margin-top:8px"><button class="btn primary" id="ok">決定</button></div><div id="fb"></div>`;
    const c = DD.canvas(W, H); c.style.width = '100%'; c.style.maxWidth = W + 'px'; c.style.height = 'auto';
    DD.$('#st', el).appendChild(c);
    let showIdeal = null;
    const draw = () => {
      const ctx = c.getContext('2d');
      ctx.fillStyle = DD.color.hsl(hue, 45, 86); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = kind === 'boat' ? DD.color.hsl(210, 45, 50) : DD.color.hsl(hue + 90, 30, 55); ctx.fillRect(0, hz, W, H - hz);
      if (showIdeal) {
        ctx.strokeStyle = 'rgba(226,60,60,.7)'; ctx.setLineDash([4, 3]); ctx.beginPath();
        [1, 2].forEach(k => { ctx.moveTo(W * k / 3, 0); ctx.lineTo(W * k / 3, H); ctx.moveTo(0, H * k / 3); ctx.lineTo(W, H * k / 3); }); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(46,157,91,.35)'; ctx.beginPath(); ctx.arc(showIdeal.x, showIdeal.y, 18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save(); ctx.translate(sx, sy); ctx.scale(dir, 1);
      ctx.fillStyle = '#2a2a33';
      if (kind === 'bird') { ctx.beginPath(); ctx.moveTo(-16, -4); ctx.quadraticCurveTo(-6, -14, 0, -2); ctx.quadraticCurveTo(6, -14, 16, -4); ctx.quadraticCurveTo(6, -6, 0, 2); ctx.quadraticCurveTo(-6, -6, -16, -4); ctx.fill(); ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(20, -2); ctx.lineTo(14, 0); ctx.fill(); }
      if (kind === 'person') { ctx.beginPath(); ctx.arc(0, -30, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-4, -23, 8, 16); ctx.lineWidth = 4; ctx.strokeStyle = '#2a2a33'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, 10); ctx.moveTo(0, -8); ctx.lineTo(-6, 10); ctx.moveTo(0, -20); ctx.lineTo(8, -10); ctx.stroke(); }
      if (kind === 'boat') { ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.lineTo(14, 10); ctx.lineTo(-18, 10); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -30); ctx.lineTo(16, -4); ctx.fill(); }
      ctx.fillStyle = '#e2574c'; ctx.beginPath(); ctx.moveTo(26, -10); ctx.lineTo(36, -10); ctx.lineTo(36, -14); ctx.lineTo(44, -8); ctx.lineTo(36, -2); ctx.lineTo(36, -6); ctx.lineTo(26, -6); ctx.fill();
      ctx.restore();
    };
    let drag = false;
    c.onpointerdown = (e) => { const p = DD.pointer(c, e); if (Math.hypot(p.x - sx, p.y - sy) < 50) { drag = true; c.setPointerCapture(e.pointerId); } };
    c.onpointermove = (e) => { if (!drag) return; const p = DD.pointer(c, e); sx = DD.clamp(p.x, 10, W - 10); sy = kind === 'bird' ? DD.clamp(p.y, 10, hz - 10) : sy; draw(); };
    c.onpointerup = () => { drag = false; };
    draw();
    DD.$('#ok', el).onclick = () => {
      const ix = dir > 0 ? W / 3 : W * 2 / 3;
      const iy = kind === 'bird' ? H / 3 : sy;
      showIdeal = { x: ix, y: iy };
      const d = Math.hypot(sx - ix, (sy - iy) * 0.8);
      const sc = DD.clamp(100 - d * 1.4, 0, 100); scores.push(sc);
      draw(); DD.$('#ok', el).disabled = true;
      const behind = dir > 0 ? sx > W / 2 : sx < W / 2;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:8px"><b>${Math.round(sc)}点</b>
        <p class="small">${behind ? '向いている側の空間が狭く、窮屈で「もうすぐ画面から出てしまう」感じになっています。' : '向いている側に空間があり、動きが感じられます。'}緑の円が目安（三分割線の上で、進む方向に空間が残る位置）です。${kind === 'boat' ? ' 水平線も三分割線にそろえてあります。' : ''}</p>
        <button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < N) round(); else finish(scores.reduce((a, b) => a + b, 0) / N); };
    };
  };
  round();
};

/* ---------- 視覚的バランス ---------- */
DD.drillImpl.balance = (el, finish) => {
  const N = 5; let n = 0; const scores = [];
  const W = 360, H = 230, CX = W / 2, BASE = 170;
  const weightOf = (o) => o.r * o.r * (0.35 + 0.65 * o.dark) * (1 + o.sat * 0.5);
  const round = () => {
    let A, B, id0;
    do {
      A = { r: DD.randi(22, 40), dark: DD.rand(0.3, 1), sat: Math.random() < 0.5 ? 1 : 0, x: CX - DD.randi(40, 110) };
      B = { r: DD.randi(14, 34), dark: DD.rand(0.2, 1), sat: Math.random() < 0.5 ? 1 : 0, x: CX + 40 };
      id0 = CX + weightOf(A) * (CX - A.x) / weightOf(B);
    } while (id0 < CX + 30 || id0 > W - 30);
    const hue = DD.randi(0, 359);
    const colOf = (o) => o.sat ? DD.color.hsl(hue, 85, 70 - o.dark * 40) : DD.color.gray(92 - o.dark * 80);
    let tilt = 0, ideal = null;
    el.innerHTML = `<div class="row between"><b>${n + 1} / ${N}</b></div>
      <p class="small">右の形を左右にドラッグして、中央の支点で釣り合う位置に置いてください（大きさ・暗さ・鮮やかさが重さになります）。</p>
      <div class="canvas-wrap" id="st"></div><div class="row" style="margin-top:8px"><button class="btn primary" id="ok">決定</button></div><div id="fb"></div>`;
    const c = DD.canvas(W, H); c.style.width = '100%'; c.style.maxWidth = W + 'px'; c.style.height = 'auto';
    DD.$('#st', el).appendChild(c);
    const draw = () => {
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#bbb'; ctx.beginPath(); ctx.moveTo(CX, BASE); ctx.lineTo(CX - 14, BASE + 30); ctx.lineTo(CX + 14, BASE + 30); ctx.fill();
      ctx.save(); ctx.translate(CX, BASE); ctx.rotate(tilt);
      ctx.fillStyle = '#666'; ctx.fillRect(-W / 2 + 10, -3, W - 20, 4);
      if (ideal != null) { ctx.fillStyle = 'rgba(46,157,91,.3)'; ctx.beginPath(); ctx.arc(ideal - CX, -3 - B.r, B.r, 0, Math.PI * 2); ctx.fill(); }
      [A, B].forEach(o => { ctx.fillStyle = colOf(o); ctx.beginPath(); ctx.arc(o.x - CX, -3 - o.r, o.r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#0002'; ctx.stroke(); });
      ctx.restore();
    };
    let drag = false;
    c.onpointerdown = (e) => { const p = DD.pointer(c, e); if (Math.abs(p.x - B.x) < B.r + 20) { drag = true; c.setPointerCapture(e.pointerId); } };
    c.onpointermove = (e) => { if (!drag) return; B.x = DD.clamp(DD.pointer(c, e).x, CX + 5, W - 20); draw(); };
    c.onpointerup = () => { drag = false; };
    draw();
    DD.$('#ok', el).onclick = () => {
      const mA = weightOf(A) * (CX - A.x), mB = weightOf(B) * (B.x - CX);
      ideal = CX + mA / weightOf(B);
      const err = Math.abs(mB - mA) / mA;
      const sc = DD.clamp(100 - err * 120, 0, 100); scores.push(sc);
      const target = DD.clamp((mB - mA) / mA * 0.25, -0.25, 0.25);
      DD.$('#ok', el).disabled = true;
      const t0 = performance.now();
      const anim = (t) => { const k = Math.min(1, (t - t0) / 600); tilt = target * (1 - Math.pow(1 - k, 3)); draw(); if (k < 1) requestAnimationFrame(anim); };
      requestAnimationFrame(anim);
      const outside = ideal > W - 20;
      DD.$('#fb', el).innerHTML = `<div class="card" style="margin-top:8px"><b>${Math.round(sc)}点</b>
        <p class="small">${outside ? '右の形が軽すぎて、画面の端まで離しても釣り合いません。こういうときは右の要素を大きく・暗く・鮮やかにします。' : `緑の円が釣り合う位置です。${mB > mA ? '右側が重すぎました。' : '右側が軽すぎました。'}`}<br>重い物は中心近く、軽い物は遠くに置くと、非対称でも安定して見えます。</p>
        <button class="btn primary" id="nx">${n + 1 < N ? '次へ' : '結果へ'}</button></div>`;
      DD.$('#nx', el).onclick = () => { n++; if (n < N) round(); else finish(scores.reduce((a, b) => a + b, 0) / N); };
    };
  };
  round();
};
