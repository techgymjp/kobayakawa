// ストア用に、各言語のゲーム画面を 6 場面撮る（1920×1080）。Web 版を ?lang= で開いて撮影する
// 使い方: node docs/store/shoot-game.js [言語コード...]  → docs/store/shots/<言語>/1-title.png …
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const ALL = ['ja', 'en', 'es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ALL;

async function shoot(b, L) {
  const OUT = path.join(ROOT, 'docs/store/shots', L);
  fs.mkdirSync(OUT, { recursive: true });
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log(L, 'PAGEERR', e.message));
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + '.png') });
  await p.goto('file://' + path.join(ROOT, 'index.html') + '?lang=' + encodeURIComponent(L));
  await p.waitForSelector('#title:not(.hidden)', { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  // Web 版だけのストアへの案内は、アプリの画面に合わせて隠して撮る
  await p.addStyleTag({ content: '.store-links{display:none!important}' });
  await p.evaluate(() => { G.t = 18; });
  await p.waitForTimeout(800);
  await shot('1-title');
  await p.tap('#btnStart');
  // 松尾山から駆け下りる
  await p.waitForTimeout(7500);
  await p.evaluate(() => { G.player.st = 100; input.joy = { x: 0.7, y: -0.7 }; input.tDash = true; });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { input.swordQ = true; });
  await p.waitForTimeout(90);
  await shot('2-charge');
  await p.evaluate(() => { input.joy = null; input.tDash = false; });
  // 笹尾山で石田勢と乱戦
  await p.evaluate(() => {
    const P = G.player; P.x = 1250; P.y = 640; P.hp = 220; G.cam.x = 1250; G.cam.y = 600; P.inv = 99;
    for (const u of G.units) if (Math.hypot(u.x - 1250, u.y - 640) < 500) activateUnit(u, true);
  });
  await p.waitForTimeout(2600);
  await p.evaluate(() => { $('msgs').innerHTML = ''; msg(t('ev.4'), 'sys', 9); G.floats = []; input.spearQ = true; });
  await p.waitForTimeout(80);
  await shot('3-melee');
  // 島左近を討ち取る
  await p.evaluate(() => { const u = G.units.find((v) => v.name === '島左近'); G.player.x = u.gen.x - 50; G.player.y = u.gen.y + 10; damageEnemy(u.gen, 9999, 100, 0, 'spear'); });
  await p.waitForTimeout(900);
  await shot('4-kill');
  // 家康の本陣
  await p.evaluate(() => {
    const P = G.player; P.x = 2640; P.y = 1330; G.cam.x = 2720; G.cam.y = 1310; P.hp = 160; P.inv = 99;
    G.eastAwake = true;
    for (const u of G.units) if (Math.hypot(u.x - 2650, u.y - 1380) < 500) activateUnit(u, true);
  });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { G.floats = []; $('msgs').innerHTML = ''; msg(t('ev.5'), 'warn', 9); msg(t('ev.6'), 'say', 9); input.swordQ = true; });
  await p.waitForTimeout(70);
  await shot('5-ieyasu');
  // 結果画面
  await p.evaluate(() => {
    for (const n of ['石田三成', '島左近', '大谷吉継', '脇坂安治', '朽木元綱', '小川祐忠', '赤座直保', '平塚為広', '戸田勝成', '宇喜多秀家', '井伊直政', '福島正則', '藤堂高虎', '徳川家康']) {
      const u = G.units.find((v) => v.name === n); if (u.gen.alive) { G.player.inv = 99; damageEnemy(u.gen, 9999, 0, 0, 'spear'); }
    }
    G.soldierKills = 187; G.t = 734;
    const P = G.player; P.x = 2560; P.y = 1690; P.inv = 0; hurtPlayer(9999, P.x + 5, P.y);
  });
  await p.waitForSelector('#result:not(.hidden)', { timeout: 15000 });
  await p.waitForTimeout(400);
  await shot('6-result');
  await c.close();
  console.log('shot', L);
}

(async () => {
  const b = await chromium.launch();
  for (const L of langs) await shoot(b, L);
  await b.close();
})();
