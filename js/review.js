/* お題・自動チェック（ルール採点）・AI講評 */
'use strict';

/* ---------- お題（架空の依頼） ---------- */
DD.briefs = [
  { title: '個展の告知画像', client: '自分（イラスト作家）', purpose: 'SNSで個展の開催を知らせる', target: 'フォロワー・イラスト好き', preset: 'sns', level: 1,
    requirements: ['自分のイラストを1枚大きく使う（画像を読み込む）', '日付と会場がひと目で分かる', '文字はイラストの邪魔をしない位置に'],
    copy: ['イラスト展「ひかり」', '10.3 FRI – 10.12 SUN', 'ギャラリー灯（あかり）', '11:00 – 19:00 / 入場無料'] },
  { title: 'カフェの新メニュー告知', client: '駅前の小さなカフェ', purpose: '季節限定ドリンクを店頭とSNSで告知', target: '20〜40代の常連客', preset: 'sns45', level: 1,
    requirements: ['季節感のある配色', '商品名と価格を目立たせる', '店名ロゴ風の文字を入れる'],
    copy: ['春いちごのラテ', '期間限定 3/1 – 4/30', '¥620（税込）', 'Cafe Komorebi'] },
  { title: '古本市のポスター', client: 'まちの本好き実行委員会', purpose: '地域のイベントの集客', target: '家族連れ・本好きの大人', preset: 'poster', level: 1,
    requirements: ['遠くから見てもイベント名が読める', '日時・場所・料金の情報を整理', 'アクセント色は1色'],
    copy: ['春の古本市', '4.12 SAT – 4.13 SUN', '10:00 – 17:00', 'みどり公園 噴水広場', '入場無料・雨天決行', '主催：まちの本好き実行委員会'] },
  { title: 'スケッチ会の参加者募集チラシ', client: '駅前画材店', purpose: '屋外スケッチ会の参加者を集める', target: '絵を描くのが好きな初心者〜中級者', preset: 'a4', level: 2,
    requirements: ['楽しそうな雰囲気', '持ち物と申し込み方法を分かりやすく', '情報のグループ分け（近接）を意識'],
    copy: ['夏のスケッチ会', '7.20 SUN 9:30〜12:00', '川辺の森キャンプ場', '参加費 500円（画材の貸し出しあり）', '持ち物：スケッチブック・鉛筆・帽子', '申し込み：店頭またはお電話で', '駅前画材店 TEL 000-000-0000'] },
  { title: 'イラストレーターの名刺', client: '自分', purpose: 'イベントで配る名刺', target: '出会った人・依頼をくれそうな人', preset: 'card', level: 2,
    requirements: ['名前（ペンネーム）が主役', 'SNSアカウントとメール', '小さな文字でも読める'],
    copy: ['ペンネーム', 'Illustrator', 'mail@example.com', '@your_account'] },
  { title: '本の表紙（装丁）', client: '小さな出版社', purpose: 'エッセイ集の表紙', target: '30代以上の読書好き', preset: 'poster', level: 3,
    requirements: ['タイトルと著者名', '静かで上品な印象（ジャンプ率低め・余白多め）', '明朝体を使ってみる'],
    copy: ['午後の窓辺で', '日々のことを綴るエッセイ', '山田 みどり'] },
  { title: '業務改善の提案スライド（1枚）', client: '自分の部署', purpose: '会議で改善案を承認してもらう', target: '部長・課長', preset: 'slide', level: 1,
    requirements: ['結論を1文で大きく', '根拠を3つ', '数字を目立たせる'],
    copy: ['承認を1段階減らし、処理時間を40%短縮', '現状：承認3段階で平均6日', '提案：課長承認を廃止し部長承認のみに', '効果：月120時間の工数削減'] },
  { title: '研修資料の表紙スライド', client: '人事部', purpose: '新人研修の資料の表紙', target: '新入社員', preset: 'slide', level: 1,
    requirements: ['タイトル・日付・部署名', 'すっきりした配色', '余白を広めに'],
    copy: ['新入社員研修', 'ビジネスマナー基礎', '2027年4月 / 人事部'] },
  { title: '売上報告のグラフスライド', client: '営業チーム', purpose: '月次報告で伸びた月を伝える', target: 'チームメンバー・上司', preset: 'slide', level: 2,
    requirements: ['四角で簡単な棒グラフを作る', '強調する棒は1本だけアクセント色', '結論をタイトルに書く'],
    copy: ['5月はキャンペーンで売上1.5倍', '1月 42 / 2月 48 / 3月 45 / 4月 51 / 5月 78 / 6月 55（万円）', '出典：営業管理システム'] },
  { title: '社内イベントのお知らせ（A4横）', client: '総務部', purpose: '社内の交流会への参加を呼びかける', target: '全社員', preset: 'a4l', level: 2,
    requirements: ['日時・場所・申し込み期限を整理', '堅すぎず楽しい雰囲気', '掲示しても読める文字サイズ'],
    copy: ['秋の社内交流会', '11月14日（金）18:30〜20:30', '本社3F 大会議室', '軽食・ドリンクあり', '申し込み期限：11月7日（金）', '問い合わせ：総務部 内線1234'] },
];

DD.chooseBrief = () => {
  DD.modal(`<h3 style="margin-top:0">お題を選ぶ</h3>
    <div class="seg" id="cat"><button data-c="g" class="on">グラフィック</button><button data-c="d">資料</button></div>
    <div id="list" style="margin-top:10px"></div>
    <div class="card" style="margin-top:10px"><b>🤖 AIに新しいお題を作ってもらう</b>
      <label class="field">テーマの希望（空欄ならおまかせ）</label><input type="text" id="wish" placeholder="例：猫カフェ、読書会、自分の画集の宣伝">
      <div class="row" style="margin-top:8px"><select id="lv" style="width:auto"><option value="1">やさしい</option><option value="2">ふつう</option><option value="3">むずかしい</option></select>
      <button class="btn blue" id="gen">お題を作る</button></div><div id="aiout" class="small"></div></div>
    <button class="btn" data-close>閉じる</button>`, (body, close) => {
    let cat = 'g';
    const start = (b) => {
      const preset = DD.presets.find(p => p.id === b.preset) || DD.presets[0];
      const proj = DD.newProject(preset, b.title);
      proj.brief = b;
      close(); DD.openEditor(proj);
    };
    const list = () => {
      const L = DD.$('#list', body); L.innerHTML = '';
      DD.briefs.filter(b => (DD.presets.find(p => p.id === b.preset).cat) === cat).forEach(b => {
        const t = DD.h(`<button class="tile" style="width:100%;margin-bottom:8px;min-height:0"><b>${DD.esc(b.title)}</b>
          <span class="muted">${DD.esc(b.client)}｜${DD.esc(DD.presets.find(p => p.id === b.preset).name)}　${'★'.repeat(b.level)}</span></button>`);
        t.onclick = () => start(b);
        L.appendChild(t);
      });
    };
    DD.$$('#cat button', body).forEach(x => x.onclick = () => { cat = x.dataset.c; DD.$$('#cat button', body).forEach(y => y.classList.toggle('on', y === x)); list(); });
    list();
    const gen = DD.$('#gen', body);
    if (!DD.ai.enabled) { gen.disabled = true; DD.$('#aiout', body).textContent = '設定タブでGemini APIキーを登録すると使えます。'; }
    gen.onclick = async () => {
      gen.disabled = true; DD.$('#aiout', body).innerHTML = '<span class="spinner"></span> 作成中…';
      const presets = DD.presets.filter(p => p.cat === cat).map(p => `${p.id}（${p.name}）`).join('、');
      try {
        const b = await DD.ai.ask([{ text:
`デザイン学習用の「架空の制作依頼（お題）」を1つ作ってください。
分野：${cat === 'g' ? 'グラフィックデザイン（チラシ・ポスター・SNS画像・イラストを使った告知など）' : 'ビジネス資料デザイン（スライド・社内文書など）'}
難易度：${['', 'やさしい', 'ふつう', 'むずかしい'][DD.$('#lv', body).value]}
テーマの希望：${DD.$('#wish', body).value || 'おまかせ（日本の日常的な題材）'}
使えるサイズ（presetに入れる値）：${presets}
次のJSON形式だけで答えてください：
{"title":"お題名","client":"依頼主（架空）","purpose":"目的","target":"見る人","preset":"サイズのID","level":1〜3の数字,"requirements":["条件を3〜4個"],"copy":["デザインに入れる文章。1行目がメインタイトル。4〜7行。電話番号などは000-000-0000のような架空のもの"]}` }],
        { json: true, temperature: 1 });
        if (!DD.presets.find(p => p.id === b.preset)) b.preset = cat === 'g' ? 'sns' : 'slide';
        b.level = +b.level || 2; b.requirements = b.requirements || []; b.copy = b.copy || [b.title];
        start(b);
      } catch (e) { DD.$('#aiout', body).innerHTML = `<span style="color:var(--bad)">${DD.esc(e.message)}</span>`; gen.disabled = false; }
    };
  });
};

/* ---------- ルールによる自動チェック ---------- */
DD.checkDesign = (proj) => {
  const W = proj.w, H = proj.h, U = Math.min(W, H), C = DD.color;
  const items = []; // {lv:'good'|'warn'|'bad', text, ids:[]}
  const add = (lv, text, ids = []) => items.push({ lv, text, ids });
  const els = proj.elements.filter(e => !e.hidden);
  const ctx = document.createElement('canvas').getContext('2d');
  const texts = els.filter(e => e.type === 'text' && (e.text || '').trim());
  texts.forEach(e => { e._lines = DD.layoutText(ctx, e); });
  const isSlide = W / H > 1.3 && (proj.preset === 'slide' || proj.preset === 'a4l');

  if (!els.length) { add('bad', 'まだ何も配置されていません。'); return { score: 0, items }; }

  const bleeds = (e) => e.x <= 0 || e.y <= 0 || e.x + e.w >= W || e.y + e.h >= H;
  const big = (e) => e.w * e.h > W * H * 0.6;

  // 1. 画面外
  const outside = els.filter(e => e.type === 'text' && (e.x < 0 || e.y < 0 || e.x + e.w > W + 1 || e.y + e.h > H + 1));
  if (outside.length) add('bad', `文字が作品の外にはみ出しています（${outside.length}か所）。`, outside.map(e => e.id));

  // 2. 余白（文字が端に近すぎる）
  const mNeed = U * 0.05;
  const tight = texts.filter(e => !outside.includes(e) && (e.x < mNeed || e.y < mNeed || W - (e.x + e.w) < mNeed * 0.4 || H - (e.y + e.h) < mNeed));
  if (tight.length) add('warn', `文字が端に近すぎます（${tight.length}か所）。外側の余白は短辺の8%（約${Math.round(U * 0.08)}px）を目安に。`, tight.map(e => e.id));
  else if (texts.length) add('good', '文字のまわりに十分な余白があります。');

  // 3. 整列のニアミス（わずかなズレ）
  const aligners = els.filter(e => !(bleeds(e) && big(e)));
  const near = [];
  const thr = Math.max(3, W * 0.012);
  for (let i = 0; i < aligners.length; i++) for (let j = i + 1; j < aligners.length; j++) {
    const a = aligners[i], b = aligners[j];
    const pairs = [[a.x, b.x], [a.x + a.w / 2, b.x + b.w / 2], [a.x + a.w, b.x + b.w]];
    // 文字は揃え方向の端だけを見る（左揃えの文字の右端は比較しない）
    pairs.forEach(([p, q], k) => {
      if (a.type === 'text' && b.type === 'text') {
        const key = ['left', 'center', 'right'][k];
        if ((a.align || 'left') !== key || (b.align || 'left') !== key) return;
      }
      const d = Math.abs(p - q);
      if (d >= 1 && d < thr) near.push([a.id, b.id, d]);
    });
  }
  if (near.length) add('warn', `「ほぼそろっているけど少しズレている」箇所が${near.length}組あります（${near.slice(0, 3).map(n => n[2].toFixed(0) + 'px').join('、')}…）。スマートガイドでピタッとそろえましょう。`, [...new Set(near.flatMap(n => [n[0], n[1]]))]);
  else if (aligners.length >= 2) add('good', '中途半端なズレはありません。');

  // 4. 揃えの基準線の数
  const lefts = [];
  texts.filter(e => (e.align || 'left') === 'left').forEach(e => { if (!lefts.some(x => Math.abs(x - e.x) < 3)) lefts.push(e.x); });
  if (lefts.length > 3) add('warn', `左揃えの基準線が${lefts.length}本あります。2〜3本にまとめるとすっきりします。`);

  // 5. 書体の数
  const fonts = [...new Set(texts.map(e => e.font))];
  if (fonts.length > 2) add('warn', `書体を${fonts.length}種類使っています。2種類までにしぼり、差は大きさと太さでつけましょう。`);
  else if (texts.length) add('good', `書体は${fonts.length}種類にしぼれています。`);

  // 6. 文字サイズ・ジャンプ率
  if (texts.length >= 2) {
    const sizes = texts.map(e => e.size).sort((a, b) => a - b);
    const kinds = []; sizes.forEach(s => { if (!kinds.some(k => Math.abs(k - s) / k < 0.08)) kinds.push(s); });
    const jump = sizes[sizes.length - 1] / sizes[0];
    if (jump < 1.5) add('warn', `一番大きい文字と小さい文字の比（ジャンプ率）が${jump.toFixed(1)}倍しかありません。主役の文字を2倍以上にすると、何が大事か伝わります。`, texts.filter(e => e.size === sizes[sizes.length - 1]).map(e => e.id));
    else add('good', `ジャンプ率は${jump.toFixed(1)}倍。${jump > 4 ? '元気で目を引く印象です。' : '主役がはっきりしています。'}`);
    if (kinds.length > 4) add('warn', `文字サイズが${kinds.length}段階あります。3〜4段階（見出し・小見出し・本文・注釈）にまとめましょう。`);
  }

  // 7. 小さすぎる文字
  const minSize = isSlide ? H * 0.022 : U * 0.018;
  const tiny = texts.filter(e => e.size < minSize);
  if (tiny.length) add('warn', `小さすぎて読みにくい文字があります（${tiny.length}か所）。${isSlide ? 'スライドでは本文は高さの約1/30（1080pxなら36px）以上が目安。' : `最小でも${Math.round(minSize)}px程度に。`}`, tiny.map(e => e.id));

  // 8. 行間・行の長さ
  texts.forEach(e => {
    const lines = e._lines.length;
    const isBody = e.size <= U * 0.05;
    if (lines >= 2 && isBody && (e.lh || 1.5) < 1.45) add('warn', `本文「${e.text.slice(0, 10)}…」の行間が${e.lh}倍と狭めです（目安1.6〜1.8倍）。`, [e.id]);
    if (lines >= 2 && !isBody && (e.lh || 1.5) > 1.7) add('warn', `見出し「${e.text.slice(0, 10)}…」の行間が広すぎて、まとまりが弱く見えます（目安1.2〜1.4倍）。`, [e.id]);
    const perLine = Math.max(...e._lines.map(l => [...l].length));
    if (isBody && lines >= 2 && perLine > 40) add('warn', `「${e.text.slice(0, 10)}…」は1行が約${perLine}字と長めです。20〜35字に収めると読みやすくなります。`, [e.id]);
  });

  // 9. コントラスト
  const bgUnder = (t) => {
    const cx = t.x + t.w / 2, cy = t.y + Math.min(t.h, t.size * (t.lh || 1.5)) / 2;
    const idx = els.indexOf(t);
    for (let i = idx - 1; i >= 0; i--) {
      const e = els[i];
      if (e.type === 'text' || e.type === 'line') continue;
      if (cx >= e.x && cx <= e.x + e.w && cy >= e.y && cy <= e.y + e.h) {
        if (e.type === 'image') return null;
        if (DD.solidOf(e.fill) && (e.opacity ?? 1) > 0.5) return DD.solidOf(e.fill);
      }
    }
    return proj.bg;
  };
  let onImage = 0, lowC = [];
  texts.forEach(t => {
    const bg = bgUnder(t);
    if (!bg) { onImage++; return; }
    const r = C.contrast(DD.solidOf(t.color) || '#222222', bg);
    const need = t.size >= U * 0.06 ? 3 : 4.5;
    if (r < need) lowC.push([t, r]);
  });
  lowC.forEach(([t, r]) => add(r < 2.5 ? 'bad' : 'warn', `「${t.text.slice(0, 10)}」の文字と背景のコントラスト比が${r.toFixed(1)}です（目安：本文4.5以上、大きな見出し3以上）。`, [t.id]));
  if (texts.length && !lowC.length) add('good', '文字と背景の明るさの差は十分です。');
  if (onImage) add('warn', `画像の上に文字が${onImage}か所あります。白黒にしても読めるか目で確認を（文字の下に半透明の帯を敷くのも有効）。`);

  // 10. 色数
  const cols = [proj.bg];
  els.forEach(e => { [...DD.colorsOf(e.fill), ...DD.colorsOf(e.color), ...(e.strokeW > 0 || e.type === 'line' ? DD.colorsOf(e.stroke) : [])].forEach(c => { if (c && /^#/.test(c)) cols.push(c); }); });
  const groups = []; cols.forEach(c => { if (!groups.some(g => C.deltaE(g, c) < 12)) groups.push(c); });
  const chroma = groups.filter(c => { const [, s, l] = C.rgbToHsl(...C.hexToRgb(c)); return s > 25 && l > 12 && l < 92; });
  if (groups.length > 6) add('warn', `色を${groups.length}色使っています。ベース・メイン・アクセントの3役（＋近い色）にしぼると、まとまりが出ます。`);
  else if (chroma.length > 3) add('warn', `鮮やかな色が${chroma.length}色あります。アクセントは1色にしぼると効果的です。`);
  else add('good', `色数は${groups.length}色。よくしぼれています。`);

  // 11. 文字どうしの重なり
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) {
      const ow = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oh = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ow * oh > Math.min(a.w * a.h, b.w * b.h) * 0.15) add('bad', `文字どうしが重なっています（「${a.text.slice(0, 6)}」と「${b.text.slice(0, 6)}」）。`, [a.id, b.id]);
    }
  }

  // 11b. 近接：すべて同じ間隔で並んでいないか
  const col = [...texts].sort((a, b) => a.y - b.y);
  if (col.length >= 4) {
    const gaps = col.slice(1).map((t, i) => t.y - (col[i].y + col[i].h)).filter(g => g >= 0);
    if (gaps.length >= 3) {
      const mx = Math.max(...gaps), mn = Math.max(1, Math.min(...gaps));
      if (mx / mn < 1.4 && mx < U * 0.08) add('warn', 'すべての文字がほぼ同じ間隔で並んでいます。関係のある情報どうしを近づけ、グループの間を2倍以上あけると構造が伝わります（近接）。', col.map(e => e.id));
      else if (mx / mn >= 2) add('good', '間隔に強弱があり、情報のグループが分かれて見えます。');
    }
  }

  // 11c. 主役の大きさ（グラフィック）
  if (!isSlide && texts.length) {
    const maxS = Math.max(...texts.map(e => e.size));
    if (maxS < U * 0.08) add('warn', `一番大きい文字が${maxS}pxと控えめです。ポスターやSNS画像では、主役の文字を短辺の8%（約${Math.round(U * 0.08)}px）以上にすると遠く・小さい画面でも目に入ります。`, texts.filter(e => e.size === maxS).map(e => e.id));
  }

  // 11d. 配置の偏り・使われていない大きな空き
  const content = els.filter(e => !(bleeds(e) && big(e)));
  if (content.length >= 2) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity, ax = 0, ay = 0, aw = 0;
    content.forEach(e => {
      x1 = Math.min(x1, e.x); y1 = Math.min(y1, e.y); x2 = Math.max(x2, e.x + e.w); y2 = Math.max(y2, e.y + e.h);
      const a = e.w * e.h * (e.type === 'text' ? 1.5 : 1); ax += (e.x + e.w / 2) * a; ay += (e.y + e.h / 2) * a; aw += a;
    });
    const cover = ((x2 - x1) * (y2 - y1)) / (W * H);
    const offY = Math.abs(ay / aw - H / 2) / H, offX = Math.abs(ax / aw - W / 2) / W;
    if (cover < 0.45) add('warn', `要素が作品の${Math.round(cover * 100)}%の範囲に固まっていて、大きな空きが「意図した余白」ではなく「埋め忘れ」に見えるかもしれません。主役を大きくするか、全体に配置を広げましょう。`);
    else if (offY > 0.2 || offX > 0.2) add('warn', `重心が${offY > offX ? (ay / aw < H / 2 ? '上' : '下') : (ax / aw < W / 2 ? '左' : '右')}に偏っています。意図的でなければ、反対側に要素や大きな文字を置いてバランスを取りましょう。`);
  }

  // 12. 資料：文字量
  if (isSlide) {
    const chars = texts.reduce((n, e) => n + (e.text || '').replace(/\s/g, '').length, 0);
    if (chars > 160) add('warn', `スライドの文字数が約${chars}字と多めです。1枚1メッセージを意識して、要点を3つ程度にしぼりましょう。`);
    else if (chars) add('good', `文字量は約${chars}字。スライドとして見やすい量です。`);
  }

  // 13. お題の文章が入っているか
  if (proj.brief && proj.brief.copy) {
    const all = texts.map(e => e.text).join('\n');
    const miss = proj.brief.copy.filter(c => !all.includes(c.slice(0, Math.min(6, c.length))));
    if (miss.length) add('warn', `お題の文章のうち${miss.length}行が見当たりません（「${miss[0].slice(0, 12)}」など）。`);
  }

  const bad = items.filter(i => i.lv === 'bad').length, warn = items.filter(i => i.lv === 'warn').length;
  const score = Math.max(0, Math.round(100 - bad * 14 - warn * 6));
  texts.forEach(e => delete e._lines);
  return { score, items };
};

/* ---------- 講評画面 ---------- */
DD.openReview = (proj) => {
  DD.push('講評', (el) => {
    const res = DD.checkDesign(proj);
    const order = { bad: 0, warn: 1, good: 2 };
    res.items.sort((a, b) => order[a.lv] - order[b.lv]);
    const cls = res.score >= 80 ? 'result-good' : res.score >= 55 ? 'result-mid' : 'result-bad';
    el.innerHTML = `<div class="editor half">
      <div><div class="canvas-wrap" id="pv" style="padding:8px"></div>
        <label class="row small" style="margin-top:6px"><input type="checkbox" id="marks" checked> 指摘箇所に番号を表示</label></div>
      <div><div class="card"><div class="score-big ${cls}">${res.score}<span style="font-size:16px">点</span></div>
        <p class="small muted" style="text-align:center;margin:0">ルールによる自動チェック（目安です）</p></div>
        <div class="card" id="list"></div></div></div>
      <div id="ai"></div><div id="hist"></div>`;
    // 指摘一覧
    const L = DD.$('#list', el);
    let num = 0; const marks = [];
    res.items.forEach(it => {
      const icon = { bad: '❌', warn: '⚠️', good: '⭕' }[it.lv];
      let tag = '';
      if (it.ids.length && it.lv !== 'good') { num++; tag = `<b style="color:var(--accent)">[${num}]</b> `; it.ids.forEach(id => marks.push({ id, n: num })); }
      L.appendChild(DD.h(`<div class="check-item"><span>${icon}</span><span>${tag}${DD.esc(it.text)}</span></div>`));
    });
    // プレビュー
    const pv = DD.$('#pv', el);
    const maxW = Math.min(pv.clientWidth - 16 || 320, 520);
    const s = Math.min(maxW / proj.w, 520 / proj.h);
    const c = DD.canvas(proj.w * s, proj.h * s); pv.appendChild(c);
    const draw = () => {
      const ctx = c.getContext('2d'); ctx.save(); ctx.scale(s, s);
      DD.drawDesign(ctx, proj, draw, { pxScale: s });
      if (DD.$('#marks', el).checked) {
        marks.forEach(m => {
          const e = proj.elements.find(x => x.id === m.id); if (!e) return;
          ctx.strokeStyle = '#ff2d55'; ctx.lineWidth = 3 / s; ctx.setLineDash([8 / s, 5 / s]);
          ctx.strokeRect(e.x, e.y, e.w, e.h); ctx.setLineDash([]);
          ctx.fillStyle = '#ff2d55'; const r = 14 / s;
          ctx.beginPath(); ctx.arc(e.x + e.w, e.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = `700 ${16 / s}px "Noto Sans JP"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(m.n), e.x + e.w, e.y + 1 / s);
        });
      }
      ctx.restore();
    };
    DD.$('#marks', el).onchange = () => { c.getContext('2d').clearRect(0, 0, c.width, c.height); draw(); };
    draw(); document.fonts && document.fonts.ready.then(draw);

    // AI講評
    const b = proj.brief;
    DD.ai.panel(DD.$('#ai', el), 'AIのデザイン講評（画像を見て）', async () => {
      const r = await DD.exportDesign(proj, Math.min(1, 1024 / Math.max(proj.w, proj.h)), 'image/jpeg');
      return [
        { image: r.url },
        { text:
`この画像は学習者が作ったデザインです（${proj.w}×${proj.h}px、用途：${DD.presets.find(p => p.id === proj.preset)?.name || '自由制作'}）。
${b ? `お題：「${b.title}」 依頼主：${b.client} 目的：${b.purpose} 対象：${b.target}\n条件：${(b.requirements || []).join(' / ')}` : 'お題なしの自由制作です。'}
自動チェックの結果（${res.score}点）：
${res.items.map(i => `- [${i.lv}] ${i.text}`).join('\n')}

次の構成で講評してください：
## 総評（2〜3文。プロの目から見た第一印象）
## 良いところ
## 改善するともっと良くなる点（優先度順に最大3つ。どの要素をどう変えるか、数値で）
## 次に意識すること（1つ）
${b ? 'お題の目的・対象に合っているかも評価してください。' : ''}` },
      ];
    }, {
      system: DD.ai.system,
      onResult: async (text) => {
        const rs = proj.reviews || [];
        if (rs[0] && !rs[0].ai && Date.now() - rs[0].t < 3600e3) rs.shift();
        proj.reviews = [{ t: Date.now(), score: res.score, ai: text }, ...rs].slice(0, 20);
        await DD.db.put(proj); renderHist();
      },
    });

    const renderHist = () => {
      const hdiv = DD.$('#hist', el); if (!hdiv) return;
      const rs = proj.reviews || [];
      hdiv.innerHTML = rs.length ? '<h3>これまでの講評</h3>' : '';
      rs.forEach(r => {
        const d = DD.h(`<details class="card"><summary>${new Date(r.t).toLocaleString()}　${r.score}点</summary><div class="ai-text" style="margin-top:8px"></div></details>`);
        DD.$('.ai-text', d).innerHTML = DD.md(r.ai || '');
        hdiv.appendChild(d);
      });
    };
    // 講評なしでも点数を記録
    if (!(proj.reviews || []).length || Date.now() - proj.reviews[0].t > 60000) {
      proj.reviews = [{ t: Date.now(), score: res.score, ai: '' }, ...(proj.reviews || [])].filter((r, i) => i === 0 || r.ai).slice(0, 20);
      DD.db.put(proj).catch(() => {});
    }
    renderHist();
  }, { full: false });
};
