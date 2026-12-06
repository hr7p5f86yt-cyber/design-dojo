/* 学ぶタブ：レッスン本文・比較・小テスト */
'use strict';

DD.lessons = [
  {
    id: 'intro', cat: 'g', title: 'デザインの4原則', summary: '近接・整列・反復・対比の全体像',
    body: `
<p>デザインは「センス」より「ルール」でかなり上達します。まず覚えたいのが、どんな制作物にも使える<b>4つの原則</b>です。</p>
<p>①<b>近接</b>：関係あるものは近づける　②<b>整列</b>：見えない線にそろえる　③<b>反復</b>：同じルールをくり返す　④<b>対比</b>：違うものははっきり違えて差をつける</p>
<div class="point">迷ったら「この要素はどのグループ？」「どの線にそろってる？」「同じ種類は同じ見た目？」「一番大事なのはどれ？」の4つを自問しましょう。</div>
<p>このあと1つずつ、良い例と悪い例を見比べながら学びます。お絵描きの「構図」や「色の主役・脇役」とも同じ考え方です。</p>`,
    samples: ['proximity', 'contrast'],
    quiz: [
      { q: '「関係のある情報を近づけ、関係のない情報は離す」原則は？', opts: ['整列', '近接', '反復', '対比'], a: 1, why: '近接は、距離で「グループ」を表す原則です。' },
      { q: '見出しのデザインを全ページでそろえるのはどの原則？', opts: ['反復', '対比', '近接', '余白'], a: 0, why: '同じ役割には同じ見た目をくり返す＝反復です。' },
    ],
  },
  {
    id: 'proximity', cat: 'g', title: '近接：グループを作る', summary: '距離で関係を伝える', drill: 'ab',
    body: `
<p>人は「近くにあるもの＝仲間」と感じます。だから<b>関係のある要素は近く、関係のない要素は遠く</b>に置くだけで、文章で説明しなくても情報の構造が伝わります。</p>
<div class="point">目安：グループの中の間隔より、グループ同士の間隔を<b>2倍以上</b>あけるとはっきり分かれて見えます。</div>
<p>よくある失敗は「全部を同じ間隔で並べる」こと。均等＝整っている、ではありません。</p>`,
    samples: ['proximity'],
    quiz: [
      { q: 'タイトルと日付が1つのまとまり、詳細3行が別のまとまり。間隔はどうする？', opts: ['全部同じ間隔', 'タイトルと日付を近く、詳細との間は広く', '詳細の行間を一番広く'], a: 1, why: 'グループ内は狭く、グループ間は広く。' },
      { q: '写真とそのキャプション（説明文）の位置で正しいのは？', opts: ['写真のすぐ下に近づける', 'ページの一番下にまとめる', '写真から離して目立たせる'], a: 0, why: '関係が深いものほど近くに置きます。' },
    ],
  },
  {
    id: 'alignment', cat: 'g', title: '整列：見えない線', summary: 'そろえるだけで整って見える', drill: 'align',
    body: `
<p>要素の端や中心を、見えない線（ガイド）にそろえるのが<b>整列</b>です。そろっていると、人は無意識に「きちんとしている」と感じます。</p>
<div class="point">初心者は<b>左揃え</b>が一番失敗しにくいです。中央揃えは格式やシンメトリーを出したいときに、全体を中央揃えで統一して使います。</div>
<p>「だいたい同じ位置」は一番よくありません。2〜3pxのズレは、ズレていることがかえって目立ちます。制作タブのスマートガイド（赤い線）を使ってピタッとそろえましょう。</p>
<p>大きな制作物では、紙を縦に何本かの列（カラム）に分けた<b>グリッド</b>を引き、すべての要素をその線にそろえるのがプロの方法です。</p>`,
    samples: ['alignment'],
    quiz: [
      { q: '迷ったときに一番失敗しにくい揃え方は？', opts: ['中央揃え', '左揃え', '右揃え', '要素ごとに変える'], a: 1, why: '左揃えは視線の始まりが1本にそろい、読みやすく崩れにくいです。' },
      { q: '2pxだけズレた2つの要素。どう見える？', opts: ['気にならない', 'ズレが目立って雑に見える', '動きが出ておしゃれ'], a: 1, why: 'わずかなズレは「ミス」に見えます。そろえるか、はっきり離すか。' },
    ],
  },
  {
    id: 'repetition', cat: 'g', title: '反復：ルールをくり返す', summary: '統一感とブランドらしさ', drill: 'ab',
    body: `
<p>見出しの大きさ・色・飾り、カードの形、写真の角の丸みなど、<b>同じ役割の要素には同じ見た目</b>を与えてくり返します。これが統一感になり、「同じ種類の情報だ」と伝わります。</p>
<div class="point">デザインを始める前に「見出しは〇px太字・アクセント色」「本文は〇px」など、小さなルール表を決めておくと反復が簡単になります。</div>
<p>資料なら全スライドで、タイトル位置・色・フォントを固定するだけでぐっとプロっぽくなります。</p>`,
    samples: ['repetition'],
    quiz: [
      { q: '3つのカードのうち1つだけ角を丸くした。どうなる？', opts: ['アクセントになって良い', '別物に見えて統一感が崩れる', '特に影響はない'], a: 1, why: '理由のない違いは「別の種類」という誤ったメッセージになります。' },
      { q: '資料全体の統一感を出すのに一番効くのは？', opts: ['毎ページ違うテンプレート', 'タイトルの位置・書体・色を固定する', '色を毎回変える'], a: 1, why: '同じ要素を同じ場所・同じ見た目でくり返すのが反復です。' },
    ],
  },
  {
    id: 'contrast', cat: 'g', title: '対比とジャンプ率', summary: '主役をはっきりさせる', drill: 'ab',
    body: `
<p>違うものは<b>はっきり違えて</b>差をつけます。中途半端な差（少しだけ大きい、少しだけ太い）は「ミス」に見えます。</p>
<p>本文に対するタイトルの大きさの比率を<b>ジャンプ率</b>と呼びます。ジャンプ率が高いと元気で目を引く印象、低いと落ち着いた上品な印象になります。</p>
<div class="point">目安：タイトルは本文の<b>2〜4倍</b>。差は大きさ・太さ・色・余白のうち、2つ以上を組み合わせるとはっきりします。</div>
<p>お絵描きでも同じで、主役は明暗差・彩度・描き込み量で脇役とはっきり差をつけます。</p>`,
    samples: ['contrast'],
    quiz: [
      { q: '本文14pxのチラシ。タイトルとして対比が弱いのは？', opts: ['42px 極太', '16px 普通の太さ', '32px 太字＋アクセント色'], a: 1, why: '16pxでは本文との差が小さく、主役になれません。' },
      { q: 'ジャンプ率を低くすると、どんな印象？', opts: ['にぎやか・元気', '落ち着いた・上品', '子どもっぽい'], a: 1, why: '高級ブランドや文芸書などはジャンプ率を低めにすることが多いです。' },
    ],
  },
  {
    id: 'whitespace', cat: 'g', title: '余白を味方にする', summary: '詰め込まない勇気', drill: 'ab',
    body: `
<p>余白は「空いている場所」ではなく、<b>主役を引き立て、呼吸させる場所</b>です。紙の端からの余白（マージン）を広くとるだけで、上品で読みやすくなります。</p>
<div class="point">目安：外側の余白は短辺の<b>8〜12%</b>以上。文字や大事な要素を端ぎりぎりに置かない。</div>
<p>入りきらないときは、文字を小さくする前に「本当に全部必要？」と情報を減らすことを考えましょう。</p>`,
    samples: ['whitespace'],
    quiz: [
      { q: '情報が入りきらない。まず考えるべきことは？', opts: ['文字を小さくする', '余白を削る', '情報を減らせないか検討する'], a: 2, why: '減らす→まとめる→最後に調整、の順が基本です。' },
      { q: '幅1000pxのポスター。外側の余白として小さすぎるのは？', opts: ['10px', '90px', '120px'], a: 0, why: '短辺の1%は窮屈です。8〜12%（80〜120px）が目安。' },
    ],
  },
  {
    id: 'color1', cat: 'g', title: '色の3属性と明度', summary: '色相・彩度・明度。一番大事なのは明度', drill: 'value',
    body: `
<p>色は<b>色相</b>（赤・青などの色み）、<b>彩度</b>（鮮やかさ）、<b>明度</b>（明るさ）の3つで考えます。</p>
<p>読みやすさや「パッと見の印象」を決めるのは、実は<b>明度</b>です。白黒にしたとき、文字と背景がはっきり分かれていれば読めます。</p>
<div class="point">チェック法：デザインやイラストを<b>グレースケール</b>にして見る。主役が埋もれていないか、文字が読めるかが一発で分かります（分析タブでできます）。</div>
<p>黄色は明るく、青や紫は暗い色です。同じ「鮮やかな色」でも明度は大きく違うので、色を選ぶときは明度も意識しましょう。</p>`,
    samples: ['colorContrast'],
    demo: 'hsl',
    quiz: [
      { q: '文字の読みやすさに一番影響するのは？', opts: ['色相の差', '明度の差', '彩度の高さ'], a: 1, why: '色みが違っても明るさが近いと読めません。' },
      { q: '鮮やかな黄色と鮮やかな青。明度が高いのは？', opts: ['黄色', '青', '同じ'], a: 0, why: '黄色はとても明るく、青は暗めの色です。' },
    ],
  },
  {
    id: 'color2', cat: 'g', title: '配色のルール', summary: '70:25:5と色相環', drill: 'harmony',
    body: `
<p>配色で迷ったら、色の<b>役割</b>を決めます。<b>ベース色</b>（背景など）70%・<b>メイン色</b>（文字や主要素）25%・<b>アクセント色</b>（目立たせたい所）5%が目安です。</p>
<p>色相環（色の輪）を使うと、相性の良い組み合わせが作れます。</p>
<p>・<b>類似色</b>：となり合う色（±30°）。まとまりやすく穏やか<br>・<b>補色</b>：反対側の色（180°）。強いアクセントに<br>・<b>分裂補色</b>：補色の両どなり（150°/210°）。補色より柔らかい<br>・<b>トライアド</b>：120°ずつ3色。にぎやかでバランスが良い</p>
<div class="point">アクセント色は<b>1色・少量</b>が鉄則。たくさん使うとアクセントではなくなります。</div>`,
    samples: ['colorCount'],
    demo: 'harmony',
    quiz: [
      { q: '色相環で反対側（180°）にある色の関係は？', opts: ['類似色', '補色', 'トライアド'], a: 1, why: '補色はお互いを最も引き立てる組み合わせです。' },
      { q: 'アクセント色の面積の目安は？', opts: ['約5%', '約50%', '約70%'], a: 0, why: '少量だからこそ目立ちます。' },
    ],
  },
  {
    id: 'type', cat: 'g', title: '文字：書体と行間', summary: '書体は2種類まで、行間は1.7倍', drill: 'linespacing',
    body: `
<p>和文書体は大きく<b>ゴシック体</b>（線の太さが均一。力強く読みやすい、画面・見出し向き）と<b>明朝体</b>（とめ・はねがある。上品で長文向き）に分かれます。</p>
<div class="point">1つの制作物で使う書体は<b>2種類まで</b>。差は書体を増やさず「大きさ・太さ」でつけます。</div>
<p>本文の<b>行間</b>は文字サイズの<b>1.6〜1.8倍</b>（和文は英文より広め）、1行の長さは<b>20〜35文字</b>が読みやすい目安です。</p>
<p>見出しなど大きな文字は、逆に行間を1.2〜1.4倍に詰めると締まります。</p>`,
    samples: ['fontMix', 'lineSpacing'],
    demo: 'lineheight',
    quiz: [
      { q: '和文の本文の行間の目安は？', opts: ['1.0倍', '1.2倍', '1.7倍', '3倍'], a: 2, why: '和文は文字が正方形に詰まっているため、広めの行間が必要です。' },
      { q: '見出しと本文で差をつけたい。良い方法は？', opts: ['見出しだけ別の書体を3つ使う', '同じ書体で大きさと太さを変える', '見出しを斜体にする'], a: 1, why: '書体を増やさずに対比を作るのが基本です。' },
    ],
  },
  {
    id: 'composition', cat: 'g', title: '構図と視線誘導', summary: '三分割・Z型・F型', drill: 'ab',
    body: `
<p>画面を縦横3等分した線の交点に主役を置く<b>三分割法</b>は、写真・イラスト・デザインすべてに使える基本の構図です。</p>
<p>人の視線は、ポスターでは左上→右上→左下→右下の<b>Z型</b>、文章の多いWebや資料では<b>F型</b>に動きやすいと言われます。一番見せたいものは左上か、Z型の始点・終点に置きましょう。</p>
<div class="point">ど真ん中・ど水平（地平線が真ん中）は安定するけれど退屈になりがち。あえて中心をはずすと動きが生まれます。</div>
<p>道や線、人物の視線の向きなどで、見る人の目を主役へ導くこともできます（視線誘導）。</p>`,
    samples: ['composition'],
    quiz: [
      { q: '風景イラストで地平線を置くと動きが出やすい位置は？', opts: ['ちょうど真ん中', '上か下から1/3', '一番下'], a: 1, why: '三分割線に合わせると空か地面のどちらかが主役になります。' },
      { q: 'チラシで視線が動きやすい順番は？', opts: ['右下から左上', '左上→右上→左下→右下（Z型）', '中央から外へ'], a: 1, why: '横書きの制作物はZ型を意識して配置しましょう。' },
    ],
  },
  {
    id: 'emphasis', cat: 'g', title: '強調は1か所', summary: '全部目立たせる＝何も目立たない', drill: 'ab',
    body: `
<p>赤字・太字・下線・枠…と強調を増やすほど、強調の効果は弱くなります。<b>一番伝えたいことを1つ</b>決めて、そこだけ強調しましょう。</p>
<div class="point">強調の方法も1つにしぼる（色だけ、または太字だけ）。赤太字＋下線＋枠のような重ねがけは逆効果です。</div>`,
    samples: ['emphasis'],
    quiz: [
      { q: '注意書き5行のうち、強調すべき数は？', opts: ['全部', '一番大事な1行', '半分くらい'], a: 1, why: '強調は少ないほど強く効きます。' },
      { q: '強調の方法として避けたいのは？', opts: ['アクセント色だけ使う', '太字だけ使う', '赤・太字・下線・枠を全部重ねる'], a: 2, why: '重ねがけは見た目がうるさくなるだけです。' },
    ],
  },
  {
    id: 'slide', cat: 'd', title: '資料：1枚1メッセージ', summary: '結論を大きく、根拠は3つ', drill: 'ab',
    body: `
<p>仕事の資料は「読ませる」より「<b>見せる</b>」。1枚のスライドで伝えることは<b>1つ</b>にしぼり、結論をタイトルの位置に1文で書きます（例：「〜の提案」ではなく「〜で処理時間を40%短縮」）。</p>
<p>根拠や詳細は<b>3つ程度</b>に分け、箇条書きは1行20〜30字以内に。長い文章は別紙や口頭に回しましょう。</p>
<div class="point">資料の型：①結論（メッセージ）→②根拠3つ→③図やグラフ→④次のアクション。全スライドでタイトル位置・色・フォントを統一（反復）。</div>
<p>文字サイズの目安（16:9）：メッセージ 28〜40pt、本文 18〜24pt、注釈 12〜14pt。</p>`,
    samples: ['slideMessage'],
    quiz: [
      { q: 'スライドのタイトルとして良いのは？', opts: ['「業務改善について」', '「承認を1段階減らし処理時間を40%短縮」', '「その他」'], a: 1, why: '結論がタイトルに書いてあると、見るだけで要点が伝わります。' },
      { q: '1枚に入れる主張の数は？', opts: ['1つ', '5つ以上', '入るだけ全部'], a: 0, why: '1枚1メッセージが基本です。' },
    ],
  },
  {
    id: 'chart', cat: 'd', title: '資料：グラフと図解', summary: 'グレー＋強調1色', drill: 'ab',
    body: `
<p>グラフは「何を言いたいか」を先に決め、それを<b>見出しに書く</b>のがコツ。そのうえで、注目してほしい部分だけをアクセント色にし、他はグレーにします。</p>
<div class="point">グラフの基本：①3D・影は使わない ②目盛り線は薄く・少なく ③凡例よりラベルを直接書く ④強調は1か所。</div>
<p>比較なら棒グラフ、推移なら折れ線、割合は帯グラフ（円グラフは項目が3つ程度まで）が読みやすいです。</p>`,
    samples: ['chartAccent'],
    quiz: [
      { q: '6か月の売上で5月が突出。どう見せる？', opts: ['全部の棒を別の色に', '5月だけアクセント色、他はグレー', '3Dにして迫力を出す'], a: 1, why: '色の差で見る場所を指定できます。' },
      { q: '時間とともにどう変わったかを見せるのに向くのは？', opts: ['円グラフ', '折れ線グラフ', '表だけ'], a: 1, why: '推移は折れ線が直感的です。' },
    ],
  },
  {
    id: 'drawing', cat: 'a', title: 'お絵描きに活かす', summary: '明暗・色の役割・構図をイラストへ', drill: 'value',
    body: `
<p>デザインの原則は、そのままイラストにも使えます。</p>
<p>・<b>明度</b>：白黒にしても主役が分かるか（ノータン＝明暗を3段階に単純化して確認）<br>・<b>色の役割</b>：ベース・メイン・アクセントを決めると、色がまとまる<br>・<b>対比</b>：主役に一番強い明暗差・彩度・描き込みを集める<br>・<b>構図</b>：三分割線、視線誘導、余白（空間）で主役を引き立てる</p>
<div class="point">分析タブに描いた絵を読み込むと、グレースケール・3階調・左右反転・三分割線・使っている色の分析ができます。AIに講評をもらうこともできます。</div>
<p>イラストの告知画像やSNS用の画像を作るときは、制作タブの「SNS正方形」や「ポスター」サイズで、絵と文字のレイアウトを練習しましょう。</p>`,
    samples: ['composition', 'colorContrast'],
    quiz: [
      { q: 'イラストの主役が埋もれていないか確認する簡単な方法は？', opts: ['彩度を上げる', 'グレースケールで見る', '拡大して見る'], a: 1, why: '明暗の差は白黒にすると一目で分かります。' },
      { q: '左右反転して見ると何が分かる？', opts: ['形のゆがみやバランスの崩れ', '色の名前', 'ファイルサイズ'], a: 0, why: '見慣れた絵を新鮮な目で見られるので、ゆがみに気づきやすくなります。' },
    ],
  },
];

DD.lessonCats = { g: ['グラフィック', 'cat-g'], d: ['資料デザイン', 'cat-d'], a: ['お絵描き応用', 'cat-a'] };

/* ---------- 学ぶタブ（一覧） ---------- */
DD.tabs.learn = {
  title: '学ぶ',
  render(el) {
    const mode = DD.store.get('learnMode', 'lesson');
    const seg = DD.h(`<div class="seg" style="margin-bottom:12px"><button data-m="lesson" class="${mode === 'lesson' ? 'on' : ''}">📖 レッスン（要点＋テスト）</button><button data-m="book" class="${mode === 'book' ? 'on' : ''}">📚 教科書（じっくり読む）</button></div>`);
    DD.$$('button', seg).forEach(b => b.onclick = () => { DD.store.set('learnMode', b.dataset.m); DD.refresh(); });
    el.appendChild(seg);
    if (mode === 'book') return DD.renderBookList(el);
    const prog = DD.progress.get();
    const done = DD.lessons.filter(l => prog.lessons[l.id]).length;
    const next = DD.lessons.find(l => !prog.lessons[l.id]);
    el.appendChild(DD.h(`<div class="card">
      <div class="row between"><b>進み具合</b><span class="muted">${done} / ${DD.lessons.length}　🔥 連続${DD.progress.streak()}日</span></div>
      <div class="progress" style="margin-top:8px"><div style="width:${done / DD.lessons.length * 100}%"></div></div>
      ${next ? `<div class="row between" style="margin-top:12px"><span>次のおすすめ：<b>${DD.esc(next.title)}</b></span><button class="btn primary sm" id="nextBtn">始める</button></div>` : '<p class="muted" style="margin-top:10px">全レッスン完了！練習と制作で腕をみがきましょう。</p>'}
    </div>`));
    if (next) DD.$('#nextBtn', el).onclick = () => DD.openLesson(next.id);

    for (const cat of ['g', 'd', 'a']) {
      el.appendChild(DD.h(`<h3>${DD.lessonCats[cat][0]}</h3>`));
      const g = DD.h('<div class="grid"></div>');
      DD.lessons.filter(l => l.cat === cat).forEach(l => {
        const t = DD.h(`<button class="tile">
          ${prog.lessons[l.id] ? '<span class="badge done">完了</span>' : `<span class="badge ${DD.lessonCats[cat][1]}">${DD.lessonCats[cat][0]}</span>`}
          <b>${DD.esc(l.title)}</b><span class="muted">${DD.esc(l.summary)}</span></button>`);
        t.onclick = () => DD.openLesson(l.id);
        g.appendChild(t);
      });
      el.appendChild(g);
    }
  },
};

/* ---------- レッスン詳細 ---------- */
DD.openLesson = (id) => {
  const L = DD.lessons.find(l => l.id === id);
  DD.push(L.title, (el) => {
    el.appendChild(DD.h(`<div class="lesson-body">${L.body}</div>`));

    // 良い例・悪い例
    if (L.samples) {
      const wrap = DD.h('<div></div>');
      el.appendChild(DD.h('<h3>見比べてみよう</h3>'));
      el.appendChild(wrap);
      const again = DD.h('<button class="btn sm">別の例を見る</button>');
      el.appendChild(again);
      const draw = () => {
        wrap.innerHTML = '';
        const p = DD.samples.params();
        L.samples.forEach(sid => {
          const s = DD.samples.byId[sid];
          const box = DD.h(`<div class="card"><b>${DD.esc(s.name)}</b><div class="compare" style="margin-top:8px">
            <figure></figure><figure></figure></div>
            <p class="small" style="margin-top:8px">⭕ ${DD.esc(s.good)}</p><p class="small muted">✖ ${DD.esc(s.bad)}</p></div>`);
          const [f1, f2] = DD.$$('figure', box);
          f1.appendChild(DD.samples.render(sid, false, p)); f1.appendChild(DD.h('<figcaption>✖ 改善前</figcaption>'));
          f2.appendChild(DD.samples.render(sid, true, p)); f2.appendChild(DD.h('<figcaption>⭕ 改善後</figcaption>'));
          wrap.appendChild(box);
        });
      };
      again.onclick = draw;
      draw();
    }

    if (L.demo) { el.appendChild(DD.h('<h3>さわって体験</h3>')); el.appendChild(DD.demos[L.demo]()); }

    // 小テスト
    el.appendChild(DD.h('<h3>確認テスト</h3>'));
    let correct = 0, answered = 0;
    L.quiz.forEach((qz, qi) => {
      const c = DD.h(`<div class="card"><b>Q${qi + 1}. ${DD.esc(qz.q)}</b><div></div><p class="small muted" hidden></p></div>`);
      const box = DD.$('div', c), why = DD.$('p', c);
      DD.shuffle(qz.opts.map((o, i) => [o, i])).forEach(([o, i]) => {
        const b = DD.h(`<button class="btn quiz-opt">${DD.esc(o)}</button>`);
        b.onclick = () => {
          if (c.dataset.done) return;
          c.dataset.done = 1; answered++;
          if (i === qz.a) { b.classList.add('right'); correct++; } else {
            b.classList.add('wrong');
            DD.$$('button', box).find(x => x.textContent === qz.opts[qz.a]).classList.add('right');
          }
          why.hidden = false; why.textContent = (i === qz.a ? '正解！ ' : '') + qz.why;
          if (answered === L.quiz.length) finish();
        };
        box.appendChild(b);
      });
      el.appendChild(c);
    });
    const fin = DD.h('<div></div>');
    el.appendChild(fin);
    const finish = () => {
      DD.progress.lessonDone(L.id);
      fin.innerHTML = `<div class="card"><b>${correct === L.quiz.length ? '🎉 全問正解！' : `${correct} / ${L.quiz.length} 問正解`}</b> レッスン完了にしました。</div>`;
    };

    // 次へ・練習へ
    const nav = DD.h('<div class="row" style="margin:10px 0"></div>');
    if (L.drill) { const b = DD.h('<button class="btn blue">🎯 この内容を練習する</button>'); b.onclick = () => DD.openDrill(L.drill); nav.appendChild(b); }
    const idx = DD.lessons.indexOf(L);
    if (DD.lessons[idx + 1]) { const b = DD.h(`<button class="btn">次：${DD.esc(DD.lessons[idx + 1].title)} ›</button>`); b.onclick = () => { DD.back(); DD.openLesson(DD.lessons[idx + 1].id); }; nav.appendChild(b); }
    el.appendChild(nav);

    // AIに質問
    const qbox = DD.h('<div><label class="field">このレッスンについてAIに質問（任意）</label><textarea placeholder="例：イラストの告知画像で近接を活かすには？"></textarea></div>');
    el.appendChild(qbox);
    DD.ai.panel(el, 'AIに質問する', async () => {
      const q = DD.$('textarea', qbox).value.trim() || 'このレッスンの内容を、イラストと仕事の資料の具体例を1つずつ使って、短く補足してください。';
      const plain = L.body.replace(/<[^>]+>/g, '');
      return [{ text: `レッスン「${L.title}」の内容:\n${plain}\n\n質問: ${q}` }];
    }, { system: DD.ai.system });
  });
};

/* ---------- 体験デモ ---------- */
DD.demos = {
  hsl() {
    const el = DD.h(`<div class="card">
      <div class="swatches"><div class="swatch" id="dc">カラー</div><div class="swatch" id="dg">白黒にすると</div></div>
      <label class="field">色相 <span id="hv"></span></label><input type="range" min="0" max="359" value="50" id="h">
      <label class="field">彩度 <span id="sv"></span></label><input type="range" min="0" max="100" value="90" id="s">
      <label class="field">明度（HSLの明るさ） <span id="lv"></span></label><input type="range" min="0" max="100" value="55" id="l">
      <p class="small muted" id="info"></p></div>`);
    const upd = () => {
      const h = +DD.$('#h', el).value, s = +DD.$('#s', el).value, l = +DD.$('#l', el).value;
      const hex = DD.color.hsl(h, s, l), L = DD.color.lightness(hex);
      DD.$('#dc', el).style.background = hex;
      DD.$('#dg', el).style.background = DD.color.gray(L);
      DD.$('#hv', el).textContent = `${h}°（${DD.color.hueName(h)}）`; DD.$('#sv', el).textContent = s + '%'; DD.$('#lv', el).textContent = l + '%';
      DD.$('#info', el).textContent = `${hex}　見た目の明るさ L*=${L.toFixed(0)}。色相を動かすと、同じ「明るさ」設定でも白黒にしたときの明るさが変わることを確かめてみましょう（黄色は明るく、青は暗い）。`;
    };
    DD.$$('input', el).forEach(i => i.oninput = upd); upd();
    return el;
  },
  harmony() {
    const el = DD.h(`<div class="card">
      <div class="seg" id="mode"><button data-m="analog" class="on">類似色</button><button data-m="comp">補色</button><button data-m="split">分裂補色</button><button data-m="triad">トライアド</button></div>
      <div class="row" style="margin:10px 0;align-items:flex-start"><div id="wheel" style="width:150px"></div><div id="sw" style="flex:1;min-width:140px"></div></div>
      <label class="field">基準の色相</label><input type="range" min="0" max="359" value="200" id="h"></div>`);
    let mode = 'analog';
    const offsets = { analog: [0, 30, -30], comp: [0, 180], split: [0, 150, 210], triad: [0, 120, 240] };
    const wheel = DD.canvas(150, 150); DD.$('#wheel', el).appendChild(wheel);
    const upd = () => {
      const h = +DD.$('#h', el).value;
      const ctx = wheel.getContext('2d');
      ctx.clearRect(0, 0, 150, 150);
      for (let a = 0; a < 360; a += 2) {
        ctx.beginPath(); ctx.moveTo(75, 75); ctx.arc(75, 75, 70, (a - 92) * Math.PI / 180, (a - 88) * Math.PI / 180); ctx.closePath();
        ctx.fillStyle = DD.color.hsl(a, 80, 55); ctx.fill();
      }
      ctx.fillStyle = getComputedStyle(document.body).backgroundColor; ctx.beginPath(); ctx.arc(75, 75, 40, 0, Math.PI * 2); ctx.fill();
      const cols = offsets[mode].map(o => (h + o + 360) % 360);
      cols.forEach((hh, i) => {
        const r = (hh - 90) * Math.PI / 180;
        ctx.beginPath(); ctx.arc(75 + Math.cos(r) * 55, 75 + Math.sin(r) * 55, i === 0 ? 9 : 7, 0, Math.PI * 2);
        ctx.fillStyle = DD.color.hsl(hh, 80, 55); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      });
      // 70:25:5 の見本
      const base = DD.color.hsl(cols[0], 25, 95), main = DD.color.hsl(cols[0], 45, 25), acc = DD.color.hsl(cols[1] ?? cols[0], 80, 52);
      DD.$('#sw', el).innerHTML = `
        <div style="display:flex;height:34px;border-radius:8px;overflow:hidden;border:1px solid var(--line)">
          <div style="flex:70;background:${base}"></div><div style="flex:25;background:${main}"></div><div style="flex:5;background:${acc}"></div></div>
        <div class="small muted" style="margin:4px 0 8px">ベース70：メイン25：アクセント5</div>
        <div style="background:${base};border-radius:10px;padding:12px;border:1px solid var(--line)">
          <div style="color:${main};font-weight:900;font-size:17px">見出しの例</div>
          <div style="color:${main};font-size:12px;margin:4px 0 8px">ベース・メイン・アクセントの3役</div>
          <span style="background:${acc};color:${DD.color.readableOn(acc)};font-size:12px;padding:4px 10px;border-radius:99px;font-weight:700">アクセント</span></div>
        <div class="palette">${cols.map(c => `<span class="badge" style="background:${DD.color.hsl(c, 70, 50)};color:#fff">${DD.color.hsl(c, 70, 50)}</span>`).join('')}</div>`;
    };
    DD.$$('#mode button', el).forEach(b => b.onclick = () => { mode = b.dataset.m; DD.$$('#mode button', el).forEach(x => x.classList.toggle('on', x === b)); upd(); });
    DD.$('#h', el).oninput = upd; upd();
    return el;
  },
  lineheight() {
    const el = DD.h(`<div class="card">
      <div id="txt" style="font-size:15px;max-width:100%;border:1px dashed var(--line);padding:10px;border-radius:8px">デザインは、見る人が迷わずに情報を受け取れるよう、要素の位置や大きさ、色を整理する仕事です。絵を描くときの構図や色選びとも共通点がたくさんあります。行間や1行の長さを変えて、一番読みやすいところを探してみましょう。</div>
      <label class="field">行間 <span id="lhv"></span></label><input type="range" min="1" max="2.6" step="0.05" value="1.1" id="lh">
      <label class="field">1行の文字数（だいたい） <span id="wv"></span></label><input type="range" min="12" max="60" value="50" id="w">
      <p class="small" id="msg"></p></div>`);
    const upd = () => {
      const lh = +DD.$('#lh', el).value, w = +DD.$('#w', el).value;
      const t = DD.$('#txt', el); t.style.lineHeight = lh; t.style.maxWidth = (w * 15 + 22) + 'px';
      DD.$('#lhv', el).textContent = lh.toFixed(2) + '倍'; DD.$('#wv', el).textContent = w + '字';
      const ok1 = lh >= 1.6 && lh <= 1.9, ok2 = w >= 20 && w <= 35;
      DD.$('#msg', el).innerHTML = `${ok1 ? '⭕' : '✖'} 行間（目安1.6〜1.8倍）　${ok2 ? '⭕' : '✖'} 1行の長さ（目安20〜35字）`;
    };
    DD.$$('input', el).forEach(i => i.oninput = upd); upd();
    return el;
  },
};

DD.renderBookList = (el) => {
  const prog = DD.progress.get();
  el.appendChild(DD.h('<p class="muted small">色・構図・デジタルイラストを、図を見ながら順番に学ぶ読み物です。各章の最後に関連ドリルとAIへの質問があります。</p>'));
  ['色彩', '構図', 'デジタル'].forEach(part => {
    const chs = DD.textbook.filter(c => c.part === part);
    const read = chs.filter(c => prog.lessons['tb-' + c.id]).length;
    el.appendChild(DD.h(`<h3>${{ 色彩: '🎨', 構図: '🖼', デジタル: '🖌' }[part]} ${part === 'デジタル' ? 'デジタルイラスト' : part}　<span class="muted small">${read}/${chs.length}章 読了</span></h3>`));
    const g = DD.h('<div class="grid"></div>');
    chs.forEach(c => {
      const t = DD.h(`<button class="tile">${prog.lessons['tb-' + c.id] ? '<span class="badge done">読了</span>' : `<span class="badge ${{ 色彩: 'cat-g', 構図: 'cat-a', デジタル: 'cat-d' }[part]}">${part}</span>`}
        <b>${DD.esc(c.title)}</b><span class="muted">${c.sections.map(s => DD.esc(s.h)).join('・')}</span></button>`);
      t.onclick = () => DD.openTextbook(c.id);
      g.appendChild(t);
    });
    el.appendChild(g);
  });
};
