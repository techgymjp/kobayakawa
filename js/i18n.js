'use strict';
// 表示言語。文言は言語ごとのファイル（lang/<言語>.js）にあり、I18N.add で登録される。
// 端末の言語に合わせて自動で選び、タイトル画面の言語の選択で切り替えられる（選んだ言語は次回も使う）
const I18N = (() => {
  // 対応する言語（タイトル画面の選択肢の並び順）
  const LANGS = ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
  const RTL = ['ar'];
  // 言語ごとの明朝系の書体（その文字を正しく描ける Noto 系。オフラインでは端末の書体になる）
  const FONTS = {
    ja: '"Shippori Mincho", "Noto Serif JP", serif',
    ko: '"Noto Serif KR", serif',
    'zh-TW': '"Noto Serif TC", serif',
    th: '"Noto Serif Thai", serif',
    ar: '"Noto Naskh Arabic", serif',
  };
  const LATIN_FONT = '"Noto Serif", "Shippori Mincho", serif';
  const packs = {};
  const listeners = [];
  const STORE_KEY = 'kobayakawa_lang';
  let lang = 'en';

  // 端末の言語（ja-JP、pt-BR、zh-Hant-TW など）を、対応する言語に当てはめる
  function match(code) {
    if (!code) return null;
    const c = String(code).toLowerCase();
    if (c.startsWith('zh')) return 'zh-TW';
    if (c === 'in' || c.startsWith('in-')) return 'id'; // 古い Android のインドネシア語
    const base = c.split(/[-_]/)[0];
    return LANGS.find((l) => l.toLowerCase() === base) || null;
  }

  function pick() {
    let saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch (e) { /* 保存不可 */ }
    // web-only:start（Web 版だけ：URL の ?lang= で言語を選べる）
    try {
      const q = match(new URLSearchParams(location.search).get('lang'));
      if (q && packs[q]) return q;
    } catch (e) { /* URL が読めない */ }
    // web-only:end
    if (saved && packs[saved]) return saved;
    const device = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const d of device) {
      const m = match(d);
      if (m && packs[m]) return m;
    }
    return 'en';
  }

  function add(code, pack) { packs[code] = pack; }

  // t('msg.killed', { name: '島左近', k: 1, t: 41 }) → '島左近 を討ち取った！（1/41）'
  function t(key, vars) {
    let s = packs[lang] && packs[lang].strings[key];
    if (s === undefined) s = packs.en.strings[key];
    if (s === undefined) s = packs.ja.strings[key];
    if (s === undefined) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : s;
  }

  // 武将・地名（js/data.js の日本語名）を、表示言語の名前にする
  function name(o) {
    if (lang === 'ja') return o.name;
    const p = packs[lang] || packs.en;
    return (p.generals && p.generals[o.name]) || (p.places && p.places[o.name])
      || packs.en.generals[o.name] || packs.en.places[o.name] || o.name;
  }

  const font = () => FONTS[lang] || LATIN_FONT;

  // data-i18n（文字）/ data-i18n-html（タグを含む）/ data-i18n-href（リンク先）の付いた要素を書き換える
  function apply() {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = RTL.includes(lang) ? 'rtl' : 'ltr';
    html.style.setProperty('--mincho', font());
    document.body.classList.toggle('lang-ja', lang === 'ja');
    document.body.classList.toggle('lang-other', lang !== 'ja');
    document.title = t('doc.title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-href]').forEach((el) => { el.href = t(el.dataset.i18nHref); });
    const sel = document.getElementById('langSel');
    if (sel) {
      if (!sel.options.length) for (const l of LANGS) if (packs[l]) sel.add(new Option(packs[l].native, l));
      sel.value = lang;
    }
  }

  function setLang(l) {
    if (!packs[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(STORE_KEY, l); } catch (e) { /* 保存不可 */ }
    apply();
    listeners.forEach((f) => f(l));
  }

  // 言語ファイルを読み込んだあとに一度だけ呼ぶ
  function init() { lang = pick(); }

  return {
    add, init, t, name, font, apply, setLang,
    get lang() { return lang; },
    get langs() { return LANGS.filter((l) => packs[l]); },
    onChange(f) { listeners.push(f); },
  };
})();
const t = I18N.t;
