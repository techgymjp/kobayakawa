// SNS でシェアしたときの画像 ogp.jpg（1200×630、文字なし）を、ゲームを動かして撮る
// 使い方: node docs/store/shoot-ogp.js [x] [y] [zoom]  → ogp.jpg（リポジトリ直下）
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const [X, Y, Z, WAIT] = [Number(process.argv[2] || 1250), Number(process.argv[3] || 640), Number(process.argv[4] || 1.9), Number(process.argv[5] || 2600)];

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  // 旗の家紋などキャンバスに描く文字も出さない（ゲーム本体は変えず、撮影のときだけ止める）
  await p.addInitScript(() => {
    const C = CanvasRenderingContext2D.prototype, f = C.fillText, s = C.strokeText;
    C.fillText = function (...a) { if (window.__noText) return; return f.apply(this, a); };
    C.strokeText = function (...a) { if (window.__noText) return; return s.apply(this, a); };
  });
  await p.goto('file://' + path.join(ROOT, 'index.html') + '?lang=ja');
  await p.waitForSelector('#title:not(.hidden)', { timeout: 60000 });
  await p.tap('#btnStart');
  await p.waitForTimeout(7500);
  // 笹尾山で石田勢と乱戦
  await p.evaluate(([x, y]) => {
    const P = G.player; P.x = x; P.y = y; P.hp = 220; G.cam.x = x; G.cam.y = y - 20; P.inv = 99;
    for (const u of G.units) if (Math.hypot(u.x - x, u.y - y) < 500) activateUnit(u, true);
  }, [X, Y]);
  // 敵に向かって駆ける
  await p.evaluate(() => { G.player.st = 100; input.joy = { x: -0.5, y: -0.85 }; input.tDash = true; });
  await p.waitForTimeout(WAIT);
  // 文字（名前・地名・HUD・メッセージ・ボタン）はすべて隠す
  await p.addStyleTag({ content: 'body > *:not(#game){display:none!important}' });
  await p.evaluate((z) => { G.hideLabels = true; window.__noText = true; G.floats = []; ZOOM = z; G.cam.x = G.player.x - 60; G.cam.y = G.player.y - 70; input.spearQ = true; }, Z);
  await p.waitForTimeout(80);
  await p.evaluate((z) => { ZOOM = z; }, Z);
  await p.screenshot({ path: path.join(ROOT, 'ogp.jpg'), type: 'jpeg', quality: 88 });
  await b.close();
  console.log('ogp.jpg');
})();
