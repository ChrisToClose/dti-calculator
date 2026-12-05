/* ============================================================
   Checks on the B6 test page (Chris, Dec 1, 2026). Runs by itself on GitHub whenever
   preview/index.html, tools/ or b6/ change (see .github/workflows/b6-check.yml), and by hand:

     node tools/check-b6.js

   1. b6/index.html is exactly what tools/make-b6.js would build right now.
      (It is a built copy of the preview page. If preview changes and nobody rebuilds, the test
      page quietly falls behind. This catches that.)
   2. The startup steps are independent: with the first one broken on purpose, the later ones still run.
   3. The client tour (the "?" button) works on phones and computers: every stop is in full view and
      clear of the tour's words and of the pinned DTI bar, and the last button closes it. Its words never
      say "try" or where a part sits ("at the top", "above", "below").
   4. The welcome card is one card: "Show me around" starts the tour, "I'll explore on my own" closes it.
   5. The Edit buttons are a pencil plus the word "Edit" (just the pencil on the smallest phones), fit inside
      their cards, and leave "Purchase price", its "i" and a seven-digit price on one line.

   This never blocks a publish to live. It only protects the test page.
   When the B6 look moves into the preview page for real, this file and b6/ go away.
   ============================================================ */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
function report(ok, what, detail) { console.log((ok ? '  ok    ' : '  FAIL  ') + what + (detail ? '\n          ' + detail : '')); if (!ok) failed++; }

(async () => {
  // 1. Is the saved test page current?
  const r = spawnSync(process.execPath, [path.join(__dirname, 'make-b6.js'), '--check'], { encoding: 'utf8' });
  report(r.status === 0, 'b6/index.html matches a fresh build', r.status === 0 ? '' : (r.stderr || r.stdout || '').trim().split('\n').join('\n          '));

  // 2. Break the first startup step on purpose; the later steps must still run.
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
    const html = fs.readFileSync(path.join(ROOT, 'b6', 'index.html'), 'utf8');
    const marker = '<script id="b6-boot">';
    if (!html.includes(marker)) throw new Error('the B6 startup script is missing from b6/index.html');
    const broken = html.replace(marker, '<script>applyMode = function(){ throw new Error("broken on purpose by check-b6"); };</script>\n' + marker);
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: broken }) : route.abort();
    });
    await page.goto('http://localhost/b6/');
    await page.waitForTimeout(1200);
    const linkCardOnLeft = await page.evaluate(() => {
      const btn = document.getElementById('btn-copy-link'); const card = btn && btn.closest('.card');
      return !!card && card.parentNode.id === 'lender-thermo-wrap';
    });
    report(linkCardOnLeft, 'a broken startup step does not stop the later ones', linkCardOnLeft ? '' : 'the lender link card never moved to the left column');

    // 3. The client tour (Dec 3, 2026): the "?" starts it, every stop is lit up in full view, clear of the
    //    tour's words and (on phones) of the small pinned DTI bar, and the last button closes it.
    const client = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
    for (const [w, h] of [[390, 844], [375, 667], [1440, 860], [1280, 700]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort();
      });
      const p = await ctx.newPage();
      const errors = []; p.on('pageerror', (e) => errors.push(e.message));
      await p.goto('http://localhost/b6/' + client);
      await p.waitForTimeout(1200);
      await p.evaluate(() => {
        const top = document.getElementById('help-btn-top');
        (top && getComputedStyle(top).display !== 'none' ? top : document.getElementById('help-btn')).click();
      });
      await p.waitForTimeout(400);
      const problems = [];
      const opened = await p.evaluate(() => { const t = document.getElementById('b6-tour'); return !!t && !t.hidden; });
      if (!opened) problems.push('the "?" did not start the tour');
      else {
        if (await p.evaluate(() => getComputedStyle(document.getElementById('help-drawer')).display !== 'none')) problems.push('the old help guide is showing');
        const stops = await p.evaluate(() => parseInt(document.querySelector('#b6-tour .b6-tour-count').textContent.split(' of ')[1], 10));
        if (stops !== 8) problems.push('expected 8 stops, found ' + stops);
        for (let i = 0; i < stops; i++) {
          await p.waitForTimeout(300);
          const m = await p.evaluate(() => {
            const t = document.getElementById('b6-tour'), H = t.querySelector('.b6-tour-hole').getBoundingClientRect(), C = t.querySelector('.b6-tour-card').getBoundingClientRect();
            const sec = document.getElementById('client-thermo-section'), row = t.querySelector('.b6-tour-row');
            return { title: t.querySelector('.b6-tour-title').textContent, words: t.querySelector('.b6-tour-title').textContent + ' ' + t.querySelector('.b6-tour-text').textContent, H: [H.left, H.top, H.right, H.bottom], C: [C.left, C.top, C.right, C.bottom],
              pin: sec && sec.classList.contains('is-sticky') ? sec.getBoundingClientRect().bottom : 0,
              vw: innerWidth, vh: innerHeight, cramped: row.scrollWidth > row.clientWidth + 1 };
          });
          const where = `stop ${i + 1} "${m.title}"`;
          const overlap = !(m.H[3] <= m.C[1] || m.C[3] <= m.H[1] || m.H[2] <= m.C[0] || m.C[2] <= m.H[0]);
          if (overlap) problems.push(where + ': the words cover the part being shown');
          if (m.H[1] < 0 || m.H[3] > m.vh || m.C[1] < 0 || m.C[3] > m.vh || m.C[0] < 0 || m.C[2] > m.vw) problems.push(where + ': not fully on screen');
          if (i > 1 && m.pin && m.H[1] < m.pin - 2) problems.push(where + ': partly under the pinned DTI bar');
          if (m.cramped) problems.push(where + ': the buttons do not fit');
          // Chris's wording rules: no "try" for looking at homes, and no words about where a part sits
          // (it sits in different places on a phone and a computer)
          const bad = m.words.match(/\btry\b|\bat the (top|bottom)\b|\babove\b|\bbelow\b/i);
          if (bad) problems.push(where + ': says "' + bad[0] + '"');
          await p.click('#b6-tour .b6-tour-next');
        }
        await p.waitForTimeout(200);
        if (!(await p.evaluate(() => document.getElementById('b6-tour').hidden))) problems.push('"Start exploring" did not close the tour');
      }
      if (errors.length) problems.push('page error: ' + errors[0]);
      report(!problems.length, `client tour at ${w}x${h}`, problems.join('\n          '));
      await ctx.close();
    }

    // 4. The welcome card (Dec 3, 2026): one card; "Show me around" starts the tour in its place, and
    //    "I'll explore on my own" just closes it. Both count as seen for today.
    for (const choice of ['#client-onboard-next', '#b6-ob-explore']) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort();
      });
      const p = await ctx.newPage();
      await p.goto('http://localhost/b6/' + client);
      await p.waitForTimeout(1200);
      const problems = [];
      const w = await p.evaluate(() => ({ steps: document.querySelectorAll('#client-onboard .ob-step').length, shown: getComputedStyle(document.getElementById('client-onboard')).display !== 'none' }));
      if (!w.shown) problems.push('the welcome card did not show on a first visit');
      if (w.steps !== 1) problems.push('expected one welcome card, found ' + w.steps);
      if (await p.$(choice)) {
        await p.click(choice);
        await p.waitForTimeout(500);
        const after = await p.evaluate(() => ({
          welcome: getComputedStyle(document.getElementById('client-onboard')).display !== 'none',
          tour: !!document.getElementById('b6-tour') && !document.getElementById('b6-tour').hidden,
          seen: localStorage.getItem('ctc_onboard_seen') === new Date().toDateString() }));
        const wantTour = choice === '#client-onboard-next';
        if (after.welcome) problems.push('the welcome card stayed open');
        if (after.tour !== wantTour) problems.push(wantTour ? '"Show me around" did not start the tour' : '"I\'ll explore on my own" started the tour');
        if (!after.seen) problems.push('the welcome card was not marked as seen for today');
      } else problems.push('the "' + choice + '" button is missing');
      report(!problems.length, choice === '#client-onboard-next' ? 'welcome card: "Show me around" starts the tour' : 'welcome card: "I\'ll explore on my own" closes it', problems.join('\n          '));
      await ctx.close();
    }

    // 5. The Edit buttons (Dec 5, 2026): a pencil and the word "Edit" in a pale pill; on 320-wide phones just
    //    the pencil, so the price row still fits on one line.
    for (const w of [390, 320]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' });
      await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
        // the page's own fonts, so widths are measured as visitors see them
        const font = u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
        return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
      });
      const p = await ctx.newPage();
      await p.goto('http://localhost/b6/' + client.replace('pp=400000', 'pp=1250000'));
      await p.waitForTimeout(1200);
      await p.evaluate(async () => { await document.fonts.ready; });
      const r = await p.evaluate(() => ['client-price-pencil', 'client-ins-pencil', 'client-tax-pencil'].map((id) => {
        const b = document.getElementById(id), card = b.closest('#client-sliders-section > *');
        const pen = b.querySelector('.b6-pen'), word = b.querySelector('.b6-edit');
        const br = b.getBoundingClientRect(), cr = card.getBoundingClientRect();
        // the price row: "Purchase price" + its "i" on the left, the price + Edit on the right
        const left = id === 'client-price-pencil' && b.parentElement.previousElementSibling;
        const label = left ? left.firstElementChild : null, info = left ? left.querySelector('.info-btn') : null;
        const price = id === 'client-price-pencil' ? document.getElementById('client-price-val') : null;
        let labelLines = 1;
        if (label) { const rg = document.createRange(); rg.selectNodeContents(label); labelLines = new Set(Array.from(rg.getClientRects()).map((x) => Math.round(x.top))).size; }
        const gap = info && price ? price.getBoundingClientRect().left - info.getBoundingClientRect().right : 99;
        return { id, pen: !!pen && pen.getBoundingClientRect().width > 0, word: word ? word.textContent : '', wordShown: !!word && word.getBoundingClientRect().width > 2,
          inside: br.left >= cr.left && br.right <= cr.right, tall: br.height,
          labelLines, gap };
      }));
      const problems = [];
      for (const b of r) {
        if (!b.pen) problems.push(b.id + ': no pencil');
        if (b.word !== 'Edit') problems.push(b.id + ': does not say "Edit"');
        if ((w >= 360) !== b.wordShown) problems.push(b.id + (w >= 360 ? ': "Edit" is not showing' : ': "Edit" should be hidden on the smallest phones'));
        if (!b.inside) problems.push(b.id + ': sticks out of its card');
        if (b.tall < 24) problems.push(b.id + ': smaller than 24px tall');
        if (b.labelLines > 1) problems.push(b.id + ': "Purchase price" wraps onto two lines');
        if (b.gap < 4) problems.push(b.id + ': the price touches the "i" (' + Math.round(b.gap) + 'px apart)');
      }
      report(!problems.length, `Edit buttons at ${w} wide`, problems.join('\n          '));
      await ctx.close();
    }
  } finally { await browser.close(); }

  console.log(failed ? `\n${failed} B6 check(s) failed` : '\nB6 checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('B6 checks could not run:', e.message); process.exit(1); });
