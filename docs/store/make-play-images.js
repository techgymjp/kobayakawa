// Google Play の 15 言語ストア画像（スクリーンショット 6 枚＋フィーチャーグラフィック）を作る
// 言語ごとに、その言語のゲーム画面（docs/store/shots/<言語>/）の上にキャプションの帯を付ける
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
// 使い方: node docs/store/make-play-images.js [言語コード...]（キャプションとタイトルは docs/store/play/captions.json）
const ROOT = path.join(__dirname, '..', '..');
const only = process.argv.slice(2);
const LANGS = path.join(ROOT, 'docs/store/play/captions.json');
const OUT = path.join(ROOT, 'docs/store/play');
const langs = JSON.parse(fs.readFileSync(LANGS, 'utf8'));
const STORE = path.join(ROOT, 'docs/store');
const SHOTS = ['1-title', '2-charge', '3-melee', '4-kill', '5-ieyasu', '6-result'];
const BG = path.join(ROOT, 'assets/store-fg-bg.png'); // 文字を消した戦場の絵
const RIDER = path.join(ROOT, 'assets/icon-foreground.png');
const dataUrl = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

// 言語ごとの書体（その文字を正しく描ける Noto 系）
const FONT = {
  'ja-JP': '"Noto Serif JP"', 'zh-TW': '"Noto Serif TC"', 'ko-KR': '"Noto Serif KR"',
  th: '"Noto Serif Thai"', ar: '"Noto Naskh Arabic"',
};
const fontOf = (l) => FONT[l] || '"Noto Serif"';
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Noto+Serif:wght@700;800&family=Noto+Serif+JP:wght@700&family=Shippori+Mincho:wght@700;800&family=Yuji+Syuku&family=Noto+Serif+TC:wght@700&family=Noto+Serif+KR:wght@700&family=Noto+Serif+Thai:wght@700&family=Noto+Naskh+Arabic:wght@700&display=block';

function shotHtml(l, d, i) {
  const img = dataUrl(path.join(STORE, 'shots', d.src, `${SHOTS[i]}.png`)); // その言語のゲーム画面（shoot-game.js で撮る）
  return `<!doctype html><html lang="${l}" dir="${d.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link href="${FONTS_CSS}" rel="stylesheet"><style>
  html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#140a06}
  .blur{position:absolute;inset:0;background:url(${img}) center/cover;filter:blur(30px) brightness(.35)}
  .band{position:absolute;left:0;right:0;top:0;height:150px;display:flex;align-items:center;justify-content:center;
    background:linear-gradient(#2a0d09,#120604);border-bottom:4px solid #c9a24a}
  .cap{font-family:${fontOf(l)},serif;font-weight:800;font-size:64px;color:#fff;letter-spacing:.01em;text-shadow:3px 3px 0 #8e0d12,0 0 18px rgba(0,0,0,.8);white-space:nowrap;padding:0 60px}
  .shot{position:absolute;top:166px;left:50%;transform:translateX(-50%);width:1616px;height:909px;box-shadow:0 10px 40px #000;border:3px solid rgba(201,162,74,.8)}
  </style></head><body><div class="blur"></div><div class="band"><div class="cap">${d.caps[i]}</div></div><img class="shot" src="${img}"></body></html>`;
}

function fgHtml(l, d) {
  const sep = d.title.match(/\s*[:：]\s*/);
  const main = sep ? d.title.slice(0, sep.index) : d.title;
  const sub = sep ? d.title.slice(sep.index + sep[0].length) : '';
  const isJa = l === 'ja-JP';
  return `<!doctype html><html lang="${l}" dir="${d.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link href="${FONTS_CSS}" rel="stylesheet"><style>
  html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#1a120c}
  .bg{position:absolute;inset:0;background:url(${dataUrl(BG)}) center/cover;filter:brightness(.6) saturate(1.1)}
  .grad{position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,8,4,.93) 0%,rgba(20,8,4,.78) 50%,rgba(20,8,4,.15) 78%)}
  .sun{position:absolute;right:55px;top:80px;width:330px;height:330px;border-radius:50%;background:rgba(200,30,30,.55);filter:blur(2px)}
  .rider{position:absolute;right:10px;top:40px;width:420px;height:420px;background:url(${dataUrl(RIDER)}) center/contain no-repeat;filter:drop-shadow(0 10px 20px #000)}
  .text{position:absolute;left:56px;top:0;bottom:0;width:590px;display:flex;flex-direction:column;justify-content:center;direction:${d.rtl ? 'rtl' : 'ltr'};text-align:${d.rtl ? 'right' : 'left'}}
  .logo{font-family:"Yuji Syuku",serif;font-size:34px;color:#e3bc5c;letter-spacing:4px;margin-bottom:6px;text-shadow:0 2px 6px #000}
  .main{white-space:nowrap;word-break:keep-all;font-family:${isJa ? '"Yuji Syuku"' : fontOf(l)},serif;font-weight:${isJa ? 400 : 800};font-size:${isJa ? 84 : 70}px;line-height:1.12;color:#fff;text-shadow:4px 4px 0 #c0161b,0 0 30px #000}
  .sub{font-family:${fontOf(l)},serif;font-weight:700;font-size:${isJa ? 32 : 40}px;color:#e3bc5c;margin-top:14px;text-shadow:0 2px 6px #000}
  </style></head><body><div class="bg"></div><div class="grad"></div><div class="sun"></div><div class="rider"></div>
  <div class="text">${isJa ? '' : '<div class="logo">孤軍奮闘小早川</div>'}<div class="main">${main}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const targets = only.length ? only : Object.keys(langs);
  for (const l of targets) {
    const d = langs[l];
    const dir = path.join(OUT, l, 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    for (let i = 0; i < SHOTS.length; i++) {
      await p.setContent(shotHtml(l, d, i), { waitUntil: 'networkidle' });
      await p.evaluate(() => document.fonts.ready);
      // キャプションが幅に収まらなければ縮める
      await p.evaluate(() => { const c = document.querySelector('.cap'); let s = 64; while (c.scrollWidth > 1880 && s > 36) { s -= 2; c.style.fontSize = s + 'px'; } });
      await p.screenshot({ path: path.join(dir, `${SHOTS[i]}.jpg`), type: 'jpeg', quality: 90 });
    }
    await p.setViewportSize({ width: 1024, height: 500 });
    await p.setContent(fgHtml(l, d), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    // タイトルは 1 行で収まるまで縮める。小さくなりすぎるときだけ単語の切れ目で 2 行にする
    await p.evaluate(() => {
      const m = document.querySelector('.main'); let s = parseFloat(getComputedStyle(m).fontSize);
      while (m.scrollWidth > 590 && s > 48) { s -= 2; m.style.fontSize = s + 'px'; }
      if (m.scrollWidth > 590) { m.style.whiteSpace = 'normal'; m.style.width = '590px'; }
    });
    await p.screenshot({ path: path.join(OUT, l, 'feature-graphic.png') });
    await p.close();
    console.log('done', l);
  }
  await b.close();
})();
