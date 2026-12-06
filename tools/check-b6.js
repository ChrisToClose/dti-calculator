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
   6. The welcome card's words break well: "Next, ..." starts a line, no line is a single last word, and
      "debt-to-income" never splits; on a computer the card is the wider 440. The color key is in Chris's words.
   7. The client "i" tips (Dec 5, 2026): none says "try", "pencil" or where something sits; each one opens
      fully on a phone screen;
      the tax tip mentions homestead only when "Primary Residence" is on.
   8. White label: with the lender renamed, the welcome card, tour and tips never say "Chris".
   9. The lender "i" tips: each opens fully on a phone screen; the tax tip is one page; the DTI limits match the settings.
  10. The lender steps are in the new order (Part 1: The Borrower, Part 2: The House).
  11. The lender tour (Dec 6, 2026): the "?" on the lender screen starts the tour (11 stops; Departing property
      and Mortgage insurance are separate stops, so the tall FICO grid isn't lit with step 4); every stop's step
      starts on screen and clear of the tour's words, and "Done" closes it. The mortgage insurance words follow
      the loan type, and the stop is skipped when the calculator hides that step (conventional, 20%+ down).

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

    // 6. Welcome card line breaks (Dec 5, 2026), measured with the page's real fonts.
    for (const [w, h] of [[375, 667], [390, 844], [430, 932], [1440, 860]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
        const font = u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
        return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
      });
      const p = await ctx.newPage();
      await p.goto('http://localhost/b6/' + client);
      await p.waitForTimeout(1200);
      await p.evaluate(async () => { await document.fonts.ready; });
      const m = await p.evaluate(() => {
        const card = document.getElementById('client-onboard-card'), text = card && card.querySelector('.b6-ob-text');
        if (!text) return null;
        // every word with the line it sits on (words split at hyphens count as one if they share a line)
        const words = [], rg = document.createRange(), walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());) {
          for (const x of n.data.matchAll(/\S+/g)) {
            rg.setStart(n, x.index); rg.setEnd(n, x.index + x[0].length);
            const rs = Array.from(rg.getClientRects()).filter((r) => r.width > 0);
            if (!rs.length) continue;
            const tops = new Set(rs.map((r) => Math.round(r.top)));
            const last = words[words.length - 1], top = Math.round(rs[0].top);
            if (last && last.top === top && !/\s$/.test(n.data.slice(0, x.index).slice(-1) || ' ') && x.index === 0) last.word += x[0];
            else words.push({ word: x[0], top, split: tops.size > 1 });
          }
        }
        const lines = []; for (const wd of words) { const l = lines[lines.length - 1]; if (l && l.top === wd.top) l.words.push(wd.word); else lines.push({ top: wd.top, words: [wd.word] }); }
        const yours = Array.from(text.querySelectorAll('b em, em b, strong em, em strong')).map((x) => x.textContent);
        const key = Array.from(card.querySelectorAll('.b6-ob-key li')).map((li) => li.textContent.replace(/\s+/g, ' ').trim());
        return { width: card.getBoundingClientRect().width, lines: lines.map((l) => l.words.join(' ')), split: words.filter((x) => x.split).map((x) => x.word), key, yours };
      });
      const problems = [];
      if (!m) problems.push('the welcome card is missing');
      else {
        const nextLine = m.lines.find((l) => /(^| )Next,/.test(l));
        if (!nextLine || !nextLine.startsWith('Next,')) problems.push('"Next," does not start its line: ' + JSON.stringify(m.lines));
        m.lines.forEach((l, i) => { if (l.split(' ').length < 2) problems.push('line ' + (i + 1) + ' is a single word: "' + l + '"'); });
        if (m.split.length || !m.lines.some((l) => l.includes('debt-to-income'))) problems.push('"debt-to-income" splits across lines');
        if (w >= 1000 && m.width < 420) problems.push('the card is ' + Math.round(m.width) + ' wide on a computer, expected 440');
        // the color key in Chris's words (Dec 5, 2026); the name comes from the lender settings
        const want = ['Green: Ratios look good!', 'Yellow: DTI is approaching the limit', 'Red: Give Chris a call'];
        // "DTI" is spelled out the first time a client sees it (Chris, Dec 5, 2026)
        if (!m.yours.includes('your')) problems.push('"your" is not in bold italics');
        if (!m.lines.join(' ').endsWith('debt-to-income ratio (DTI).')) problems.push('the welcome card does not end "debt-to-income ratio (DTI)."');
        if (JSON.stringify(m.key) !== JSON.stringify(want)) problems.push('the color key reads ' + JSON.stringify(m.key));
      }
      report(!problems.length, `welcome card line breaks at ${w}x${h}`, problems.join('\n          '));
      await ctx.close();
    }

    // 7. Client "i" tips.
    for (const hs of [true, false]) {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
      await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
        const font = u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
        return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
      });
      const p = await ctx.newPage();
      await p.goto('http://localhost/b6/' + client + (hs ? '' : '&hs=0'));
      await p.waitForTimeout(1200);
      await p.evaluate(async () => { await document.fonts.ready; });
      const problems = [];
      const words = await p.evaluate(() => Array.from(document.querySelectorAll('#client-page .tooltip-popup[id^="ctip-"]')).map((t) => ({ id: t.id, text: t.textContent.replace(/\s+/g, ' ') })));
      // the line under the homestead box (it only shows for a homesteaded address, so read its words)
      const hsLine = await p.evaluate(() => { const b = document.getElementById('realie-homestead-info'); return b ? b.textContent.replace(/\s+/g, ' ') : ''; });
      if (/Save Our Homes|full market value/.test(hsLine)) problems.push('the line under the homestead box still uses jargon');
      if (!/tax savings end when the home sells/.test(hsLine)) problems.push('the line under the homestead box is not the new wording');
      if (words.length !== 11) problems.push('expected 11 client tips, found ' + words.length);
      for (const t of words) {
        const bad = t.text.match(/\btry\b|\bpencil\b|\bat the (top|bottom)\b|\babove\b|\bbelow\b/i);
        if (bad) problems.push(t.id + ' says "' + bad[0] + '"');
      }
      // open every tip that shows on this link, one at a time, and make sure it fits on the screen
      const ids = await p.evaluate(() => Array.from(document.querySelectorAll('#client-page .info-btn[data-tip^="ctip-"]')).filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.dataset.tip));
      for (const id of ids) {
        await p.evaluate((id) => { const b = document.querySelector('#client-page .info-btn[data-tip="' + id + '"]'); b.scrollIntoView({ block: 'center' }); }, id);
        await p.waitForTimeout(250);
        await p.evaluate((id) => document.querySelector('#client-page .info-btn[data-tip="' + id + '"]').click(), id);
        await p.waitForTimeout(250);
        const r = await p.evaluate((id) => { const t = document.getElementById(id), b = t.getBoundingClientRect(); return { shown: b.width > 0 && getComputedStyle(t).visibility !== 'hidden', L: b.left, R: b.right, vw: innerWidth, hsWords: t.querySelector('.b6-hs-only') ? t.querySelector('.b6-hs-only').getBoundingClientRect().width > 0 : null }; }, id);
        if (!r.shown) problems.push(id + ' did not open');
        else if (r.L < 0 || r.R > r.vw) problems.push(id + ' runs off the side of the screen');
        if (id === 'ctip-tax' && r.hsWords !== hs) problems.push('the tax tip ' + (hs ? 'leaves out' : 'shows') + ' the homestead words with Primary Residence ' + (hs ? 'on' : 'off'));
        await p.evaluate((id) => { const c = document.querySelector('[data-close="' + id + '"]'); if (c) c.click(); }, id);
        await p.waitForTimeout(150);
      }
      if (!ids.includes('ctip-tax')) problems.push('the tax tip is not on the screen');
      report(!problems.length, 'client "i" tips, Primary Residence ' + (hs ? 'on' : 'off'), problems.join('\n          '));
      await ctx.close();
    }

    // 8. White label: rename the lender and look for "Chris" in the parts built since Dec 3.
    {
      const LENDER = "name:'Chris Greenidge'";
      const problems = [];
      if (html.split(LENDER).length !== 2) problems.push('could not find the lender name in the lender settings');
      const renamed = html.replace(LENDER, "name:'Pat Example'");
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: renamed }) : route.abort();
      });
      const p = await ctx.newPage();
      await p.goto('http://localhost/b6/' + client);
      await p.waitForTimeout(1200);
      const parts = await p.evaluate(() => ({
        welcome: (document.getElementById('client-onboard-card') || {}).textContent || '',
        tips: Array.from(document.querySelectorAll('#client-page .tooltip-popup[id^="ctip-"]')).map((t) => t.textContent).join(' '),
        screen: document.getElementById('client-page').innerText }));
      await p.evaluate(() => document.getElementById('client-onboard-next').click());
      await p.waitForTimeout(500);
      let tour = '';
      for (let i = 0; i < 8; i++) {
        tour += await p.evaluate(() => { const t = document.getElementById('b6-tour'); return t && !t.hidden ? t.querySelector('.b6-tour-title').textContent + ' ' + t.querySelector('.b6-tour-text').textContent + ' ' : ''; });
        await p.click('#b6-tour .b6-tour-next').catch(() => {});
        await p.waitForTimeout(150);
      }
      for (const [where, text] of [['welcome card', parts.welcome], ['tour', tour], ['client tips', parts.tips]]) {
        if (/Chris/.test(text)) problems.push('the ' + where + ' still says "Chris" with the lender renamed');
      }
      if (!/Pat built this/.test(parts.welcome)) problems.push('the welcome title does not use the lender\'s first name');
      if (!/Pat/.test(tour)) problems.push('the tour does not use the lender\'s first name');
      const typed = (parts.screen.match(/Chris/g) || []).length;
      if (typed > 11) problems.push('the client screen now shows ' + typed + ' typed-in "Chris" (was 11): read new wording from the lender settings');
      report(!problems.length, 'white label: new parts use the lender settings', problems.join('\n          '));
      await ctx.close();
    }

    // 9. Lender tips, on the lender screen (unlocked on localhost) at phone size.
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
        const font = u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
        return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
      });
      const p = await ctx.newPage();
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      await p.goto('http://localhost/b6/');
      await p.waitForTimeout(1200);
      await p.evaluate(async () => { await document.fonts.ready; });
      // fill in a sample borrower so the DTI section (with the Front-end / Back-end tips) shows
      await p.evaluate(() => { S.income = 9000; S.otherDebts = 500; S.purchasePrice = 400000; S.rate = 6.5; setLocation('Pinellas', COUNTIES['Pinellas']); refreshAll(); });
      await p.waitForTimeout(400);
      const problems = [];
      const want = await p.evaluate(() => {
        const th = CONFIG.dtiThresholds, f = [], b = [], none = [];
        Object.keys(th).forEach((t) => { const x = th[t]; if (x.frontWarn == null) none.push(t); else f.push(t + ' ' + x.frontWarn + '%'); b.push(t + ' ' + x.backWarn + '/' + x.backMax); });
        return { front: f.join(', ') + (none.length ? '; ' + none.join(', ') + ' none' : ''), back: b.join(', ') };
      });
      // the visible "i" buttons on the lender screen and its DTI bar (Front-end / Back-end live on the bar since Dec 6)
      const ids = await p.evaluate(() => Array.from(new Set(Array.from(document.querySelectorAll('#setup-page .info-btn, #lender-thermo-wrap .info-btn')).filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.dataset.tip))));
      const seen = [];
      for (const id of ids) {
        const visibleBtn = (id) => Array.from(document.querySelectorAll('.info-btn[data-tip="' + id + '"]')).find((b) => b.getBoundingClientRect().width > 0);
        await p.evaluate(`(${visibleBtn})(${JSON.stringify(id)}).scrollIntoView({ block: 'center' })`);
        await p.waitForTimeout(200);
        await p.evaluate(`(${visibleBtn})(${JSON.stringify(id)}).click()`);
        await p.waitForTimeout(250);
        const r = await p.evaluate((id) => { const t = document.getElementById(id), b = t.getBoundingClientRect(); const nav = t.querySelector('.tip-page-nav');
          return { text: t.innerText.replace(/\s+/g, ' '), L: b.left, R: b.right, vw: innerWidth, shown: b.width > 0, nav: !!nav && nav.getBoundingClientRect().height > 0 }; }, id);
        seen.push(id);
        if (!r.shown) { problems.push(id + ' did not open'); continue; }
        if (r.L < 0 || r.R > r.vw) problems.push(id + ' runs off the side of the screen');
        const bad = r.text.match(/\btry\b|\bpencil\b|\bat the (top|bottom)\b|\babove\b|\bbelow\b|Chris/i);
        if (bad) problems.push(id + ' says "' + bad[0] + '"');
        if (id === 'tip-tax' && r.nav) problems.push('the tax tip still has page arrows');
        if (id === 'tip-front' && !r.text.includes(want.front)) problems.push('Front-end limits do not match the settings (' + want.front + ')');
        if (id === 'tip-back' && !r.text.includes(want.back)) problems.push('Back-end limits do not match the settings (' + want.back + ')');
        await p.evaluate((id) => { const c = document.querySelector('[data-close="' + id + '"]'); if (c) c.click(); }, id);
        await p.waitForTimeout(150);
      }
      for (const need of ['tip-price', 'tip-down', 'tip-term', 'tip-tax', 'tip-front', 'tip-back']) if (!seen.includes(need)) problems.push(need + ' is not on the lender screen');
      const fb = await p.evaluate(() => ({ front: (document.getElementById('tip-front') || {}).textContent || '', back: (document.getElementById('tip-back') || {}).textContent || '' }));
      if (!fb.front.includes(want.front)) problems.push('Front-end limits do not match the settings (' + want.front + ')');
      if (!fb.back.includes(want.back)) problems.push('Back-end limits do not match the settings (' + want.back + ')');
      report(!problems.length, 'lender "i" tips (' + seen.length + ' checked)', problems.join('\n          '));
      await ctx.close();
    }

    // 10. Lender step order.
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort();
      });
      const p = await ctx.newPage();
      const errors = []; p.on('pageerror', (e) => errors.push(e.message));
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      await p.goto('http://localhost/b6/');
      await p.waitForTimeout(1200);
      const problems = [];
      const order = await p.evaluate(() => Array.from(document.querySelectorAll('#setup-page .lender-part-title, #setup-page .card-title'))
        .map((e) => e.innerText.replace(/\s+/g, ' ').replace(/ i$/, '').trim()).filter((t) => /^(Part|\d)/.test(t)).join(' | '));
      const want = 'Part 1: The Borrower | 1 Loan Type | 2 Client Financial Profile | 3 Term & Rate | 4 Departing Property (FM0132) | 5 PMI Estimator | Part 2: The House | 6 Property Location | 7 Price, Down Payment & HOA | 8 Tax & Insurance | 9 Generate Client Link';
      if (order !== want) problems.push('the steps read: ' + order);
      const where = await p.evaluate(() => ({ down: !!document.getElementById('down-slider').closest('#card-loan-params'), tax: !!document.getElementById('tax-val').closest('#b6-card-tax-ins'), ins: !!document.getElementById('ins-val') && !!document.getElementById('ins-val').closest('#b6-card-tax-ins') }));
      if (!where.down) problems.push('the down payment is not in step 7 with the price');
      if (!where.tax || !where.ins) problems.push('tax and insurance are not in step 8');
      const lockedBefore = await p.evaluate(() => getComputedStyle(document.getElementById('down-slider')).pointerEvents === 'none');
      await p.fill('#zip-input', '33707');
      await p.waitForTimeout(800);
      const lockedAfter = await p.evaluate(() => getComputedStyle(document.getElementById('down-slider')).pointerEvents === 'none');
      if (!lockedBefore) problems.push('the down payment should wait for a ZIP or county, like the price');
      if (lockedAfter) problems.push('the down payment stayed locked after a ZIP was entered');
      if (errors.length) problems.push('page error: ' + errors[0]);
      report(!problems.length, 'lender steps: Part 1 The Borrower, Part 2 The House', problems.join('\n          '));
      await ctx.close();
    }

    // 11. The lender tour.
    for (const [w, h] of [[390, 844], [375, 667], [1440, 860], [1280, 700]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
        const font = u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
        return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
      });
      const p = await ctx.newPage();
      const errors = []; p.on('pageerror', (e) => errors.push(e.message));
      p.on('dialog', (d) => d.dismiss().catch(() => {}));
      await p.goto('http://localhost/b6/');
      await p.waitForTimeout(1200);
      await p.evaluate(async () => { await document.fonts.ready; });
      await p.evaluate(() => { S.income = 9000; S.otherDebts = 500; S.purchasePrice = 400000; setLocation('Pinellas', COUNTIES['Pinellas']); refreshAll(); });
      await p.waitForTimeout(400);
      await p.evaluate(() => document.getElementById('help-btn').click());
      await p.waitForTimeout(400);
      const problems = [];
      const count = await p.evaluate(() => { const t = document.getElementById('b6-tour'); return t && !t.hidden ? t.querySelector('.b6-tour-count').textContent : ''; });
      if (count !== '1 of 11') problems.push('the "?" did not start the 11-stop lender tour (' + (count || 'nothing opened') + ')');
      else {
        for (let i = 0; i < 11; i++) {
          await p.waitForTimeout(300);
          const m = await p.evaluate(() => {
            const t = document.getElementById('b6-tour'), H = t.querySelector('.b6-tour-hole').getBoundingClientRect(), C = t.querySelector('.b6-tour-card').getBoundingClientRect();
            return { title: t.querySelector('.b6-tour-title').textContent, words: t.querySelector('.b6-tour-text').textContent, H: [H.left, H.top, H.right, H.bottom], C: [C.left, C.top, C.right, C.bottom], vw: innerWidth, vh: innerHeight, next: t.querySelector('.b6-tour-next').textContent };
          });
          const where = `stop ${i + 1} "${m.title}"`;
          if (!(m.H[3] <= m.C[1] || m.C[3] <= m.H[1] || m.H[2] <= m.C[0] || m.C[2] <= m.H[0])) problems.push(where + ': the words cover the step');
          if (m.H[1] < 0 || m.H[1] > m.vh - 60 || m.C[1] < 0 || m.C[3] > m.vh || m.C[0] < 0 || m.C[2] > m.vw) problems.push(where + ': not on screen');
          if (/Chris|\btry\b/i.test(m.words)) problems.push(where + ': says "Chris" or "try"');
          if (i === 10 && m.next !== 'Done') problems.push('the last button says "' + m.next + '"');
          if (i === 5 && m.title !== 'Departing property') problems.push('stop 6 is "' + m.title + '", not "Departing property"');
          if (i === 6) {
            if (m.title !== 'Mortgage insurance') problems.push('stop 7 is "' + m.title + '", not "Mortgage insurance"');
            if (!/FICO tier/.test(m.words)) problems.push('stop 7 (conventional) does not mention the FICO tier');
            const dep = await p.evaluate(() => [...document.querySelectorAll('#setup-page .card-step')].find((x) => x.textContent.trim() === '4').closest('.card').getBoundingClientRect().bottom);
            if (m.H[1] < dep) problems.push('stop 7 lights the Departing Property step too');
            if (m.H[3] - m.H[1] > m.vh * 0.55) problems.push('stop 7 lights ' + Math.round(m.H[3] - m.H[1]) + 'px, more than half the screen');
          }
          await p.click('#b6-tour .b6-tour-next');
        }
        await p.waitForTimeout(200);
        if (!(await p.evaluate(() => document.getElementById('b6-tour').hidden))) problems.push('"Done" did not close the tour');
        const sticky = await p.evaluate(() => getComputedStyle(document.getElementById('lender-thermo-wrap')).position);
        if (w < 1000 && sticky !== 'sticky') problems.push('the lender DTI bar did not go back to sticking after the tour (' + sticky + ')');
        if (w === 390) {
          /* the mortgage insurance words follow the loan type; conventional with 20%+ down skips the stop */
          for (const [lt, dp, want, count] of [['FHA', 5, /MIP/, '11'], ['VA', 5, /No monthly mortgage insurance/, '11'], ['USDA', 5, /guarantee fee/, '11'], ['CONV', 20, null, '10']]) {
            const r = await p.evaluate(async ([lt, dp]) => {
              S.loanType = lt; S.downPct = dp; refreshAll();
              await new Promise((ok) => setTimeout(ok, 200));
              document.getElementById('help-btn').click();
              await new Promise((ok) => setTimeout(ok, 300));
              const t = document.getElementById('b6-tour');
              const total = t.hidden ? '' : t.querySelector('.b6-tour-count').textContent.split(' of ')[1];
              let words = null;
              for (let i = 0; i < 12 && !t.hidden; i++) {
                if (t.querySelector('.b6-tour-title').textContent === 'Mortgage insurance') words = t.querySelector('.b6-tour-text').textContent;
                t.querySelector('.b6-tour-next').click();
                await new Promise((ok) => setTimeout(ok, 120));
              }
              return { total, words };
            }, [lt, dp]);
            if (r.total !== count) problems.push(`${lt} ${dp}% down: the tour has ${r.total} stops, not ${count}`);
            if (want && !(r.words && want.test(r.words) && !/FICO/.test(r.words))) problems.push(`${lt}: the mortgage insurance stop says "${r.words}"`);
            if (!want && r.words) problems.push('conventional 20% down: the tour still shows the mortgage insurance stop');
          }
        }
      }
      if (errors.length) problems.push('page error: ' + errors[0]);
      report(!problems.length, `lender tour at ${w}x${h}`, problems.join('\n          '));
      await ctx.close();
    }
  } finally { await browser.close(); }

  console.log(failed ? `\n${failed} B6 check(s) failed` : '\nB6 checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('B6 checks could not run:', e.message); process.exit(1); });
