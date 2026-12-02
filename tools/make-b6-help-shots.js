/* ============================================================
   Retakes the help guide's screenshots in the B6 look (Chris, Dec 2, 2026).

     node tools/make-b6-help-shots.js        (then: node tools/make-b6.js)

   Opens b6/index.html at phone size with a made-up client (income $11,000, debts $800, a $400,000
   home, the same example the old pictures used) and saves a picture of each part the guide talks
   about into b6/help-img/, plus sizes.json so the guide can reserve the right space for each one.

   These are separate files from help-img/, which the live and preview pages use. Nothing here touches those.
   No real client data and no network: the one outside call (address suggestions) is answered here with
   the same two example streets the old picture showed.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'b6', 'help-img');
const html = fs.readFileSync(path.join(ROOT, 'b6', 'index.html'), 'utf8');
const LINK = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x';
const QUALITY = 88;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'America/New_York', reducedMotion: 'reduce', isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.host === 'localhost') {
      if (u.pathname.includes('/fonts/')) { const f = path.join(ROOT, 'fonts', path.basename(u.pathname)); return fs.existsSync(f) ? route.fulfill({ path: f }) : route.fulfill({ status: 404, body: '' }); }
      return route.fulfill({ status: 200, contentType: 'text/html', body: html });
    }
    if (u.pathname.endsWith('/address-suggest')) {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ suggestions: [
        { main: '4900 Brittany Dr S', secondary: 'St. Petersburg, FL, USA', placeId: 'example-1' },
        { main: '4900 Brittany Dr N', secondary: 'St. Petersburg, FL, USA', placeId: 'example-2' } ] }) });
    }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: '' });
    return route.abort();
  });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost/b6/' + LINK);
  await page.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('client-housing-total').textContent.includes('$'));
  await page.evaluate(async () => { await document.fonts.ready; });
  // nothing floating over the pictures, and nothing mid-fade
  await page.addStyleTag({ content: '#help-btn, #help-btn-top, #client-reset-btn { display: none !important; } *, *::before, *::after { transition: none !important; caret-color: transparent !important; }' });
  await page.waitForTimeout(400);

  const check = await page.evaluate(() => ['client-front-dti', 'client-back-dti', 'client-housing-total'].map((i) => document.getElementById(i).textContent).join(' / '));
  if (check !== '30.790% / 38.062% / $3,387') throw new Error('the example numbers changed: ' + check + ' (expected 30.790% / 38.062% / $3,387)');

  const sizes = {};
  // Picture of the box that runs from the top of one piece to the bottom of another (usually the same piece), plus a little margin.
  async function shot(file, topSel, bottomSel, pad) {
    const box = await page.evaluate(({ topSel, bottomSel, pad }) => {
      const pick = (s) => typeof s === 'number' ? document.getElementById('client-sliders-section').children[s] : document.querySelector(s);
      const a = pick(topSel), b = pick(bottomSel === undefined || bottomSel === null ? topSel : bottomSel);
      if (!a || !b) return null;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const left = Math.max(0, Math.min(ra.left, rb.left) - pad), right = Math.min(innerWidth, Math.max(ra.right, rb.right) + pad);
      return { x: Math.round(left), y: Math.round(ra.top + scrollY - pad), width: Math.round(right - left), height: Math.round(rb.bottom - ra.top + 2 * pad) };
    }, { topSel, bottomSel, pad });
    if (!box || box.width < 40 || box.height < 20) throw new Error('could not find the piece for ' + file);
    await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: QUALITY, clip: box, fullPage: true });
    sizes[file] = [box.width * 2, box.height * 2];
  }

  await shot('01-based-on.jpg', '.b6-basis', null, 2);
  await shot('02-payment-bar.jpg', '#client-thermo-section', null, 6);
  await shot('03-price.jpg', 0, null, 10);
  await shot('04-down.jpg', 1, null, 10);
  await shot('05-term.jpg', 2, null, 10);
  await shot('06-hoa.jpg', 3, null, 10);
  await shot('07-insurance.jpg', 4, null, 10);
  await shot('09-tax.jpg', 6, null, 10);
  await shot('13-save.jpg', '.b6-save', null, 10);
  await shot('14-share.jpg', '#btn-share-scenario', null, 12);

  // The tax lookup, opened, with an address being typed and the suggestions showing
  await page.evaluate(() => toggleTaxLookup());
  await page.locator('#realie-address').click();
  await page.keyboard.type('4900 Britt', { delay: 30 });
  await page.waitForFunction(() => document.querySelectorAll('#addr-suggest .addr-suggest-item').length === 2, null, { timeout: 8000 });
  await page.waitForTimeout(300);
  await shot('10-lookup.jpg', '#tax-lookup-panel', '#realie-lookup-btn', 8);

  fs.writeFileSync(path.join(OUT, 'sizes.json'), JSON.stringify(sizes, null, 1) + '\n');
  await browser.close();
  if (errors.length) throw new Error('the page reported an error while the pictures were taken: ' + errors[0]);
  const kb = Object.keys(sizes).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
  console.log(Object.keys(sizes).length + ' help pictures written to b6/help-img/ (' + Math.round(kb) + ' KB in all)');
})().catch((e) => { console.error('make-b6-help-shots: ' + e.message); process.exit(1); });
