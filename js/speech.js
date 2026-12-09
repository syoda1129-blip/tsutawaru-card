// つたわるカード：英語の読み上げ
//
// しくみ（かんたんな説明）
// ・ブラウザに入っている読み上げのしくみ（Web Speech API の speechSynthesis）を使います。
// ・英語の声は、パソコンやスマホの「中にある声」を先にえらびます。
//   ネット経由の声（Chrome の「Google US English」など）は、読む文が外のサーバーに送られます。
//   そのため、中に英語の声がないときだけ使います。
// ・速さは、ふつうが 1.0（「せってい」で 0.85・0.7 にも できる）、「ゆっくり」が 0.6 です。
//
// ほかのファイルからの使い方
//   Speech.available            … 読み上げが使えるとき true
//   Speech.speak("Hello!")      … ふつうの速さで読む
//   Speech.speak("Hello!", true) … ゆっくり読む
//   Speech.setRate(0.85)        … ふつうの速さを かえる（せってい）

const Speech = (function () {
  "use strict";

  const synth = window.speechSynthesis;
  const available = !!synth && typeof window.SpeechSynthesisUtterance === "function";

  let rateNormal = 1.0; // 「せってい」の「こえの はやさ」で かわる
  const RATE_SLOW = 0.6; // 「🐌 ゆっくり」は、いつも この速さ（いちばん ゆっくり）

  // 聞きとりやすい声。あれば、こちらを先にえらぶ（Mac・iPhone・Windows の声の名前）
  const GOOD_VOICES = /^(Samantha|Ava|Allison|Susan|Zoe|Nicky|Joelle|Evan|Nathan|Tom|Alex|Microsoft (Aria|Jenny|Zira|David|Mark|Guy))\b/i;
  // Mac や iPhone に入っている、おもしろい声や、機械っぽい声。英語の練習には使わない
  const ODD_VOICES = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Pipe Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph|Fred|Kathy|Princess|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley)\b/i;

  function langOf(voice) {
    return String(voice.lang || "").replace("_", "-");
  }

  // 声の点数。点数がいちばん高い声を使う
  function score(voice) {
    let s = 0;
    if (voice.localService) s += 100;                // 中にある声（外に送らない）
    if (langOf(voice).toLowerCase() === "en-us") s += 20; // アメリカ英語
    if (GOOD_VOICES.test(voice.name)) s += 5;
    if (ODD_VOICES.test(voice.name)) s -= 200;
    return s;
  }

  // 英語の声の中から、いちばんよい声をえらぶ。英語の声がなければ null
  function pickVoice() {
    const english = synth.getVoices().filter((v) => /^en(-|$)/i.test(langOf(v)));
    let best = null;
    for (const v of english) {
      if (!best || score(v) > score(best)) best = v;
    }
    return best;
  }

  let voice = null;
  if (available) {
    // 声の一覧は、あとから届くことがある（Chrome など）。届いたら、えらびなおす
    voice = pickVoice();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", () => { voice = pickVoice(); });
    }
  }

  // 英語を読む。slow が true なら、ゆっくり
  function speak(text, slow) {
    if (!available) return false;
    if (!voice) voice = pickVoice();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice ? langOf(voice) : "en-US";
    if (voice) utterance.voice = voice;
    utterance.rate = slow ? RATE_SLOW : rateNormal;

    if (synth.paused) synth.resume(); // Chrome で、止まったままになることがあるため
    if (synth.speaking || synth.pending) {
      // 読んでいるとちゅうなら、止めてから読む。
      // Safari では、止めてすぐに読むと声が出ないことがあるので、少しだけ待つ
      synth.cancel();
      setTimeout(() => synth.speak(utterance), 50);
    } else {
      synth.speak(utterance);
    }
    return true;
  }

  // ふつうの速さを かえる（せってい）
  function setRate(rate) {
    rateNormal = rate;
  }

  return { available, speak, setRate };
})();
