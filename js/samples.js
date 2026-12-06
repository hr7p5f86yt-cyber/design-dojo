/* 良い例・悪い例のミニレイアウトをプログラムで描く（レッスンと比較ドリルで共用） */
'use strict';

DD.samples = (() => {
  const C = DD.color;
  const SANS = 'Noto Sans JP', SERIF = 'Noto Serif JP';

  const posterThemes = [
    { title: '春の古本市', sub: '4.12 SAT – 4.13 SUN', items: ['会場：みどり公園 噴水広場', '時間：10:00 – 17:00', '入場無料・雨天決行'], foot: '主催：まちの本好き実行委員会' },
    { title: '夏のスケッチ会', sub: '7.20 SUN 9:30〜', items: ['場所：川辺の森キャンプ場', '持ち物：スケッチブック', '参加費：500円'], foot: 'お問い合わせ：駅前画材店' },
    { title: 'イラスト展「ひかり」', sub: '10.3 FRI – 10.12 SUN', items: ['ギャラリー 灯（あかり）', '11:00 – 19:00（最終日17時）', '入場無料'], foot: '作家在廊日はSNSでお知らせします' },
    { title: '朝のパン市', sub: '毎月第2日曜 8:00〜', items: ['駅前ロータリー特設会場', '人気店12店舗が集合', 'エコバッグ持参で10%オフ'], foot: '主催：商店街振興会' },
  ];
  const slideThemes = [
    { title: '経費精算フローの改善提案', msg: '承認を1段階減らし、処理時間を40%短縮', points: ['現状：承認3段階で平均6日', '提案：課長承認を廃止し部長承認のみ', '効果：月120時間の工数削減'] },
    { title: '新人研修の振り返り', msg: '実務演習を増やし、定着率が改善', points: ['演習時間を2倍に拡大', '満足度 3.2 → 4.4', '次回は個別面談を追加'] },
    { title: '問い合わせ対応の現状', msg: '電話対応の6割はFAQで解決できる', points: ['月間問い合わせ 820件', 'うち62%が定型の質問', 'FAQページ整備を提案'] },
  ];
  const para = 'デザインは、見る人が迷わずに情報を受け取れるよう、要素の位置や大きさ、色を整理する仕事です。絵を描くときの構図や色選びとも共通点がたくさんあります。';

  function T(ctx, s, x, y, size, opt = {}) {
    ctx.font = `${opt.weight || 400} ${size}px "${opt.font || SANS}"`;
    ctx.fillStyle = opt.color || '#222';
    ctx.textBaseline = 'alphabetic';
    DD.fillTextSpaced(ctx, s, x, y, opt.spacing || 0, opt.align || 'left');
  }
  function P(ctx, s, x, y, w, size, lh, opt = {}) {
    ctx.font = `${opt.weight || 400} ${size}px "${opt.font || SANS}"`;
    ctx.fillStyle = opt.color || '#333';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const lines = DD.wrapText(ctx, s, w);
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * size * lh));
    return y + lines.length * size * lh;
  }
  function bg(ctx, w, h, col) { ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); }
  function box(ctx, x, y, w, h, col, r = 0) { ctx.fillStyle = col; DD.rr(ctx, x, y, w, h, r); ctx.fill(); }

  function params() {
    const hue = DD.randi(0, 359);
    return {
      hue,
      poster: DD.pick(posterThemes),
      slide: DD.pick(slideThemes),
      paper: C.hsl(hue, 30, 96),
      accent: C.hsl(hue, 68, hue > 35 && hue < 200 ? 36 : 48),
      dark: C.hsl(hue, 25, 18),
    };
  }

  const P_W = 300, P_H = 400, S_W = 400, S_H = 225;

  const list = [
    {
      id: 'proximity', name: '近接', size: [P_W, P_H],
      good: '関係のある情報（タイトルと日付、詳細の3行）を近づけ、グループ同士は離しています。どこがひとまとまりか一目で分かります。',
      bad: 'すべての要素が同じ間隔で並んでいるため、どれとどれが関係しているのか読み取りにくくなっています。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        const x = 30;
        if (good) {
          T(ctx, p.poster.title, x, 92, 28, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, x, 122, 15, { weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, x, 214 + i * 26, 13, { color: '#333' }));
          T(ctx, p.poster.foot, x, 360, 10, { color: '#777' });
        } else {
          const ys = [72, 126, 180, 234, 288, 342];
          T(ctx, p.poster.title, x, ys[0], 28, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, x, ys[1], 15, { weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, x, ys[2 + i], 13, { color: '#333' }));
          T(ctx, p.poster.foot, x, ys[5], 10, { color: '#777' });
        }
      },
    },
    {
      id: 'alignment', name: '整列', size: [P_W, P_H],
      good: 'すべての要素の左端が1本の見えない線にそろっています。視線が上から下へまっすぐ流れ、整って見えます。',
      bad: '中央揃え・左揃え・なんとなくの位置が混ざっていて、雑然とした印象になっています。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        if (good) {
          const x = 32;
          T(ctx, p.poster.title, x, 96, 28, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, x, 124, 15, { weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, x, 200 + i * 24, 13));
          box(ctx, x, 290, 120, 34, p.accent, 17);
          T(ctx, '詳しくはこちら', x + 60, 312, 12, { weight: 700, color: '#fff', align: 'center' });
          T(ctx, p.poster.foot, x, 368, 10, { color: '#777' });
        } else {
          T(ctx, p.poster.title, 150, 96, 28, { weight: 900, color: p.dark, align: 'center' });
          T(ctx, p.poster.sub, 44, 124, 15, { weight: 700, color: p.accent });
          [28, 52, 38].forEach((x, i) => T(ctx, p.poster.items[i], x, 200 + i * 24, 13));
          box(ctx, 158, 290, 120, 34, p.accent, 17);
          T(ctx, '詳しくはこちら', 218, 312, 12, { weight: 700, color: '#fff', align: 'center' });
          T(ctx, p.poster.foot, 270, 368, 10, { color: '#777', align: 'right' });
        }
      },
    },
    {
      id: 'repetition', name: '反復', size: [P_W, P_H],
      good: '3つのカードが同じ形・同じ色・同じ文字サイズでくり返されています。「同じ種類の情報」だと自然に伝わり、統一感が出ます。',
      bad: 'カードごとに色、角の丸み、見出しの大きさがバラバラで、別々の情報に見えてしまいます。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        T(ctx, '3つのポイント', 30, 58, 22, { weight: 900, color: p.dark });
        const ys = [86, 186, 286];
        const heads = ['かんたん', 'はやい', 'あんしん'];
        const bodies = ['3ステップで登録できます', '最短で翌日にお届け', '30日間の返品保証つき'];
        ys.forEach((y, i) => {
          if (good) {
            box(ctx, 30, y, 240, 84, '#fff', 12);
            box(ctx, 30, y, 6, 84, p.accent, 0);
            T(ctx, `0${i + 1}  ${heads[i]}`, 50, y + 34, 17, { weight: 700, color: p.accent });
            T(ctx, bodies[i], 50, y + 60, 12, { color: '#444' });
          } else {
            const styles = [
              { bg: '#fff', r: 0, hc: '#d33', hs: 19, hw: 900, x: 44 },
              { bg: C.hsl(p.hue + 120, 50, 88), r: 22, hc: '#2a6', hs: 14, hw: 400, x: 56 },
              { bg: '#fff', r: 6, hc: '#36c', hs: 21, hw: 700, x: 40 },
            ][i];
            box(ctx, i === 1 ? 40 : 30, y, i === 2 ? 225 : 240, 84, styles.bg, styles.r);
            if (i === 2) { ctx.strokeStyle = '#999'; ctx.setLineDash([4, 3]); DD.rr(ctx, 30, y, 225, 84, 6); ctx.stroke(); ctx.setLineDash([]); }
            T(ctx, (i === 1 ? '◆ ' : i === 2 ? '' : '1. ') + heads[i], styles.x, y + 34, styles.hs, { weight: styles.hw, color: styles.hc, font: i === 2 ? SERIF : SANS });
            T(ctx, bodies[i], styles.x + (i === 1 ? 10 : 0), y + 62, i === 2 ? 13 : 12, { color: '#444' });
          }
        });
      },
    },
    {
      id: 'contrast', name: '対比（ジャンプ率）', size: [P_W, P_H],
      good: 'タイトルを本文の3倍近い大きさ・太さにしています（ジャンプ率が高い）。何が一番大事か一瞬で分かり、メリハリが出ます。',
      bad: 'タイトルと本文の大きさ・太さがほとんど同じで、どこから読めばいいか分かりません。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        const x = 30;
        if (good) {
          T(ctx, p.poster.title.slice(0, 5), x, 120, 44, { weight: 900, color: p.dark });
          if (p.poster.title.length > 5) T(ctx, p.poster.title.slice(5), x, 170, 44, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, x, 214, 15, { weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, x, 270 + i * 22, 12, { color: '#444' }));
        } else {
          T(ctx, p.poster.title, x, 120, 18, { weight: 400, color: '#333' });
          T(ctx, p.poster.sub, x, 150, 15, { weight: 400, color: '#333' });
          p.poster.items.forEach((s, i) => T(ctx, s, x, 190 + i * 26, 14, { color: '#333' }));
        }
      },
    },
    {
      id: 'whitespace', name: '余白', size: [P_W, P_H],
      good: '紙の端から十分に離し（外側の余白）、要素の間にも呼吸できるすき間があります。余白は「何もない」のではなく、主役を引き立てる場所です。',
      bad: '端ぎりぎりまで文字や色面を詰め込んでいて、窮屈で安っぽい印象になっています。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        if (good) {
          box(ctx, 36, 44, 228, 150, C.hsl(p.hue, 45, 80), 6);
          ctx.fillStyle = C.hsl(p.hue, 50, 62); ctx.beginPath(); ctx.arc(150, 119, 40, 0, Math.PI * 2); ctx.fill();
          T(ctx, p.poster.title, 36, 240, 24, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, 36, 266, 13, { weight: 700, color: p.accent });
          p.poster.items.slice(0, 2).forEach((s, i) => T(ctx, s, 36, 310 + i * 22, 12, { color: '#444' }));
        } else {
          box(ctx, 4, 4, 292, 190, C.hsl(p.hue, 45, 80), 0);
          ctx.fillStyle = C.hsl(p.hue, 50, 62); ctx.beginPath(); ctx.arc(150, 99, 62, 0, Math.PI * 2); ctx.fill();
          T(ctx, p.poster.title, 6, 226, 30, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, 6, 252, 16, { weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, 6, 282 + i * 22, 15, { color: '#444' }));
          T(ctx, p.poster.foot, 6, 394, 12, { color: '#555' });
        }
      },
    },
    {
      id: 'colorContrast', name: '色のコントラスト', size: [P_W, P_H],
      good: '背景と文字の明るさの差（明度差）が大きく、遠くからでも読めます。色みより「明るさの差」が読みやすさを決めます。',
      bad: '背景と文字の明るさが近く、色が違っても読みにくくなっています。特に黄色系の背景に白文字は要注意です。',
      draw(ctx, good, p) {
        if (good) {
          bg(ctx, P_W, P_H, C.hsl(p.hue, 35, 95));
          box(ctx, 0, 0, P_W, 160, C.hsl(p.hue, 55, 30), 0);
          T(ctx, p.poster.title, 30, 96, 26, { weight: 900, color: '#fff' });
          T(ctx, p.poster.sub, 30, 126, 14, { weight: 700, color: C.hsl(p.hue, 60, 85) });
          p.poster.items.forEach((s, i) => T(ctx, s, 30, 212 + i * 26, 13, { color: '#222' }));
        } else {
          bg(ctx, P_W, P_H, C.hsl(p.hue, 35, 80));
          box(ctx, 0, 0, P_W, 160, C.hsl(55, 90, 62), 0);
          T(ctx, p.poster.title, 30, 96, 26, { weight: 900, color: '#fff' });
          T(ctx, p.poster.sub, 30, 126, 14, { weight: 700, color: C.hsl(40, 80, 70) });
          p.poster.items.forEach((s, i) => T(ctx, s, 30, 212 + i * 26, 13, { color: C.hsl(p.hue, 30, 62) }));
        }
      },
    },
    {
      id: 'colorCount', name: '色数をしぼる', size: [P_W, P_H],
      good: 'ベース色（背景）・メイン色（文字）・アクセント色（1色だけ）の3役にしぼっています。アクセントが効いて目立たせたい所に目が行きます。',
      bad: '色をたくさん使いすぎて、どれも目立とうとして結局どれも目立っていません。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, good ? p.paper : '#fffbea');
        const heads = ['日時', '会場', '料金'];
        if (good) {
          T(ctx, p.poster.title, 30, 80, 26, { weight: 900, color: p.dark });
          box(ctx, 30, 96, 60, 4, p.accent);
          p.poster.items.forEach((s, i) => {
            T(ctx, heads[i], 30, 160 + i * 56, 11, { weight: 700, color: '#888' });
            T(ctx, s, 30, 180 + i * 56, 14, { color: p.dark });
          });
          box(ctx, 30, 330, 140, 36, p.accent, 18);
          T(ctx, '申し込む', 100, 353, 13, { weight: 700, color: '#fff', align: 'center' });
        } else {
          const cols = ['#e53935', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#00acc1'];
          T(ctx, p.poster.title, 30, 80, 26, { weight: 900, color: cols[0] });
          box(ctx, 30, 96, 60, 4, cols[1]);
          p.poster.items.forEach((s, i) => {
            T(ctx, heads[i], 30, 160 + i * 56, 11, { weight: 700, color: cols[i + 2] });
            T(ctx, s, 30, 180 + i * 56, 14, { color: cols[(i + 3) % 6] });
          });
          box(ctx, 30, 330, 140, 36, cols[4], 18);
          T(ctx, '申し込む', 100, 353, 13, { weight: 700, color: cols[5], align: 'center' });
        }
      },
    },
    {
      id: 'fontMix', name: '書体の数', size: [P_W, P_H],
      good: '書体は1〜2種類にしぼり、太さと大きさで差をつけています。まとまりがあり、内容に集中できます。',
      bad: '明朝・丸ゴシック・極太など、4種類以上の書体が混ざってちぐはぐな印象です。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        if (good) {
          T(ctx, p.poster.title, 30, 96, 28, { weight: 900, color: p.dark });
          T(ctx, p.poster.sub, 30, 126, 14, { weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, 30, 200 + i * 26, 13, { color: '#333' }));
          T(ctx, p.poster.foot, 30, 360, 10, { color: '#777' });
        } else {
          T(ctx, p.poster.title, 30, 96, 26, { font: 'Dela Gothic One', color: p.dark });
          T(ctx, p.poster.sub, 30, 126, 15, { font: 'Zen Old Mincho', weight: 700, color: p.accent });
          p.poster.items.forEach((s, i) => T(ctx, s, 30, 200 + i * 26, 13, { font: i === 1 ? SERIF : 'M PLUS Rounded 1c', weight: i === 2 ? 800 : 400, color: '#333' }));
          T(ctx, p.poster.foot, 30, 360, 11, { font: 'Zen Maru Gothic', color: '#777' });
        }
      },
    },
    {
      id: 'lineSpacing', name: '行間と行の長さ', size: [P_W, P_H],
      good: '和文の本文は行間を文字サイズの1.6〜1.8倍、1行は20〜35文字程度が読みやすい目安です。',
      bad: '行間が狭く（約1.1倍）、1行も長いため、次の行を見失いやすくなっています。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, p.paper);
        T(ctx, 'デザインとは', 30, 64, 20, { weight: 900, color: p.dark });
        if (good) {
          P(ctx, para + para.slice(0, 40), 30, 104, 230, 12, 1.75, { color: '#333' });
        } else {
          P(ctx, para + para, 10, 92, 280, 12, 1.1, { color: '#333' });
        }
      },
    },
    {
      id: 'composition', name: '構図（三分割）', size: [P_W, P_H],
      good: '地平線を下から1/3、主役を三分割線の交点付近に置いています。動きと奥行きが生まれ、視線が自然に主役へ向かいます。',
      bad: '地平線がちょうど真ん中、主役もど真ん中に小さく置かれていて、静止した退屈な印象です。',
      draw(ctx, good, p) {
        const sky = C.hsl(p.hue, 50, 82), ground = C.hsl(p.hue + 90, 30, 55), sun = C.hsl(p.hue + 180, 80, 60);
        const hz = good ? P_H * 2 / 3 : P_H / 2;
        bg(ctx, P_W, P_H, sky);
        box(ctx, 0, hz, P_W, P_H - hz, ground);
        const sx = good ? P_W * 2 / 3 : P_W / 2, sy = good ? P_H / 3 : P_H / 2 - 40;
        ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(sx, sy, good ? 34 : 18, 0, Math.PI * 2); ctx.fill();
        // 木
        const tx = good ? P_W / 3 - 20 : P_W / 2, base = hz;
        box(ctx, tx - 5, base - 70, 10, 70, '#6b4a2f');
        ctx.fillStyle = C.hsl(p.hue + 110, 40, 32); ctx.beginPath(); ctx.arc(tx, base - 86, good ? 38 : 28, 0, Math.PI * 2); ctx.fill();
        if (good) { // 小道（視線誘導）
          ctx.fillStyle = C.hsl(p.hue + 60, 25, 75);
          ctx.beginPath(); ctx.moveTo(110, P_H); ctx.lineTo(190, P_H); ctx.lineTo(tx + 14, base); ctx.lineTo(tx + 4, base); ctx.fill();
        }
      },
    },
    {
      id: 'emphasis', name: '強調は1か所', size: [P_W, P_H],
      good: '強調（色・太字）を一番伝えたい1か所だけに使っています。強調が少ないほど、強調は強く効きます。',
      bad: 'あちこちを赤や太字にした結果、どこが本当に大事なのか分からなくなっています。',
      draw(ctx, good, p) {
        bg(ctx, P_W, P_H, '#fff');
        T(ctx, 'ご来場のみなさまへ', 30, 64, 20, { weight: 900, color: '#222' });
        const lines = ['当日は混雑が予想されます。', '公共交通機関でお越しください。', '駐車場はございません。', '飲食物の持ち込みは自由です。', '小さなお子様連れも歓迎です。'];
        lines.forEach((l, i) => {
          const y = 116 + i * 40;
          const hot = good ? i === 2 : i !== 3;
          T(ctx, l, 30, y, 14, { weight: hot ? 900 : 400, color: hot ? (good ? p.accent : ['#e53935', '#1e88e5', '#e53935', '', '#43a047'][i]) : '#333' });
          if (!good && (i === 0 || i === 4)) box(ctx, 30, y + 4, 200, 2, '#e53935');
        });
      },
    },
    {
      id: 'slideMessage', name: '資料：1枚1メッセージ', size: [S_W, S_H],
      good: '結論（言いたいこと）を大きく1文で書き、根拠を3点にしぼっています。読む人が3秒で要点をつかめます。',
      bad: '文字がびっしり並び、結論がどこにあるか探さないといけません。資料は「読ませる」より「見せる」意識で。',
      draw(ctx, good, p) {
        bg(ctx, S_W, S_H, '#fff');
        const s = p.slide;
        if (good) {
          T(ctx, s.title, 24, 30, 11, { weight: 700, color: '#888' });
          T(ctx, s.msg, 24, 66, 19, { weight: 900, color: p.dark });
          box(ctx, 24, 80, 40, 3, p.accent);
          s.points.forEach((pt, i) => {
            const x = 24 + i * 122;
            box(ctx, x, 104, 112, 92, C.hsl(p.hue, 30, 96), 8);
            T(ctx, String(i + 1), x + 12, 134, 20, { weight: 900, color: p.accent });
            P(ctx, pt, x + 12, 158, 92, 10, 1.5, { color: '#333' });
          });
        } else {
          T(ctx, s.title, 16, 26, 14, { weight: 700, color: '#222' });
          const lines = ['・背景：現在の業務では複数の担当者による確認作業が発生している', '・' + s.points[0], '・課題：処理に時間がかかり、問い合わせも多数発生している状況', '・' + s.points[1] + 'とすることを検討する', '・' + s.points[2] + 'が見込まれる（試算による）', '・' + s.msg + 'できる可能性がある', '・なお詳細なスケジュールについては別途検討を行う予定である'];
          lines.forEach((l, i) => T(ctx, l, 16, 52 + i * 24, 11, { color: '#333' }));
        }
      },
    },
    {
      id: 'chartAccent', name: '資料：グラフの強調', size: [S_W, S_H],
      good: '比べたい1本だけを色で強調し、他はグレーに。結論を見出しに書けば、グラフの読み方を迷わせません。',
      bad: '全部の棒が別々の色で、どこを見ればいいか分かりません。目盛り線も濃く、情報が多すぎます。',
      draw(ctx, good, p) {
        bg(ctx, S_W, S_H, '#fff');
        const vals = [42, 48, 45, 51, 78, 55];
        const labels = ['1月', '2月', '3月', '4月', '5月', '6月'];
        const x0 = 50, y0 = 196, bw = 36, gap = 20;
        T(ctx, good ? '5月はキャンペーンで売上が1.5倍に' : '月別売上推移（単位：万円）', 24, 28, good ? 15 : 12, { weight: good ? 900 : 700, color: '#222' });
        if (!good) {
          ctx.strokeStyle = '#999'; ctx.lineWidth = 1;
          for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x0 - 6, y0 - i * 38); ctx.lineTo(380, y0 - i * 38); ctx.stroke(); T(ctx, String(i * 20), x0 - 10, y0 - i * 38 + 4, 9, { align: 'right', color: '#555' }); }
        } else {
          ctx.strokeStyle = '#ddd'; ctx.beginPath(); ctx.moveTo(x0 - 6, y0); ctx.lineTo(380, y0); ctx.stroke();
        }
        const rainbow = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];
        vals.forEach((v, i) => {
          const x = x0 + i * (bw + gap), hgt = v * 1.9;
          box(ctx, x, y0 - hgt, bw, hgt, good ? (i === 4 ? p.accent : '#cfd2d8') : rainbow[i], good ? 3 : 0);
          T(ctx, labels[i], x + bw / 2, y0 + 14, 10, { align: 'center', color: '#666' });
          if (!good || i === 4) T(ctx, String(v), x + bw / 2, y0 - hgt - 5, good ? 12 : 9, { align: 'center', weight: good ? 900 : 400, color: good ? p.accent : '#333' });
        });
      },
    },
  ];

  const byId = Object.fromEntries(list.map(s => [s.id, s]));

  async function ensureFonts() {
    if (DD.samples._fontsOk) return;
    await Promise.all([
      DD.fontReady(SANS, 400), DD.fontReady(SANS, 700), DD.fontReady(SANS, 900),
      DD.fontReady(SERIF, 400), DD.fontReady('Dela Gothic One'), DD.fontReady('Zen Old Mincho', 700),
      DD.fontReady('M PLUS Rounded 1c', 400), DD.fontReady('M PLUS Rounded 1c', 800), DD.fontReady('Zen Maru Gothic', 400),
    ]);
    DD.samples._fontsOk = true;
  }

  // 描画したcanvasを返す（フォント読み込み後に再描画）
  function render(id, good, p, cssW) {
    const s = byId[id];
    const [w, h] = s.size;
    const c = DD.canvas(w, h, cssW);
    c.style.width = '100%';
    c.style.height = 'auto';
    const draw = () => { const ctx = c.getContext('2d'); ctx.clearRect(0, 0, w, h); s.draw(ctx, good, p); };
    draw();
    ensureFonts().then(draw);
    return c;
  }

  return { list, byId, params, render, ensureFonts };
})();
