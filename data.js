// 飼い主のきまりの問題を作る（ブラウザと node の両方で使う）。
// 中身は、動物の愛護及び管理に関する法律（昭和48年法律第105号）の条文だけ（e-Gov法令検索。2026-12-25 に読んだ）。
// 使う条文：第7条（所有者の責務・終生飼養・逸走防止）・第37条（犬猫の繁殖制限）・第39条の2・第39条の5（マイクロチップ）・第44条（殺傷・虐待・遺棄と愛護動物の範囲）。
// 刑は条文のとおり「拘禁刑」で書く。獣医・法律相談の代わりにしない。
// 1問は、場面からきまり（7）を選ぶか、条文の決まりの問いに答える。ふつう・むずかしいのきまりの問題と、やさしいの「最後まで・置いていく・弱らせる」は、正解したら2段目「きまりの強さは？」（3つ）も選ぶ。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    law: ["e-Gov法令検索「動物の愛護及び管理に関する法律」（昭和48年法律第105号）", "https://laws.e-gov.go.jp/law/348AC1000000105"],
  };

  // 1段目の答えになる「きまり」の名前（番号で持つ）
  const TERMS = ["終生飼養", "逸走防止", "繁殖制限", "マイクロチップ", "遺棄", "虐待", "殺傷"];
  const T = Object.fromEntries(TERMS.map((t, i) => [t, i]));

  // 2段目「きまりの強さは？」の3つ。名前と sub に1段目の答え（きまりの名前）の言葉を書かない
  const GROUPS = {
    g0: { name: "努めなければならない", sub: "例：条文の言い方は「努めなければならない」" },
    g1: { name: "しなければならない", sub: "例：条文の言い方は「講じなければならない」" },
    g2: { name: "守らないと罰則がある", sub: "例：拘禁刑や罰金が書かれている" },
  };
  const GK = Object.keys(GROUPS);
  const GOF = [0, 0, 1, 0, 2, 2, 2]; // きまりの番号 → 強さの番号
  const GWHY = [
    "条文の言い方は「努めなければならない」です。努力義務で、罰則は書かれていません。",
    "条文の言い方は「講じなければならない」です。しなければならない決まりです。",
    "条文に、拘禁刑や罰金が書かれています。守らないと罰則があります。",
  ];
  const GSRC = Object.fromEntries(GK.map((g) => [g, ["law"]]));
  // 正解の理由（きまりの問題）：その問いの答えのきまりを、条文の番号つきで言う（2026-12-26 の遊びの見直しから。種類ごとの説明はまなび帳用に残す）
  const ANSWHY = {
    終生飼養: "最後まで飼い続けることは終生飼養です。所有者は、できる限り命を終えるまで飼うよう努めます（第7条第4項）。",
    逸走防止: "逃げ出さないための手当ては逸走防止です。所有者や占有者は、必要な措置を講じるよう努めます（第7条第3項）。",
    繁殖制限: "増えすぎを手術で防ぐのは繁殖制限です。犬や猫の所有者は、生殖を不能にする手術などを講じなければなりません（第37条）。",
    マイクロチップ: "ICチップを入れるのはマイクロチップです。販売業者以外の所有者は装着するよう努め、入れたら30日を経過する日までに登録します（第39条の2・第39条の5）。",
    遺棄: "置いてくる・捨てるのは遺棄です。1年以下の拘禁刑または100万円以下の罰金です（第44条第3項）。",
    虐待: "えさや水をやめる・治療しない・不潔な所で飼うなどで弱らせるのは虐待です。1年以下の拘禁刑または100万円以下の罰金です（第44条第2項）。",
    殺傷: "みだりに殺したり傷つけたりするのは殺傷です。5年以下の拘禁刑または500万円以下の罰金です（第44条第1項）。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  // part:wrongByRank:begin（shared-workflows の template/parts/data/wrongByRank.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function wrongByRank(R, ans, pool, n) { const u = [...new Set(pool)].filter((v) => v !== ans), lo = u.filter((v) => v < ans), hi = u.filter((v) => v > ans); if (lo.length + hi.length < n) return pickN(R, u, n); const a = Math.max(0, n - hi.length), b = Math.min(n, lo.length), r = a + Math.floor(R() * (b - a + 1)); return [...pickN(R, lo, r), ...pickN(R, hi, n - r)]; }
  // part:wrongByRank:end
  // 数の選び肢は「正解より小さい選び肢の数」をどれも同じ割合にする（正解がいつも大きさの真ん中、をなくす。2026-12-25 の公開から）
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return ms && ms.length === 1 ? parseFloat(ms[0]) * (ms[0].endsWith("万") ? 1e4 : 1) : NaN; };
  function wrongOf(R, ans, ws, n) {
    const u = [...new Set(ws)].filter((x) => x !== ans), byNum = new Map(u.map((x) => [numOf(x), x]));
    if (typeof ans !== "string" || !Number.isFinite(numOf(ans)) || byNum.has(NaN) || byNum.size !== u.length || byNum.size < n || byNum.has(numOf(ans))) return pickN(R, ws, n);
    return wrongByRank(R, numOf(ans), [...byNum.keys()], n).map((v) => byNum.get(v));
  }
  const MEDIA = { kurashi: "飼い方", batsu: "罰則のあるもの", inu: "犬・ねこのきまり", fact: "条文の決まり" };

  // きまりを選ぶ問題の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。むずかしいはまぎらわしい相手 p を必ず入れる。pool：選び肢の候補（番号）
  function distract(R, a, lv, p, pool) {
    const out = [], n = lv === 0 ? 2 : 3;
    if (lv === 2 && p != null) out.push(p);
    for (const i of shuffle(R, pool.filter((x) => x !== a && !out.includes(x)))) { if (out.length >= n) break; out.push(i); }
    return out;
  }
  // 場面の言い回し（きまりごとに3つ）。使う言葉は、きまりごとに決まった手がかり（qa/run.mjs の表）だけ
  const AN = ["犬", "ねこ", "うさぎ", "インコ", "ハムスター"];
  const DC = ["犬", "ねこ"];
  const SCENE = [
    // 0 終生飼養
    [(x) => `飼っている${x.A}が年をとって世話が大変になったが、最後まで面倒を見ると決めた`, (x) => `${x.A}が病気になったが、命を終えるまで、きちんと世話を続けている`, (x) => `家族が増えて忙しくなっても、飼っている${x.A}を最後まで飼い続けると決めた`],
    // 1 逸走防止
    [(x) => `${x.D}が外へ逃げ出さないように、庭の門にかぎをつけた`, (x) => `${x.D}が窓から逃げ出さないように、網戸にロックをつけた`, (x) => `散歩のとき、${x.D}が逃げ出さないように、しっかりとリードを持っている`],
    // 2 繁殖制限
    [(x) => `${x.D}が増えすぎて育てられなくなるおそれがあるので、避妊の手術を受けさせた`, (x) => `${x.D}がみだりに子を産んで育てきれなくならないよう、去勢の手術を受けさせた`, (x) => `飼っている${x.D}の繁殖を防ぐため、獣医師に手術をお願いした`],
    // 3 マイクロチップ
    [(x) => `${x.D}の体に、個体を見分けるICチップを入れた`, (x) => `迷子になっても飼い主がわかるよう、${x.D}にICチップを入れた`, (x) => `飼っている${x.D}に、飼い主の情報を結びつけるICチップを入れた`],
    // 4 遺棄
    [(x) => `飼えなくなったので、${x.A}を山の中に置いてきた`, (x) => `引っ越しのとき、飼っていた${x.A}を元の家に置き去りにした`, (x) => `${x.A}が大きくなって飽きたので、公園に捨てた`],
    // 5 虐待
    [(x) => `${x.n}日間、${x.A}にえさも水もやらず、弱らせた`, (x) => `${x.A}が病気になったのに、病院に連れて行かず、そのままにしている`, (x) => `ふんがたまった狭いケージの中で、${x.A}を何日も飼い続けている`],
    // 6 殺傷
    [(x) => `腹が立って、近所の${x.A}をわざと傷つけた`, (x) => `${x.A}を、腹立ちまぎれに強く投げつけて、けがをさせた`, (x) => `いたずらで${x.A}を殺してしまった`],
  ];
  // 場面を作る。呼ぶ回数はきまりによらず同じ（乱数 R を4回引く）
  function scene(R, a) {
    const x = { A: AN[ri(R, 0, AN.length - 1)], D: DC[ri(R, 0, DC.length - 1)], n: ri(R, 2, 8) }, s = ri(R, 0, 2);
    return { q: SCENE[a][s](x), v: `${a}.${s}.${AN.indexOf(x.A)}${DC.indexOf(x.D)}${x.n}` };
  }
  // きまりを選ぶ問題。ans：答えになるきまりの候補（番号）、p：答えごとのまぎらわしい相手、pool：選び肢の候補
  function nameQ(col, ans, p, pool) {
    return (R, lv) => {
      const a = ans[ri(R, 0, ans.length - 1)], sc = scene(R, a), ds = distract(R, a, lv, p[a], pool);
      return { type: "act", media: MEDIA[col], q: sc.q, opts: shuffle(R, [a, ...ds]).map((i) => TERMS[i]), ans: TERMS[a], rev: false, v: `${sc.v}:${ds.join(".")}` };
    };
  }
  // 決まりの問題。pick(R)：{ q, ans, ws, v }
  function factQ(pick) {
    return (R, lv) => {
      const x = pick(R), ds = wrongOf(R, x.ans, x.ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA.fact, q: x.q, opts: shuffle(R, [x.ans, ...ds]), ans: x.ans, rev: false, ...(x.why ? { why: x.why } : {}), v: `${x.v}:${ds.map((d) => x.ws.indexOf(d)).join(".")}` };
    };
  }
  // A：きまりを答える問題（grp は make で付く）。F：決まりの問題
  const A = (id, lv, col, name, look, key, why, make) => ({ id, lv, a: 0, ans: null, grp: lv > 0 || id === "saigo", col, name, look, key, why, src: ["law"], make });
  const F = (id, lv, name, look, key, why, make) => ({ id, lv, a: -1, ans: null, grp: false, col: "fact", name, look, key, why, src: ["law"], make });
  const NL = "動物愛護管理法では、";

  // 愛護動物への行いごとの拘禁刑の上限（年）と罰金の上限（万円）。第44条から
  const UP = { 遺棄: 1, 虐待: 1, 殺傷: 5 };
  const FINE = { 遺棄: 100, 虐待: 100, 殺傷: 500 };
  const ACT = { 遺棄: "愛護動物を遺棄した者", 虐待: "愛護動物を虐待した者", 殺傷: "愛護動物をみだりに殺したり傷つけたりした者" };
  const YEARS = ["1年", "2年", "3年", "5年", "10年"];
  const YENS = ["30万円", "50万円", "100万円", "300万円", "500万円"];

  const KINDS = [
    // ---- やさしい ----
    A("saigo", 0, "kurashi", "最後まで・置いていく・弱らせる（終生飼養・遺棄・虐待）", "世話を続けるか、置いていくか、弱らせるか。", "最後まで世話するのが終生飼養、置いていくのが遺棄です。",
      NL + "最後まで世話するのが終生飼養、置いていくのが遺棄、えさや治療を与えず弱らせるのが虐待です。",
      nameQ("kurashi", [0, 4, 5], {}, [0, 4, 5])),
    A("korosu", 0, "batsu", "傷つける・置いていく・弱らせる（殺傷・遺棄・虐待）", "動物にしたことを見ます。", "傷つけたり殺したりするのは殺傷、置いていくのは遺棄です。",
      NL + "みだりに殺したり傷つけたりするのが殺傷、置いていくのが遺棄、世話をせず弱らせるのが虐待です。",
      nameQ("batsu", [6, 4, 5], {}, [6, 4, 5])),
    A("inu", 0, "inu", "手術・チップ・逃がさない（繁殖制限・マイクロチップ・逸走防止）", "犬やねこに、してあげたことを見ます。", "手術は繁殖制限、ICチップはマイクロチップ、逃がさないのは逸走防止です。",
      NL + "手術で繁殖を防ぐのが繁殖制限、ICチップを入れるのがマイクロチップ、逃げ出さない手当てが逸走防止です。",
      nameQ("inu", [2, 3, 1], {}, [2, 3, 1])),
    // ---- ふつう ----
    A("bachi", 1, "batsu", "罰則のあること（遺棄・虐待・殺傷）と飼い方", "置いていく・弱らせる・傷つける、のどれかです。", "置いていけば遺棄、弱らせれば虐待、傷つければ殺傷です。",
      NL + "愛護動物を遺棄する、虐待する、みだりに殺したり傷つけたりすることには、罰則が書かれています。",
      nameQ("batsu", [4, 5, 6, 0], {}, [4, 5, 6, 0, 1])),
    A("doryoku", 1, "kurashi", "飼い主のつとめ（終生飼養・逸走防止・繁殖制限・マイクロチップ）", "最後まで・逃がさない・増やさない・チップ、です。", "最後まで世話は終生飼養、逃がさないのは逸走防止です。",
      NL + "最後まで世話するのが終生飼養、逃げ出さない手当てが逸走防止です。手術が繁殖制限、ICチップがマイクロチップです。",
      nameQ("kurashi", [0, 1, 2, 3], {}, [0, 1, 2, 3, 4, 5])),
    A("kyokai", 1, "kurashi", "世話の続け方か、置いていくか（遺棄・終生飼養・逸走防止・虐待）", "世話を続けているか、手放したか、を見ます。", "最後まで世話は終生飼養、置いていくのは遺棄です。",
      NL + "最後まで世話するのが終生飼養、置いていくのが遺棄、逃げ出さない手当てが逸走防止、弱らせるのが虐待です。",
      nameQ("kurashi", [4, 0, 1], {}, [4, 0, 1, 5, 2])),
    F("jougen", 1, "拘禁刑の上限（年）", "条文の「何年以下」です。", "遺棄と虐待は1年以下、殺傷は5年以下です。",
      NL + "愛護動物の遺棄・虐待は1年以下、みだりに殺したり傷つけたりすれば5年以下の拘禁刑です。",
      factQ((R) => {
        const names = ["遺棄", "虐待", "殺傷"], c = ri(R, 0, names.length - 1), s = ri(R, 0, 1), n = names[c];
        return { q: [`${ACT[n]}は、何年以下の拘禁刑？`, `${ACT[n]}の拘禁刑は、上限が何年？`][s], ans: `${UP[n]}年`, ws: YEARS, v: `${c}.${s}` };
      })),
    // ---- むずかしい ----
    A("isute", 2, "batsu", "置いていくか、弱らせるか（遺棄と虐待）", "手放したか、手元で世話をしないか、で分かれます。", "置いていけば遺棄、手元で世話をしなければ虐待です。",
      NL + "愛護動物を置いていくのが遺棄、飼いながら給餌や治療をしないなどで弱らせるのが虐待です。",
      nameQ("batsu", [4, 5], { 4: 5, 5: 4 }, [4, 5, 6, 0, 1])),
    A("gyakutai", 2, "batsu", "弱らせるか、傷つけるか（虐待・殺傷・遺棄）", "世話をしないのか、手を出したのかを見ます。", "世話をせず弱らせれば虐待、手を出して傷つければ殺傷です。",
      NL + "給餌や治療をせず弱らせるのが虐待、みだりに殺したり傷つけたりするのが殺傷、置いていくのが遺棄です。",
      nameQ("batsu", [5, 6, 4], { 5: 6, 6: 5, 4: 5 }, [4, 5, 6, 0, 2])),
    A("mc", 2, "inu", "手術か、チップか、逃がさないか（繁殖制限・マイクロチップ・逸走防止）", "犬やねこにしてあげたことの中身を見ます。", "手術は繁殖制限、ICチップはマイクロチップです。",
      NL + "手術で繁殖を防ぐのが繁殖制限、ICチップを入れるのがマイクロチップ、逃げ出さない手当てが逸走防止です。",
      nameQ("inu", [3, 2, 1], { 3: 2, 2: 3, 1: 0 }, [0, 1, 2, 3, 4, 5])),
    A("ikiru", 2, "kurashi", "最後まで世話か、置いていくか（終生飼養・遺棄・逸走防止）", "最後まで世話するのか、手放したのかを見ます。", "最後まで世話は終生飼養、置いていくのは遺棄です。",
      NL + "最後まで世話するのが終生飼養、置いていくのが遺棄、逃げ出さない手当てが逸走防止です。",
      nameQ("kurashi", [0, 4, 1], { 0: 4, 4: 0, 1: 0 }, [0, 1, 4, 5, 2])),
    F("joken", 2, "条文の言葉", "条文の言い回しを思い出します。", "愛護動物は、人が占有している哺乳類・鳥類・爬虫類です。",
      NL + "愛護動物には、人が占有している哺乳類・鳥類・爬虫類が入ります。魚類や昆虫類は入りません。",
      factQ((R) => {
        const L = [
          { q: "愛護動物には、人が占有している哺乳類・鳥類・何が入る？", ans: "爬虫類", ws: ["魚類", "昆虫類", "両生類", "甲殻類"], why: NL + "愛護動物には、人が占有している哺乳類・鳥類・爬虫類が入ります。魚類や昆虫類は入りません。" },
          { q: "動物の所有者は、その動物がその何を終えるまで適切に飼うよう努める？", ans: "命", ws: ["病気", "年齢", "役目", "成長"], why: NL + "所有者は、動物がその命を終えるまで適切に飼うよう努めます（第7条第4項。終生飼養）。" },
          { q: "犬や猫の所有者は、何を不能にする手術その他の措置を講じる？", ans: "生殖", ws: ["歩行", "呼吸", "食事", "鳴き声"], why: NL + "犬や猫が育てきれないほど増えるおそれがあるときは、生殖を不能にする手術などをしなければなりません（第37条）。" },
          { q: "犬や猫にマイクロチップを入れた人は、入れた日から何日を経過する日までに環境大臣の登録を受ける？", ans: "30日", ws: ["7日", "14日", "60日", "90日"], why: NL + "マイクロチップを入れたら、30日を経過する日までに環境大臣の登録を受けなければなりません（第39条の5）。" },
        ], i = ri(R, 0, L.length - 1);
        return { ...L[i], v: `${i}` };
      })),
    F("bakkin", 2, "罰金の上限", "条文の「何円以下の罰金」です。", "遺棄と虐待は100万円以下、殺傷は500万円以下です。",
      NL + "愛護動物の遺棄・虐待は100万円以下、みだりに殺したり傷つけたりすれば500万円以下の罰金です。",
      factQ((R) => {
        const names = ["遺棄", "虐待", "殺傷"], c = ri(R, 0, names.length - 1), s = ri(R, 0, 1), n = names[c];
        return { q: [`${ACT[n]}の罰金は、上限が何円？`, `${ACT[n]}は、何円以下の罰金？`][s], ans: `${FINE[n]}万円`, ws: YENS, v: `${c}.${s}` };
      })),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "gou|2026-12-25:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv), grp = k.grp ? GK[GOF[TERMS.indexOf(p.ans)]] : null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, ...p, ...(p.type === "act" ? { why: ANSWHY[p.ans] } : {}), grp, gwhy: grp ? GWHY[GK.indexOf(grp)] : "", src: [...new Set([...k.src, ...(grp ? GSRC[grp] : [])])].map((s) => SRC[s]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 上級の種類は前の日と重ならないよう回して選ぶ（公開の日から。むずかしい6種類から3つ）。今日のむずかしい1問は上級の3種類のほかから選ぶ
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2).filter((x) => !hardWin(date).includes(x)), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) { return hardWin(date).map((id, i) => `${id}|${date}:h${i}`); }

  const KKM = { KINDS, BY, GROUPS, GOF, GWHY, GSRC, LV, SRC, TERMS, ORGS: TERMS, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = KKM; else root.KKM = KKM;
})(typeof self !== "undefined" ? self : this);
