/* Makes og-image-b6-1200x630.png (the picture shown when a calculator link is texted or posted) from
   tools/og-image/og-image-b6.html. Run by hand: node tools/og-image/make-og-image.js */
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.join(__dirname, 'og-image-b6.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(__dirname, '..', '..', 'og-image-b6-1200x630.png') });
  await b.close();
  console.log('made og-image-b6-1200x630.png');
})();
