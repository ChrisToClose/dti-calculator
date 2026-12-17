/* ============================================================
   Checks on the B6 look (Chris, Dec 1, 2026). Since Dec 14, 2026 the look is in the calculator itself
   (preview/index.html), so these run on the preview page. Runs on GitHub whenever the page or tools change
   (see .github/workflows/b6-check.yml), and by hand:

     node tools/check-b6.js

   1. (Retired Dec 14, 2026: there is no separate built test page any more.)
   2. The startup steps are independent: with the first one broken on purpose, the later ones still run.
   3. The client tour (the "?" button) works on phones and computers: every stop is in full view and
      clear of the tour's words and of the pinned DTI bar, and the last button closes it. Its words never
      say "try" or where a part sits ("at the top", "above", "below"). The lit-up ring sits on the part
      the stop talks about and stays there (punch 3, Dec 12, 2026), checked with iPhone-style scrolling
      (iPhone browsers don't hold the page still when something above changes size).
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
  12. The saved-scenario PDF in the B6 look (Dec 6, 2026): a navy header with no orange or teal left, the
      lender's details from the settings (never a typed "Chris"), the status in the color key's words, the
      payment breakdown beside the loan details, the look's fonts (and the built-in font when they can't
      load), and always one page with nothing cut off or run together, even for the longest scenario.
      Tappable: the QR code and the words beside it open the scenario; the header's phone, email and website work.
      Under the breakdown, the property tax note in Chris's words (and no "estimate" for an actual tax figure).
      EST / ACTUAL tags beside tax, insurance and conventional mortgage insurance, the same as the screen's.
      "Link works for up to 90 days" under the QR words, with the link service's own number.
      A small file: the QR code is drawn as exact shapes (no picture, no seams) and the file is packed.
  13. Save Scenario tells the email service it came from the test page and sends the screen's EST / ACTUAL /
      QUOTED tags (for the new email design). A stand-in human check and email service answer: nothing is sent.
      Since Dec 11, 2026 (punch #1): Save asks for no human check, sends the email the normal way (not kept alive)
      as plain text, waits for the answer, shows "Check your email", and only then makes the PDF.
  14. Save still goes out when the human check would fail (Dec 7, 2026), and Share still uses the human check:
      when that fails, Share shows the check's own error code.
  15. Phones: the DTI section pins to the top with no jerk, no blank gap under the pinned bar and no flip-flopping
      (Dec 7, 2026, punch #2): scrolled down and back up a few pixels at a time, the page never jumps, nothing blank
      shows under the bar, it pins and unpins once each way, and unpinning happens a little above the pin point.
  16. Tiny EST tags (Dec 7, 2026): estimated property tax, homeowner's insurance and conventional mortgage insurance
      say EST in the pinned bar and on the tiles; a real figure (actual bill, quote, Chris's exact PMI quote) and FHA
      mortgage insurance say nothing; the page's own QUOTED tag is not shown; the tags agree with the PDF's rule and
      update when a number changes; rows stay level; on the tiles the tag never covers the name or the amount.
  17. Bottom of the client page on phones (Chris, Dec 13, 2026: "To much empty space"): scrolled to the end, at most
      90px of empty space sits under the last footer line, and the floating "?" covers none of the footer's words.
  18. Income and Other Debts (Chris, Dec 13, 2026: "make the income and debts pills bigger"): on phones, bigger pills
      (15px label, 17px amount), Income above Other Debts; on wide screens they stay one slim line in the DTI card.
  19. Debt boxes on the lender screen (Dec 13, 2026): "Store card", "1919" and "50000" fit inside the name, monthly
      payment and payoff boxes at phone, tablet and computer widths.
  20. Upright tablets (Chris, Dec 14, 2026: "B: two columns"): from 760px wide the client screen has two columns
      (numbers left, never pinned; controls right), the tour treats it as wide, nothing spills sideways; an iPad
      mini held upright (744px) keeps the phone layout; the lender screen still waits for 1000px.
  21. Lender title on phones (Dec 14, 2026): brand, version and LENDER ONLY on one row, the title under them: one
      line with the page's font; without it (and with a wider stand-in font) it wraps but never spills; inside the
      screen at 320–520px.
  22. The phone's top bar color (theme-color) is the B6 page color (--b6-ground), one tag only.
   ============================================================ */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
/* Punch 3 (Dec 12, 2026): how far the tour's ring sits from the top of the part(s) the current stop
   talks about, in px (null when the stop isn't one of these). Runs inside the page. */
function ringOffset() {
  const PARTS = [
    ['Your result', ['.b6-dti-row', '#client-status-badge'], 8],
    ['Your monthly payment', ['#client-compact-grid'], 8],
    ['loaded for you', ['.b6-basis'], 8],
    ['Run the numbers on a home', ['#client-price', '#client-down'], 8, true],
    ['Use real numbers', ['#client-hoa', '#client-ins-slider'], 8, true],
    ['specific house', ['#tax-lookup-toggle'], 10],
    ['Save it or share it', ['#btn-save-scenario', '#btn-share-scenario'], 8],
    ['Questions?', ['.client-banner-wrap > .b6-cta'], 10]
  ];
  const tour = document.getElementById('b6-tour');
  if (!tour || tour.hidden) return null;
  const title = tour.querySelector('.b6-tour-title').textContent;
  const stop = PARTS.find((x) => title.includes(x[0]));
  if (!stop) return null;
  const els = stop[1].map((sel) => {
    let e = document.querySelector(sel);
    if (stop[3]) while (e && e.parentNode && e.parentNode.id !== 'client-sliders-section') e = e.parentNode;   /* the card around it */
    return e;
  }).filter((e) => e && e.getBoundingClientRect().height > 0);
  if (!els.length) return null;
  const top = Math.min(...els.map((e) => e.getBoundingClientRect().top));
  return Math.round(tour.querySelector('.b6-tour-hole').getBoundingClientRect().top + stop[2] - top);
}
function report(ok, what, detail) { console.log((ok ? '  ok    ' : '  FAIL  ') + what + (detail ? '\n          ' + detail : '')); if (!ok) failed++; }

(async () => {
  // 1. Is the saved test page current?

  // 2. Break the first startup step on purpose; the later steps must still run.
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
    const html = fs.readFileSync(process.env.B6_FILE || path.join(ROOT, 'preview', 'index.html'), 'utf8');
    const marker = '<script id="b6-boot">';
    if (!html.includes(marker)) throw new Error('the B6 startup script is missing from b6/index.html');
    // The first step ("client DTI bar zones") looks up the client's DTI bar; make that one lookup fail while the
    // startup script runs (and only then). Until v9.3.0 this broke the night/day switch, which no longer exists.
    const breakIt = '<script>(function(){ var g = document.getElementById; document.getElementById = function(id){ if (id === "client-thermo-track") throw new Error("broken on purpose by check-b6"); return g.call(document, id); }; window.__fixGetById = function(){ document.getElementById = g; }; })();</script>\n';
    const at = html.indexOf('</script>', html.indexOf(marker)) + '</script>'.length;
    const broken = html.slice(0, at).replace(marker, breakIt + marker) + '\n<script>window.__fixGetById();</script>' + html.slice(at);
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: broken }) : route.abort();
    });
    const warned = []; page.on('console', (m) => { if (/did not run/.test(m.text())) warned.push(m.text()); });
    await page.goto('http://localhost/b6/');
    await page.waitForTimeout(1200);
    if (!warned.some((w) => w.includes('client DTI bar zones'))) report(false, 'the step broken on purpose really failed', 'no "did not run" warning for "client DTI bar zones": ' + JSON.stringify(warned));
    const linkCardOnLeft = await page.evaluate(() => {
      const btn = document.getElementById('btn-copy-link'); const card = btn && btn.closest('.card');
      return !!card && card.parentNode.id === 'lender-thermo-wrap';
    });
    report(linkCardOnLeft, 'a broken startup step does not stop the later ones', linkCardOnLeft ? '' : 'the lender link card never moved to the left column');

    // 3. The client tour (Dec 3, 2026): the "?" starts it, every stop is lit up in full view, clear of the
    //    tour's words and (on phones) of the small pinned DTI bar, and the last button closes it.
    const client = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
    for (const [w, h] of [[390, 844], [375, 667], [1440, 860], [1280, 700]]) {
      // motion on, like most phones (the old pinning slid into place, which moved the ring's part)
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
      // iPhone browsers have no scroll anchoring: when something above the screen changes size, the page moves
      await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*{overflow-anchor:none !important}'; document.head.appendChild(s); }); });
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
        if (await p.evaluate(() => { const d = document.getElementById('help-drawer'); return !!d && getComputedStyle(d).display !== 'none'; })) problems.push('the old help guide is showing');   // gone since v9.3.1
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
          // punch 3: the ring sits on the part this stop talks about, now and a moment later
          for (const extra of [0, 500]) {
            if (extra) await p.waitForTimeout(extra);
            const off = await p.evaluate(ringOffset);
            if (off !== null && Math.abs(off) > 4) { problems.push(where + ': the ring is ' + off + 'px off the part it should light up' + (extra ? ' (a moment later)' : '')); break; }
          }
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

    // 12. The saved-scenario PDF in the B6 look. Outside libraries are blocked in these checks, so a stand-in for
    //     the PDF library writes down what the page draws. Its text widths come from the browser's own measuring
    //     with the look's real fonts, so "does it fit" gets a true answer. Nothing is ever sent.
    {
      const PAGE_W = 215.9, PAGE_H = 279.4, MARGIN = 16, FOOT = PAGE_H - 36, COL = (PAGE_W - MARGIN * 2 - 8) / 2;
      const pdfWorkerHost = new URL(new Function('return ({' + html.match(/workerUrl:\s*'([^']+)'/)[0] + '})')().workerUrl).host;
      const pdfRun = async ({ query = '', label = 'Test scenario', address = '123 Test St, St. Petersburg', noTtf = false, rename = false } = {}) => {
        const body = rename ? html.replace("name:'Chris Greenidge'", "name:'Pat Example'") : html;
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
        await ctx.route('**/*', (route) => {
          const u = new URL(route.request().url());
          if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body });
          const font = u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
          if (font && noTtf && font.endsWith('.ttf')) return route.fulfill({ status: 404, body: '' });
          // a stand-in email service that says OK: since Dec 11, 2026 the PDF is made only after the email went out
          if (u.pathname === '/send-scenario' && u.host === pdfWorkerHost) {
            const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
            return route.fulfill(route.request().method() === 'OPTIONS' ? { status: 204, headers: cors, body: '' }
              : { status: 200, headers: cors, contentType: 'application/json', body: '{"ok":true}' });
          }
          return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
        });
        const p = await ctx.newPage();
        const errors = []; p.on('pageerror', (e) => errors.push(e.message));
        p.on('dialog', (d) => d.dismiss().catch(() => {}));
        const q = new URLSearchParams(client.slice(1));
        for (const [k, v] of new URLSearchParams(query)) q.set(k, v);
        await p.goto('http://localhost/b6/?' + q.toString());
        await p.waitForTimeout(1200);
        const out = await p.evaluate(async ({ label, address, noTtf, rename }) => {
          const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
          const ob = document.getElementById('client-onboard'); if (ob) ob.style.display = 'none';
          if (rename) Object.assign(CONFIG.lender, { title: 'Loan Officer', company: 'Example Home Loans', nmls: '1234567', phone: '5550100199', phoneDisplay: '555.010.0199', emailParts: ['pat', 'example.com'], website: 'https://example.com' });
          await Promise.all(['800 20px "Bricolage Grotesque"', '400 20px "DM Sans"', '700 20px "DM Sans"'].map((f) => document.fonts.load(f)));
          // the PDF's font files are fetched when the Save card comes near the screen
          const fontsEarly = !!window.b6PdfFonts;
          document.getElementById('btn-save-scenario').scrollIntoView();
          for (let i = 0; i < 50 && !window.b6PdfFonts && !noTtf; i++) await wait(100);
          if (noTtf) await wait(600);

          // the stand-in for the PDF library
          const MM = 25.4 / 72, measure = document.createElement('canvas').getContext('2d');
          try { measure.fontKerning = 'none'; } catch (e) {}   // a PDF sets type letter by letter
          const log = { ops: [], fonts: [], saved: null, pages: 1, qr: null, setup: null };
          let font = ['helvetica', 'normal'], size = 16, fill = null;
          const width = (t) => {
            measure.font = font[0] === 'Bricolage' ? `800 ${size}px "Bricolage Grotesque"` : (font[1] === 'bold' ? '700 ' : '400 ') + size + 'px ' + (font[0] === 'DMSans' ? '"DM Sans"' : 'Arial, Helvetica, sans-serif');
            return measure.measureText(String(t)).width * MM;
          };
          const shape = (x, y, w, h, style) => log.ops.push({ k: 'rect', x, y, w, h, fill: /F/.test(style || '') && fill ? fill.join(',') : '' });
          const does = {
            setFont: (f, st) => { font = [f, st || 'normal']; },
            setFontSize: (n) => { size = n; },
            setFillColor: (r, g, b) => { fill = [r, g, b]; },
            addFont: (file, family, style) => { log.fonts.push(family + ' ' + style); },
            addPage: () => { log.pages++; },
            rect: shape,
            roundedRect: (x, y, w, h, rx, ry, style) => shape(x, y, w, h, style),
            line: (x1, y1, x2, y2) => log.ops.push({ k: 'line', x1, y1, x2, y2 }),
            addImage: (data, fmt, x, y, w, h) => log.ops.push({ k: 'image', fmt, x, y, w, h }),
            link: (x, y, w, h, o) => log.ops.push({ k: 'link', x, y, w, h, url: String((o && o.url) || '') }),
            save: (name) => { log.saved = String(name); },
            text: (t, x, y, o) => (Array.isArray(t) ? t : [t]).forEach((line, i) => log.ops.push({
              k: 'text', s: String(line), x, y: y + i * size * MM * ((o && o.lineHeightFactor) || 1.15),
              w: width(line) + ((o && o.charSpace) || 0) * (String(line).length - 1),
              align: (o && o.align) || 'left', angle: (o && o.angle) || 0, font: font.join(' '), size })),
          };
          const doc = new Proxy({}, { get: (t, k) => {
            if (k === 'then') return undefined;
            if (k === 'GState') return function GState() {};
            if (k === 'getTextWidth') return (t2) => width(t2);
            if (k === 'getFontSize') return () => size;
            if (k === 'splitTextToSize') return (t2, max) => {
              const lines = []; let cur = '';
              for (const word of String(t2).split(' ')) { const next = cur ? cur + ' ' + word : word; if (cur && width(next) > max) { lines.push(cur); cur = word; } else cur = next; }
              return cur ? lines.concat(cur) : lines;
            };
            return (...a) => { if (does[k]) does[k](...a); return doc; };
          } });
          window.jspdf = { jsPDF: function (setup) { log.setup = setup || {}; return doc; } };
          // a stand-in QR pattern of 2 x 2 blocks, so there are runs of dark squares both across and down
          window.qrcode = () => ({ addData: (d) => { log.qr = String(d); }, make() {}, getModuleCount: () => 25, isDark: (r, c) => ((r >> 1) + (c >> 1)) % 2 === 0 });

          document.getElementById('save-email').value = 'a@example.com';
          document.getElementById('save-label').value = label;
          document.getElementById('save-address').value = address;
          document.getElementById('btn-save-scenario').click();
          for (let i = 0; i < 40 && !log.saved; i++) await wait(100);   // the PDF comes ~1 s after the email service's OK
          const read = (id) => (document.getElementById(id) || {}).textContent || '';
          return { log, fontsEarly, gotFonts: !!window.b6PdfFonts, lender: JSON.parse(JSON.stringify(CONFIG.lender)),
            brand: ((document.querySelector('.client-banner-wrap > .b6-brand') || {}).textContent || '').trim(),
            tags: { tax: read('client-tax-badge').trim(), ins: read('client-ins-badge').trim(),
              pmi: (document.getElementById('cbr-pmi-badge') || { style: { display: 'none' } }).style.display === 'none' ? '' : read('cbr-pmi-badge').trim() },
            screen: { back: read('client-back-dti').trim(), front: read('client-front-dti').trim(), total: read('client-housing-total').trim() } };
        }, { label, address, noTtf, rename });
        await ctx.close();
        return Object.assign(out, { errors });
      };
      const texts = (L) => L.ops.filter((o) => o.k === 'text');
      const has = (L, s) => texts(L).some((o) => o.s === s);
      const span = (o) => { const x0 = o.align === 'right' ? o.x - o.w : o.align === 'center' ? o.x - o.w / 2 : o.x; return [x0, x0 + o.w]; };
      const disclaimerOf = (L) => texts(L).filter((o) => o.size === 7 && o.y > FOOT && o.x > MARGIN + 60).map((o) => o.s).join(' ');   // the small print right of the QR block
      // The QR code is drawn as shapes: navy rectangles inside a 19 mm white box in the footer's corner.
      const qrOf = (L) => {
        const box = L.ops.find((o) => o.k === 'rect' && o.fill === '255,255,255' && o.y > FOOT && Math.abs(o.w - 19) < 0.01 && Math.abs(o.h - 19) < 0.01);
        const dark = box ? L.ops.filter((o) => o.k === 'rect' && o.fill === '19,33,63' && o.x > box.x - 0.01 && o.y > box.y - 0.01 && o.x + o.w < box.x + box.w + 0.01 && o.y + o.h < box.y + box.h + 0.01) : [];
        return { box, dark };
      };
      const rowsOf = (L) => L.ops.filter((o) => o.k === 'rect' && o.fill && Math.abs(o.w - COL) < 0.1);
      // one page, nothing cut off, nothing run together
      const fit = (L) => {
        const out = [], T = texts(L).filter((o) => !o.angle), rows = rowsOf(L);
        if (L.pages !== 1) out.push('the PDF has ' + L.pages + ' pages');
        for (const o of T) { const [x0, x1] = span(o); if (x0 < MARGIN - 0.2 || x1 > PAGE_W - MARGIN + 0.2) out.push(`"${o.s.slice(0, 40)}" runs outside the margins (${x0.toFixed(1)} to ${x1.toFixed(1)} mm)`); }
        for (const r of rows) {
          const inRow = T.filter((o) => o.y > r.y && o.y < r.y + r.h && span(o)[0] > r.x - 0.2 && span(o)[1] < r.x + r.w + 0.2);
          const lefts = inRow.filter((o) => o.align === 'left'), name = lefts[0], tag = lefts[1], value = inRow.find((o) => o.align === 'right');
          if (!name || !value) out.push('a row is missing its name or its value');
          else if (Math.max(...lefts.map((o) => span(o)[1])) + 2 > span(value)[0]) out.push(`"${name.s}" and "${value.s}" run into each other`);
          else if (tag && span(name)[1] + 1.5 > span(tag)[0]) out.push(`the ${tag.s} tag runs into "${name.s}"`);
          if (r.y + r.h > FOOT - 4) out.push('a row runs into the footer');
        }
        if (!L.ops.some((o) => o.k === 'line' && Math.abs(o.y1 - FOOT) < 0.1 && Math.abs(o.y2 - FOOT) < 0.1)) out.push('the footer line is missing');
        const qr = qrOf(L).box;
        if (!qr || !qrOf(L).dark.length || !L.qr) out.push('the QR code is missing (it should be drawn as shapes in the footer)');
        else if (qr.y < FOOT || qr.y + qr.h > PAGE_H - 8) out.push(`the QR code is not fully on the page (${qr.y.toFixed(0)} to ${(qr.y + qr.h).toFixed(0)} mm of ${PAGE_H})`);
        if (T.some((o) => o.y > PAGE_H - 8)) out.push('words run off the bottom of the page');
        if (T.some((o) => o.y > FOOT - 2.5 && o.y < FOOT + 2)) out.push('words run into the footer line');
        const tiny = T.filter((o) => o.size < 6.9)[0];
        if (tiny) out.push(`type smaller than 7pt: "${tiny.s.slice(0, 30)}" at ${tiny.size.toFixed(1)}pt`);
        return out;
      };
      // Tappable: the QR code and the words beside it open the scenario; the header's phone, email and website work too.
      const taps = (r, problems) => {
        const L = r.log, T = texts(L), l = r.lender, links = L.ops.filter((o) => o.k === 'link');
        const covers = (k, o) => { const [x0, x1] = span(o); return k.x <= x0 + 0.1 && k.x + k.w >= x1 - 0.1 && k.y < o.y - 1.5 && k.y + k.h > o.y; };
        const code = qrOf(L).box;
        if (!L.qr || !code || !links.some((k) => k.url === L.qr && k.x <= code.x && k.y <= code.y && k.x + k.w >= code.x + code.w && k.y + k.h >= code.y + code.h)) problems.push('tapping the QR code should open the link it holds');
        const words = T.find((o) => o.s === 'Scan or tap to reopen your scenario');
        if (!words) problems.push('the words beside the QR code should say "Scan or tap to reopen your scenario"');
        else if (!links.some((k) => k.url === L.qr && covers(k, words))) problems.push('tapping the words beside the QR code should open the scenario');
        const line = T.find((o) => o.y < 42 && o.s.startsWith(l.phoneDisplay));
        const want = [['phone number', 'tel:' + l.phone], ['email address', 'mailto:' + l.emailParts.join('@')], ['website', l.website]];
        const found = want.map(([, url]) => links.find((k) => k.url === url && k.y < 42));
        want.forEach(([what, url], i) => {
          const k = found[i];
          if (!k || !line || k.y > line.y - 1.5 || k.y + k.h < line.y || k.x < span(line)[0] - 1 || k.x + k.w > span(line)[1] + 1) problems.push(`the header's ${what} should be tappable (${url})`);
          else if (k.h < 4) problems.push(`the tap area on the header's ${what} is too short for a finger (${k.h.toFixed(1)} mm)`);
        });
        if (found.every(Boolean) && !(found[0].x + found[0].w <= found[1].x && found[1].x + found[1].w <= found[2].x)) problems.push('the header\'s tap areas should sit side by side: phone, then email, then website');
        const site = T.find((o) => o.y > FOOT && o.s === l.website.replace(/^https?:\/\//, '').replace(/\/$/, ''));
        if (!site || !links.some((k) => k.url === l.website && covers(k, site))) problems.push('the website under the QR words should be tappable');
        const off = links.filter((k) => k.x < 0 || k.y < 0 || k.x + k.w > PAGE_W || k.y + k.h > PAGE_H || !k.url);
        if (off.length) problems.push(off.length + ' tap area(s) are off the page or have no address');
      };
      // The property tax note under the payment breakdown, in the words Chris picked.
      const taxNote = (L) => texts(L).filter((o) => !o.angle && o.size < 9 && o.y > 150 && o.y < FOOT && Math.abs(o.x - (MARGIN + 0.5)) < 0.01).map((o) => o.s).join(' ');
      const noteCheck = (r, problems, actual) => {
        const first = r.lender.name.split(' ')[0], said = taxNote(r.log);
        const want = (actual ? 'Depending on when the home last sold, a new owner’s second-year property tax bill can be quite different.'
          : 'Property tax is an estimate. Depending on when the home last sold, a new owner’s second-year bill can be quite different.') + ` Ask ${first} about it.`;
        if (said !== want) problems.push(`the property tax note should read "${want}", got "${said}"`);
        const last = texts(r.log).find((o) => o.s === 'Total Monthly Obligations'), lines = texts(r.log).filter((o) => o.size < 9 && Math.abs(o.x - (MARGIN + 0.5)) < 0.01 && o.y > 150 && o.y < FOOT);
        if (last && lines.length && lines[0].y < last.y + 3) problems.push('the property tax note should sit under the payment breakdown');
        if (lines.some((o) => span(o)[1] > MARGIN + COL + 0.2)) problems.push('the property tax note is wider than its column');
      };
      // EST / ACTUAL tags: the same words as the screen's own tags, on the right rows, never in a DTI color.
      const tagOf = (L, rowName) => {
        const T = texts(L).filter((o) => !o.angle), name = T.find((o) => o.s === rowName);
        const row = name && rowsOf(L).find((r) => name.y > r.y && name.y < r.y + r.h && name.x > r.x && name.x < r.x + r.w);
        const tag = row && T.find((o) => o !== name && o.align === 'left' && o.y > row.y && o.y < row.y + row.h && o.x > name.x && o.x < row.x + row.w);
        return tag ? tag.s : '';
      };
      const tagCheck = (r, problems, want) => {
        const L = r.log, got = { tax: tagOf(L, 'Property Tax'), ins: tagOf(L, 'Home Insurance'), mi: tagOf(L, 'Mortgage Insurance') };
        for (const k of ['tax', 'ins', 'mi']) if (got[k] !== want[k]) problems.push(`the ${k === 'mi' ? 'mortgage insurance' : k === 'ins' ? 'insurance' : 'property tax'} tag should be "${want[k]}", got "${got[k]}"`);
        if (got.tax !== r.tags.tax || got.ins !== r.tags.ins) problems.push(`the PDF's tags (${got.tax}, ${got.ins}) are not the screen's (${r.tags.tax}, ${r.tags.ins})`);
        if (r.tags.pmi && got.mi !== r.tags.pmi) problems.push(`the mortgage insurance tag (${got.mi}) is not the screen's (${r.tags.pmi})`);
        for (const other of ['Principal & Interest', 'Total Housing Payment', 'Other Monthly Debts', 'Total Monthly Obligations', 'Loan Type', 'County']) if (tagOf(L, other)) problems.push(`"${other}" should not carry a tag`);
        const pills = L.ops.filter((o) => o.k === 'rect' && o.y > 150 && o.y < FOOT && o.w < 20 && o.h < 5 && o.fill);
        if (pills.some((o) => !['255,255,255', '19,33,63'].includes(o.fill))) problems.push('a tag uses a color other than white or navy (green, yellow and red belong to the DTI bar)');
        if (pills.length !== ['tax', 'ins', 'mi'].filter((k) => want[k]).length) problems.push(`expected ${['tax', 'ins', 'mi'].filter((k) => want[k]).length} tag pills, found ${pills.length}`);
      };
      // "Link works for up to 90 days": the number is the link service's own setting, so the two cannot drift apart.
      const linkDays = (fs.readFileSync(path.join(ROOT, 'tax-worker.js'), 'utf8').match(/ttlDays:\s*(\d+)/) || [])[1];
      const linkNote = (r, problems) => {
        const T = texts(r.log), want = `Link works for up to ${linkDays} days`;
        const note = T.find((o) => /^Link works/.test(o.s)), words = T.find((o) => o.s === 'Scan or tap to reopen your scenario');
        if (!linkDays) problems.push('could not read the link service\'s ttlDays setting (tax-worker.js)');
        else if (!note || note.s !== want) problems.push(`the PDF should say "${want}" under the QR words, got "${note ? note.s : ''}"`);
        else if (!words || note.y < words.y + 2 || note.y > words.y + 6 || Math.abs(note.x - words.x) > 0.1) problems.push('the link note should sit right under the words beside the QR code');
      };
      // A small file: the QR code is drawn as shapes (it was a picture, three quarters of the file) and the file is packed.
      const smallFile = (r, problems) => {
        const L = r.log, { box, dark } = qrOf(L);
        if (L.ops.some((o) => o.k === 'image' && o.y > PAGE_H / 2)) problems.push('the QR code should be drawn as shapes, not added as a picture');
        if (!L.setup || L.setup.compress !== true) problems.push('the PDF file should be packed (compress: true)');
        if (!box || !dark.length) return;
        // every square of the stand-in pattern (25 x 25, 2 x 2 blocks) is dark or light exactly as the pattern says
        const n = 25, quiet = 2, cell = 19 / (n + quiet * 2), x0 = box.x + quiet * cell, y0 = box.y + quiet * cell;
        let wrong = 0;
        for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
          const px = x0 + (col + 0.5) * cell, py = y0 + (row + 0.5) * cell;
          const drawn = dark.some((o) => px > o.x && px < o.x + o.w && py > o.y && py < o.y + o.h);
          if (drawn !== (((row >> 1) + (col >> 1)) % 2 === 0)) wrong++;
        }
        if (wrong) problems.push(`${wrong} of the QR code's ${n * n} squares are drawn wrong`);
        // no square is drawn bigger than it is (a scanner needs dark and light squares the same size)
        const onGrid = (v) => Math.abs(v / cell - Math.round(v / cell)) < 1e-6;
        if (dark.some((o) => !onGrid(o.x - x0) || !onGrid(o.y - y0) || !onGrid(o.w) || !onGrid(o.h))) problems.push('the QR code\'s shapes should line up with its squares exactly');
        // where two dark squares meet, the line between them lies inside one shape (no pale seams)
        let seams = 0;
        for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
          const isDark = (rr, cc) => rr >= 0 && cc >= 0 && rr < n && cc < n && ((rr >> 1) + (cc >> 1)) % 2 === 0;
          if (!isDark(row, col)) continue;
          const inside = (px, py) => dark.some((o) => px > o.x + 1e-9 && px < o.x + o.w - 1e-9 && py > o.y + 1e-9 && py < o.y + o.h - 1e-9);
          if (isDark(row, col + 1) && !inside(x0 + (col + 1) * cell, y0 + (row + 0.5) * cell)) seams++;
          if (isDark(row + 1, col) && !inside(x0 + (col + 0.5) * cell, y0 + (row + 1) * cell)) seams++;
        }
        if (seams) problems.push(`${seams} joins between dark squares are not covered by one shape (they could show as pale seams)`);
      };
      const pdfCheck = async (what, opts, more) => {
        const r = await pdfRun(opts), problems = [];
        if (!r.log.saved || !/\.pdf$/.test(r.log.saved)) problems.push('Save did not make a PDF');
        else { problems.push(...fit(r.log)); if (more) more(r, problems); }
        if (r.errors.length) problems.push('page error: ' + r.errors[0]);
        report(!problems.length, 'saved PDF: ' + what, problems.join('\n          '));
        return r;
      };

      const usual = await pdfCheck('the new look, a usual scenario', {}, (r, problems) => {
        const L = r.log, T = texts(L), l = r.lender, site = l.website.replace(/^https?:\/\//, '').replace(/\/$/, '');
        const band = L.ops.find((o) => o.k === 'rect' && o.x === 0 && o.y === 0 && o.w > PAGE_W - 1);
        if (!band || band.fill !== '19,33,63') problems.push('the header is not the look\'s navy (' + (band ? band.fill || 'no color' : 'no band') + ')');
        const old = L.ops.filter((o) => ['245,166,35', '43,127,164', '27,58,107'].includes(o.fill));
        if (old.length) problems.push(`the old look's orange, teal or navy is still used (${old.length} shapes)`);
        if (r.fontsEarly) problems.push('the PDF fonts were fetched before the Save card was near the screen');
        if (!r.gotFonts) problems.push('the PDF fonts never arrived');
        if (L.fonts.join(' | ') !== 'DMSans normal | DMSans bold | Bricolage normal') problems.push('the look\'s fonts were not given to the PDF (' + (L.fonts.join(', ') || 'none') + ')');
        const plain = T.filter((o) => /helvetica/.test(o.font));
        if (plain.length) problems.push('words in the built-in font: ' + plain.slice(0, 3).map((o) => o.s.slice(0, 30)).join(' | '));
        for (const s of [`${l.name}  •  ${l.title}`, `${l.company}  •  NMLS# ${l.nmls}`, `${l.phoneDisplay}  •  ${l.emailParts.join('@')}  •  ${site}`,
          'Housing Payment Calculator', 'Test scenario', 'For: Sarah', 'BACK-END DTI', 'FRONT-END DTI', 'TOTAL MONTHLY HOUSING PAYMENT', 'Ratios look good!', site])
          if (!has(L, s)) problems.push(`missing from the PDF: "${s}"`);
        if (!T.some((o) => o.s.startsWith('123 Test St, St. Petersburg') && o.s.includes('Prepared by ' + l.name))) problems.push('the address and "Prepared by" line is missing');
        for (const [what, v] of Object.entries(r.screen)) if (!v || !has(L, v)) problems.push(`the PDF does not show the screen's ${what} figure (${v || 'not found on the screen'})`);
        // the brand line is the page header's own, drawn in pieces so its middle can be white
        const brandLine = T.filter((o) => o.y < 12 && o.size === 11).map((o) => o.s).join('');
        if (!r.brand || brandLine !== r.brand) problems.push(`the brand line should be the page header's ("${r.brand}"), got "${brandLine}"`);
        const left = T.find((o) => o.s === 'Monthly payment breakdown'), right = T.find((o) => o.s === 'Loan details');
        if (!left || !right || Math.abs(left.y - right.y) > 0.1 || left.x > MARGIN + 1 || right.x < PAGE_W / 2) problems.push('the payment breakdown and the loan details are not side by side');
        // the disclaimer is the email's, word for word
        const email = (html.match(/disclaimer:\s*'([^']+)'/) || [])[1] || '';
        const said = disclaimerOf(L);
        if (!email || !said.startsWith(email)) problems.push('the PDF\'s disclaimer is not the email\'s');
        taps(r, problems);
        noteCheck(r, problems);
        tagCheck(r, problems, { tax: 'EST', ins: 'EST', mi: 'EST' });
        linkNote(r, problems);
        smallFile(r, problems);
      });

      await pdfCheck('yellow zone', { query: 'inc=9000' }, (r, problems) => { if (!has(r.log, 'DTI is approaching the limit')) problems.push('the status is not in the color key\'s words'); });

      await pdfCheck('red zone, with the lender renamed (white label)', { query: 'inc=8000', rename: true }, (r, problems) => {
        const L = r.log, T = texts(L);
        for (const s of ['Pat Example  •  Loan Officer', 'Example Home Loans  •  NMLS# 1234567', '555.010.0199  •  pat@example.com  •  example.com', 'DTI is over the limit. Give Pat a call.'])
          if (!has(L, s)) problems.push(`missing from the PDF: "${s}"`);
        if (!T.some((o) => /Prepared by Pat Example/.test(o.s))) problems.push('"Prepared by" does not name the lender from the settings');
        if (!disclaimerOf(L).includes('Contact Pat for current pricing')) problems.push('the disclaimer does not name the lender from the settings');
        // (the brand line, read from the page's header, is not a typed name: it is left out here)
        const typed = T.filter((o) => !(o.y < 12 && o.size === 11) && /\bChris\b/.test(o.s));
        if (typed.length) problems.push('the PDF still says "Chris" with the lender renamed: ' + typed.slice(0, 3).map((o) => o.s.slice(0, 40)).join(' | '));
        if (T.filter((o) => o.s === 'DTI OVER LIMIT' && o.angle).length !== 2) problems.push('the over-limit watermark is missing');
        taps(r, problems);   // with the renamed lender's phone, email and website
        noteCheck(r, problems);   // "Ask Pat about it."
      });

      await pdfCheck('the longest scenario fits on one page', { query: 'inc=14000&hoa=350&fld=1&fi=150&cdd=1&ca=1800&ren=1&grn=2200&pit=2600&rr=1&nm2=Mike' }, (r, problems) => {
        const L = r.log, n = rowsOf(L).length;
        if (n !== 21) problems.push(`expected 21 rows (11 payment, 5 loan, 3 location, 2 rental), found ${n}`);
        for (const s of ['For: Sarah & Mike', 'Current home (becoming a rental)', 'Rental Property Shortfall', 'Interest Rate']) if (!has(L, s)) problems.push(`missing from the PDF: "${s}"`);
        noteCheck(r, problems);
      });

      await pdfCheck('actual tax and insurance, and a quoted PMI', { query: 'tax=450&ins=210&pmi=95' }, (r, problems) => {
        noteCheck(r, problems, true);   // an actual tax figure is not called an estimate
        tagCheck(r, problems, { tax: 'ACTUAL', ins: 'ACTUAL', mi: 'QUOTED' });
      });

      await pdfCheck('an FHA loan: no tag on the mortgage insurance', { query: 'lt=FHA&dp=3.5' }, (r, problems) => tagCheck(r, problems, { tax: 'EST', ins: 'EST', mi: '' }));

      await pdfCheck('very long words, and a name outside the fonts',
        { query: 'nm=Sa%C5%A1a', label: 'The house on the corner with the big oak tree and the blue door that we both really liked on Sunday', address: '12345 Northwest Example Boulevard Extension, Building 12, Apartment 1234, Example Lakes Village, Tampa, Florida 33602-1234, United States' },
        (r, problems) => {
          const T = texts(r.log), who = T.find((o) => o.s === 'For: Saša');
          if (!T.some((o) => /… {2}• {2}Prepared by /.test(o.s))) problems.push('a very long address should be cut short with "…", keeping "Prepared by" and the date');
          if (!who) problems.push('the "For:" line is missing');
          else if (!/helvetica/.test(who.font)) problems.push('a name with a letter the look\'s fonts lack should be drawn in the built-in font');
        });

      await pdfCheck('still saves when the fonts cannot load', { noTtf: true }, (r, problems) => {
        const L = r.log;
        if (r.gotFonts || L.fonts.length) problems.push('test setup: the fonts loaded anyway');
        if (texts(L).some((o) => !/helvetica/.test(o.font))) problems.push('without the fonts, every word should use the built-in font');
        if (usual.log.saved && rowsOf(L).length !== rowsOf(usual.log).length) problems.push('the layout changed without the fonts');
      });
    }

    // 13. What Save Scenario sends the email service (Dec 6, 2026): page 'b6' and the screen's EST / ACTUAL / QUOTED
    //     tags, for the new email design. A stand-in human check and a stand-in email service answer here:
    //     nothing is ever sent.
    {
      const workerHost = new URL(new Function('return ({' + html.match(/workerUrl:\s*'([^']+)'/)[0] + '})')().workerUrl).host;
      const sendRun = async (query, failCode, action) => {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
        let sent = null;
        await ctx.route('**/*', (route) => {
          const req = route.request(), u = new URL(req.url());
          if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
          if (u.host === 'challenges.cloudflare.com') return route.fulfill({ status: 200, contentType: 'text/javascript', body:
            "window.turnstile={render:function(s,o){this.cb=o.callback;this.err=o['error-callback'];return 'w1';},reset:function(){},execute:function(){window.b6Asked=(window.b6Asked||0)+1;var t=this;setTimeout(function(){" +
            (failCode ? "t.err('" + failCode + "');" : "t.cb('stand-in-token');") + "},10);}};if(window.onTurnstileLoad)window.onTurnstileLoad();" });
          if (u.host === workerHost && u.pathname === '/send-scenario') {
            const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
            if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors, body: '' });
            sent = JSON.parse(req.postData() || '{}');
            return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{"ok":true}' });
          }
          return route.abort();
        });
        const p = await ctx.newPage();
        const errors = []; p.on('pageerror', (e) => errors.push(e.message));
        const dialogs = []; p.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
        const q = new URLSearchParams(client.slice(1));
        for (const [k, v] of new URLSearchParams(query)) q.set(k, v);
        await p.goto('http://localhost/b6/?' + q.toString());
        await p.waitForTimeout(1200);
        const screen = await p.evaluate(async (action) => {
          const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
          const ob = document.getElementById('client-onboard'); if (ob) ob.style.display = 'none';
          // stand-ins for the PDF and QR libraries (the PDF itself is check 12's job)
          const order = [];   // what happened first: the email ('send') or the PDF ('pdf')
          const doc = new Proxy({}, { get: (t, k) => k === 'then' ? undefined : k === 'GState' ? function () {} : k === 'getTextWidth' ? () => 10
            : k === 'getFontSize' ? () => 10 : k === 'splitTextToSize' ? (x) => [String(x)] : k === 'save' ? () => {
              const c = document.getElementById('save-confirm');
              order.push(c && c.style.display === 'block' ? 'pdf' : 'pdf-before-confirm'); return doc; } : () => doc });
          window.jspdf = { jsPDF: function () { return doc; } };
          let how = null;   // how the email was sent: kept alive? as what kind of text?
          const realFetch = window.fetch;
          window.fetch = function (u, init) {
            if (/\/send-scenario$/.test(String(u))) {
              order.push('send');
              const h = (init && init.headers) || {};
              how = { keepalive: !!(init && init.keepalive), type: String(h['Content-Type'] || h['content-type'] || '') };
            }
            return realFetch.apply(this, arguments);
          };
          window.qrcode = () => ({ addData() {}, make() {}, getModuleCount: () => 21, isDark: () => false });
          document.getElementById('save-email').value = 'a@example.com';
          document.getElementById('save-label').value = 'Test scenario';
          document.getElementById('save-address').value = '123 Test St, St. Petersburg';
          const read = (id) => ((document.getElementById(id) || {}).textContent || '').trim();
          const shown = { tax: read('client-tax-badge'), ins: read('client-ins-badge'),
            pmi: (document.getElementById('cbr-pmi-badge') || { style: { display: 'none' } }).style.display === 'none' ? '' : read('cbr-pmi-badge') };
          window.b6Asked = 0;
          if (action === 'share') {
            window.FORCE_SHORT_LINKS = true;   // on localhost the page would skip the link service (and its check) otherwise
            document.getElementById('btn-share-scenario').click();
            await wait(1500);
            return { shown, err: '', asked: window.b6Asked, order, how, confirmed: false };
          }
          document.getElementById('btn-save-scenario').click();
          for (let i = 0; i < 30; i++) {
            await wait(100);
            const c = document.getElementById('save-confirm'), e = document.getElementById('save-error');
            if ((c && c.style.display === 'block') || (e && e.style.display === 'block' && e.textContent.trim())) break;
          }
          await wait(1600);   // since Dec 11, 2026 the PDF starts about 1 second after the email service's answer
          const c = document.getElementById('save-confirm');
          return { shown, err: read('save-error'), asked: window.b6Asked, order, how, confirmed: !!(c && c.style.display === 'block') };
        }, action || 'save');
        await ctx.close();
        return { sent, screen: screen.shown, err: screen.err, errors, asked: screen.asked, order: screen.order, how: screen.how, confirmed: screen.confirmed, dialogs };
      };
      for (const [what, query, want] of [
        ['usual (estimates)', '', { tax: 'EST', ins: 'EST', mi: 'EST' }],
        ['actual tax and insurance, quoted PMI', 'tax=450&ins=210&pmi=95', { tax: 'ACTUAL', ins: 'ACTUAL', mi: 'QUOTED' }],
        ['an FHA loan', 'lt=FHA&dp=3.5', { tax: 'EST', ins: 'EST', mi: '' }],
      ]) {
        const r = await sendRun(query), problems = [];
        const sp = (r.sent && r.sent.params) || {};
        if (!r.sent) problems.push('Save did not reach the (stand-in) email service');
        else {
          if (r.sent.page !== 'live') problems.push(`the Save should say which page it came from ('live' here, 'preview' on /preview/), got ${JSON.stringify(r.sent.page)}`);
          const got = { tax: sp.tax_tag, ins: sp.ins_tag, mi: sp.mi_tag };
          if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`tags sent ${JSON.stringify(got)}, expected ${JSON.stringify(want)} (screen shows ${JSON.stringify(r.screen)})`);
          if (sp.scenario_label !== 'Test scenario' || !sp.back_dti || !/^[A-Za-z0-9]{10}$/.test(r.sent.linkId || '')) problems.push('the usual Save fields or the PDF\'s link are missing');
        }
        if (r.errors.length) problems.push('page error: ' + r.errors[0]);
        report(!problems.length, 'Save sends the email service the test page and the screen\'s tags: ' + what, problems.join('\n          '));
      }

      // 13b. Punch #1 (Chris, Dec 11, 2026; was Dec 7): Save asks for no human check, sends the email the normal way
      //      (NOT kept alive: on iPhone Chrome a kept-alive send with the PDF at the same moment never got its answer),
      //      as plain text, and makes the PDF only after the service said OK and "Check your email" shows.
      {
        const r = await sendRun(''), problems = [];
        if (!r.sent) problems.push('Save did not reach the (stand-in) email service');
        if (r.asked) problems.push(`Save asked for the human check (${r.asked} time(s)); it shouldn't since Dec 7`);
        if (r.sent && 'turnstileToken' in r.sent) problems.push('Save still sends a human-check token');
        if (JSON.stringify(r.order) !== JSON.stringify(['send', 'pdf'])) problems.push(`the PDF must come after the email service's answer and "Check your email"; what happened: ${JSON.stringify(r.order)}`);
        if (!r.how || r.how.keepalive) problems.push('the email must NOT be marked keepalive (iPhone Chrome loses the answer)');
        if (!r.how || !/^text\/plain/.test(r.how.type)) problems.push(`the email should go as plain text, went as ${JSON.stringify(r.how && r.how.type)}`);
        if (!r.confirmed) problems.push('"Check your email" was not shown after the service said OK');
        if (r.errors.length) problems.push('page error: ' + r.errors[0]);
        report(!problems.length, 'Save sends (no human check, normal send, plain text), waits for the answer, then the PDF', problems.join('\n          '));
      }

      // 14. Save still goes out when the human check would fail (Dec 7, 2026); Share still uses the check, and when it
      //     fails Share shows the check's own error code (Dec 6, 2026).
      {
        const r = await sendRun('', '300030'), problems = [];
        if (!r.sent) problems.push('Save did not go out although it no longer needs the human check');
        if (r.err) problems.push('Save showed an error: ' + JSON.stringify(r.err));
        if (r.errors.length) problems.push('page error: ' + r.errors[0]);
        report(!problems.length, 'Save goes out even when the human check would fail', problems.join('\n          '));
        const sh = await sendRun('', '300030', 'share'), p2 = [];
        if (sh.asked !== 1) p2.push(`Share should ask for the human check once, asked ${sh.asked}`);
        if (!sh.dialogs.some((m) => /security check didn.t work/.test(m) && /\(check code 300030\)/.test(m))) p2.push('Share\'s message with the check\'s error code is missing: ' + JSON.stringify(sh.dialogs));
        if (sh.errors.length) p2.push('page error: ' + sh.errors[0]);
        report(!p2.length, 'Share still uses the human check and shows its error code when it fails', p2.join('\n          '));
      }
    }

    // 15. Punch #2 (Chris, Dec 7, 2026): on a phone the DTI section pins to the top with no jerk, no blank gap under the
    //     pinned bar and no flip-flopping. Scrolls down and back up 4 px at a time on an iPhone-size screen.
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'no-preference' });
      await ctx.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
        return route.abort();
      });
      const p = await ctx.newPage();
      const errors = []; p.on('pageerror', (e) => errors.push(e.message));
      await p.goto('http://localhost/b6/' + client);
      await p.waitForTimeout(1200);
      const res = await p.evaluate(async () => {
        const ob = document.getElementById('client-onboard'); if (ob) ob.style.display = 'none';
        const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const sec = document.getElementById('client-thermo-section'), sp = document.getElementById('client-thermo-spacer');
        const anim = getComputedStyle(sp).transitionDuration;
        const steps = []; for (let y = 0; y <= 1400; y += 4) steps.push(y); for (let y = 1400; y >= 0; y -= 4) steps.push(y);
        let jumps = [], gaps = [], switches = [], was = sec.classList.contains('is-sticky');
        for (const y of steps) {
          window.scrollTo(0, y);
          // let the page handle the scroll first (the browser runs scroll handlers before it draws the next frame)
          await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
          const now = sec.classList.contains('is-sticky');
          if (Math.abs(window.scrollY - y) > 1 && window.scrollY < document.documentElement.scrollHeight - innerHeight - 1) jumps.push(y + '->' + Math.round(window.scrollY));
          if (now !== was) { switches.push((now ? 'pin@' : 'unpin@') + y); was = now; }
          if (now) {
            let next = sp.nextElementSibling; while (next && next.offsetHeight === 0) next = next.nextElementSibling;
            const gap = next ? Math.round(next.getBoundingClientRect().top - sec.getBoundingClientRect().bottom) : 0;
            if (gap > 2) gaps.push(y + ':' + gap + 'px');
          }
        }
        return { anim, jumps, gaps, switches };
      });
      await ctx.close();
      const problems = [];
      if (res.anim && res.anim.split(',').some((d) => parseFloat(d) > 0)) problems.push('the place-holder under the pinned bar still animates (' + res.anim + '), which makes the page jerk');
      if (res.jumps.length) problems.push('the page jumped while scrolling: ' + res.jumps.slice(0, 5).join(', '));
      if (res.gaps.length) problems.push('blank space under the pinned bar: ' + res.gaps.slice(0, 5).join(', ') + (res.gaps.length > 5 ? ' (' + res.gaps.length + ' spots)' : ''));
      const pins = res.switches.filter((x) => x.startsWith('pin@')), unpins = res.switches.filter((x) => x.startsWith('unpin@'));
      if (pins.length !== 1 || unpins.length !== 1) problems.push('it should pin once going down and unpin once going back up; it did: ' + res.switches.join(', '));
      else if (parseInt(pins[0].split('@')[1], 10) - parseInt(unpins[0].split('@')[1], 10) < 16) problems.push('no cushion between where it pins and unpins (' + res.switches.join(', ') + '), so stopping there can flip it back and forth');
      if (errors.length) problems.push('page error: ' + errors[0]);
      report(!problems.length, 'phone: the DTI section pins with no jerk, no blank gap and no flip-flopping', problems.join('\n          '));
    }

    // 16. Tiny EST tags (Chris, Dec 7, 2026; his mock OK'd).
    {
      const open = async (extra, vw, vh) => {
        const ctx = await browser.newContext({ viewport: { width: vw || 390, height: vh || 664 }, isMobile: (vw || 390) < 500, hasTouch: (vw || 390) < 500, deviceScaleFactor: 2 });
        await ctx.route('**/*', (route) => {
          const u = new URL(route.request().url());
          if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
          return route.abort();
        });
        const p = await ctx.newPage();
        const errors = []; p.on('pageerror', (e) => errors.push(e.message));
        await p.goto('http://localhost/b6/' + client + extra);
        await p.waitForTimeout(1200);
        await p.evaluate(() => { const ob = document.getElementById('client-onboard'); if (ob) ob.style.display = 'none'; });
        return { ctx, p, errors };
      };
      const tagsOn = (p) => p.evaluate(() => [...document.querySelectorAll('#client-compact-grid .b6-est')]
        .filter((t) => getComputedStyle(t).display !== 'none' && t.offsetParent).map((t) => t.parentElement.querySelector('span').textContent.trim()).sort());
      const problems = [];
      for (const [what, extra, want] of [
        ['estimates', '', ['Homeowner\'s Ins.', 'Mortgage Ins.', 'Property Taxes']],
        ['actual tax and insurance, Chris\'s PMI quote', '&tax=450&ins=210&pmi=95', []],
        ['an FHA loan', '&lt=FHA&dp=3.5', ['Homeowner\'s Ins.', 'Property Taxes']],
      ]) {
        const { ctx, p, errors } = await open(extra);
        const got = await tagsOn(p);
        if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${what}: EST on ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
        const quotedShown = await p.evaluate(() => { const b = document.getElementById('cbr-pmi-badge'); return !!(b && getComputedStyle(b).display !== 'none'); });
        if (quotedShown) problems.push(`${what}: the page's own QUOTED / EST tag for PMI is still showing`);
        if (errors.length) problems.push(`${what}: page error: ` + errors[0]);
        // tiles: the tag sits inside its tile and covers neither the name nor the amount
        const overlap = await p.evaluate(() => {
          const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          return [...document.querySelectorAll('#client-compact-grid .b6-est')].filter((t) => getComputedStyle(t).display !== 'none').map((t) => {
            const row = t.parentElement, r = t.getBoundingClientRect(), box = row.getBoundingClientRect();
            const name = row.children[0].getBoundingClientRect(), amt = row.lastElementChild.getBoundingClientRect();
            const inside = r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom;
            return (!inside || hit(r, name) || hit(r, amt)) ? row.children[0].textContent.trim() : '';
          }).filter(Boolean);
        });
        if (overlap.length) problems.push(`${what}: on the tiles the tag is outside its tile or covers the name or amount: ${overlap.join(', ')}`);
        await ctx.close();
      }
      // The PMI quote, then a new price: the quote is adjusted, so mortgage insurance turns EST (the PDF's rule)
      {
        const { ctx, p } = await open('&pmi=95');
        const before = await tagsOn(p);
        await p.evaluate(() => { const s = document.getElementById('client-price'); s.value = String(Number(s.value) + 20000); s.dispatchEvent(new Event('input', { bubbles: true })); });
        await p.waitForTimeout(300);
        const after = await tagsOn(p);
        if (before.includes('Mortgage Ins.') || !after.includes('Mortgage Ins.')) problems.push(`PMI quote then a new price: mortgage insurance EST should go from off to on, got ${JSON.stringify(before)} then ${JSON.stringify(after)}`);
        // pinned: rows stay level with and without a tag
        for (let y = 0; y <= 1200; y += 20) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(5); }
        await p.waitForTimeout(200);
        const pin = await p.evaluate(() => {
          const sec = document.getElementById('client-thermo-section');
          const rows = [...document.querySelectorAll('#client-compact-grid > div')].filter((d) => d.offsetHeight).slice(0, 4);
          return { pinned: sec.classList.contains('is-sticky'), heights: rows.map((d) => Math.round(d.getBoundingClientRect().height * 10) / 10),
            tags: [...document.querySelectorAll('#client-compact-grid .b6-est')].filter((t) => getComputedStyle(t).display !== 'none').length };
        });
        if (!pin.pinned) problems.push('test setup: the DTI section did not pin');
        else {
          if (new Set(pin.heights).size !== 1) problems.push('pinned bar: rows with a tag are not level with the others: ' + JSON.stringify(pin.heights));
          if (pin.tags !== 3) problems.push('pinned bar: expected 3 EST tags, saw ' + pin.tags);
        }
        await ctx.close();
      }
      // Wide screens (two columns, and short laptops) show the tags on the tiles too
      for (const [vw, vh] of [[1280, 800], [1280, 700]]) {
        const { ctx, p } = await open('', vw, vh);
        const got = await tagsOn(p);
        if (got.length !== 3) problems.push(`${vw}x${vh}: expected 3 EST tags on the tiles, saw ${JSON.stringify(got)}`);
        await ctx.close();
      }
      report(!problems.length, 'tiny EST tags: estimates only, same rule as the PDF, level and clear on every screen', problems.join('\n          '));
    }

    // 17. Less empty space under the footer on phones (Chris, Dec 13, 2026; his mock OK'd)
    {
      const problems = [];
      for (const [vw, vh] of [[320, 568], [375, 667], [393, 852], [430, 932], [820, 1180]]) {
        const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
        await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
        await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort(); });
        const p = await ctx.newPage();
        await p.goto('http://localhost/b6/' + client);
        await p.waitForTimeout(1200);
        await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await p.waitForTimeout(500);
        const m = await p.evaluate(() => {
          const q = [document.getElementById('help-btn'), document.getElementById('help-btn-top')].find((e) => e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().height > 0);
          const foot = [...document.querySelectorAll('#client-page a')].find((a) => /Terms of Use/.test(a.textContent)).parentElement.parentElement;
          const words = [...foot.querySelectorAll('*')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
            .flatMap((e) => [...e.getClientRects()]);
          const lastBottom = Math.max(...words.map((r) => r.bottom));
          const qr = q && q.getBoundingClientRect();
          const covered = qr ? words.filter((r) => r.right > qr.left && r.left < qr.right && r.bottom > qr.top && r.top < qr.bottom).length : 0;
          return { empty: Math.round(innerHeight - lastBottom), covered };
        });
        if (m.empty > 90) problems.push(`${vw}x${vh}: ${m.empty}px of empty space under the footer (90 at most)`);
        if (m.covered) problems.push(`${vw}x${vh}: the ? button covers ${m.covered} piece(s) of the footer's words`);
        await ctx.close();
      }
      report(!problems.length, 'phones: little empty space under the footer, and the ? never covers it', problems.join('\n          '));
    }

    // 18. Bigger Income and Other Debts pills on phones; the slim line on wide screens stays as it was
    {
      const problems = [];
      for (const [vw, vh] of [[375, 667], [393, 852], [1440, 860]]) {
        const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
        await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
        await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort(); });
        const p = await ctx.newPage();
        await p.goto('http://localhost/b6/' + client);
        await p.waitForTimeout(1200);
        const c = await p.evaluate(() => Array.from(document.querySelectorAll('#client-chips > span')).map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), font: parseFloat(getComputedStyle(e).fontSize), val: parseFloat(getComputedStyle(e.querySelector('.chip-val')).fontSize) }; }));
        if (c.length !== 2) problems.push(`${vw}x${vh}: expected 2 pills, found ${c.length}`);
        else if (vw < 1000) {
          if (!(c[0].bottom <= c[1].top)) problems.push(`${vw}x${vh}: Income should sit above Other Debts`);
          if (c.some((x) => x.font < 15 || x.val < 17)) problems.push(`${vw}x${vh}: pills should be 15px / 17px (${JSON.stringify(c)})`);
        } else {
          if (Math.abs(c[0].top - c[1].top) > 4 || c[0].right > c[1].left) problems.push(`${vw}x${vh}: wide screens keep Income and Other Debts on one line (${JSON.stringify(c)})`);
          if (c.some((x) => x.val !== x.font || x.font > 14)) problems.push(`${vw}x${vh}: wide screens keep the slim 13.5px line, amount the same size (${JSON.stringify(c)})`);
        }
        await ctx.close();
      }
      report(!problems.length, 'Income and Other Debts: bigger stacked pills on phones, slim line on wide screens', problems.join('\n          '));
    }

    // 19. The lender's debt boxes show their numbers at every width
    {
      const problems = [];
      for (const [vw, vh] of [[320, 640], [393, 852], [820, 1180], [1280, 800], [2000, 1000]]) {
        const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
        await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort(); });
        const p = await ctx.newPage();
        await p.goto('http://localhost/b6/'); await p.waitForTimeout(900);
        const m = await p.evaluate(() => {
          document.querySelectorAll('#setup-page').forEach((e) => { e.style.display = ''; });
          setDebtList([1919, 900], ['Store card', 'Visa'], [true, true], [50000, 14200]);
          const cv = document.createElement('canvas').getContext('2d');
          const fits = (e) => { if (!e) return 'missing'; const c = getComputedStyle(e); cv.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;
            const room = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), need = cv.measureText(e.value).width;
            return need + 2 <= room ? '' : '"' + e.value + '" needs ' + Math.round(need) + 'px, has ' + Math.round(room) + 'px'; };
          const r = document.querySelector('#debt-list .debt-row');
          return ['.debt-name', '.debt-input', '.debt-payoff'].map((sel) => fits(r.querySelector(sel))).filter(Boolean);
        });
        if (m.length) problems.push(vw + 'px: ' + m.join('; '));
        await ctx.close();
      }
      report(!problems.length, 'lender debt boxes: name, monthly payment and payoff fit at every width', problems.join('\n          '));
    }

    // 20. Upright tablets (Chris, Dec 14, 2026: "B: two columns"): from 760px wide the client screen has two columns,
    //     numbers on the left, controls on the right, and the left column never pins; an iPad mini held upright
    //     (744px) keeps the phone layout. The lender screen still waits for 1000px. Nothing spills sideways.
    {
      const problems = [];
      const SIZES = [[744, 1133, false], [768, 1024, true], [820, 1180, true], [834, 1194, true], [999, 800, true], [1180, 820, true]];
      for (const [vw, vh, two] of SIZES) {
        const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, hasTouch: true });
        await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
        await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort(); });
        const p = await ctx.newPage();
        await p.goto('http://localhost/b6/' + client);
        await p.waitForTimeout(1200);
        const at = vw + 'x' + vh;
        const m = await p.evaluate(async () => {
          const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top + scrollY, b: b.bottom + scrollY, w: b.width }; };
          const sec = document.getElementById('client-thermo-section'), sl = document.getElementById('client-sliders-section');
          const card = sec.querySelector('.b6-dti') || sec;
          const out = { sideways: document.documentElement.scrollWidth - innerWidth, sec: r(sec), sl: r(sl), card: r(card),
            back: r(document.getElementById('client-back-dti')), front: r(document.getElementById('client-front-dti')),
            basisInside: !!sec.querySelector('.b6-basis'),
            cta: Array.from(document.querySelectorAll('.client-banner-wrap > .b6-cta > a')).map(r) };
          window.scrollTo(0, 1400); await new Promise((res) => setTimeout(res, 400));
          out.pinned = sec.classList.contains('is-sticky');
          out.secTopAfter = Math.round(sec.getBoundingClientRect().top);
          return out;
        });
        if (m.sideways > 0) problems.push(`${at}: the page spills ${m.sideways}px sideways`);
        const side = m.sec.r <= m.sl.l + 1 && Math.abs(m.sec.t - m.sl.t) < 60;
        if (two) {
          if (!side) problems.push(`${at}: expected the numbers left of the controls (numbers ${Math.round(m.sec.l)}–${Math.round(m.sec.r)}, controls ${Math.round(m.sl.l)}–${Math.round(m.sl.r)})`);
          if (m.pinned) problems.push(`${at}: the numbers pinned to the top while scrolling (two columns never pin)`);
          if (m.secTopAfter < 0 || m.secTopAfter > 40) problems.push(`${at}: after scrolling, the numbers column should stay in view near the top (top at ${m.secTopAfter}px)`);
          if (!m.basisInside) problems.push(`${at}: Income and Other Debts should sit inside the numbers card`);
          if (m.back.r > m.card.r + 1 || m.front.r > m.card.r + 1) problems.push(`${at}: a DTI number runs past the card's edge`);
          if (m.back.r > m.front.l + 1 && Math.abs(m.back.t - m.front.t) < 20) problems.push(`${at}: the back-end and front-end numbers overlap`);
          if (m.cta.length !== 3 || m.cta.some((c) => Math.abs(c.t - m.cta[0].t) > 2) || m.cta.some((c) => c.r > vw)) problems.push(`${at}: Call / Email / Apply should sit on one row inside the screen`);
        } else if (side) problems.push(`${at}: an iPad mini held upright should keep the phone layout (one column)`);
        // the client tour treats two columns as wide (its words float beside each stop)
        const tourWide = await p.evaluate(async () => {
          const b = document.getElementById('help-btn'); if (!b) return 'no ? button';
          window.scrollTo(0, 0); b.click(); await new Promise((res) => setTimeout(res, 500));
          const t = document.getElementById('b6-tour'); if (!t || t.hidden) return 'the tour did not open';
          const w = t.classList.contains('is-wide'); const skip = t.querySelector('.b6-tour-skip'); if (skip) skip.click();
          return w;
        });
        if (tourWide !== two) problems.push(`${at}: the client tour should be ${two ? 'wide' : 'phone'} style (got ${tourWide})`);
        await ctx.close();
      }
      // the lender screen on an upright iPad keeps one column (its two columns start at 1000px)
      {
        const ctx = await browser.newContext({ viewport: { width: 820, height: 1180 } });
        await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: html }) : route.abort(); });
        const p = await ctx.newPage();
        await p.goto('http://localhost/b6/'); await p.waitForTimeout(900);
        const inLeft = await p.evaluate(() => { document.querySelectorAll('#setup-page').forEach((e) => { e.style.display = ''; });
          const b = document.getElementById('btn-copy-link'), w = document.getElementById('lender-thermo-wrap'); return !!(b && w && w.contains(b)); });
        if (inLeft) problems.push('820x1180 lender: the link card moved into the numbers column (the lender layout should still wait for 1000px)');
        await ctx.close();
      }
      report(!problems.length, 'upright tablets: client two columns from 760px (iPad mini stays one column), lender unchanged', problems.join('\n          '));
    }

    // 21. Lender title on phones (Chris, Dec 14, 2026): brand, version and LENDER ONLY on one row, the title under them.
    //     With the page's own font the title is one line; with no web font (a slow or blocked font) it may wrap to
    //     two lines but never spills past the edge. Nothing ever runs past the screen.
    {
      const problems = [];
      for (const realFont of [true, false]) for (const [vw, vh] of [[320, 640], [360, 740], [375, 667], [393, 852], [520, 900]]) {
        const ctx = await browser.newContext({ viewport: { width: vw, height: vh } });
        await ctx.route('**/*', (route) => {
          const u = new URL(route.request().url());
          if (u.host === 'localhost' && u.pathname === '/b6/') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
          const font = realFont && u.host === 'localhost' && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
          return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
        });
        const p = await ctx.newPage();
        await p.goto('http://localhost/b6/'); await p.waitForTimeout(900);
        // without the web font, also stand in for a wider fallback font (each machine's own fallback differs:
        // GitHub's is wider than most), so "never spills" is tested the same way everywhere
        if (!realFont) await p.addStyleTag({ content: '.setup-header-inner .b6-ltitle { letter-spacing: 0.12em !important; }' });
        const m = await p.evaluate(async () => {
          await document.fonts.ready;
          const r = (e) => e.getBoundingClientRect();
          const t = document.querySelector('.setup-header-inner .b6-ltitle'), b = document.querySelector('.setup-header-inner .b6-lbrand');
          const v = document.querySelector('.setup-header-inner .app-version'), badge = document.querySelector('.setup-header-inner .setup-header-badge');
          const lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.12;
          const range = document.createRange(); range.selectNodeContents(t); const textR = range.getBoundingClientRect().right;
          return { lines: Math.round(r(t).height / lh), textR, spill: t.scrollWidth - t.clientWidth, brandMid: (r(b).top + r(b).bottom) / 2,
            badgeMid: (r(badge).top + r(badge).bottom) / 2, badgeR: r(badge).right, vMid: (r(v).top + r(v).bottom) / 2, belowBrand: r(t).top >= r(b).bottom - 1,
            w: innerWidth, sideways: document.documentElement.scrollWidth - innerWidth,
            font: document.fonts.check('800 22px "Bricolage Grotesque"') };
        });
        const at = vw + 'px' + (realFont ? '' : ' (no web font)');
        if (realFont && !m.font) problems.push(`${at}: the page's title font did not load in the test`);
        if (realFont ? m.lines !== 1 : m.lines > 3) problems.push(`${at}: the title takes ${m.lines} lines (should be ${realFont ? '1' : '3 at most'})`);
        if (!m.belowBrand) problems.push(`${at}: the title should sit under the brand row`);
        if (Math.abs(m.badgeMid - m.brandMid) > 6 || Math.abs(m.vMid - m.brandMid) > 6) problems.push(`${at}: LENDER ONLY and the version should share the brand's row`);
        if (m.spill > 0 || m.textR > m.w - 8 || m.badgeR > m.w - 8 || m.sideways > 0) problems.push(`${at}: the header runs past its edge (title text right ${Math.round(m.textR)}, badge right ${Math.round(m.badgeR)}, spill ${m.spill}, page sideways ${m.sideways})`);
        await ctx.close();
      }
      report(!problems.length, 'lender title on phones: one line under the brand row (wraps, never spills, without the web font)', problems.join('\n          '));
    }

    // 22. The phone's top bar color (theme-color) is the page's own color (--b6-ground), so it blends in (Dec 14, 2026)
    {
      const metas = html.match(/<meta name="theme-color" content="([^"]+)"/g) || [];
      const meta = (html.match(/<meta name="theme-color" content="([^"]+)"/) || [])[1] || '';
      const ground = (html.match(/--b6-ground:\s*(#[0-9A-Fa-f]{6})/) || [])[1] || '';
      report(metas.length === 1 && meta && ground && meta.toLowerCase() === ground.toLowerCase(), 'phone top bar color matches the page (' + ground + ')',
        'theme-color is ' + (meta || 'missing') + ' (' + metas.length + ' tag(s)), the page color --b6-ground is ' + (ground || 'missing'));
    }
  } finally { await browser.close(); }

  console.log(failed ? `\n${failed} B6 check(s) failed` : '\nB6 checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('B6 checks could not run:', e.message); process.exit(1); });
