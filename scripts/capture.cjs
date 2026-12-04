// 판넬용 캡처: 각 화면을 ?frame=0으로 열어 기준 크기 × 2배로 저장
// 사용: npm run build && npm run preview  (다른 터미널)  →  node scripts/capture.cjs
const { chromium } = require('playwright');
const SHOTS = [
  ['panel', '/panel', 448, 668],
  ['intercom-702', '/intercom/702', 1304, 947],
  ['intercom-802', '/intercom/802', 1304, 947],
  ['intercom-703', '/intercom/703', 1304, 947],
  ['app', '/app', 390, 844],
  ['office', '/office', 1440, 900],
];
(async () => {
  const base = process.env.SAI_URL || 'http://localhost:4173/';
  const b = await chromium.launch();
  require('fs').mkdirSync('captures', { recursive: true });
  for (const [name, path, w, h] of SHOTS) {
    const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await pg.goto(`${base}#${path}?frame=0${process.env.FLAT ? '&glass=0' : ''}`);
    await pg.waitForTimeout(2500);
    await pg.screenshot({ path: `captures/${name}@2x.png` });
    await pg.close();
    console.log('saved', name);
  }
  await b.close();
})();
