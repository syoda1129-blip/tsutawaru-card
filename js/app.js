// つたわるカード：画面の切りかえと動き
//
// しくみ（かんたんな説明）
// ・このアプリは、1つのページの中で画面を入れかえます。
// ・いまの画面は、アドレスの「#」のあとの名前で決まります。
//     例：#home（ホーム）、#work（しごと）、#work-cards（しごとのカード）
// ・「もどる」は、いつも1つ上の画面へ。「ホーム」は、ホーム画面へ行きます。

(function () {
  "use strict";

  const screenEl = document.getElementById("screen");
  const topbarEl = document.getElementById("topbar");
  const backBtn = document.getElementById("btn-back");
  const homeBtn = document.getElementById("btn-home");

  // データ（data/phrases.js）が読みこめていないときは、知らせて止める
  if (typeof SCENES === "undefined" || typeof PHRASES === "undefined") {
    screenEl.innerHTML =
      '<p class="notice">データが よみこめません。data/phrases.js を たしかめて ください。</p>';
    return;
  }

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

  // ---------- 画面の中身 ----------

  // ホーム：シーンをえらぶ
  function viewHome() {
    const tiles = SCENES.map((s) => `
      <button type="button" class="btn tile scene-${esc(s.id)}" data-go="${esc(s.id)}">
        ${plate(s.emoji)}<span>${esc(s.ja)}</span>
      </button>`).join("");

    return `
      <h1 tabindex="-1"><span class="logo">${emoji("💬")}</span><span>つたわる カード</span></h1>
      <p class="lead">${emoji("👇")}<span>どこで つかう？</span></p>
      <div class="tiles">${tiles}</div>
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
          ${plate("🃏")}<span>カードを みる</span>
        </button>
        <button type="button" class="btn tile scene-${id}" data-go="${id}-practice">
          ${plate("✏️")}<span>れんしゅう する</span>
        </button>
      </div>`;
  }

  // まだ作っていない画面（このあとのステップで作る）
  function viewSoon(icon, title) {
    return `
      <h1 tabindex="-1">${plate(icon)}<span>${esc(title)}</span></h1>
      <p class="soon">${emoji("🚧")}<span>いま つくって います</span></p>`;
  }

  // ---------- 画面の名前 → 中身と「もどる」先 ----------
  // name は「#」のあとの名前。返すもの：
  //   view   : 画面の中身を作る関数
  //   parent : 「もどる」で行く画面の名前
  //   title  : ブラウザのタブに出す名前
  function findRoute(name) {
    if (name === "home") {
      return { view: viewHome, parent: null, title: "" };
    }
    if (name === "prefs") {
      return { view: () => viewSoon("⚙️", "せってい"), parent: "home", title: "せってい" };
    }
    for (const s of SCENES) {
      if (name === s.id) {
        return { view: () => viewScene(s), parent: "home", title: s.ja };
      }
      if (name === s.id + "-cards") {
        return { view: () => viewSoon("🃏", "カード"), parent: s.id, title: s.ja + " カード" };
      }
      if (name === s.id + "-practice") {
        return { view: () => viewSoon("✏️", "れんしゅう"), parent: s.id, title: s.ja + " れんしゅう" };
      }
    }
    return null; // しらない名前
  }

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

  // ブラウザの履歴で移動したあと、ちゃんと着いたかを確かめる。着いていなければ、その画面を直接出す
  // （プレビュー用のページなど、ブラウザの履歴が使えない場所のための予備）
  function checkArrived(name) {
    setTimeout(() => {
      if (currentName() !== name) {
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
    screenEl.innerHTML = route.view();
    document.title = route.title ? `${route.title}｜つたわるカード` : "つたわるカード";
    window.scrollTo(0, 0);
    const heading = screenEl.querySelector("h1");
    if (heading) heading.focus({ preventScroll: true });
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

  // data-go="名前" のボタンをおしたら、その画面へ進む
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-go]");
    if (!button || isLocked()) return;
    go(button.dataset.go);
  });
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
