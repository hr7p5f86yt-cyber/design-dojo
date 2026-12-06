/* Gemini API（無料枠）との連携。APIキーはこの端末のlocalStorageにだけ保存する */
'use strict';

DD.ai = {
  defaultModel: 'gemini-2.5-flash',
  get key() { return DD.store.get('geminiKey', ''); },
  get model() { return DD.store.get('geminiModel', this.defaultModel) || this.defaultModel; },
  get enabled() { return !!this.key; },

  // parts: [{text}, {image:'data:image/png;base64,...'}]
  async ask(parts, opt = {}) {
    if (!this.key) throw new Error('設定タブでGeminiのAPIキーを登録してください');
    const body = {
      contents: [{ role: 'user', parts: parts.map(p => {
        if (p.image) {
          const m = p.image.match(/^data:(.+?);base64,(.*)$/);
          return { inline_data: { mime_type: m[1], data: m[2] } };
        }
        return { text: p.text };
      }) }],
      generationConfig: { temperature: opt.temperature ?? 0.7 },
    };
    if (opt.system) body.systemInstruction = { parts: [{ text: opt.system }] };
    if (opt.json) body.generationConfig.responseMimeType = 'application/json';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.key },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw new Error('通信できませんでした。ネット接続を確認してください');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data.error?.message || res.statusText;
      if (res.status === 429) throw new Error('無料枠の回数制限に達しました。少し時間をおいて試してください');
      if (res.status === 400 && /API key/i.test(msg)) throw new Error('APIキーが正しくないようです（設定タブで確認）');
      if (res.status === 404) throw new Error(`モデル「${this.model}」が見つかりません。設定タブで「モデル一覧を取得」して選び直してください`);
      throw new Error(`AIエラー(${res.status}): ${msg}`);
    }
    const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!text) throw new Error('AIから返答がありませんでした');
    if (opt.json) {
      const s = text.replace(/^```(json)?/m, '').replace(/```\s*$/m, '');
      try { return JSON.parse(s); } catch (e) { throw new Error('AIの返答を読み取れませんでした。もう一度試してください'); }
    }
    return text;
  },

  async listModels() {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': this.key } });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'モデル一覧を取得できませんでした');
    return (data.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => m.name.replace('models/', ''))
      .filter(n => /gemini/.test(n) && !/embedding|tts|image-generation|live|audio/.test(n));
  },

  // 結果表示用の部品。target要素に「AIに聞く」ボタン＋結果を出す
  panel(target, label, makeParts, opt = {}) {
    const box = DD.h(`<div class="card"><div class="row between"><b>🤖 ${DD.esc(label)}</b><button class="btn sm blue">聞く</button></div><div class="ai-text muted small" style="margin-top:8px"></div></div>`);
    const btn = DD.$('button', box), out = DD.$('.ai-text', box);
    if (!this.enabled) {
      out.innerHTML = 'AI機能を使うには、設定タブでGemini APIキー（無料）を登録してください。';
      btn.disabled = true;
    }
    btn.onclick = async () => {
      btn.disabled = true; out.className = 'ai-text'; out.innerHTML = '<span class="spinner"></span> 考え中…';
      try {
        const parts = await makeParts();
        const text = await this.ask(parts, opt);
        out.innerHTML = DD.md(text);
        if (opt.onResult) opt.onResult(text);
      } catch (e) { out.innerHTML = `<span style="color:var(--bad)">${DD.esc(e.message)}</span>`; }
      btn.disabled = false; btn.textContent = 'もう一度';
    };
    target.appendChild(box);
    return box;
  },

  system: 'あなたは日本のグラフィックデザインとビジネス資料デザインに詳しい、やさしく率直な指導者です。学習者はイラスト（お絵描き）が趣味で、仕事の資料作りにもデザインを活かしたい社会人です。専門用語には短い説明を添え、具体的な数値（px、%、色コード、行間など）で改善策を示してください。褒めるべき点は簡潔に、改善点は優先度の高い順に3つまで。日本語で、見出しと箇条書きで簡潔に答えてください。',
};
