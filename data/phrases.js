// つたわるカード：フレーズのデータ
//
// ・このファイルを直すと、アプリの中身が変わります（画面のコードは js/ フォルダにあります）。
// ・英語とカタカナ読みは、開発者が最終チェックします。
// ・このファイルができたので、フレーズは、ここに書いてある内容を正とします。
//
// 項目の意味
//   id    : 名前。半角の英小文字・数字・ハイフンで書く。画面の切りかえに使うので、ほかと同じにしない
//   scene : どのシーンのフレーズか（下の SCENES の id）
//   emoji : 絵
//   en    : 英語（この文を読み上げる）
//   ja    : にほんご（ひらがなで分かち書き。漢字は使わない）
//   kana  : カタカナ読み

const SCENES = [
  { id: "work",    emoji: "💼", ja: "しごと" },
  { id: "travel",  emoji: "✈️", ja: "りょこう" },
  { id: "food",    emoji: "🍽️", ja: "ごはん" },        // レストランや カフェで
  { id: "trouble", emoji: "😥", ja: "こまった とき" }, // しごとでも りょこうでも。助けを もとめる
];

const PHRASES = [
  // しごと
  { id: "hello",     scene: "work",   emoji: "👋", en: "Hello!",                   ja: "こんにちは",                     kana: "ハロー" },
  { id: "thank-you", scene: "work",   emoji: "🙏", en: "Thank you!",               ja: "ありがとう ございます",          kana: "サンキュー" },
  { id: "moment",    scene: "work",   emoji: "⏳", en: "Just a moment, please.",   ja: "すこし おまち ください",         kana: "ジャスタ モーメント プリーズ" },
  { id: "get-staff", scene: "work",   emoji: "🙋", en: "I'll get a staff member.", ja: "ほかの スタッフを よんで きます", kana: "アイル ゲッタ スタッフ メンバー" },
  { id: "this-way",  scene: "work",   emoji: "👉", en: "This way, please.",        ja: "こちらへ どうぞ",                kana: "ディス ウェイ プリーズ" },
  { id: "nice-day",  scene: "work",   emoji: "😊", en: "Have a nice day!",         ja: "よい いちにちを",                kana: "ハヴァ ナイス デイ" },

  // りょこう
  { id: "excuse-me", scene: "travel", emoji: "✋", en: "Excuse me.",               ja: "すみません",                     kana: "エクスキューズ ミー" },
  { id: "restroom",  scene: "travel", emoji: "🚻", en: "Where is the restroom?",   ja: "トイレは どこですか",            kana: "ウェア イズ ザ レストルーム" },
  { id: "how-much",  scene: "travel", emoji: "💰", en: "How much is this?",        ja: "これは いくらですか",            kana: "ハウ マッチ イズ ディス" },
  { id: "water",     scene: "travel", emoji: "💧", en: "Water, please.",           ja: "おみずを ください",              kana: "ウォーター プリーズ" },
  { id: "slowly",    scene: "travel", emoji: "🐢", en: "Please speak slowly.",     ja: "ゆっくり はなして ください",     kana: "プリーズ スピーク スローリー" },
  { id: "help",      scene: "travel", emoji: "🆘", en: "Please help me.",          ja: "たすけて ください",              kana: "プリーズ ヘルプ ミー" },

  // ごはん
  { id: "this-one",  scene: "food",   emoji: "☝️", en: "This one, please.",        ja: "これを ください",                kana: "ディス ワン プリーズ" },
  { id: "menu",      scene: "food",   emoji: "📖", en: "A menu, please.",          ja: "メニューを ください",            kana: "ア メニュー プリーズ" },
  { id: "delicious", scene: "food",   emoji: "😋", en: "It's delicious!",          ja: "おいしいです",                   kana: "イッツ デリシャス" },
  { id: "cant-eat",  scene: "food",   emoji: "⚠️", en: "I can't eat this.",        ja: "これは たべられません",          kana: "アイ キャント イート ディス" },
  { id: "to-go",     scene: "food",   emoji: "🥡", en: "To go, please.",           ja: "もちかえりで おねがいします",    kana: "トゥ ゴー プリーズ" },
  { id: "check",     scene: "food",   emoji: "🧾", en: "Check, please.",           ja: "おかいけい おねがいします",      kana: "チェック プリーズ" },

  // こまった とき
  { id: "dont-understand", scene: "trouble", emoji: "❓", en: "I don't understand.",     ja: "わかりません",                       kana: "アイ ドント アンダースタンド" },
  { id: "one-more-time",   scene: "trouble", emoji: "🔁", en: "One more time, please.",  ja: "もう いちど おねがいします",         kana: "ワン モア タイム プリーズ" },
  { id: "write-down",      scene: "trouble", emoji: "✍️", en: "Please write it down.",   ja: "かいて ください",                    kana: "プリーズ ライト イット ダウン" },
  { id: "lost",            scene: "trouble", emoji: "🗺️", en: "I'm lost.",               ja: "みちに まよいました",                kana: "アイム ロスト" },
  { id: "sick",            scene: "trouble", emoji: "🤒", en: "I feel sick.",            ja: "きぶんが わるいです",                kana: "アイ フィール シック" },
  // 支援者の 電話番号を 書いた カードと いっしょに 見せる（番号は アプリに 入れない）
  { id: "call",            scene: "trouble", emoji: "📞", en: "Please call this number.", ja: "この ばんごうに でんわして ください", kana: "プリーズ コール ディス ナンバー" },
];
