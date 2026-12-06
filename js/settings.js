/* 設定タブ：AI（Gemini）・バックアップ・アプリ情報 */
'use strict';

DD.tabs.settings = {
  title: '設定',
  render(el) {
    el.innerHTML = `
      <div class="card">
        <b>🤖 AI（Gemini API・無料枠）</b>
        <p class="small muted">AI講評・お題作成・質問に使います。キーは<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>で無料で作れます。キーはこの端末の中にだけ保存され、GitHubなどには送られません。iPhoneとiPadそれぞれで登録してください。</p>
        <label class="field">APIキー</label>
        <input type="password" id="key" placeholder="AIza..." autocomplete="off" value="${DD.esc(DD.ai.key)}">
        <label class="field">モデル</label>
        <div class="row" style="flex-wrap:nowrap"><input type="text" id="model" value="${DD.esc(DD.ai.model)}"><button class="btn sm" id="list">一覧を取得</button></div>
        <select id="models" hidden style="margin-top:6px"></select>
        <div class="row" style="margin-top:10px"><button class="btn primary" id="save">保存</button><button class="btn" id="test">接続テスト</button><button class="btn" id="clear">キーを削除</button></div>
        <p class="small" id="msg"></p>
        <p class="small muted">無料枠には1分・1日あたりの回数制限があります。制限に達したら少し待つか、「一覧を取得」でflash-liteなど軽いモデルに切り替えてください。無料枠で送った内容はGoogleのサービス改善に使われる場合があるので、仕事の機密情報は入れないでください。</p>
      </div>

      <div class="card">
        <b>💾 バックアップ</b>
        <p class="small muted">作品・進み具合はこの端末のブラウザ内に保存されています。iPhoneとiPadの間でデータを移したいときや、念のための保存に使ってください（APIキーは含まれません）。</p>
        <div class="row"><button class="btn" id="exp">書き出す（.json）</button><button class="btn" id="imp">読み込む</button></div>
        <input type="file" id="impFile" accept="application/json,.json" hidden>
      </div>

      <div class="card">
        <b>📱 ホーム画面に追加</b>
        <p class="small">Safariの共有ボタン →「ホーム画面に追加」で、アプリのように全画面で使えます。一度開けばオフラインでも学習・練習・制作ができます（AIとフォントの初回読み込みにはネットが必要）。</p>
        <p class="small muted">⚠️ Safariは長期間開かないとサイトのデータを消すことがあります。ときどきバックアップを書き出してください。</p>
      </div>

      <div class="card">
        <b>進み具合</b>
        <p class="small" id="stats"></p>
        <button class="btn sm" id="reset" style="color:var(--bad)">学習記録をリセット</button>
      </div>
      <p class="muted small" style="text-align:center">デザイン道場 v${DD.version}</p>`;

    const msg = (t, bad) => { const m = DD.$('#msg', el); m.textContent = t; m.style.color = bad ? 'var(--bad)' : 'var(--good)'; };
    const saveKey = () => {
      DD.store.set('geminiKey', DD.$('#key', el).value.trim());
      DD.store.set('geminiModel', DD.$('#model', el).value.trim() || DD.ai.defaultModel);
    };
    DD.$('#save', el).onclick = () => { saveKey(); msg('保存しました'); };
    DD.$('#clear', el).onclick = () => { DD.store.remove('geminiKey'); DD.$('#key', el).value = ''; msg('削除しました'); };
    DD.$('#test', el).onclick = async () => {
      saveKey(); msg('テスト中…');
      try { const t = await DD.ai.ask([{ text: '「接続OK」とだけ返してください' }], { temperature: 0 }); msg('✅ ' + t.trim().slice(0, 40)); }
      catch (e) { msg(e.message, true); }
    };
    DD.$('#list', el).onclick = async () => {
      saveKey();
      try {
        const ms = await DD.ai.listModels();
        const sel = DD.$('#models', el);
        sel.innerHTML = ms.map(m => `<option ${m === DD.ai.model ? 'selected' : ''}>${m}</option>`).join('');
        sel.hidden = false;
        sel.onchange = () => { DD.$('#model', el).value = sel.value; saveKey(); msg(`モデルを ${sel.value} にしました`); };
        msg(`${ms.length}個のモデルが使えます。flash系がおすすめ（画像も読めて、無料枠が多め）`);
      } catch (e) { msg(e.message, true); }
    };

    DD.$('#exp', el).onclick = async () => {
      const data = { app: 'design-dojo', version: DD.version, at: Date.now(), store: {}, projects: await DD.db.all() };
      DD.store.keys().filter(k => k !== 'geminiKey').forEach(k => { data.store[k] = DD.store.get(k); });
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      DD.downloadBlob(blob, `design-dojo-backup-${new Date().toISOString().slice(0, 10)}.json`);
    };
    DD.$('#imp', el).onclick = () => DD.$('#impFile', el).click();
    DD.$('#impFile', el).onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (data.app !== 'design-dojo') throw new Error();
        if (!confirm(`作品${data.projects.length}件と学習記録を読み込みます。同じ作品は上書きされます。よろしいですか？`)) return;
        Object.entries(data.store || {}).forEach(([k, v]) => DD.store.set(k, v));
        for (const p of data.projects || []) await DD.db.put(p);
        DD.toast('読み込みました'); DD.refresh();
      } catch (e) { DD.toast('このファイルは読み込めませんでした'); }
      ev.target.value = '';
    };

    const p = DD.progress.get();
    const drills = Object.values(p.drills).reduce((a, d) => a + d.plays, 0);
    DD.$('#stats', el).textContent = `完了レッスン ${Object.keys(p.lessons).length}／${DD.lessons.length}　ドリル挑戦 ${drills}回　連続 ${DD.progress.streak()}日`;
    DD.$('#reset', el).onclick = () => { if (confirm('学習記録（レッスン完了・ドリルの点数）を消しますか？作品は消えません。')) { DD.store.remove('progress'); DD.refresh(); } };
  },
};
