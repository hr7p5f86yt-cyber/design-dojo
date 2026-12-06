/* 分析タブ：イラストやデザイン画像の構図・明暗・色を分析 */
'use strict';

DD.tabs.analyze = {
  title: '分析',
  render(el) {
    let src = null, work = null; // 作業用canvas（縮小済み）
    el.innerHTML = `
      <p class="muted">描いたイラストや参考にしたいデザインを読み込むと、構図・明暗・色を確認できます。画像は端末の中だけで処理されます（AI講評を使うときだけGeminiに送信）。</p>
      <div class="row"><button class="btn primary" id="pick">🖼 画像を選ぶ</button><button class="btn" id="toEditor" hidden>この画像で制作する</button></div>
      <input type="file" accept="image/*" id="file" hidden>
      <div id="main" hidden>
        <div class="editor" style="margin-top:12px">
          <div><div class="canvas-wrap" id="stage" style="padding:8px"></div></div>
          <div class="stack">
            <div class="panel"><h4>見え方</h4>
              <div class="seg" id="mode"><button data-m="color" class="on">カラー</button><button data-m="gray">白黒</button><button data-m="n3">3階調</button><button data-m="n5">5階調</button><button data-m="sat">彩度</button></div>
              <label class="row" style="margin-top:8px;font-size:13px"><input type="checkbox" id="flip"> 左右反転</label>
              <label class="row" style="font-size:13px"><input type="checkbox" id="blur"> ぼかして見る（目を細めるのと同じ）</label>
              <h4 style="margin-top:10px">構図ガイド</h4>
              <div class="seg" id="guide"><button data-g="none" class="on">なし</button><button data-g="thirds">三分割</button><button data-g="golden">黄金比</button><button data-g="diag">対角線</button><button data-g="center">中心</button></div>
              <p class="small muted" id="modeHelp" style="margin-top:8px"></p>
            </div>
            <div class="panel"><h4>使われている色（多い順）</h4><div id="pal"></div></div>
            <div class="panel"><h4>明るさの分布</h4><canvas id="histo"></canvas><p class="small" id="valueNote"></p></div>
          </div>
        </div>
        <label class="field">AIに伝えたいこと（任意）</label>
        <textarea id="note" placeholder="例：主役の女の子をもっと目立たせたい／夕方の雰囲気を出したい"></textarea>
        <div id="ai"></div>
      </div>`;
    const file = DD.$('#file', el);
    DD.$('#pick', el).onclick = () => file.click();
    let mode = 'color', guide = 'none';
    const help = {
      color: 'そのままの画像です。',
      gray: '白黒にすると明暗（明度）の設計だけが見えます。主役が一番目立っているか確認しましょう。',
      n3: '明・中・暗の3段階（ノータン）。大きな明暗の形がシンプルで、まとまっているほど強い絵になります。',
      n5: '5段階の明暗。中間の階調がどれくらいあるか、明暗のリズムを確認できます。',
      sat: '白いほど鮮やか。鮮やかな部分が主役の近くに集まっていると、視線が集まります。',
    };

    file.onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      src = await DD.shrinkImage(await DD.readFileAsDataURL(f), 1400, 'image/jpeg', 0.9);
      const img = await DD.loadImage(src);
      const s = Math.min(1, 900 / Math.max(img.width, img.height));
      work = document.createElement('canvas'); work.width = Math.round(img.width * s); work.height = Math.round(img.height * s);
      work.getContext('2d').drawImage(img, 0, 0, work.width, work.height);
      DD.$('#main', el).hidden = false; DD.$('#toEditor', el).hidden = false;
      render(); analyze();
      ev.target.value = '';
    };

    const stage = DD.$('#stage', el);
    let view = null;
    const render = () => {
      if (!work) return;
      const w = work.width, h = work.height;
      const maxW = Math.max(240, Math.min(stage.clientWidth - 16, 640)), maxH = window.innerHeight * 0.6;
      const sc = Math.min(maxW / w, maxH / h);
      if (!view) { view = DD.canvas(w, h, w * sc); stage.appendChild(view); }
      view.style.width = w * sc + 'px';
      const ctx = view.getContext('2d');
      const src = work.getContext('2d').getImageData(0, 0, w, h);
      const d = src.data;
      if (mode !== 'color') {
        const C = DD.color;
        for (let i = 0; i < d.length; i += 4) {
          let v;
          if (mode === 'sat') { const hsv = C.rgbToHsv(d[i], d[i + 1], d[i + 2]); v = hsv[1] * 2.55; }
          else {
            const L = 116 * Math.cbrt(Math.max(0.008856, 0.2126 * C.lin(d[i]) + 0.7152 * C.lin(d[i + 1]) + 0.0722 * C.lin(d[i + 2]))) - 16;
            if (mode === 'gray') v = L * 2.55;
            else if (mode === 'n3') v = L < 35 ? 40 : L < 68 ? 140 : 235;
            else v = [25, 80, 135, 190, 245][Math.min(4, Math.floor(L / 20))];
          }
          d[i] = d[i + 1] = d[i + 2] = v;
        }
      }
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; tmp.getContext('2d').putImageData(src, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, w, h);
      if (DD.$('#flip', el).checked) { ctx.translate(w, 0); ctx.scale(-1, 1); }
      if (DD.$('#blur', el).checked) { // 縮小→拡大でぼかす（Safariでも動く方法）
        const k = 28, sm = document.createElement('canvas');
        sm.width = Math.max(4, Math.round(w / k)); sm.height = Math.max(4, Math.round(h / k));
        const sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(tmp, 0, 0, sm.width, sm.height);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sm, 0, 0, w, h);
      } else ctx.drawImage(tmp, 0, 0);
      ctx.restore();
      // ガイド線
      ctx.save(); ctx.strokeStyle = 'rgba(255,45,85,.85)'; ctx.lineWidth = Math.max(1.5, w / 400);
      const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      if (guide === 'thirds') [1, 2].forEach(k => { line(w * k / 3, 0, w * k / 3, h); line(0, h * k / 3, w, h * k / 3); });
      if (guide === 'golden') { const g = 0.382; [g, 1 - g].forEach(k => { line(w * k, 0, w * k, h); line(0, h * k, w, h * k); }); }
      if (guide === 'diag') { line(0, 0, w, h); line(w, 0, 0, h); const s2 = Math.min(w, h); line(0, h, s2, h - s2); line(w, h, w - s2, h - s2); line(0, 0, s2, s2); line(w, 0, w - s2, s2); }
      if (guide === 'center') { line(w / 2, 0, w / 2, h); line(0, h / 2, w, h / 2); }
      ctx.restore();
      DD.$('#modeHelp', el).textContent = help[mode];
    };

    // 色の抽出（k-means）と明度分布
    const analyze = () => {
      const w = work.width, h = work.height;
      const d = work.getContext('2d').getImageData(0, 0, w, h).data;
      const step = Math.max(1, Math.floor(Math.sqrt(w * h / 6000)));
      const px = [];
      const hist = new Array(20).fill(0);
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
        const i = (y * w + x) * 4; if (d[i + 3] < 128) continue;
        const lab = DD.color.rgbToLab(d[i], d[i + 1], d[i + 2]);
        px.push(lab); hist[Math.min(19, Math.floor(lab[0] / 5))]++;
      }
      const K = 7;
      let cent = DD.shuffle(px).slice(0, K).map(p => p.slice());
      let assign = new Array(px.length).fill(0);
      for (let it = 0; it < 12; it++) {
        px.forEach((p, i) => { let b = 0, bd = 1e9; cent.forEach((c, k) => { const dd = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (dd < bd) { bd = dd; b = k; } }); assign[i] = b; });
        const sum = cent.map(() => [0, 0, 0, 0]);
        px.forEach((p, i) => { const s = sum[assign[i]]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; });
        cent = sum.map((s, k) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cent[k]);
      }
      const counts = cent.map((_, k) => assign.filter(a => a === k).length);
      const labToHex = ([L, a, b]) => {
        let y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
        const f = t => t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787;
        x = f(x) * 0.95047; y = f(y); z = f(z) * 1.08883;
        const g = c => { c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return DD.clamp(c, 0, 1) * 255; };
        return DD.color.rgbToHex(g(x * 3.2406 + y * -1.5372 + z * -0.4986), g(x * -0.9689 + y * 1.8758 + z * 0.0415), g(x * 0.0557 + y * -0.2040 + z * 1.0570));
      };
      const total = px.length;
      const raw = cent.map((c, k) => ({ lab: c, hex: labToHex(c), pct: counts[k] / total * 100, L: c[0] })).sort((a, b) => b.pct - a.pct);
      const cols = [];
      raw.forEach(c => { const m = cols.find(o => Math.hypot(o.lab[0] - c.lab[0], o.lab[1] - c.lab[1], o.lab[2] - c.lab[2]) < 8); if (m) m.pct += c.pct; else cols.push(c); });
      cols.splice(0, cols.length, ...cols.filter(c => c.pct > 0.5));
      DD.$('#pal', el).innerHTML = cols.map(c => {
        const [hh, s, v] = DD.color.rgbToHsv(...DD.color.hexToRgb(c.hex));
        return `<div class="row" style="flex-wrap:nowrap;margin:4px 0"><span style="width:34px;height:26px;border-radius:6px;background:${c.hex};border:1px solid var(--line);flex:none"></span>
          <div style="flex:1"><div class="progress"><div style="width:${c.pct}%;background:${c.hex}"></div></div>
          <span class="small muted">${c.hex}　${c.pct.toFixed(0)}%　${s < 12 ? '無彩色' : DD.color.hueName(hh)}・彩度${Math.round(s)}・明度${Math.round(c.L)}</span></div></div>`;
      }).join('') + `<button class="btn sm" id="copyPal" style="margin-top:6px">この色をパレットとして使う</button>`;
      DD.$('#copyPal', el).onclick = () => { DD.store.set('analyzedPalette', cols.slice(0, 6).map(c => c.hex)); DD.toast('保存しました。「この画像で制作する」で使えます'); };
      // ヒストグラム
      const hc = DD.$('#histo', el); const HW = 260, HH = 70;
      const hcan = DD.canvas(HW, HH); hc.replaceWith(hcan); hcan.id = 'histo'; hcan.style.width = '100%';
      const hx = hcan.getContext('2d'); const mx = Math.max(...hist);
      hist.forEach((v, i) => { hx.fillStyle = DD.color.gray(i * 5 + 2.5); hx.fillRect(i * HW / 20, HH - v / mx * (HH - 4), HW / 20 - 1, v / mx * (HH - 4)); });
      const dark = hist.slice(0, 7).reduce((a, b) => a + b, 0) / total, light = hist.slice(14).reduce((a, b) => a + b, 0) / total, mid = 1 - dark - light;
      let note = `暗 ${Math.round(dark * 100)}%・中 ${Math.round(mid * 100)}%・明 ${Math.round(light * 100)}%。`;
      if (mid > 0.7) note += '中間の明るさに集中していて、全体がぼんやり見えるかもしれません。一番暗い所と明るい所を主役の近くに作ると締まります。';
      else if (Math.max(dark, light) > 0.6) note += `${dark > light ? '暗い' : '明るい'}部分が大半を占める、キーがはっきりした絵です（${dark > light ? 'ローキー' : 'ハイキー'}）。`;
      else note += '明暗のバランスが取れています。3階調表示で大きな形がまとまっているか確認しましょう。';
      DD.$('#valueNote', el).textContent = note;
    };

    DD.$$('#mode button', el).forEach(b => b.onclick = () => { mode = b.dataset.m; DD.$$('#mode button', el).forEach(x => x.classList.toggle('on', x === b)); render(); });
    DD.$$('#guide button', el).forEach(b => b.onclick = () => { guide = b.dataset.g; DD.$$('#guide button', el).forEach(x => x.classList.toggle('on', x === b)); render(); });
    DD.$('#flip', el).onchange = render; DD.$('#blur', el).onchange = render;

    DD.$('#toEditor', el).onclick = () => DD.choosePreset(async (p) => {
      const proj = DD.newProject(p, 'イラストの告知');
      const pal = DD.store.get('analyzedPalette', null); if (pal) proj.palette = pal;
      const img = await DD.loadImage(src);
      const s = Math.max(p.w / img.width, p.h / img.height) * 0.8;
      proj.elements.push({ id: DD.uid(), type: 'image', src, x: Math.round((p.w - img.width * s) / 2), y: Math.round((p.h - img.height * s) / 2), w: Math.round(img.width * s), h: Math.round(img.height * s), radius: 0, opacity: 1 });
      DD.go('create'); DD.openEditor(proj);
    });

    DD.ai.panel(DD.$('#ai', el), 'AIにイラスト／画像の講評をもらう', async () => {
      const img = await DD.shrinkImage(src, 1024, 'image/jpeg', 0.85);
      const note = DD.$('#note', el).value.trim();
      return [{ image: img }, { text:
`この画像（イラストまたはデザイン）を、デザインの原則の観点から講評してください。
${note ? `作者の希望：${note}` : ''}
観点：①構図（三分割・視線誘導・余白）②明暗（白黒にしたときの主役の目立ち方、明暗の大きな形）③配色（ベース・メイン・アクセント、彩度のコントロール）④主役と脇役の対比。
構成：
## 第一印象（2文）
## 良いところ
## 改善のヒント（優先度順に最大3つ。どこを・どうするか具体的に）
## 練習のすすめ（このアプリのドリル：色合わせ／明度当て／配色ハーモニー／整列 のどれが合うか1つ）` }];
    }, { system: DD.ai.system });

    const onResize = () => render();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  },
};
