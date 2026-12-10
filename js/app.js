// つたわるカード：画面の切りかえと動き
//
// しくみ（かんたんな説明）
// ・このアプリは、1つのページの中で画面を入れかえます。
// ・いまの画面は、アドレスの「#」のあとの名前で決まります。
//     例：#home（ホーム）、#work（しごと）、#work-cards（しごとのカード）、#card-hello（カード1まい）、
//         #prefs（せってい）、#prefs-size（もじの おおきさ）
// ・「もどる」は、いつも1つ上の画面へ。「ホーム」は、ホーム画面へ行きます。

(function () {
  "use strict";

  // Android の「ホーム画面に追加」で使う、アプリの名前とアイコンの設定（manifest.webmanifest）。
  // インターネットで開いたときだけ読みこむ。ファイルを直接ひらいたとき（ダブルクリック）は、
  // ブラウザが読みこみを止めて、エラーが出るため。
  // 設定の display は "browser"：Android では、ホーム画面から開いても、今までどおりブラウザの中で開く
  if (location.protocol === "https:" || location.protocol === "http:") {
    const manifest = document.createElement("link");
    manifest.rel = "manifest";
    manifest.href = "manifest.webmanifest";
    document.head.appendChild(manifest);
  }

  const screenEl = document.getElementById("screen");
  const topbarEl = document.getElementById("topbar");
  const backBtn = document.getElementById("btn-back");
  const homeBtn = document.getElementById("btn-home");

  // データ（data/phrases.js）が読みこめていないときは、知らせて止める
  if (typeof SCENES === "undefined" || typeof PHRASES === "undefined") {
    screenEl.innerHTML =
      '<p class="notice"><span class="emoji" aria-hidden="true">⚠️</span>'
      + '<span>データが よみこめません。data/phrases.js を たしかめて ください。</span></p>';
    return;
  }

  // 読み上げ（js/speech.js）。読みこめていないときは「声が出ない」としてあつかう
  const speech = typeof Speech !== "undefined" ? Speech : { available: false, speak: () => false, setRate: () => {} };

  // ---------- 小さな道具 ----------

  // 文字を HTML に入れる前に、記号（< や & など）を置きかえる。表示がくずれないようにするため
  function esc(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  // 絵文字。読み上げソフト（スクリーンリーダー）には読ませない（となりの文字を読めば十分なので）
  function emoji(e) {
    return `<span class="emoji" aria-hidden="true">${esc(e)}</span>`;
  }

  // 絵を、丸い台にのせて出す（台の色は、シーンのクラスで決まる）
  function plate(e) {
    return `<span class="plate">${emoji(e)}</span>`;
  }

  function findScene(id) {
    return SCENES.find((s) => s.id === id);
  }

  function findPhrase(id) {
    return PHRASES.find((p) => p.id === id);
  }

  // ---------- せってい ----------
  // せっていは、このブラウザの中（localStorage）だけに 保存する。インターネットには 送らない。
  // 保存できない ブラウザ（プライベートモードなど）でも、ページを とじるまでは つかえる
  const PREFS_KEY = "tsutawaru-card:prefs";
  // せっていの 画面（せっていの メニューに ならぶ 順番）
  const PREF_SCREENS = [
    { key: "size", emoji: "🔍", ja: "もじの おおきさ" },
    { key: "kana", emoji: "🔤", ja: "カタカナ よみ" },
    { key: "speed", emoji: "🗣️", ja: "こえの はやさ" },
  ];
  // えらべるもの。value は 保存する あたい。さいしょの ものが、はじめの せってい
  //   もじの おおきさ：ふつう 24px・おおきい 28px・とても おおきい 32px（css/style.css）
  //   こえの はやさ　：ふつうの 速さ。「🐌 ゆっくり」ボタンは、いつも 0.6（js/speech.js）
  const PREF_OPTIONS = {
    size: [
      { value: "m", ja: "ふつう" },
      { value: "l", ja: "おおきい" },
      { value: "xl", ja: "とても おおきい" },
    ],
    kana: [
      { value: "on", ja: "だす", pic: "👀" },
      { value: "off", ja: "ださない", pic: "🙈" },
    ],
    speed: [
      { value: "1", ja: "ふつう", pic: "🚶" },
      { value: "0.85", ja: "すこし ゆっくり", pic: "🐢" },
      { value: "0.7", ja: "ゆっくり", pic: "🐌" },
    ],
  };

  function findOption(key, value) {
    return PREF_OPTIONS[key] && PREF_OPTIONS[key].find((o) => o.value === value);
  }

  // 保存してある せっていを 読む。ないとき・こわれているときは、はじめの せってい
  function loadPrefs() {
    const prefs = {};
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(PREFS_KEY));
    } catch (e) {
      // 保存を つかえない ブラウザ や、こわれた データ
    }
    for (const key of Object.keys(PREF_OPTIONS)) {
      const value = saved && typeof saved === "object" ? saved[key] : undefined;
      prefs[key] = findOption(key, value) ? value : PREF_OPTIONS[key][0].value;
    }
    return prefs;
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
      // 保存できなくても、いま ひらいている あいだは つかえる
    }
  }

  // せっていを、画面と声に あてはめる
  //   data-size … 文字の大きさ（css/style.css）。big … おおきい・とても おおきい のとき（スマホでの ならべ方を かえる）
  function applyPrefs() {
    const root = document.documentElement;
    root.dataset.size = prefs.size;
    root.classList.toggle("big", prefs.size !== "m");
    speech.setRate(Number(prefs.speed));
  }

  const prefs = loadPrefs();
  applyPrefs();

  // ---------- 画面の中身 ----------

  // ホーム：シーンをえらぶ
  function viewHome() {
    const tiles = SCENES.map((s) => `
      <button type="button" class="btn tile scene-${esc(s.id)}" data-go="${esc(s.id)}">
        ${plate(s.emoji)}<span>${esc(s.ja)}</span>
      </button>`).join("");

    return `
      <h1 class="home-title" tabindex="-1"><span class="logo"><img src="img/icon.svg" alt=""></span><span>つたわる カード</span></h1>
      <p class="lead">${emoji("👇")}<span>どこで つかう？</span></p>
      <div class="tiles tiles-scenes">${tiles}</div>
      <div class="sub-actions">
        <button type="button" class="btn sub-btn" data-go="prefs">
          ${emoji("⚙️")}<span>せってい</span>
        </button>
      </div>`;
  }

  // シーンのメニュー：カードを見るか、れんしゅうするか
  function viewScene(scene) {
    const id = esc(scene.id);
    return `
      <h1 class="scene-${id}" tabindex="-1">${plate(scene.emoji)}<span>${esc(scene.ja)}</span></h1>
      <p class="lead">${emoji("👇")}<span>なにを する？</span></p>
      <div class="tiles">
        <button type="button" class="btn tile scene-${id}" data-go="${id}-cards">
          ${plate("📇")}<span>カードを みる</span>
        </button>
        <button type="button" class="btn tile scene-${id}" data-go="${id}-practice">
          ${plate("✏️")}<span>れんしゅう する</span>
        </button>
      </div>`;
  }

  // カード一覧：おすと英語が流れて、そのカードの画面へ進む
  function viewCards(scene) {
    const id = esc(scene.id);
    const cards = PHRASES.filter((p) => p.scene === scene.id).map((p) => `
      <button type="button" class="btn phrase scene-${id}" data-card="${esc(p.id)}">
        ${plate(p.emoji)}
        <span class="phrase-text">
          <span class="en" lang="en">${esc(p.en)}</span>
          <span class="ja">${esc(p.ja)}</span>
        </span>
      </button>`).join("");

    return `
      <h1 class="scene-${id}" tabindex="-1">${plate("📇")}<span>${esc(scene.ja)}の カード</span></h1>
      <p class="lead">${emoji("👇")}<span>おして きいて みよう</span></p>
      <div class="cards">${cards}</div>`;
  }

  // 声が出ないブラウザで出す おしらせ
  function noVoiceNote() {
    return `<p class="note">${emoji("🔇")}<span>この ブラウザでは、こえが でません。Chrome か Safari で ひらいて ください。</span></p>`;
  }

  // カタカナ読み：せっていで「だす」のときだけ
  function kanaLine(p) {
    return prefs.kana === "on" ? `<p class="kana">${esc(p.kana)}</p>` : "";
  }

  // カード1まい：大きな絵と英語。もういちど聞く・ゆっくり聞く・あいてに みせる
  function viewCard(p) {
    const id = esc(p.id);
    const sayButtons = speech.available
      ? `<button type="button" class="btn action" data-say="${id}">
          ${emoji("🔊")}<span>もういちど</span>
        </button>
        <button type="button" class="btn action" data-say="${id}" data-slow="1">
          ${emoji("🐌")}<span>ゆっくり</span>
        </button>`
      : "";

    // カードの中の文字には、上の大きな絵がそえてある
    return `
      <div class="card-face scene-${esc(p.scene)}">
        ${plate(p.emoji)}
        <h1 class="en" lang="en" tabindex="-1">${esc(p.en)}</h1>
        ${kanaLine(p)}
        <p class="ja">${esc(p.ja)}</p>
      </div>
      <div class="actions">
        ${sayButtons}
        <button type="button" class="btn action action-wide" data-go="show-${id}">
          ${emoji("👀")}<span>あいてに みせる</span>
        </button>
      </div>
      ${speech.available ? "" : noVoiceNote()}`;
  }

  // みせる：あいての人に見せるため、英語を画面いっぱいに大きく出す（大きさは fitShow で決める）
  // 下に「よみあげる」と「ゆっくり」を ならべる
  function viewShow(p) {
    const id = esc(p.id);
    const say = speech.available
      ? `<div class="show-listen">
          <button type="button" class="btn action show-say" data-say="${id}">
            ${emoji("🔊")}<span>よみあげる</span>
          </button>
          <button type="button" class="btn action show-say" data-say="${id}" data-slow="1">
            ${emoji("🐌")}<span>ゆっくり</span>
          </button>
        </div>`
      : "";
    return `
      <div class="show">
        <div class="show-box scene-${esc(p.scene)}">
          <div class="show-inner">
            ${plate(p.emoji)}
            <h1 class="show-en" lang="en" tabindex="-1">${esc(p.en)}</h1>
          </div>
        </div>
        ${say}
      </div>`;
  }

  // ---------- れんしゅう ----------
  // 1回6問。英語を聞いて、合う絵を2つから選ぶ。
  // まちがえても、バツ印・ブザー・点数・時間制限は出さない。何回でも選びなおせる。できたら、ほめる
  //   state … "intro"（やりかた） / "ask"（えらぶ） / "wrong"（まちがえた）
  //           / "right"（できた） / "end"（ぜんぶ できた）
  // 英語は、ボタンを おした すぐあとに読む（スマホは、おしたときでないと声が出ないため）。
  // そのため、さいしょに「はじめる」ボタンを おいて、おしたら 1もんめを 読む
  let practice = null;

  // ならびを ばらばらにする（フィッシャー・イェーツの方法）
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startPractice(scene) {
    practice = { scene, list: shuffle(PHRASES.filter((p) => p.scene === scene.id)), index: -1, state: "intro" };
  }

  // つぎの問題：正解と、ほかの1まいを えらんで、上下の ならびも ばらばらにする
  function nextQuestion() {
    practice.index += 1;
    if (practice.index >= practice.list.length) {
      practice.state = "end";
      return;
    }
    const answer = practice.list[practice.index];
    const others = practice.list.filter((p) => p !== answer);
    practice.choices = shuffle([answer, others[Math.floor(Math.random() * others.length)]]);
    practice.state = "ask";
  }

  function currentAnswer() {
    return practice && practice.list[practice.index];
  }

  // すすみぐあい：おわった問題は ぬりつぶした丸、いまの問題は 大きな わくの丸
  function progressDots() {
    const total = practice.list.length;
    const done = practice.state === "right" || practice.state === "end" ? practice.index + 1 : practice.index;
    const now = Math.min(practice.index + 1, total);
    const dots = practice.list.map((_, i) =>
      `<span class="dot${i < done ? " done" : ""}${i === practice.index && practice.state !== "end" ? " now" : ""}"></span>`).join("");
    return `<div class="dots" role="img" aria-label="${total}もん の うち ${now}もんめ">${dots}</div>`;
  }

  // れんしゅうの画面は、上（見出し・すすみぐあい・ことば）と、下（おす ボタン）に分ける。
  // スマホを横にしたときは、上と下を 左右に ならべる（スクロールしなくても ボタンが見えるように）
  function viewPractice(scene) {
    const id = esc(scene.id);
    // 見出しは みじかく「れんしゅう」（シーンの メニューで おした ボタンと おなじ 絵と ことば）
    const head = `<h1 class="scene-${id}" tabindex="-1">${plate("✏️")}<span>れんしゅう</span></h1>`;
    if (!speech.available) return head + noVoiceNote();
    const layout = (top, bottom) => `
      <div class="practice practice-${practice.state}">
        <div class="practice-top">${head}${top}</div>
        <div class="practice-bottom">${bottom}</div>
      </div>`;
    const wide = (action, icon, label) => `
      <div class="actions">
        <button type="button" class="btn action action-wide" data-practice="${action}">
          ${emoji(icon)}<span>${label}</span>
        </button>
      </div>`;

    if (practice.state === "intro") {
      return layout(`
        <ol class="howto">
          <li>${emoji("🔊")}<span>えいごを きく</span></li>
          <li>${emoji("👆")}<span>あう えを えらぶ</span></li>
        </ol>`, wide("start", "▶️", "はじめる"));
    }

    if (practice.state === "end") {
      return layout(`${progressDots()}
        <p class="stamp stamp-big" tabindex="-1" data-focus>${emoji("💮")}<span>ぜんぶ できた！</span></p>`,
        wide("again", "🔁", "もういちど する"));
    }

    const answer = currentAnswer();
    if (practice.state === "right") {
      // できた！：正解のカードを見せる（おすと、もういちど英語が流れる）
      return layout(`${progressDots()}
        <p class="stamp" tabindex="-1" data-focus>${emoji("💮")}<span>できた！</span></p>`, `
        <button type="button" class="btn phrase scene-${id}" data-practice="say">
          ${plate(answer.emoji)}
          <span class="phrase-text">
            <span class="en" lang="en">${esc(answer.en)}</span>
            <span class="ja">${esc(answer.ja)}</span>
          </span>
        </button>
        ${wide("next", "➡️", "つぎへ")}`);
    }

    // えらぶ。まちがえたときは、ことばだけ かえて、英語を もういちど流す（バツ印は出さない）。
    // 2つの ことばは おなじ場所に かさねておき、見えるほうを入れかえる。
    // こうすると、ことばが かわっても、下の ボタンの位置が ずれない
    const wrong = practice.state === "wrong";
    const askBox = `
      <div class="ask-box">
        <p class="ask${wrong ? " is-off" : ""}"${wrong ? ' aria-hidden="true"' : ""}>${emoji("👇")}<span>あう えを えらぼう</span></p>
        <p class="ask ask-again${wrong ? "" : " is-off"}"${wrong ? ' tabindex="-1" data-focus' : ' aria-hidden="true"'}>${emoji("👂")}<span>もういちど きいて みよう</span></p>
      </div>`;
    const choices = practice.choices.map((p) => `
      <button type="button" class="btn phrase choice scene-${id}" data-choice="${esc(p.id)}">
        ${plate(p.emoji)}<span class="ja">${esc(p.ja)}</span>
      </button>`).join("");
    return layout(`${progressDots()}
      <div class="listen">
        <button type="button" class="btn" data-practice="say">${emoji("🔊")}<span>きく</span></button>
        <button type="button" class="btn" data-practice="say" data-slow="1">${emoji("🐌")}<span>ゆっくり</span></button>
      </div>
      ${askBox}`, `<div class="choices">${choices}</div>`);
  }

  // ---------- せっていの画面 ----------

  // せっていの メニュー：3つ。いまの せっていも 出す
  function viewPrefs() {
    const items = PREF_SCREENS.map((item) => `
      <button type="button" class="btn phrase pref-item" data-go="prefs-${item.key}">
        ${plate(item.emoji)}
        <span class="phrase-text">
          <span class="pref-name">${esc(item.ja)}</span>
          <span class="ja">いま：${esc(findOption(item.key, prefs[item.key]).ja)}</span>
        </span>
      </button>`).join("");
    return `
      <h1 tabindex="-1">${plate("⚙️")}<span>せってい</span></h1>
      <p class="lead">${emoji("👇")}<span>なにを かえる？</span></p>
      <div class="pref-list">${items}</div>`;
  }

  // みほんの カード（👋 Hello!）：もじの おおきさ と カタカナ よみ が、カードで どう みえるか
  // （data/phrases.js から hello を けしても こわれないように、ないときは 1まいめの カード）
  function sampleCard() {
    const p = findPhrase("hello") || PHRASES[0];
    return `
      <p class="lead">${emoji("📇")}<span>カードは こう みえます</span></p>
      <div class="card-face sample scene-${esc(p.scene)}">
        ${plate(p.emoji)}
        <p class="card-en en" lang="en">${esc(p.en)}</p>
        ${kanaLine(p)}
        <p class="ja">${esc(p.ja)}</p>
      </div>`;
  }

  // せっていの 1つの画面：えらぶ ボタン（2つか3つ）。えらんでいる ものには ✅ と 太い わく。
  // おすと すぐに かわって、保存される（「ほぞん」ボタンは ない）
  function viewPrefScreen(item) {
    const head = `<h1 tabindex="-1">${plate(item.emoji)}<span>${esc(item.ja)}</span></h1>`;
    if (item.key === "speed" && !speech.available) return head + noVoiceNote();
    const options = PREF_OPTIONS[item.key].map((o) => {
      const on = prefs[item.key] === o.value;
      // もじの おおきさ の 絵は、その 大きさの「あ」
      const pic = item.key === "size"
        ? `<span class="plate glyph glyph-${esc(o.value)}" aria-hidden="true">あ</span>`
        : plate(o.pic);
      return `
        <button type="button" class="btn option${on ? " is-on" : ""}" data-pref="${item.key}" data-value="${esc(o.value)}" aria-pressed="${on}"${on ? " data-focus" : ""}>
          ${pic}<span class="option-name">${esc(o.ja)}</span>
          <span class="option-mark">${on ? emoji("✅") : ""}</span>
        </button>`;
    }).join("");
    const lead = item.key === "speed"
      ? `<p class="lead">${emoji("👇")}<span>おして きいて みよう</span></p>`
      : `<p class="lead">${emoji("👇")}<span>どれに する？</span></p>`;
    return `${head}${lead}
      <div class="options">${options}</div>
      ${item.key === "speed" ? "" : sampleCard()}`;
  }

  // ---------- 画面の名前 → 中身と「もどる」先 ----------
  // name は「#」のあとの名前。返すもの：
  //   view   : 画面の中身を作る関数
  //   parent : 「もどる」で行く画面の名前
  //   title  : ブラウザのタブに出す名前
  //   fill   : true なら、画面の高さいっぱいに広げる（みせる）
  //   onEnter: この画面に はいったときに、1回だけ する こと（れんしゅう）
  function findRoute(name) {
    if (name === "home") {
      return { view: viewHome, parent: null, title: "" };
    }
    if (name === "prefs") {
      return { view: viewPrefs, parent: "home", title: "せってい" };
    }
    for (const item of PREF_SCREENS) {
      if (name === "prefs-" + item.key) {
        return { view: () => viewPrefScreen(item), parent: "prefs", title: item.ja };
      }
    }
    for (const s of SCENES) {
      if (name === s.id) {
        return { view: () => viewScene(s), parent: "home", title: s.ja };
      }
      if (name === s.id + "-cards") {
        return { view: () => viewCards(s), parent: s.id, title: s.ja + "の カード" };
      }
      if (name === s.id + "-practice") {
        // onEnter：この画面に はいったときに、1回だけ する こと（れんしゅうを はじめから）
        return { view: () => viewPractice(s), parent: s.id, title: s.ja + "の れんしゅう", onEnter: () => startPractice(s) };
      }
    }
    for (const p of PHRASES) {
      if (name === "card-" + p.id) {
        return { view: () => viewCard(p), parent: p.scene + "-cards", title: p.ja };
      }
      if (name === "show-" + p.id) {
        // fill：画面の高さいっぱいに広げる
        return { view: () => viewShow(p), parent: "card-" + p.id, title: "みせる " + p.ja, fill: true };
      }
    }
    return null; // しらない名前
  }

  // ---------- みせる：英語を、画面いっぱいの大きさにする ----------

  // 「みせる」の高さを画面に合わせてから、英語の文字の大きさを決める。
  // 大きさは、わくに おさまる いちばん大きいものを、半分ずつ しぼりこんで さがす
  // （24px より小さくはしない。ことばの とちゅうでは 行をかえない）
  function fitShow() {
    const show = screenEl.querySelector(".show");
    if (!show) return;
    const rootStyle = getComputedStyle(document.documentElement);
    const screenStyle = getComputedStyle(screenEl);
    const used = (topbarEl.hidden ? 0 : topbarEl.offsetHeight)
      + parseFloat(rootStyle.borderTopWidth)
      + parseFloat(screenStyle.paddingTop) + parseFloat(screenStyle.paddingBottom);
    show.style.height = Math.max(200, window.innerHeight - used) + "px";

    const box = show.querySelector(".show-box");
    const inner = show.querySelector(".show-inner");
    const text = show.querySelector(".show-en");
    const boxStyle = getComputedStyle(box);
    const room = box.clientHeight - parseFloat(boxStyle.paddingTop) - parseFloat(boxStyle.paddingBottom);
    const fits = () => inner.offsetHeight <= room && text.scrollWidth <= text.clientWidth;

    let lo = 24, hi = 320;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      text.style.fontSize = mid + "px";
      if (fits()) lo = mid; else hi = mid;
    }
    text.style.fontSize = lo + "px";
  }

  // スマホを横にしたときなど、画面の大きさが変わったら、大きさを決めなおす
  let fitTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitShow, 150);
  });
  // 文字の形（フォント）が あとから読みこまれたときも、決めなおす
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitShow);

  // ---------- 画面の移動 ----------

  // 開いた画面の名前を、開いた順にためておく。ブラウザの「戻る」と動きを合わせるため
  let trail = [];

  // 画面が変わってすぐのタップは受けつけない。すばやく2回おしても、2つ先へ進まないように
  const LOCK_MS = 400;
  let lockUntil = 0;
  function isLocked() {
    return Date.now() < lockUntil;
  }

  function currentName() {
    try {
      return decodeURIComponent(location.hash.slice(1)) || "home";
    } catch (e) {
      return "home"; // # のあとが こわれた文字のとき
    }
  }

  // ブラウザの履歴で移動したあと、画面が動いたかを確かめる。動いていなければ、その画面を直接出す
  // （プレビュー用のページなど、ブラウザの履歴が使えない場所のための予備）
  // 「着いたか」ではなく「動いたか」で見る。すぐに別の画面へ移ったときに、引きもどさないため
  function checkArrived(name) {
    const before = location.hash;
    setTimeout(() => {
      if (location.hash === before) {
        trail[trail.length - 1] = name;
        location.replace("#" + name);
      }
    }, 300);
  }

  // 先の画面へ進む
  function go(name) {
    if (name === currentName()) return;
    trail.push(name);
    location.hash = name;
  }

  // 1つ上の画面へもどる
  function goBack() {
    const route = findRoute(currentName());
    const parent = (route && route.parent) || "home";
    if (trail[trail.length - 2] === parent) {
      // 1つ前に見ていた画面が「上の画面」なら、ブラウザの「戻る」と同じ動きにする
      trail.pop();
      lockUntil = Date.now() + LOCK_MS;
      history.back();
      checkArrived(parent);
    } else {
      trail[trail.length - 1] = parent;
      location.replace("#" + parent);
    }
  }

  // ホームへもどる
  function goHome() {
    const i = trail.lastIndexOf("home");
    if (i < 0) {
      go("home");
      return;
    }
    const steps = trail.length - 1 - i;
    if (steps > 0) {
      trail.length = i + 1;
      lockUntil = Date.now() + LOCK_MS;
      history.go(-steps);
      checkArrived("home");
    }
  }

  // いまの名前の画面を出す
  function render() {
    const name = currentName();
    const route = findRoute(name);
    if (!route) {
      // しらない名前のときは、ホームへ
      trail[trail.length - 1] = "home";
      location.replace("#home");
      return;
    }
    topbarEl.hidden = name === "home";
    screenEl.classList.toggle("screen-fill", !!route.fill);
    if (route.onEnter) route.onEnter();
    screenEl.innerHTML = route.view();
    if (route.fill) fitShow();
    document.title = route.title ? `${route.title}｜つたわるカード` : "つたわるカード";
    window.scrollTo(0, 0);
    const heading = screenEl.querySelector("h1");
    if (heading) heading.focus({ preventScroll: true });
    lockUntil = Date.now() + LOCK_MS;
  }

  // おなじ画面のまま、中身だけ かえる（れんしゅうで、答えを えらんだとき など）
  // keepScroll：スクロールの いちは そのままにして、えらんだ ボタンが 見えるようにする（せってい）
  function update(keepScroll) {
    const route = findRoute(currentName());
    if (!route) return;
    screenEl.innerHTML = route.view();
    if (!keepScroll) window.scrollTo(0, 0);
    const target = screenEl.querySelector("[data-focus]") || screenEl.querySelector("h1");
    if (target) {
      target.focus({ preventScroll: true });
      if (keepScroll) target.scrollIntoView({ block: "nearest" });
    }
    lockUntil = Date.now() + LOCK_MS;
  }

  // ブラウザの「戻る」「進む」や、アドレスの # が変わったとき
  window.addEventListener("hashchange", () => {
    const name = currentName();
    if (trail[trail.length - 1] !== name) {
      if (trail[trail.length - 2] === name) trail.pop(); // ブラウザの「戻る」
      else trail.push(name);                              // ブラウザの「進む」など
    }
    render();
  });

  // ボタンをおしたとき
  //   data-go="名前"   … その画面へ進む
  //   data-card="id"   … 英語を読んで、そのカードの画面へ進む（カード一覧）
  //   data-say="id"    … 英語を読む。data-slow があれば、ゆっくり（カード1まい・みせる）
  //   data-practice    … れんしゅう：start（はじめる）・say（読む）・next（つぎへ）・again（もういちど）
  //   data-choice="id" … れんしゅう：答えを えらぶ
  //   data-pref="key"  … せってい：data-value に かえる
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-go], [data-card], [data-say], [data-practice], [data-choice], [data-pref]");
    if (!button || isLocked()) return;
    const data = button.dataset;
    if (data.practice || data.choice) {
      onPractice(data);
    } else if (data.pref) {
      onPref(data.pref, data.value);
    } else if (data.go) {
      go(data.go);
    } else if (data.card) {
      const p = findPhrase(data.card);
      if (!p) return;
      speech.speak(p.en); // おした すぐあとに読む（スマホは、おしたときでないと声が出ないため）
      go("card-" + p.id);
    } else if (data.say) {
      const p = findPhrase(data.say);
      if (p) speech.speak(p.en, "slow" in data);
    }
  });

  // れんしゅうの ボタン
  function onPractice(data) {
    if (!practice) return;
    const state = practice.state;
    const action = data.practice;

    // つぎの問題へ（はじめる・つぎへ・もういちど する）。問題が出たら、すぐに英語を読む
    if ((action === "start" && state === "intro") || (action === "next" && state === "right")
        || (action === "again" && state === "end")) {
      if (action === "again") startPractice(practice.scene);
      nextQuestion();
      update();
      if (practice.state === "ask") speech.speak(currentAnswer().en);
      return;
    }

    const answer = currentAnswer();
    if (!answer) return;
    if (action === "say") {
      speech.speak(answer.en, "slow" in data);
    } else if (data.choice && (state === "ask" || state === "wrong")) {
      // できた！ → ほめて、正解の英語を もういちど聞かせる
      // ちがう   → 「もういちど きいて みよう」と出して、英語を もういちど流す（ブザーは ならさない）
      practice.state = data.choice === answer.id ? "right" : "wrong";
      update();
      speech.speak(answer.en);
    }
  }

  // せっていの ボタン：すぐに かえて、保存する
  function onPref(key, value) {
    if (!findOption(key, value)) return;
    prefs[key] = value;
    savePrefs();
    applyPrefs();
    update(true);
    // こえの はやさ：えらんだ 速さで、みほんの 英語を読む（「Just a moment, please.」は
    // 「Hello!」より 長いので、速さの ちがいが わかりやすい。ないときは 1まいめの カード）
    if (key === "speed") speech.speak((findPhrase("moment") || PHRASES[0]).en);
  }

  backBtn.addEventListener("click", () => {
    if (!isLocked()) goBack();
  });
  homeBtn.addEventListener("click", () => {
    if (!isLocked()) goHome();
  });

  // iPhone で、ボタンをおしたときの見た目（沈む）を出すため
  document.addEventListener("touchstart", () => {}, { passive: true });

  // はじめの画面
  trail = [currentName()];
  render();
})();
