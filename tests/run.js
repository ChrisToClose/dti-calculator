/* ============================================================
   DTI CALCULATOR — MATH SAFETY NET
   Run:            node tests/run.js            (tests preview/index.html)
                   node tests/run.js --page index.html   (tests the live copy)
   Re-lock values: node tests/run.js --update   (ONLY after a
                   deliberate, reviewed change to the numbers)

   Opens index.html in a hidden browser (no internet needed) and
   for every scenario in tests/scenarios.js checks that:
     A. the math engine matches the locked numbers (to the cent)
     B. the math engine matches the independent reference math
     C. the lender screen shows exactly the locked values
     D. the client link built from the lender screen opens a
        client screen showing exactly the locked values
     E. lender and client screens agree on payment and DTI
     F. the lender can only make a client link when a county (or an
        actual tax bill) is set; without one, the client screen waits
        for a location and Save Scenario is refused (B9)
     G. the version number shown on both screens comes from the single
        CONFIG.version setting, with no hand-typed copies left (P1.4)
     H. no-PDF fallback shows plain text (Q4)   I. outside scripts have SRI (Q8)
     PT. the PDF tools download only when needed (Dec 14, 2026): not on open, yes near the Save card,
         same files and integrity hashes; Save's PDF waits for them, plain text only if they never come
     J. client links (Q1): impossible values show the "link problem"
        screen (no payment), and real zeros stay zero
     K. Save Scenario (v8.57.3): sends the email (normal send, no human check),
        waits for the answer, shows "Check your email", then the PDF; a refusal,
        no connection or no answer shows a message and makes no PDF. Share
        still needs the human check. Worker side: tests/worker.test.mjs
     L. Realie fallback (C6): a public-record bill is guidance only; one tap
        uses it, one tap switches back; the 4 county lookups still auto-fill
     M. Q5: a county record that isn't an exact match asks "Is this the right
        property?" and fills nothing until the client says yes
     N. ADDR1: typing in the tax lookup shows Google address suggestions;
        picking one fills street, city, county and unit
     O. Help: "?" opens the full help guide (not the welcome popup), no outdated text
     P. UX: phone Back closes the guide/welcome, swipe closes the guide, skeleton while loading
     Q. Q2: Chris's PMI quote scales with the client's price and down payment
     PM. PMI-1 (Dec 19, 2026): the PMI estimate is the published rate card: four loan-to-value bands, and exactly
         5%, 10% or 15% down gets that band's (lower) rate, for every credit score tier
     R. Q3: Share link + PDF QR reopen exactly the client's screen
     S. Bug hunt: night-mode amounts, no stray payment-card tags, rental line hides
     T. The floating ? never covers the payment card; header ? on small phones
     NM. Night mode is gone (v9.3.0): at 11:30 PM nothing turns night on; no button, switch or night styles
     HG. The old help guide is gone (v9.3.1): no drawer, no code, no pictures; the ? still starts the tour
     FO. The old look's fonts are gone (v9.3.2): no font rules for Bebas Neue, Montserrat, Raleway; no text set in them
     CL. One color list (v9.4.0): every color name is set once, in FONTS + BRAND SETTINGS
     SH. Shared pieces have one rule each (v9.5.0): ?, i buttons, tip boxes, Edit buttons, sliders; no !important
     HD. The client header has one rule per piece (v9.5.1): no typed-in styles, !important only where a stronger rule needs beating
     DT. The client DTI section's typed-in styles and !important only go down (v9.5.2 to v9.5.7): 263 -> 215 -> 188 -> 161 -> 25 -> 2, 66 -> 46 -> 36 -> 26 -> 7
     DC. The DTI card has one rule per piece, a part at a time (v9.5.4: the frame and the two DTI numbers): nothing typed in,
         the old navy pinned bar's rules for them are gone, !important only on the pinned frame (commented).
         v9.5.5 adds the bar, its two hidden ticks, the message and the payment box: nothing typed in, one rule each
         (rules shared with the lender screen aside), one !important (the pinned payment label, commented).
         v9.5.6 adds the payment tiles: no typed-in style except the two notes the code shows by clearing it, no !important
         v9.5.7 adds the "based on" strip, the spacer and the hidden helpers: nothing typed in, one rule each, !important
         only on the pills (they beat the pill look the page's code types in, commented)
     CO. "No MI" is green and the rental shortfall red, in the big card and the pinned bar (v9.5.8)
     TO. Leave property tax out (v9.7.0): a lender switch makes a link with no tax (nt=1); the borrower sees the payment
         before property tax, no DTI, and working sliders until a tax is typed in; Save waits; links without nt=1 untouched
     TF. A tax amount with no Florida county follows the price (v9.8.0): sliders not frozen, same percent of the price
         tagged EST, the shared link reopens the same screen; with a county or with no tax at all nothing changes
     B7. Every Florida ZIP finds its county (Census list); county-line ZIPs ask which county
     U. Fonts load only from this site (no Google / outside font servers); title fonts preloaded, no swap jump
     DB. Debts: one box per debt (+ Add debt, ×, Enter adds a box); they add up; the link carries only the total
     CB. Co-borrower: optional "Co-Borrower First Name" box; link carries nm2; text message + client welcome say "Sarah & Mike"
     MC. My Clients: save / load / update / start new / remove (asks first) / 5 spots; only the profile is sent, with the PIN
     SL. Sliders: drawn by the page (28px navy knob, 8px line filled in teal up to the knob), light and dark; the line follows the knob
     MO. Motion: help pages, tax lookup and the help backdrop fade in; can be turned around mid-way; Reduce Motion switches all animation off
     LS. Lender screen: The Borrower (steps 1-5) then The House (6-7), link (8); no link until the down payment and the price are set by hand
     QH. Back to My Quote: hidden for now (never shown, and nothing on the client screen or in the guide points to it)
     EN. Email names: Save Scenario sends client_names ("Sarah & Mike") and the PDF shows "For: Sarah & Mike"; nothing extra when there are no names
     LA. Lender address: optional "Property Address" in step 6 pulls the county tax record; Chris picks the estimate or the owner's bill
         (no link until he picks); the link carries "ad"; the client sees the home at the top and can Change or Remove it (price untouched)
     AF. Address fill: the tax-lookup address fills "Property Address" in the Save section (never over what the client typed)
     PH. Phones (ZOOM1): on a touch screen every box you can type in is 16px or more (an iPhone zooms the page in,
        and leaves it zoomed, for anything smaller), no box or "Clear" button sticks out of its row and the page
        never scrolls sideways at 320–430 wide (lender header badge included); desktop text sizes are unchanged.
        Measured with the same fonts on every test machine (the page's own title fonts + DejaVu Sans)
     W. Short client links (S5): lender PIN, short link = same screen, Share + PDF QR short, long links + unknown ids expired;
        D3 Option B: Share + Save send the link the page came from; shares of shares work; links not from Chris can't Save/Share;
        lender lock screen (plain visit without the PIN sees no setup; wrong/old PIN stays locked)
     FX 11. Face ID devices (Dec 13, 2026): folded list, a new device signs in with the phone and sets up, Remove needs Face ID
     PD. Paid-off debts (Chris, Dec 13, 2026): debt names + "client can mark this paid off" on the lender screen; the
        client's "pay off a debt?" question, list, DTI change, pulse at 40%+, Share/Save/email/PDF; odd links ignored
     FX. Face ID for the lender screen (Chris, Dec 13, 2026): the real page at calc.christoclose.com talks to the REAL
        tax-worker.js (run here with fake storage) and a virtual Face ID device in the test browser: PIN unlock keeps a
        sign-in, not the PIN; "Set up Face ID"; next visit shows "Unlock with Face ID" and it works; links and saved clients
        use the sign-in; the backup code box is one tap away; an ended sign-in locks again; an old remembered PIN is swapped
        for a sign-in; with Face ID off in the Worker, the old PIN way still works
   Exit code 0 = all good, 1 = something changed.
   ============================================================ */

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { reference } = require('./reference');
const scenarios = require('./scenarios');

const ROOT = path.resolve(__dirname, '..');
// Which copy to test: --page <file>. Default = the preview copy (where changes
// are made first); the publish step tests it again before copying it live.
const pageArg = process.argv.indexOf('--page');
const PAGE_FILE = pageArg !== -1 ? process.argv[pageArg + 1]
  : fs.existsSync(path.join(ROOT, 'preview', 'index.html')) ? 'preview/index.html' : 'index.html';
const PAGE = 'file://' + path.resolve(ROOT, PAGE_FILE);
const EXPECTED_FILE = path.join(__dirname, 'expected.json');
const UPDATE = process.argv.includes('--update');
const FIXED_DATE = 'Oct 28, 2026';   // keeps date text on screens stable
const CENT = 0.005;

/* Known differences between lender and client screens (bugs already on
   the master list). They are reported but don't fail the run. If one
   disappears, the run says so — then remove it from this list. */
const KNOWN_SCREEN_DIFFS = {
  // (empty) B5 fixed in v8.30.7 by Q1 — VA/USDA 0% down now stays 0%.
};

const ENGINE_FIELDS = ['loanAmt', 'ufmip', 'pi', 'monthlyTax', 'monthlyIns', 'monthlyMI',
  'housingPayment', 'rentalShortfall', 'frontDTI', 'backDTI', 'overallStatus', 'isJumbo'];

const LENDER_IDS = /^(br-|lbr-|lender-|front-dti|back-dti|dti-status|tax-val|tax-badge|ins-val|ins-badge|pmi-|mip-val|usda-val|price-val|down-|jumbo-)/;
const CLIENT_IDS = /^(client-|cbr-|mini-)/;

function round(v) {
  return typeof v === 'number' ? Math.round(v * 100) / 100 : v;
}

function pickEngine(r) {
  if (r && r.error) return { error: r.error };
  const o = {};
  for (const k of ENGINE_FIELDS) o[k] = round(r[k]);
  return o;
}

function sameNumber(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= CENT;
  return a === b;
}

/* Reads every visible on-screen value whose id matches the pattern. */
async function readScreen(page, pattern) {
  return page.evaluate((src) => {
    const re = new RegExp(src);
    const out = {};
    document.querySelectorAll('[id]').forEach((el) => {
      if (!re.test(el.id) || el.children.length) return;
      if (el.checkVisibility && !el.checkVisibility()) return;
      const t = el.textContent.replace(/\s+/g, ' ').trim();
      if (t && t.length <= 160) out[el.id] = t;
    });
    return out;
  }, pattern.source);
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US' });
  // Block everything outside the local file: no fonts, CDNs, or Worker calls.
  const outsideCalls = [];
  await context.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith('file:')) return r.continue();
    outsideCalls.push(u);
    return r.abort();
  });

  const pageErrors = [];
  const lender = await context.newPage();
  lender.on('pageerror', (e) => pageErrors.push('lender: ' + e.message));
  await lender.goto(PAGE);
  await lender.waitForFunction(() => typeof calcAll === 'function' && typeof S === 'object');
  await lender.evaluate(() => { window.__S0 = JSON.parse(JSON.stringify(S)); });

  const client = await context.newPage();
  client.on('pageerror', (e) => pageErrors.push('client: ' + e.message));

  /* G. version: one setting, shown everywhere it appears */
  async function checkVersion(page, where) {
    const v = await page.evaluate(() => {
      const shown = [...document.querySelectorAll('.app-version')].map((e) => e.textContent.trim());
      const all = (document.documentElement.outerHTML.match(/v\d+\.\d+\.\d+/g) || []);
      return { cfg: CONFIG.version, shown, all };
    });
    const want = 'v' + v.cfg;
    if (!/^\d+\.\d+\.\d+$/.test(v.cfg || '')) failures.push(`${where}: CONFIG.version is missing or malformed (${v.cfg})`);
    if (!v.shown.length) failures.push(`${where}: no version label on the page`);
    v.shown.filter((t) => t !== want).forEach((t) => failures.push(`${where}: version label shows "${t}" but CONFIG.version is ${want}`));
    v.all.filter((t) => t !== want).forEach((t) => failures.push(`${where}: hand-typed version "${t}" found in the page — set it only in CONFIG.version`));
    return want;
  }
  const failures = [];
  const lenderVersion = await checkVersion(lender, 'lender page');
  let clientVersionChecked = false;

  const expected = fs.existsSync(EXPECTED_FILE) ? JSON.parse(fs.readFileSync(EXPECTED_FILE, 'utf8')) : {};
  const actual = {};
  const notes = [];

  for (const sc of scenarios) {
    // Lender screen: reset to starting values, apply scenario, redraw.
    const run = await lender.evaluate(({ input, date }) => {
      Object.assign(S, JSON.parse(JSON.stringify(window.__S0)), { clientName: 'Test', priceTouched: true, downTouched: true }, input);
      refreshAll();
      const engine = calcAll({
        income: S.income, otherDebts: S.otherDebts, rate: S.rate, loanType: S.loanType,
        purchasePrice: S.purchasePrice, downPct: S.downPct, termYears: S.termYears,
        hoa: S.hoa, floodActive: S.floodActive, floodIns: S.floodIns,
        cddActive: S.cddActive, cddAnnual: S.cddAnnual,
        countyMillRate: S.countyMillRate, pmiOverride: S.pmiOverride, ficoVal: S.ficoVal,
        rentalActive: S.rentalActive, grossRent: S.grossRent, departingPitia: S.departingPitia,
        taxOverride: S.taxOverride, insOverride: S.insOverride, propType: S.propType, homestead: S.homestead,
      });
      const url = new URL(buildClientUrl());
      url.searchParams.set('ts', date);
      const state = JSON.parse(JSON.stringify(S));
      return { engine, url: url.toString(), state };
    }, { input: sc.in, date: FIXED_DATE });

    const engine = pickEngine(run.engine);
    const ref = pickEngine(reference(run.state));
    const rec = { engine };

    // B. engine vs independent reference
    for (const k of Object.keys(ref)) {
      if (!sameNumber(engine[k], ref[k])) {
        failures.push(`${sc.id}: math engine ${k} = ${engine[k]}, reference math says ${ref[k]}`);
      }
    }

    if (!sc.engineOnly) {
      rec.lenderScreen = await readScreen(lender, LENDER_IDS);
      rec.linkAllowed = await lender.evaluate(() => validateSetup());
      rec.clientLink = new URL(run.url).search;
      await client.goto(run.url);
      await client.waitForFunction(() => document.getElementById('client-back-dti'));
      rec.clientScreen = await readScreen(client, CLIENT_IDS);
      if (!clientVersionChecked) { await checkVersion(client, 'client page'); clientVersionChecked = true; }

      // F. location rule
      const hasLocation = run.state.countyMillRate != null || run.state.taxOverride != null;
      if (rec.linkAllowed !== hasLocation) {
        failures.push(`${sc.id}: lender ${rec.linkAllowed ? 'ALLOWED' : 'REFUSED'} a client link ${hasLocation ? 'with' : 'without'} a county`);
      }
      if (sc.clientWaitsForLocation) {
        const c = rec.clientScreen;
        if (c['client-back-dti'] !== '—' || c['client-housing-total'] !== '—' || c['client-status-badge'] !== 'Enter your location to get started') {
          failures.push(`${sc.id}: client screen should wait for a location but shows ${c['client-housing-total']} / ${c['client-back-dti']} / "${c['client-status-badge']}"`);
        }
        const save = await client.evaluate(() => {
          document.getElementById('save-email').value = 'test@example.com';
          document.getElementById('save-label').value = 'Test';
          document.getElementById('save-address').value = '1 Main St';
          document.getElementById('btn-save-scenario').click();
          return document.getElementById('save-error').textContent;
        });
        await client.waitForTimeout(200);
        if (!/Pick the property location/.test(save) || outsideCalls.some((u) => /send-scenario/.test(u))) {
          failures.push(`${sc.id}: Save Scenario was not refused without a location (message: "${save}")`);
        }
      }

      // E. lender vs client agreement (skipped when the client is waiting for a location)
      const pairs = [['lbr-housing', 'client-housing-total'], ['lender-front-dti', 'client-front-dti'], ['lender-back-dti', 'client-back-dti']];
      const mismatched = sc.clientWaitsForLocation ? [] : pairs.filter(([l, c]) => rec.lenderScreen[l] !== rec.clientScreen[c]);
      const known = KNOWN_SCREEN_DIFFS[sc.id];
      if (mismatched.length && !known) {
        for (const [l, c] of mismatched) {
          failures.push(`${sc.id}: lender shows ${l} = ${rec.lenderScreen[l]} but client shows ${c} = ${rec.clientScreen[c]}`);
        }
      } else if (mismatched.length && known) {
        notes.push(`${sc.id}: lender and client screens differ — known issue ${known}`);
      } else if (!mismatched.length && known) {
        notes.push(`${sc.id}: lender and client now AGREE — ${known.split(' ')[0]} looks fixed; remove it from KNOWN_SCREEN_DIFFS`);
      }
    }

    actual[sc.id] = rec;

    // A, C, D. compare with locked values
    const exp = expected[sc.id];
    if (!UPDATE) {
      if (!exp) { failures.push(`${sc.id}: no locked values yet (run with --update once)`); continue; }
      for (const k of Object.keys({ ...exp.engine, ...engine })) {
        if (!sameNumber(engine[k], exp.engine[k])) failures.push(`${sc.id}: math engine ${k} was ${exp.engine[k]}, now ${engine[k]}`);
      }
      for (const part of ['lenderScreen', 'clientScreen']) {
        if (!exp[part] && !rec[part]) continue;
        const a = rec[part] || {}, e = exp[part] || {};
        for (const id of new Set([...Object.keys(a), ...Object.keys(e)])) {
          if (a[id] !== e[id]) {
            const where = part === 'lenderScreen' ? 'lender screen' : 'client screen';
            failures.push(`${sc.id}: ${where} "${id}" was ${JSON.stringify(e[id])}, now ${JSON.stringify(a[id])}`);
          }
        }
      }
      if (exp.clientLink !== rec.clientLink) {
        failures.push(`${sc.id}: client link changed\n    was ${exp.clientLink}\n    now ${rec.clientLink}`);
      }
    }
  }

  /* I. Q8: every outside script must carry an integrity hash */
  // Exception: Cloudflare Turnstile (Q7) changes on Cloudflare's side and can't carry a hash.
  const noSri = await lender.evaluate(() => [...document.querySelectorAll('script[src]')]
    .filter((s) => /^https?:/.test(s.src) && !/^https:\/\/challenges\.cloudflare\.com\/turnstile\//.test(s.src) && !/^sha(256|384|512)-/.test(s.getAttribute('integrity') || ''))
    .map((s) => s.src));
  noSri.forEach((u) => failures.push(`outside script without an integrity hash: ${u}`));

  /* H. Q4: if the PDF library is missing, the fallback shows text, never HTML from the link */
  await client.goto(PAGE + '?client=1&pp=400000&inc=11000&dbt=800&rt=7&cn=Pinellas%3Cb%20id%3Dinj%3EX%3C%2Fb%3E&mr=17.43&ts=x&nm=Test');
  const fb = await client.evaluate(async () => {
    window.jspdf = undefined; let d = null;
    window.open = () => { d = document.implementation.createHTMLDocument('x'); return { document: d, print: () => {} }; };
    window.fetch = async () => ({ ok: true, json: async () => ({ ok: true }) });
    document.getElementById('save-email').value = 'a@example.com';
    document.getElementById('save-label').value = 'x';
    document.getElementById('save-address').value = '1 Main St';
    document.getElementById('btn-save-scenario').click();
    await new Promise((r) => setTimeout(r, 1600));   // since v8.57.3 the PDF starts about 1 s after the email service's answer
    return { opened: !!d, injected: !!(d && d.getElementById('inj')), hasText: !!(d && /Pinellas<b/.test(d.body.textContent)) };
  });
  if (!fb.opened || fb.injected || !fb.hasText) failures.push(`PDF fallback: ${JSON.stringify(fb)} (expected plain text, no HTML element)`);

  /* J. Q1: link reader — bad links refused, real zeros kept */
  const BASE = PAGE + '?client=1&pp=400000&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Test';
  const badLinks = {
    'negative tax': BASE + '&tax=-10000',
    'unknown loan type': BASE + '&lt=BAD',
    'price is text': BASE.replace('pp=400000', 'pp=abc'),
    'income missing': BASE.replace('inc=11000&', ''),
    'rate missing': BASE.replace('rt=7&', ''),
    'down payment 100%': BASE + '&dp=100',
    'unknown FICO tier': BASE + '&fco=999',
    'negative HOA': BASE + '&hoa=-50',
  };
  for (const [name, url] of Object.entries(badLinks)) {
    await client.goto(url);
    const r = await client.evaluate(() => ({
      problem: !!document.getElementById('link-problem'),
      calcShown: document.getElementById('client-page').style.display !== 'none',
      helpShown: getComputedStyle(document.getElementById('help-btn')).display !== 'none',
    }));
    if (!r.problem || r.calcShown || r.helpShown) failures.push(`Q1 bad link (${name}): expected the "link problem" screen, got ${JSON.stringify(r)}`);
  }
  const zeroChecks = [
    ['VA 0% down', BASE + '&lt=VA&dp=0', 'client-down-pct', '0%'],
    ['USDA 0% down', BASE + '&lt=USDA&dp=0', 'client-down-pct', '0%'],
    ['0% rate shown', BASE.replace('rt=7', 'rt=0') + '&rr=1', 'client-rate-display', '0.000%'],
    ['$0 flood', BASE + '&fld=1&fi=0', 'client-flood-val', '$0/mo'],
  ];
  for (const [name, url, id, want] of zeroChecks) {
    await client.goto(url);
    const got = await client.evaluate((i) => ({
      text: (document.getElementById(i) || {}).textContent,
      problem: !!document.getElementById('link-problem'),
      sliderMin: document.getElementById('client-down').min,
      minLabel: (document.getElementById('client-down-min-label') || {}).textContent,
    }), id);
    if (got.problem || got.text !== want) failures.push(`Q1 zero kept (${name}): ${id} = ${JSON.stringify(got.text)}, expected "${want}"${got.problem ? ' (link problem screen shown)' : ''}`);
    if (/0% down/.test(name) && (got.sliderMin !== '0' || got.minLabel !== '0%')) failures.push(`Q1 ${name}: down-payment slider starts at ${got.sliderMin}% (label "${got.minLabel}"), expected 0%`);
  }
  // A normal link must NOT show the problem screen
  await client.goto(BASE);
  if (await client.evaluate(() => !!document.getElementById('link-problem'))) failures.push('Q1: a normal link showed the "link problem" screen');

  /* K. SEND, THEN THE PDF (v8.57.3, Chris Dec 11, 2026; punch #1; replaces SAVE-FIRST v8.57.2 and the Nov 9 Q7 rule).
        Save sends the email the normal way (NOT kept alive: on iPhone Chrome a kept-alive send with the PDF at the same
        moment never got its answer), with no human check, as plain text. The PDF starts only AFTER the email service
        said OK and "Check your email" shows (Chris's iPhone tests: a PDF 2-6 s after the answer opens in Safari and
        Chrome). Email refused -> the service's own message, no PDF. Phone offline -> a plain-words message (not the
        browser's "Load failed"), no PDF. No answer in time -> "Taking longer than usual", no PDF, and a late answer
        changes nothing. Share still needs the human check. */
  const NO_CONNECTION = 'We couldn’t reach the email service. Please check your internet connection and try again.';
  const LIMIT_MSG = 'Save Scenario has reached its daily limit. Please try again tomorrow, or contact Chris directly.';
  const saveCase = async (mode) => {
    await client.goto(BASE);
    return client.evaluate(async ({ mode, LIMIT_MSG }) => {
      const sent = [], order = [];
      let release = null, tAnswer = null, tPdf = null;
      const answer = (res) => { order.push('answer'); tAnswer = Date.now(); return res; };
      window.fetch = (u, o) => {
        if (!/send-scenario/.test(String(u))) return Promise.resolve({ ok: true, status: 200, json: async () => ({}) });
        order.push('send');
        sent.push({ keepalive: !!(o && o.keepalive), type: String(((o && o.headers) || {})['Content-Type'] || ''), body: JSON.parse(o.body) });
        if (mode === 'offline') return new Promise((_, no) => setTimeout(() => { answer(); no(new TypeError('Load failed')); }, 200));
        if (mode === 'slow') return new Promise((ok) => { release = () => ok(answer({ ok: true, status: 200, json: async () => ({ ok: true }) })); });
        return new Promise((ok) => setTimeout(() => ok(answer(mode === 'refused'
          ? { ok: false, status: 429, json: async () => ({ error: LIMIT_MSG }) }
          : { ok: true, status: 200, json: async () => ({ ok: true }) })), 300));
      };
      // the PDF: with the PDF library absent the page opens its plain-text fallback, which marks when the PDF started
      window.jspdf = undefined; window.jsPDF = undefined;
      window.open = () => {
        order.push(document.getElementById('save-confirm').style.display === 'block' ? 'pdf' : 'pdf-before-confirm');
        tPdf = Date.now();
        return { document: document.implementation.createHTMLDocument('x'), print: () => {} };
      };
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      CONFIG.turnstileSiteKey = 'test-site-key';
      tsLoadFailed = true;                       // the human check failed to load: Save must still go out
      let asked = 0;
      window.turnstile = { reset() {}, execute() { asked++; } };
      if (mode === 'slow') CONFIG.saveWaitMs = 600;
      document.getElementById('save-email').value = 'a@example.com';
      document.getElementById('save-label').value = 'x';
      document.getElementById('save-address').value = '1 Main St';
      const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = '';
      const snap = () => ({
        err: document.getElementById('save-error').style.display === 'block' ? document.getElementById('save-error').textContent : '',
        confirmed: document.getElementById('save-confirm').style.display === 'block',
        btnReady: !b.disabled && b.style.display !== 'none' && /Save Scenario/.test(b.textContent),
        order: order.slice(),
      });
      b.click();
      await wait(mode === 'slow' ? 1000 : 2200);
      const out = Object.assign({ mode, saves: sent.length, asked, keepalive: sent[0] && sent[0].keepalive, type: sent[0] && sent[0].type,
        token: sent[0] ? ('turnstileToken' in sent[0].body) : null, pdfAfterAnswerMs: tPdf && tAnswer ? tPdf - tAnswer : null }, snap());
      if (mode === 'slow') { if (release) release(); await wait(2000); out.late = snap(); }
      return out;
    }, { mode, LIMIT_MSG });
  };
  const K = (m) => failures.push('SAVE: ' + m);
  {
    const r = await saveCase('ok');
    if (r.saves !== 1) K(`Save Scenario must send once, even when the human check can't load (sent ${r.saves})`);
    else {
      if (JSON.stringify(r.order) !== JSON.stringify(['send', 'answer', 'pdf'])) K(`the PDF must start only after the email service answered and "Check your email" shows; what happened: ${JSON.stringify(r.order)}`);
      else if (r.pdfAfterAnswerMs < 500 || r.pdfAfterAnswerMs > 3000) K(`the PDF should start about 1 second after the answer, started after ${r.pdfAfterAnswerMs} ms`);
      if (r.asked) K(`Save asked for the human check (${r.asked} time(s))`);
      if (r.token) K('Save still sends a human-check token');
      if (r.keepalive) K('the Save request must NOT be kept alive (keepalive): on iPhone Chrome its answer never arrives when the PDF starts');
      if (!/^text\/plain/.test(r.type || '')) K(`the Save request should go as plain text, went as "${r.type}"`);
      if (r.err || !r.confirmed) K(`after the service said OK, "Check your email" should show and no error (${JSON.stringify({ err: r.err, confirmed: r.confirmed })})`);
    }
  }
  {
    const r = await saveCase('refused');
    if (r.order.some((x) => /pdf/.test(x))) K(`the email service refused the email (daily limit): no PDF should be made; what happened: ${JSON.stringify(r.order)}`);
    if (r.err !== LIMIT_MSG) K(`the email service's own message must show when it refuses: showed ${JSON.stringify(r.err)}`);
    if (r.confirmed || !r.btnReady) K(`after a refusal: no "Check your email", and the Save button ready again (${JSON.stringify({ confirmed: r.confirmed, btnReady: r.btnReady })})`);
  }
  {
    const r = await saveCase('offline');
    if (r.order.some((x) => /pdf/.test(x))) K(`the phone couldn't reach the email service: no PDF should be made; what happened: ${JSON.stringify(r.order)}`);
    if (r.err !== NO_CONNECTION) K(`offline, the client should read "${NO_CONNECTION}", read ${JSON.stringify(r.err)} (iPhones' own wording is "Load failed")`);
    if (r.confirmed || !r.btnReady) K(`offline: no "Check your email", and the Save button ready again (${JSON.stringify({ confirmed: r.confirmed, btnReady: r.btnReady })})`);
  }
  {
    const r = await saveCase('slow');
    if (!/^Taking longer than usual\. Check your email in a minute; if nothing arrives, tap Save again\.$/.test(r.err)) K(`no answer in time: the client should be told it's taking longer than usual, read ${JSON.stringify(r.err)}`);
    if (r.order.some((x) => /pdf/.test(x)) || r.confirmed || !r.btnReady) K(`no answer in time: no PDF, no "Check your email", Save button ready again (${JSON.stringify(r)})`);
    if (!r.late || r.late.order.some((x) => /pdf/.test(x)) || r.late.confirmed || r.late.err !== r.err) K(`an answer that comes after the wait must change nothing (no PDF): ${JSON.stringify(r.late)}`);
  }
  // Share still needs the human check
  await client.goto(BASE);
  const kShare = await client.evaluate(async () => {
    const sent = [];
    window.fetch = async (u, o) => { sent.push(String(u)); return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
    CONFIG.turnstileSiteKey = 'test-site-key';
    tsLoadFailed = true;
    window.turnstile = { reset() {}, execute() {} };
    let alerted = ''; window.alert = (m) => { alerted = String(m); };
    window.FORCE_SHORT_LINKS = true;   // on the test server Share would skip the link service (and its check) otherwise
    document.getElementById('btn-share-scenario').click(); await new Promise((r) => setTimeout(r, 300));
    window.FORCE_SHORT_LINKS = false;
    return { shareSent: sent.length, shareMsg: alerted };
  });
  if (kShare.shareSent !== 0 || !/security check/.test(kShare.shareMsg)) failures.push(`Share must still need the human check: when it can't load, nothing is sent and it says so (sent ${kShare.shareSent}, message "${kShare.shareMsg}")`);

  /* L. Realie fallback (C6): owner's bill is guidance only; "use it" needs a confirm; county lookups unchanged */
  await client.goto(BASE);
  const L = await client.evaluate(async () => {
    const out = {};
    const sel = document.getElementById('realie-county');
    out.countyOptions = [...sel.options].filter((o) => o.value).length;
    const reply = (obj) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });
    const taxShown = () => document.getElementById('client-tax-override').value;
    document.getElementById('realie-address').value = '1 Test St';
    // public-record (Realie) answer
    window.fetch = reply({ source: 'realie', guidance_only: true, annual_tax: 3911.5, tax_year: 2024, county: 'Broward', address_confirmed: '1 TEST ST', is_homesteaded: true });
    sel.value = 'Broward';
    await lookupRealieAddress();
    out.afterGuidance = taxShown();
    out.guidanceVisible = document.getElementById('realie-guidance').style.display === 'block';
    document.getElementById('realie-use-btn').click();
    out.afterUse = taxShown();
    out.btnAfterUse = document.getElementById('realie-use-btn').textContent;
    document.getElementById('realie-use-btn').click();
    out.afterSwitchBack = taxShown();
    out.btnAfterBack = document.getElementById('realie-use-btn').textContent;
    // county lookup answer (Pinellas) still auto-fills
    document.getElementById('client-tax-override').value = '';
    window.fetch = reply({ annual_tax: 4468, tax_year: 2025, county: 'Pinellas', address_confirmed: '4900 BRITTANY DR S UNIT 1808' });
    sel.value = 'Pinellas';
    await lookupRealieAddress();
    out.countyFill = taxShown();
    out.guidanceHiddenForCounty = document.getElementById('realie-guidance').style.display === 'none';
    return out;
  });
  if (L.countyOptions !== 67) failures.push(`C6: tax-lookup county list should have all 67 Florida counties, has ${L.countyOptions}`);
  if (L.afterGuidance !== '' || !L.guidanceVisible) failures.push(`C6: public-record bill must be guidance only (tax box "${L.afterGuidance}", guidance shown ${L.guidanceVisible})`);
  if (L.afterUse !== '325.96' || L.btnAfterUse !== 'Switch back to my estimate') failures.push(`C6: one tap on "Use this number instead" should set 325.96/mo and offer "Switch back" (got "${L.afterUse}", button "${L.btnAfterUse}")`);
  if (L.afterSwitchBack !== '' || L.btnAfterBack !== 'Use this number instead') failures.push(`C6: "Switch back to my estimate" should clear the owner's bill (got "${L.afterSwitchBack}", button "${L.btnAfterBack}")`);
  if (L.countyFill !== '372.33' || !L.guidanceHiddenForCounty) failures.push(`C6: county lookups must still auto-fill (got "${L.countyFill}") and hide the guidance note`);

  /* TAX-STALE (Dec 21, 2026): one home's tax must never stay in the payment when a different home is shown.
     Found live: county bill for home A filled the payment, then a public-record (guidance) result for home B
     left A's bill in it, tagged ACTUAL, next to "your payment still uses the estimate for you". */
  for (const link of ['', '&tax=372.33&ad=' + encodeURIComponent('456 Oak Ave, St. Petersburg, FL')]) {
    await client.goto(BASE + link);
    await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
    const TS = await client.evaluate(async (fromLink) => {
      const out = {};
      const $ = (id) => document.getElementById(id);
      const wait = () => new Promise((r) => setTimeout(r, 60));
      const reply = (obj, ok) => async () => ({ ok: ok !== false, status: ok === false ? 500 : 200, text: async () => JSON.stringify(obj) });
      const state = () => [$('client-tax-val').textContent, $('client-tax-badge').textContent, $('client-tax-override').value, $('client-house-text').textContent].join('|');
      const look = async (street, county, obj, ok) => { $('realie-address').value = street; $('realie-county').value = county; window.fetch = reply(obj, ok); await lookupRealieAddress(); await wait(); };
      const A = { annual_tax: 20927.64, tax_year: 2026, county: 'Pinellas', address_confirmed: '1 FIRST ST' };
      const B = { source: 'realie', guidance_only: true, annual_tax: 3525, tax_year: 2024, county: 'Osceola', address_confirmed: '2 SECOND ST' };
      const C = { source: 'realie', guidance_only: true, annual_tax: 6000, tax_year: 2024, county: 'Orange', address_confirmed: '3 THIRD ST' };
      // the estimate to expect, read with nothing filled in
      if (fromLink) { await look('2 Second St', 'Osceola', B); out.linkThenB = state(); }
      $('client-tax-override-clear').click(); await wait(); out.est = $('client-tax-val').textContent;
      await look('1 First St', 'Pinellas', A); out.a = state();
      await look('9 Nowhere St', 'Orange', { error: 'We couldn\u2019t find that address' }, false); out.missKeepsA = state();
      await look('2 Second St', 'Osceola', B); out.b = state(); out.bStatus = $('realie-status').textContent;
      $('realie-use-btn').click(); await wait(); out.useB = state();
      await look('3 Third St', 'Orange', C); out.c = state(); out.cBtn = $('realie-use-btn').textContent;
      await look('1 First St', 'Pinellas', A); out.aAgain = state();
      return out;
    }, !!link);
    const est = TS.est, where = link ? 'link with a home and tax' : 'plain link';
    const want = {
      a: '$1,744/mo|ACTUAL|1743.97|1 First St, Pinellas County, FL',
      missKeepsA: '$1,744/mo|ACTUAL|1743.97|1 First St, Pinellas County, FL',
      b: est + '|EST||2 Second St, Osceola County, FL',
      bStatus: 'Shown for guidance \u2014 your payment still uses the estimate for you.',
      useB: '$294/mo|ACTUAL|293.75|2 Second St, Osceola County, FL',
      c: est + '|EST||3 Third St, Orange County, FL', cBtn: 'Use this number instead',
      aAgain: '$1,744/mo|ACTUAL|1743.97|1 First St, Pinellas County, FL',
    };
    if (link) want.linkThenB = est + '|EST||2 Second St, Osceola County, FL';
    for (const k of Object.keys(want)) if (TS[k] !== want[k]) failures.push(`TAX-STALE (${where}) ${k}: expected "${want[k]}", got "${TS[k]}"`);
    if (!/^\$[\d,]+\/mo$/.test(est) || est === '$1,744/mo') failures.push(`TAX-STALE (${where}): could not read the estimate ("${est}")`);
  }

  /* M. Q5: a county record that isn't an exact match is never used without the client's OK */
  await client.goto(BASE);
  const M = await client.evaluate(async () => {
    const out = {};
    const reply = (obj) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });
    const tax = () => document.getElementById('client-tax-override').value;
    document.getElementById('realie-address').value = '100 Main St';
    document.getElementById('realie-county').value = 'Pinellas';
    const near = { annual_tax: 4800, tax_year: 2025, county: 'Pinellas', address_confirmed: '100 MAIN AVE, ST PETERSBURG, FL', needs_confirmation: true, confirm_reason: 'street differs' };
    window.fetch = reply(near);
    await lookupRealieAddress();
    out.askShown = document.getElementById('tax-confirm-box').style.display === 'block';
    out.foundText = document.getElementById('tax-confirm-found').textContent;
    out.beforeYes = tax();
    document.getElementById('tax-confirm-no').click();
    out.afterNo = tax();
    out.askHiddenAfterNo = document.getElementById('tax-confirm-box').style.display === 'none';
    await lookupRealieAddress();
    document.getElementById('tax-confirm-yes').click();
    out.afterYes = tax();
    document.getElementById('client-tax-override').value = '';
    window.fetch = reply({ ...near, address_confirmed: '100 MAIN ST, ST PETERSBURG, FL', needs_confirmation: false });
    await lookupRealieAddress();
    out.exactFill = tax();
    out.askHiddenForExact = document.getElementById('tax-confirm-box').style.display === 'none';
    return out;
  });
  if (!M.askShown || !/100 MAIN AVE/.test(M.foundText) || M.beforeYes !== '') failures.push(`Q5: a near match must ask "Is this the right property?" without filling the tax (${JSON.stringify(M)})`);
  if (M.afterNo !== '' || !M.askHiddenAfterNo) failures.push(`Q5: "No, I'll fix the address" must not fill anything (${JSON.stringify(M)})`);
  if (M.afterYes !== '400.00') failures.push(`Q5: "Yes, use this property" should fill 400.00/mo, got "${M.afterYes}"`);
  if (M.exactFill !== '400.00' || !M.askHiddenForExact) failures.push(`Q5: an exact match should fill straight away, got "${M.exactFill}"`);

  /* M2. Unit required (Chris, Dec 21, 2026): when the Worker says the address needs a Unit / Apt #, the Unit box
         turns red, says "required" and gets the cursor; typing a unit or looking up again puts it back to normal */
  await client.goto(BASE);
  const MU = await client.evaluate(async () => {
    const out = {};
    const panel = document.getElementById('tax-lookup-panel');
    if (panel && panel.style.display === 'none') toggleTaxLookup();   // the box can only take the cursor when the panel is open, as it is when a client looks up
    const unit = document.getElementById('realie-unit');
    document.getElementById('realie-address').value = '4900 Brittany Dr S';
    document.getElementById('realie-county').value = 'Pinellas';
    const fail = (obj) => async () => ({ ok: false, status: 500, text: async () => JSON.stringify(obj) });
    out.startPlaceholder = unit.placeholder;
    window.fetch = fail({ error: 'This address matches several properties at the county. Enter the Unit / Apt #.', needs_unit: true });
    await lookupRealieAddress();
    out.statusText = document.getElementById('realie-status').textContent;
    out.requiredPlaceholder = unit.placeholder;
    out.requiredBorder = unit.style.borderColor;
    out.focused = document.activeElement === unit;
    unit.value = '4'; unit.dispatchEvent(new Event('input', { bubbles: true }));
    out.afterTyping = { placeholder: unit.placeholder, border: unit.style.borderColor };
    // an ordinary "not found" must NOT turn the box red
    unit.value = '';
    window.fetch = fail({ error: 'Property not found in Pinellas County records. Check the street number and street name.' });
    await lookupRealieAddress();
    out.plainBorder = unit.style.borderColor; out.plainPlaceholder = unit.placeholder;
    // red box, then another lookup attempt → back to normal while it runs
    window.fetch = fail({ error: 'needs unit', needs_unit: true });
    await lookupRealieAddress();
    window.fetch = fail({ error: 'Property not found in Pinellas County records.' });
    await lookupRealieAddress();
    out.afterRetry = unit.style.borderColor;
    return out;
  });
  if (!/optional/.test(MU.startPlaceholder)) failures.push(`UNIT-REQ: the Unit box should start as optional, says "${MU.startPlaceholder}"`);
  if (!/Unit \/ Apt #/.test(MU.statusText) || !/required/.test(MU.requiredPlaceholder) || !MU.requiredBorder || !MU.focused) failures.push(`UNIT-REQ: needs_unit should show the message, mark the Unit box required (red) and put the cursor there (${JSON.stringify(MU)})`);
  if (MU.afterTyping.border || !/optional/.test(MU.afterTyping.placeholder)) failures.push(`UNIT-REQ: typing a unit should clear the red box (${JSON.stringify(MU.afterTyping)})`);
  if (MU.plainBorder || !/optional/.test(MU.plainPlaceholder)) failures.push(`UNIT-REQ: an ordinary "not found" must not mark the Unit box (${JSON.stringify(MU)})`);
  if (MU.afterRetry) failures.push(`UNIT-REQ: a new lookup should clear the red box (${JSON.stringify(MU)})`);

  /* DB. Debts, one box per debt (Chris, Nov 16, 2026): type 400, 24, 80, 119 in their own boxes → $623 total;
         change or remove one → the total follows; the link carries only the total. */
  {
    const D = await lender.evaluate(async () => {
      if (!document.getElementById('debt-add') || typeof setDebtList !== 'function') return { missing: true };
      const keep = S.debtList.slice();
      const out = {};
      const typeIn = (inp, v) => { inp.focus(); inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.blur(); };
      const boxes = () => Array.from(document.querySelectorAll('#debt-list .debt-input'));
      setDebtList([]);
      out.startBoxes = boxes().length; out.startRemoveHidden = getComputedStyle(document.querySelector('#debt-list .debt-remove')).visibility === 'hidden';
      typeIn(boxes()[0], '400');
      for (const v of ['24', '80', '119']) { document.getElementById('debt-add').click(); typeIn(boxes()[boxes().length - 1], v); }
      out.total = S.otherDebts; out.list = S.debtList.join(','); out.text = document.getElementById('debt-total').textContent;
      out.link = new URL(buildClientUrl()).searchParams.get('dbt');
      typeIn(boxes()[1], '30');                       // the $24 debt went up to $30
      out.changed = S.otherDebts;
      boxes()[2].closest('.debt-row').querySelector('.debt-remove').click();   // pay off the $80 one
      out.removed = S.otherDebts; out.removedList = S.debtList.join(',');
      boxes()[0].closest('.debt-row').querySelector('.debt-remove').click();   // remove the first one: next moves up
      out.firstRemoved = S.debtList.join(','); out.firstId = boxes()[0].id;
      boxes()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      out.enterAdds = boxes().length;
      setDebtList([100, 50.5]);
      out.loaded = S.otherDebts + '|' + boxes().map((b) => b.value).join(',');
      typeIn(boxes()[0], '-40'); out.negative = S.otherDebts;
      setDebtList(keep.length ? keep : [0]);
      return out;
    });
    if (D.missing) failures.push('Debts: the one-box-per-debt list (+ Add debt) is missing from the lender screen');
    else {
      if (D.startBoxes !== 1 || !D.startRemoveHidden) failures.push(`Debts: should start with one box and no × (${JSON.stringify(D)})`);
      if (D.total !== 623 || D.list !== '400,24,80,119') failures.push(`Debts: 400 + 24 + 80 + 119 should total 623 (${JSON.stringify(D)})`);
      if (D.text !== 'Total: $623/mo (4 debts)') failures.push(`Debts: total line should read "Total: $623/mo (4 debts)", got "${D.text}"`);
      if (D.link !== '623') failures.push(`Debts: the client link should carry the total dbt=623, got ${D.link}`);
      if (D.changed !== 629) failures.push(`Debts: changing one debt from 24 to 30 should give 629, got ${D.changed}`);
      if (D.removed !== 549 || D.removedList !== '400,30,119') failures.push(`Debts: removing the 80 should give 549 (${D.removedList} = ${D.removed})`);
      if (D.firstRemoved !== '30,119' || D.firstId !== 'other-debts') failures.push(`Debts: removing the first debt should leave 30,119 in boxes still starting with #other-debts (${D.firstRemoved}, ${D.firstId})`);
      if (D.enterAdds !== 3) failures.push(`Debts: pressing Enter in a debt box should add a new box (got ${D.enterAdds} boxes)`);
      if (D.loaded !== '150.5|100,50.5') failures.push(`Debts: loading [100, 50.5] should fill two boxes totalling 150.5, got ${D.loaded}`);
      if (D.negative !== 50.5) failures.push(`Debts: a negative number must count as 0, got total ${D.negative}`);
    }
  }

  /* CB. Co-borrower name (Chris, Nov 16, 2026): optional box on the lender screen; travels in the link as nm2;
         the text-message greeting and the client's welcome say "Sarah & Mike"; blank = exactly as before. */
  {
    const L = await lender.evaluate(() => {
      const box = document.getElementById('co-borrower-name');
      if (!box) return { missing: true };
      const type = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      const keep = [S.clientName, S.coBorrowerName];
      const out = {};
      type('client-name', 'sarah'); type('co-borrower-name', 'mike');
      out.both = new URL(buildClientUrl()).searchParams; out.bothNm = out.both.get('nm'); out.bothNm2 = out.both.get('nm2'); delete out.both;
      out.bothText = buildIntroMessage('LINK').split('!')[0];
      type('co-borrower-name', '');
      out.blankNm2 = new URL(buildClientUrl()).searchParams.has('nm2');
      out.soloText = buildIntroMessage('LINK').split('!')[0];
      type('client-name', ''); type('co-borrower-name', 'mike');
      out.coOnlyText = buildIntroMessage('LINK').split('!')[0];
      type('client-name', keep[0] || ''); type('co-borrower-name', keep[1] || '');
      out.label = box.closest('.field').querySelector('label').textContent.replace(/\s+/g, ' ').trim();
      return out;
    });
    if (L.missing) failures.push('Co-borrower: the "Co-Borrower First Name" box is missing from the lender screen');
    else {
      if (L.bothNm !== 'sarah' || L.bothNm2 !== 'mike') failures.push(`Co-borrower: the link should carry nm=sarah and nm2=mike (${JSON.stringify(L)})`);
      if (L.bothText !== 'Hey Sarah & Mike') failures.push(`Co-borrower: the text message should start "Hey Sarah & Mike!", got "${L.bothText}"`);
      if (L.blankNm2) failures.push('Co-borrower: a blank co-borrower box must not add nm2 to the link');
      if (L.soloText !== 'Hey Sarah') failures.push(`Co-borrower: with no co-borrower the text message should still start "Hey Sarah!", got "${L.soloText}"`);
      if (L.coOnlyText !== 'Hey Mike') failures.push(`Co-borrower: with only a co-borrower the text message should start "Hey Mike!", got "${L.coOnlyText}"`);
      if (L.label !== 'Co-Borrower First Name (optional)') failures.push(`Co-borrower: label should read "Co-Borrower First Name (optional)", got "${L.label}"`);
    }
    const welcome = async (qs) => { await client.goto(BASE.replace('&nm=Test', '') + qs); return client.evaluate(() => document.querySelector('#client-onboard .ob-headline').textContent.replace(/\s+/g, ' ').trim()); };
    const W = { both: await welcome('&nm=Test&nm2=mike'), solo: await welcome('&nm=Test'), coOnly: await welcome('&nm2=mike'), none: await welcome(''), evil: await welcome('&nm=Test&nm2=' + encodeURIComponent('<img src=x onerror=alert(1)>')) };
    const evilTag = await client.evaluate(() => !!document.querySelector('#client-onboard .ob-headline img'));
    if (!/for you, Test & Mike!$/.test(W.both)) failures.push(`Co-borrower: the client's welcome should say "…for you, Test & Mike!", got "${W.both}"`);
    if (!/for you, Test!$/.test(W.solo)) failures.push(`Co-borrower: with no co-borrower the welcome should be unchanged ("…for you, Test!"), got "${W.solo}"`);
    if (!/for you, Mike!$/.test(W.coOnly)) failures.push(`Co-borrower: with only a co-borrower the welcome should say "…for you, Mike!", got "${W.coOnly}"`);
    if (/for you,/.test(W.none)) failures.push(`Co-borrower: with no names the welcome should be the generic one, got "${W.none}"`);
    if (evilTag) failures.push('Co-borrower: a co-borrower name from a link was put on the page as code (must be shown as plain text)');
  }

  /* MC. My Clients (Chris, Nov 16, 2026): up to 5 saved client profiles behind the PIN (Worker /clients, faked here) */
  {
    const M = await lender.evaluate(async () => {
      if (!document.getElementById('my-clients-card') || typeof loadMyClients !== 'function') return { missing: true };
      const realFetch = window.fetch; const sent = [];
      let store = [], n = 0;
      window.fetch = async (url, opt) => {
        const b = JSON.parse(opt.body); sent.push(b);
        let out;
        if (!/\/clients$/.test(url)) out = { status: 404, body: {} };
        else if (b.action === 'list') out = { status: 200, body: { clients: store, slots: 5 } };
        else if (b.action === 'save') {
          const i = b.id ? store.findIndex((c) => c.id === b.id) : -1;
          if (i < 0 && store.length >= 5) out = { status: 409, body: { error: 'All 5 client spots are full. Remove one first.', full: true } };
          else { const rec = Object.assign({ id: i >= 0 ? b.id : 'ID' + String(++n).padStart(6, '0') }, b.client); if (i >= 0) store[i] = rec; else store.push(rec); out = { status: 200, body: { clients: store, slots: 5, id: rec.id } }; }
        } else if (b.action === 'delete') { store = store.filter((c) => c.id !== b.id); out = { status: 200, body: { clients: store, slots: 5 } }; }
        return { status: out.status, json: async () => JSON.parse(JSON.stringify(out.body)) };
      };
      const type = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      const names = () => Array.from(document.querySelectorAll('#mc-list .mc-name')).map((e) => e.textContent);
      const screen = () => [S.clientName, S.coBorrowerName, S.income, S.debtList.join('+'), S.otherDebts, S.loanType, S.termYears, S.rate, S.ficoVal, S.downPct + (S.downTouched ? ' set' : ' not set')].join('|');
      const out = {};
      await loadMyClients();
      out.empty = document.querySelector('#mc-list .mc-empty') ? 'empty' : 'not empty';
      out.count0 = document.getElementById('mc-count').textContent;
      type('client-name', 'Sarah'); type('co-borrower-name', 'Mike'); type('income', '9000'); setDebtList([400, 24, 80, 119]);
      document.querySelector('.loan-btn[data-loan="FHA"]').click(); document.querySelector('.term-btn[data-term="15"]').click();
      type('down-slider', '10');
      type('rate', '6.5'); const f = document.querySelector('input[name="fico"][value="700"]'); f.checked = true; f.dispatchEvent(new Event('change', { bubbles: true }));
      out.before = screen();
      document.getElementById('mc-save').click(); await new Promise((r) => setTimeout(r, 50));
      const saveBody = sent.filter((b) => b.action === 'save')[0];
      out.sentClient = saveBody && JSON.stringify(saveBody.client);
      out.sentHasPin = saveBody && 'pin' in saveBody;
      out.afterSave = names().join(','); out.saveLabel = document.getElementById('mc-save').textContent; out.msg = document.getElementById('mc-msg').textContent;
      document.getElementById('mc-new').click();
      out.cleared = screen();
      document.querySelector('#mc-list .mc-load').click();
      out.reloaded = screen();
      type('income', '9500'); document.getElementById('mc-save').click(); await new Promise((r) => setTimeout(r, 50));
      out.updatedCount = store.length; out.updatedIncome = store[0].inc;
      document.getElementById('mc-new').click();
      for (const nm of ['B', 'C', 'D', 'E']) { type('client-name', nm); document.getElementById('mc-save').click(); await new Promise((r) => setTimeout(r, 30)); document.getElementById('mc-new').click(); }
      out.fullLabel = document.getElementById('mc-save').textContent; out.fullDisabled = document.getElementById('mc-save').disabled;
      document.querySelector('#mc-list .mc-del').click();
      out.confirmText = (document.querySelector('#mc-list .mc-confirm') || {}).textContent;
      document.querySelector('#mc-list .mc-remove-no').click();
      out.keptCount = names().length;
      document.querySelector('#mc-list .mc-del').click(); document.querySelector('#mc-list .mc-remove-yes').click(); await new Promise((r) => setTimeout(r, 50));
      out.afterDelete = names().join(',');
      store.push({ id: 'IDevil01', nm: '<img src=x onerror=window.__mcHacked=1>', inc: 1, debts: [] }); await loadMyClients();
      out.evil = !!document.querySelector('#mc-list img') || !!window.__mcHacked;
      window.fetch = realFetch;
      document.getElementById('mc-new').click(); MC.list = []; mcRender(); mcMsg('');
      return out;
    });
    if (M.missing) failures.push('My Clients: the "My Clients" card is missing from the lender screen');
    else {
      const want = (k, v) => { if (M[k] !== v) failures.push(`My Clients: ${k} should be ${JSON.stringify(v)}, got ${JSON.stringify(M[k])}`); };
      want('empty', 'empty'); want('count0', '0 of 5 spots');
      want('before', 'Sarah|Mike|9000|400+24+80+119|623|FHA|15|6.5|700|10 set');
      want('sentClient', JSON.stringify({ nm: 'Sarah', nm2: 'Mike', inc: 9000, debts: [400, 24, 80, 119], dn: ['', '', '', ''], dk: [true, true, true, true], db: [0, 0, 0, 0], lt: 'FHA', dp: 10, tm: 15, rt: 6.5, fco: 700, ren: false, grn: 0, pit: 0 }));
      want('sentHasPin', true);
      want('afterSave', 'Sarah & Mike'); want('saveLabel', 'Update Sarah & Mike'); want('msg', 'Sarah & Mike saved.');
      want('cleared', '||0|0|0|CONV|30|6.5|760|10 not set');
      want('reloaded', 'Sarah|Mike|9000|400+24+80+119|623|FHA|15|6.5|700|10 set');
      want('updatedCount', 1); want('updatedIncome', 9500);
      want('fullLabel', 'All 5 spots full'); want('fullDisabled', true);
      want('confirmText', 'Remove Sarah & Mike?RemoveKeep'); want('keptCount', 5);
      want('afterDelete', 'B,C,D,E'); want('evil', false);
    }
  }

  /* SL. Sliders you can see (Chris, Nov 16-18, 2026): the page draws every slider itself — a 28px knob and an 8px line
         filled up to the knob — instead of leaving it to the phone (iPhones drew white on pale grey).
         B6 look (Dec 14, 2026): the knob is white with a 4px bright-blue ring (one light look, so no night-mode knob).
         The rules are read the way the browser stacks them: a later rule for the same part wins, property by property. */
  {
    const look = () => {
      const out = { rules: {}, sliders: [] };
      for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
        for (const r of rules) { const sel = r.selectorText || '';
          const merge = (k, prop, v) => { if (v) { out.rules[k] = out.rules[k] || {}; out.rules[k][prop] = v; } };
          if (sel === 'input[type="range"]::-webkit-slider-thumb') { merge('thumb', 'w', r.style.width); merge('thumb', 'h', r.style.height); merge('thumb', 'bg', r.style.background || r.style.backgroundColor); merge('thumb', 'ring', r.style.borderWidth || r.style.borderTopWidth || ((r.style.border || '').match(/\b(\d+px)\b/) || [])[1]); }   /* a border written with var() leaves the long forms empty */
          if (sel === 'input[type="range"]::-webkit-slider-runnable-track') { merge('track', 'h', r.style.height); merge('track', 'fill', /var\(--fill/.test(r.style.background || r.style.backgroundImage) ? 'filled' : ''); }
        } }
      const expect = (e) => { const min = parseFloat(e.min) || 0, max = parseFloat(e.max); return Math.min(1, Math.max(0, (parseFloat(e.value) - min) / (max - min))).toFixed(4); };
      document.querySelectorAll('input[type="range"]').forEach((e) => out.sliders.push({ id: e.id, appearance: getComputedStyle(e).appearance || getComputedStyle(e).webkitAppearance, fill: e.style.getPropertyValue('--fill'), want: expect(e) }));
      return out;
    };
    const check = (where, L) => {
      const t = L.rules.thumb || {}, k = L.rules.track || {};
      if (t.w !== '28px' || t.h !== '28px' || !t.bg || t.ring !== '4px') failures.push(`Sliders (${where}): the knob should be drawn by the page, 28px with a 4px ring (found: ${JSON.stringify(t)})`);
      if (k.h !== '8px' || k.fill !== 'filled') failures.push(`Sliders (${where}): the line should be 8px tall and filled up to the knob (found: ${JSON.stringify(k)})`);
      if (!L.sliders.length) failures.push(`Sliders (${where}): no sliders found`);
      L.sliders.forEach((sl) => {
        if (sl.appearance !== 'none') failures.push(`Sliders (${where}): ${sl.id} is still drawn by the browser (appearance ${sl.appearance})`);
        if (sl.fill !== sl.want) failures.push(`Sliders (${where}): ${sl.id} teal line is at ${sl.fill || 'nothing'}, the knob is at ${sl.want}`);
      });
    };
    check('lender', await lender.evaluate(look));
    await client.goto(BASE);
    await client.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
    check('client, on opening', await client.evaluate(look));
    const moved = await client.evaluate(() => {
      const e = document.getElementById('client-hoa'); e.value = 1000; e.dispatchEvent(new Event('input', { bubbles: true }));
      const dragged = e.style.getPropertyValue('--fill');
      const p = document.getElementById('client-price'); const before = p.style.getPropertyValue('--fill');
      p.value = 800000; p.dispatchEvent(new Event('input', { bubbles: true }));
      return { dragged, price: p.style.getPropertyValue('--fill'), before };
    });
    if (moved.dragged !== '0.5000') failures.push(`Sliders: dragging HOA to $1,000 of $2,000 should fill the line to the middle (0.5000), got ${moved.dragged}`);
    if (moved.price !== '0.5000' || moved.before === moved.price) failures.push(`Sliders: moving the price to $800K should move its teal line to 0.5000 (was ${moved.before}, now ${moved.price})`);
    check('client, after moving', await client.evaluate(look));
  }

  /* MO. Motion (Chris's list of 20, items 9 and 11 — Nov 18, 2026): help pages, the tax lookup and the grey screen
         behind the help guide fade in; tapping again mid-way just turns it around; "Reduce Motion" switches it all off. */
  {
    await client.goto(BASE);
    await client.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const M = await client.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      if (typeof fadeIn !== 'function') return { missing: true };
      const o = document.getElementById('client-onboard'); if (o) o.style.display = 'none';
      const panel = document.getElementById('tax-lookup-panel'), tog = document.getElementById('tax-lookup-toggle');
      tog.click();
      out.taxStart = getComputedStyle(panel).opacity < 1 && /opacity/.test(getComputedStyle(panel).transitionProperty);
      await wait(400); out.taxEnd = getComputedStyle(panel).opacity + '|' + getComputedStyle(panel).transform + '|' + panel.style.display;
      tog.click(); tog.click(); tog.click();            // close, open, close — fast
      out.taxFast = panel.style.display; await wait(350); out.taxFastLater = panel.style.display;
      /* B6 look (Dec 14, 2026): the "?" starts the tour instead of the old help drawer; the tour's motion and
         stops are checked in tools/check-b6.js (3 and 11). */
      return out;
    });
    if (M.missing) failures.push('Motion: the fade helper is missing (help pages / tax lookup should fade in)');
    else {
      const want = (k, v) => { if (M[k] !== v) failures.push(`Motion: ${k} should be ${JSON.stringify(v)}, got ${JSON.stringify(M[k])}`); };
      want('taxStart', true); want('taxEnd', '1|none|block'); want('taxFast', 'none'); want('taxFastLater', 'none');

    }
    const calm = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', timezoneId: 'America/New_York', locale: 'en-US' });
    const cp = await calm.newPage();
    await cp.goto(BASE);
    await cp.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
    const R = await cp.evaluate(() => {
      const secs = (v) => Math.max.apply(null, String(v).split(',').map((x) => parseFloat(x) * (/ms/.test(x) ? 0.001 : 1)));
      const probe = document.createElement('div'); probe.className = 'thermo-over'; document.body.appendChild(probe);
      const res = { button: secs(getComputedStyle(document.getElementById('help-btn')).transitionDuration), fill: secs(getComputedStyle(document.getElementById('client-thermo-fill')).transitionDuration),
               pulse: secs(getComputedStyle(probe).animationDuration), pulseCount: getComputedStyle(probe).animationIterationCount };
      probe.remove(); return res;
    });
    if (!(R.button <= 0.001) || !(R.fill <= 0.001) || !(R.pulse <= 0.001) || R.pulseCount !== '1') failures.push(`Motion: with the phone set to Reduce Motion nothing should animate (${JSON.stringify(R)})`);
    await calm.close();
  }

  /* LS. Lender screen in two parts (Chris, Nov 18, 2026): The Borrower (what My Clients saves), then The House.
         A link cannot be made until HE sets the down payment and the price — the starting 5% / $400,000 don't count. */
  {
    const L = await lender.evaluate(() => {
      const out = {};
      const order = Array.from(document.querySelectorAll('#setup-page .lender-part-title, #setup-page .card-step')).map((e) => e.textContent.trim());
      out.order = order.join(' ');
      const cardOf = (id) => { const c = document.getElementById(id).closest('.card'); return c.querySelector('.card-step') ? c.querySelector('.card-step').textContent.trim() : '?'; };
      out.where = ['client-name', 'income', 'down-slider', 'rate', 'rental-toggle', 'zip-input', 'price-slider', 'hoa'].map((id) => id + ':' + cardOf(id)).join(' ');
      out.termCard = cardOf(document.querySelector('.term-btn').id || (document.querySelector('.term-btn').id = 'tmp-term-btn'));
      out.termsLocked = document.getElementById('card-loan-terms').classList.contains('card-locked');
      const keep = JSON.stringify(S);
      Object.assign(S, JSON.parse(JSON.stringify(window.__S0)), { clientName: 'Test', income: 9000 }); setLocation('Pinellas', COUNTIES['Pinellas']); refreshAll();
      out.tags0 = [document.getElementById('down-req'), document.getElementById('price-req')].map((e) => getComputedStyle(e).display !== 'none').join(',');
      out.blocked0 = validateSetup();
      out.msgs0 = [document.getElementById('down-required-msg'), document.getElementById('price-required-msg')].map((e) => (e ? e.textContent : null));
      const move = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      move('down-slider', '5');                         // choosing the SAME 5% still counts as setting it
      out.afterDown = validateSetup() + '|' + !!document.getElementById('down-required-msg') + '|' + !!document.getElementById('price-required-msg');
      move('price-slider', '400000');
      out.afterPrice = validateSetup() + '|' + !!document.getElementById('price-required-msg');
      out.tags1 = [document.getElementById('down-req'), document.getElementById('price-req')].map((e) => getComputedStyle(e).display !== 'none').join(',');
      S.priceTouched = false; refreshAll();
      const ex = document.getElementById('price-override-input'); ex.value = '437500'; ex.dispatchEvent(new Event('input', { bubbles: true }));
      out.typedPrice = S.priceTouched + '|' + S.purchasePrice;
      Object.assign(S, JSON.parse(keep)); refreshAll();
      ['down-required-msg', 'price-required-msg', 'income-required-msg', 'location-required-msg'].forEach((id) => { const m = document.getElementById(id); if (m) m.remove(); });
      return out;
    });
    const want = (k, v) => { if (JSON.stringify(L[k]) !== JSON.stringify(v)) failures.push(`Lender screen: ${k} should be ${JSON.stringify(v)}, got ${JSON.stringify(L[k])}`); };
    /* B6 look (Dec 14, 2026): Part 1 / Part 2 headings, and the down payment sits with the price in Part 2 (Chris's B6 order, check-b6 #10) */
    want('order', 'Part 1: The Borrower 1 2 3 4 5 Part 2: The House 6 7 8 9');
    want('where', 'client-name:2 income:2 down-slider:7 rate:3 rental-toggle:4 zip-input:6 price-slider:7 hoa:7');
    want('termCard', '3'); want('termsLocked', false);
    want('tags0', 'true,true'); want('blocked0', false);
    want('msgs0', ['Set the down payment before making the client link', 'Set the purchase price before making the client link — your best guess is fine if there is no house yet']);
    want('afterDown', 'false|false|true'); want('afterPrice', 'true|false'); want('tags1', 'false,false'); want('typedPrice', 'true|437500');
  }

  /* QH. Back to My Quote is hidden for now (Chris, Nov 19, 2026: the side tab "gets lost in dark mode ... hide it for now") */
  {
    await client.goto(BASE);
    await client.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
    const Q = await client.evaluate(() => {
      const tab = document.getElementById('client-reset-btn');
      const o = document.getElementById('client-onboard'); if (o) o.style.display = 'none';
      const move = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      const before = getComputedStyle(tab).display;
      move('client-price', 600000); move('client-down', 20);
      return { before, after: getComputedStyle(tab).display, moved: document.getElementById('client-price-val').textContent, mentions: /Back to My Quote/.test(document.getElementById('client-page').innerText) };
    });
    if (Q.before !== 'none' || Q.after !== 'none') failures.push(`Back to My Quote: the side tab should stay hidden, even after the client moves the price (${JSON.stringify(Q)})`);
    if (Q.moved !== '$600,000') failures.push(`Back to My Quote test setup: the price did not move (${Q.moved})`);
    if (Q.mentions) failures.push('Back to My Quote: the client screen still tells people to tap a button that is hidden');
  }

  /* EN. Client names on the saved scenario (Chris, Nov 19, 2026): the email gets client_names and the PDF a "For:" line */
  {
    const save = async (qs) => {
      await client.goto(BASE.replace('&nm=Test', '') + qs);
      await client.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
      return client.evaluate(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const texts = []; let sent = null;
        window.qrcode = () => ({ addData() {}, make() {}, getModuleCount: () => 21, isDark: () => false });
        const fakeDoc = new Proxy({}, { get: (t, k) => {
          if (k === 'internal') return { pageSize: { getWidth: () => 215.9, getHeight: () => 279.4, width: 215.9, height: 279.4 }, getNumberOfPages: () => 1 };
          if (k === 'splitTextToSize') return (txt) => [String(txt)];
          if (k === 'getTextWidth' || k === 'getStringUnitWidth') return () => 10;
          if (k === 'getNumberOfPages') return () => 1;
          if (k === 'output') return () => 'blob:x';
          if (k === 'then') return undefined;
          if (k === 'text') return (txt) => { texts.push(String(txt)); return fakeDoc; };
          return () => fakeDoc;
        } });
        window.jspdf = { jsPDF: function () { return fakeDoc; } };
        window.fetch = async (u, o) => { try { sent = JSON.parse(o.body); } catch (e) {} return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
        CONFIG.turnstileSiteKey = 'test-site-key'; tsLoadFailed = false; tsWidgetId = 1;
        window.turnstile = { reset() {}, execute() { setTimeout(() => { const p = tsPending; tsPending = null; p.resolve('T'); }, 10); } };
        document.getElementById('save-email').value = 'a@example.com'; document.getElementById('save-label').value = 'x'; document.getElementById('save-address').value = '1 Main St';
        const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = ''; b.click();
        await wait(1500);
        const flat = JSON.stringify(sent || {});
        return { names: (flat.match(/"client_names":"([^"]*)"/) || [])[1], hasField: /"client_names"/.test(flat), pdfFor: texts.filter((t) => /^For: /.test(t)) };
      });
    };
    const both = await save('&nm=sarah&nm2=mike'), none = await save('');
    if (!both.hasField) failures.push('Email names: the saved scenario does not send client_names');
    else {
      if (both.names !== 'Sarah & Mike') failures.push(`Email names: client_names should be "Sarah & Mike", got "${both.names}"`);
      if (both.pdfFor.join('|') !== 'For: Sarah & Mike') failures.push(`Email names: the PDF should carry one line "For: Sarah & Mike", got ${JSON.stringify(both.pdfFor)}`);
      if (none.names !== '' || none.pdfFor.length) failures.push(`Email names: with no names the field should be empty and the PDF should have no "For:" line (${JSON.stringify(none)})`);
    }
  }

  /* LA. LENDER-ADDR (Chris, Dec 1, 2026): "If I already know a property address, I should be able to have that address
         loaded in" — and the client must be able to change it or remove it. Lender half first, then the client half. */
  {
    const LA = await lender.evaluate(async () => {
      if (typeof houseLookup !== 'function' || !document.getElementById('house-street')) return { missing: true };
      const out = {};
      const keep = JSON.stringify(S); const realFetch = window.fetch;
      const $ = (id) => document.getElementById(id);
      const shown = (id) => getComputedStyle($(id)).display !== 'none';
      const reply = (obj) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify(obj), json: async () => obj });
      const tidy = () => ['house-pick-msg', 'down-required-msg', 'price-required-msg', 'income-required-msg', 'location-required-msg', 'debts-warn-msg'].forEach((id) => { const m = $(id); if (m) m.remove(); });
      const link = () => buildClientParams();
      Object.assign(S, JSON.parse(JSON.stringify(window.__S0)), { clientName: 'Test', income: 9000, priceTouched: true, downTouched: true, debtsTouched: true });
      clearTaxOverride(); refreshAll();
      out.step = $('house-street').closest('.card').querySelector('.card-step').textContent.trim();
      // no county yet → it asks for one and looks nothing up
      let calls = 0; window.fetch = async () => { calls++; return reply({ found: false })(); };
      $('house-street').value = '456 Oak Ave';
      await houseLookup();
      out.noCounty = calls + '|' + /ZIP code or county/.test($('house-status').textContent);
      setLocation('Pinellas', COUNTIES['Pinellas']);
      // no address loaded → a link is made exactly as before
      out.noHouse = validateSetup() + '|' + ('ad' in link()) + '|' + ('tax' in link()) + '|' + shown('house-result');
      // nothing found → nothing loaded
      await houseLookup();
      out.notFound = calls + '|' + S.houseAddress + '|' + (S.houseTax === null);
      // found → the address and its record show; nothing is picked, the payment still uses the estimate, and no link yet
      let sent = null;
      window.fetch = async (u, o) => { sent = { u: String(u), b: JSON.parse(o.body) }; return reply({ annual_tax: 4468, tax_year: 2025, assessed_value: 301500, county: 'Pinellas', address_confirmed: '456 OAK AVE, ST PETERSBURG, FL 33701' })(); };
      $('house-city').value = 'St. Petersburg';
      await houseLookup();
      out.sent = sent.u.replace(/^.*\//, '/') + '|' + sent.b.address + '|' + sent.b.city + '|' + sent.b.county + '|' + sent.b.state;
      out.loaded = S.houseAddress;
      out.record = [$('house-result-address').textContent, $('house-fact-tax').textContent, $('house-fact-year').textContent, $('house-fact-assessed').textContent].join('|');
      out.open = houseTaxState() + '|' + S.taxOverride + '|' + shown('house-pick-req') + '|' + $('house-pick-bill-val').textContent + '|' + /^\$[\d,]+\/mo$/.test($('house-pick-est-val').textContent);
      out.blocked = validateSetup() + '|' + ($('house-pick-msg') ? $('house-pick-msg').textContent : 'no message');
      // he picks the owner's bill → that is the tax in the payment and in the link
      $('house-pick-bill').click();
      out.bill = houseTaxState() + '|' + S.taxOverride + '|' + $('tax-val').textContent + '|' + $('tax-badge').textContent + '|' + shown('house-pick-req');
      out.billLink = validateSetup() + '|' + link().ad + '|' + link().tax + '|' + !!$('house-pick-msg');
      // he switches to the estimate → the address stays in the link, the tax goes back to the estimate
      $('house-pick-est').click();
      out.est = houseTaxState() + '|' + S.taxOverride + '|' + link().ad + '|' + ('tax' in link()) + '|' + validateSetup();
      // he types his own amount with the pencil → that counts as his choice
      const ti = $('tax-override-input'); ti.value = '450'; ti.dispatchEvent(new Event('input', { bubbles: true }));
      out.custom = houseTaxState() + '|' + validateSetup() + '|' + link().tax + '|' + /\$450\/mo/.test($('house-pick-custom').textContent);
      // the bill is picked, then the county changes → that bill is dropped and he has to pick again
      $('house-pick-bill').click();
      setLocation('Hillsborough', COUNTIES['Hillsborough']);
      out.afterCounty = houseTaxState() + '|' + S.taxOverride + '|' + validateSetup();
      tidy();
      // a near match asks first; "No" keeps the old house, "Yes" swaps to the county's address
      const before = S.houseAddress;
      window.fetch = reply({ annual_tax: 4800, tax_year: 2025, county: 'Hillsborough', address_confirmed: '100 MAIN AVE N, TAMPA, FL 33602', needs_confirmation: true, confirm_reason: 'street differs' });
      $('house-street').value = '100 Main St'; $('house-city').value = 'Tampa';
      await houseLookup();
      out.nearAsk = shown('house-confirm') + '|' + (S.houseAddress === before);
      $('house-confirm-no').click();
      out.nearNo = shown('house-confirm') + '|' + (S.houseAddress === before);
      await houseLookup(); $('house-confirm-yes').click();
      out.nearYes = S.houseAddress + '|' + houseTaxState() + '|' + shown('house-confirm');
      // remove (with the bill picked) → no address, no bill, and a link is made as before
      $('house-pick-bill').click();
      $('house-remove').click();
      out.removed = [S.houseAddress, S.houseTax === null, String(S.taxOverride), 'ad' in link(), 'tax' in link(), $('house-street').value, shown('house-result'), validateSetup()].join('|');
      // a very long address is cut to 120 characters
      window.fetch = reply({ annual_tax: 1200, tax_year: 2025, county: 'Hillsborough', address_confirmed: 'X' });
      $('house-street').value = '9 ' + 'Long '.repeat(40) + 'Rd';
      await houseLookup();
      out.longCut = S.houseAddress.length;
      $('house-remove').click();
      window.fetch = realFetch; Object.assign(S, JSON.parse(keep)); clearTaxOverride(); refreshAll(); tidy();
      return out;
    });
    if (LA.missing) failures.push('Lender address: the lender screen has no "Property Address" box (step 6 should let Chris load a specific house)');
    else {
      const want = {
        step: '6',
        noCounty: '0|true',
        noHouse: 'true|false|false|false',
        notFound: '1||true',
        sent: '/realie-lookup|456 Oak Ave|St. Petersburg|Pinellas|FL',
        loaded: '456 Oak Ave, St. Petersburg, FL',
        record: '456 Oak Ave, St. Petersburg, FL \u2014 Pinellas County|$4,468/yr|2025|$301,500',
        open: 'open|null|true|$372/mo|true',
        blocked: 'false|Pick which tax number to use for this house before making the client link',
        bill: 'bill|372.33|$372/mo|ACTUAL|false',
        billLink: 'true|456 Oak Ave, St. Petersburg, FL|372.33|false',
        est: 'est|null|456 Oak Ave, St. Petersburg, FL|false|true',
        custom: 'custom|true|450|true',
        afterCounty: 'open|null|false',
        nearAsk: 'true|true', nearNo: 'false|true',
        nearYes: '100 Main Ave N, Tampa, FL 33602|open|false',
        removed: '|true|null|false|false||false|true',
        longCut: 120,
      };
      const NAMES = {
        step: 'the address box sits in step 6 (The House)', noCounty: 'with no ZIP or county it asks for one and looks nothing up',
        noHouse: 'with no address a link is made exactly as before (no address, no tax in it)', notFound: 'a lookup that finds nothing loads nothing',
        sent: 'the lookup sends the street, city, county and FL', loaded: 'the address is kept the way he typed it',
        record: 'the record shows the address, annual tax, tax year and assessed value', open: 'after a lookup nothing is picked and the payment still uses the estimate',
        blocked: 'no link until he picks a tax number', bill: 'picking the owner\'s bill puts it in the payment', billLink: 'the link carries the address and the owner\'s bill',
        est: 'picking the estimate keeps the address and sends no tax amount', custom: 'an amount typed with the pencil counts as his choice',
        afterCounty: 'changing the county drops the picked bill and he must pick again', nearAsk: 'a near match asks before using anything', nearNo: '"No" keeps the house that was loaded',
        nearYes: '"Yes" swaps to the county\'s address, and the tax pick starts over', removed: 'Remove clears the address, the bill and the boxes; a link is made as before', longCut: 'an address is never longer than 120 characters',
      };
      for (const k of Object.keys(want)) if (LA[k] !== want[k]) failures.push(`Lender address: ${NAMES[k]} — expected "${want[k]}", got "${LA[k]}"`);
    }

    // The client's half: a link with a home in it
    await client.goto(BASE + '&tax=372.33&ad=' + encodeURIComponent('456 Oak Ave, St. Petersburg, FL'));
    await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
    const LC = await client.evaluate(async () => {
      if (!document.getElementById('client-house') || typeof setClientHouse !== 'function') return { missing: true };
      const out = {};
      const wait = (ms) => new Promise((r) => setTimeout(r, ms || 60));
      const $ = (id) => document.getElementById(id);
      const strip = () => (getComputedStyle($('client-house')).display !== 'none') + '|' + $('client-house-text').textContent;
      const state = () => [strip(), $('client-tax-val').textContent, $('client-tax-badge').textContent, $('client-price').value, $('save-address').value].join('|');
      const reply = (obj) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });
      let shared = null; navigator.share = (d) => { shared = d; return Promise.resolve(); };
      const shareLink = async () => { shared = null; $('btn-share-scenario').click(); await wait(); const q = new URL(shared.url).searchParams; return q.get('ad') + '|' + q.get('tax') + '|' + q.get('pp'); };
      out.start = state();
      out.shareStart = await shareLink();
      // Change → the tax lookup opens, ready for a different address; looking one up swaps the home
      $('client-house-change').click();
      out.changeOpens = ($('tax-lookup-panel').style.display !== 'none') + '|' + $('realie-address').value;
      $('realie-address').value = '12 Palm Way'; $('realie-city').value = 'Gulfport'; $('realie-unit').value = '3B'; $('realie-county').value = 'Pinellas';
      window.fetch = reply({ annual_tax: 3600, tax_year: 2025, county: 'Pinellas', address_confirmed: '12 PALM WAY 3B, GULFPORT, FL' });
      await lookupRealieAddress(); await wait();
      out.changed = state();
      out.shareChanged = await shareLink();
      // Remove → no home, the estimate is back, the price has not moved
      $('client-house-remove').click(); await wait();
      out.removed = state();
      out.shareRemoved = await shareLink();
      // their own lookup afterwards shows the strip again
      $('realie-address').value = '789 Pine St'; $('realie-city').value = 'Largo'; $('realie-unit').value = '';
      window.fetch = reply({ annual_tax: 2400, tax_year: 2025, county: 'Pinellas', address_confirmed: '789 PINE ST, LARGO, FL' });
      await lookupRealieAddress(); await wait();
      out.ownLookup = strip();
      return out;
    });
    if (LC.missing) failures.push('Lender address: the client screen has no "home you\'re looking at" strip');
    else {
      const estTax = LC.removed ? LC.removed.split('|')[2] : '';
      const want = {
        start: 'true|456 Oak Ave, St. Petersburg, FL|$372/mo|ACTUAL|400000|456 Oak Ave, St. Petersburg, FL',
        shareStart: '456 Oak Ave, St. Petersburg, FL|372.33|400000',
        changeOpens: 'true|',
        changed: 'true|12 Palm Way, Unit 3B, Gulfport, FL|$300/mo|ACTUAL|400000|12 Palm Way, Unit 3B, Gulfport, FL',
        shareChanged: '12 Palm Way, Unit 3B, Gulfport, FL|300|400000',
        removed: 'false||' + estTax + '|EST|400000|',
        shareRemoved: 'null|null|400000',
        ownLookup: 'true|789 Pine St, Largo, FL',
      };
      const NAMES = { start: 'a link with a home opens with the address at the top, Chris\'s tax number, and "Property Address" filled in', shareStart: 'Share carries the home and its tax',
        changeOpens: 'Change opens the tax lookup with an empty address box', changed: 'looking up a different home swaps the address and the tax; the price stays',
        shareChanged: 'Share carries the home the client switched to', removed: 'Remove hides the home, the tax goes back to the estimate, the price stays, "Property Address" is emptied',
        shareRemoved: 'after Remove, Share carries no address and no typed tax', ownLookup: 'a later lookup shows the home at the top again' };
      for (const k of Object.keys(want)) if (LC[k] !== want[k]) failures.push(`Lender address (client): ${NAMES[k]} — expected "${want[k]}", got "${LC[k]}"`);
      if (!/^\$[\d,]+\/mo$/.test(estTax) || estTax === '$372/mo' || estTax === '$300/mo') failures.push(`Lender address (client): after Remove the tax should be the estimate, got "${estTax}"`);
    }

    // An address in a link is only ever text: markup is not run, and it is cut at 120 characters
    await client.goto(BASE + '&ad=' + encodeURIComponent('<img src=x onerror="window.__laHit=1">9 Bad St ' + 'y'.repeat(200)));
    await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
    const LX = await client.evaluate(async () => {
      await new Promise((r) => setTimeout(r, 120));
      const t = document.getElementById('client-house-text');
      return t ? { hit: window.__laHit === 1, kids: t.children.length, len: t.textContent.length, tags: /[<>]/.test(t.textContent), has: /9 Bad St/.test(t.textContent) } : { none: true };
    });
    if (!LX.none && (LX.hit || LX.kids !== 0 || LX.len > 120 || LX.tags || !LX.has)) failures.push(`Lender address (client): an address from a link must be shown as plain text, 120 characters at most (${JSON.stringify(LX)})`);
  }

  /* AF. ADDR-FILL (Chris, Nov 16, 2026): the address from the tax lookup goes into "Property Address" in the
         Save section — only when that box is empty or still holds an address filled this way. */
  await client.goto(BASE);
  const AF = await client.evaluate(async () => {
    if (typeof fillSaveAddress !== 'function' || typeof saveAddressText !== 'function') return { missing: true };
    const out = {};
    const reply = (obj) => async () => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });
    const box = () => document.getElementById('save-address').value;
    const set = (street, city, unit, county) => { document.getElementById('realie-address').value = street; document.getElementById('realie-city').value = city; document.getElementById('realie-unit').value = unit; document.getElementById('realie-county').value = county; };
    out.start = box();
    // 1. nothing found → nothing filled
    set('456 Oak Ave', 'St. Petersburg', '', 'Pinellas');
    window.fetch = reply({ found: false });
    await lookupRealieAddress(); out.notFound = box();
    // 2. an exact county match → filled the way the client entered it
    window.fetch = reply({ annual_tax: 4800, tax_year: 2025, county: 'Pinellas', address_confirmed: '456 OAK AVE, ST PETERSBURG, FL 33701' });
    await lookupRealieAddress(); out.exact = box();
    // 3. a second house replaces the first (the box still holds what was filled for them)
    set('12 Palm Way', 'Gulfport', '3B', 'Pinellas');
    window.fetch = reply({ annual_tax: 3600, tax_year: 2025, county: 'Pinellas', address_confirmed: '12 PALM WAY 3B, GULFPORT, FL' });
    await lookupRealieAddress(); out.second = box();
    // 4. the client types their own → later lookups leave it alone
    document.getElementById('save-address').value = 'My own words';
    set('789 Pine St', 'Largo', 'Apt 7', 'Pinellas');
    window.fetch = reply({ annual_tax: 2400, tax_year: 2025, county: 'Pinellas', address_confirmed: '789 PINE ST APT 7, LARGO, FL' });
    await lookupRealieAddress(); out.keptOwn = box();
    // 5. the client empties the box → the next lookup fills it again
    document.getElementById('save-address').value = '';
    await lookupRealieAddress(); out.afterClear = box();
    // 6. a near match: nothing until "Yes, use this property", then the county's address in normal case
    document.getElementById('save-address').value = '';
    set('100 Main St', 'St. Petersburg', '', 'Pinellas');
    window.fetch = reply({ annual_tax: 4800, tax_year: 2025, county: 'Pinellas', address_confirmed: '100 MAIN AVE N, ST PETERSBURG, FL 33701', needs_confirmation: true, confirm_reason: 'street differs' });
    await lookupRealieAddress(); out.nearBeforeYes = box();
    document.getElementById('tax-confirm-no').click(); out.nearAfterNo = box();
    await lookupRealieAddress(); document.getElementById('tax-confirm-yes').click(); out.nearAfterYes = box();
    // 7. a public-record (guidance) answer fills too; with no city, the county is used
    document.getElementById('save-address').value = '';
    set('1 Test St', '', '', 'Broward');
    window.fetch = reply({ source: 'realie', guidance_only: true, annual_tax: 3911.5, tax_year: 2024, county: 'Broward', address_confirmed: '1 TEST ST' });
    await lookupRealieAddress(); out.guidance = box();
    out.label = document.getElementById('save-label').value;
    return out;
  });
  if (AF.missing) failures.push('Address fill: the page has no fillSaveAddress / saveAddressText (the tax-lookup address should fill "Property Address")');
  else {
    const want = { start: '', notFound: '', exact: '456 Oak Ave, St. Petersburg, FL', second: '12 Palm Way, Unit 3B, Gulfport, FL', keptOwn: 'My own words',
      afterClear: '789 Pine St, Apt 7, Largo, FL', nearBeforeYes: '', nearAfterNo: '', nearAfterYes: '100 Main Ave N, St Petersburg, FL 33701', guidance: '1 Test St, Broward County, FL', label: '' };
    const NAMES = { start: 'before any lookup the box is empty', notFound: 'a lookup that finds nothing fills nothing', exact: 'a found record fills the address the client entered',
      second: 'looking up a second house replaces the first, with "Unit" added to a bare unit number', keptOwn: 'an address the client typed themselves is never replaced',
      afterClear: 'after the client empties the box the next lookup fills it again', nearBeforeYes: 'a near match fills nothing before the client confirms', nearAfterNo: '"No, I\'ll fix the address" fills nothing',
      nearAfterYes: '"Yes, use this property" fills the county\'s address in normal case', guidance: 'a public-record answer fills too (county used when no city was entered)', label: 'Scenario Label is never touched' };
    for (const k of Object.keys(want)) if (AF[k] !== want[k]) failures.push(`Address fill: ${NAMES[k]} — expected "${want[k]}", got "${AF[k]}"`);
  }

  /* N. ADDR1: typing shows Google suggestions (via the Worker); picking one fills street, city, county, unit */
  await client.goto(BASE);
  const N = await client.evaluate(async () => {
    const calls = [];
    window.fetch = async (u, o) => {
      calls.push(String(u));
      const body = /address-suggest/.test(u)
        ? { suggestions: [{ placeId: 'ChIJ_abcdefghij123', main: '4900 Brittany Dr S', secondary: 'St. Petersburg, FL, USA' }] }
        : { street: '4900 Brittany Dr S', unit: '1808', city: 'St. Petersburg', county: 'Pinellas', state: 'FL', zip: '33715' };
      return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
    };
    const el = document.getElementById('realie-address');
    el.value = '490'; el.dispatchEvent(new Event('input'));
    await new Promise((r) => setTimeout(r, 450));
    const shortCalls = calls.length;
    el.value = '4900 Britt'; el.dispatchEvent(new Event('input'));
    await new Promise((r) => setTimeout(r, 450));
    const items = [...document.querySelectorAll('#addr-suggest .addr-suggest-item')].map((b) => b.textContent);
    document.querySelector('#addr-suggest .addr-suggest-item').click();
    await new Promise((r) => setTimeout(r, 100));
    return { shortCalls, items, street: el.value, city: document.getElementById('realie-city').value,
      county: document.getElementById('realie-county').value, unit: document.getElementById('realie-unit').value,
      listHidden: document.getElementById('addr-suggest').style.display === 'none' };
  });
  if (N.shortCalls !== 0) failures.push('ADDR1: fewer than 4 letters must not ask for suggestions');
  if (N.items.length !== 1 || !/4900 Brittany Dr S/.test(N.items[0])) failures.push(`ADDR1: typing should show the suggestion list (${JSON.stringify(N.items)})`);
  if (N.street !== '4900 Brittany Dr S' || N.city !== 'St. Petersburg' || N.county !== 'Pinellas' || N.unit !== '1808' || !N.listHidden) failures.push(`ADDR1: picking a suggestion should fill street, city, county and unit (${JSON.stringify(N)})`);

  /* O. Help. B6 look (Dec 14, 2026): the "?" starts the tour (not the welcome card); the old help drawer is gone. The
        tour's stops, words and ring are checked in tools/check-b6.js (3, 7, 8, 11). */
  await client.goto(BASE);
  const O = await client.evaluate(async () => {
    const ob = document.getElementById('client-onboard'); if (ob) ob.style.display = 'none';
    document.getElementById('help-btn').click();
    await new Promise((r) => setTimeout(r, 400));
    const card = document.querySelector('.b6-tour-card');
    const out = { touring: document.documentElement.classList.contains('b6-touring'), card: !!card && getComputedStyle(card).display !== 'none', welcomeShown: !!ob && ob.style.display !== 'none', words: card ? card.textContent.replace(/\s+/g, ' ').slice(0, 80) : '' };
    const last = () => document.querySelector('.b6-tour-next');
    for (let i = 0; i < 20 && document.documentElement.classList.contains('b6-touring') && last(); i++) { last().click(); await new Promise((r) => setTimeout(r, 120)); }
    out.closedAtEnd = !document.documentElement.classList.contains('b6-touring');
    return out;
  });
  if (!O.touring || !O.card || O.welcomeShown || !O.closedAtEnd) failures.push(`Help: "?" must start the tour (not the welcome card), and its last button closes it (${JSON.stringify(O)})`);

  /* P. UX Release B: Back button closes the guide/welcome, swipe closes the guide, skeletons show while loading */
  await client.goto(BASE);
  await client.evaluate(() => { try { localStorage.removeItem('ctc_onboard_seen'); } catch (e) {} });
  await client.goto(BASE + '&p=1');
  const P = {};
  P.welcomeOpen = await client.evaluate(() => document.getElementById('client-onboard').style.display !== 'none');
  await client.goBack({ waitUntil: 'commit' }).catch(() => {});
  await client.waitForTimeout(400);
  P.welcomeClosedByBack = await client.evaluate(() => document.getElementById('client-onboard').style.display === 'none');
  P.stillOnCalculator = /p=1/.test(client.url());
  /* (B6 look, Dec 14, 2026: the help drawer is gone, so its Back-button check went with it.) */
  /* (B6 look: the swipe-to-close check went with the help drawer.) */
  // skeletons while loading
  const sk = await client.evaluate(async () => {
    let release; window.fetch = () => new Promise((r) => { release = () => r({ ok: true, status: 200, json: async () => ({ suggestions: [] }), text: async () => '{"annual_tax":1200,"county":"Pinellas","address_confirmed":"1 A ST","needs_confirmation":false}' }); });
    document.getElementById('realie-address').value = '1 A St'; document.getElementById('realie-county').value = 'Pinellas';
    const pending = lookupRealieAddress();
    await new Promise((r) => setTimeout(r, 20));
    const during = document.getElementById('tax-skeleton').style.display === 'block';
    release(); await pending;
    return { during, after: document.getElementById('tax-skeleton').style.display === 'none' };
  });
  /* Q. Q2: Chris's PMI quote follows the client's price and down payment */
  await client.goto(PAGE + '?client=1&pp=400000&dp=5&inc=15000&dbt=500&rt=7&cn=Pinellas&mr=17.43&pmi=100&nm=Test');
  await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
  const Q = await client.evaluate(async () => {
    const wait = () => new Promise((r) => setTimeout(r, 60));
    const set = async (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); await wait(); };
    const read = () => ({ mi: document.getElementById('cbr-mi').textContent.trim(), badge: document.getElementById('cbr-pmi-badge').textContent.trim() });
    const m = document.getElementById('pmi-drift-modal'); const hide = () => { m.style.display = 'none'; };
    const out = {};
    out.start = read();
    await set('client-price', 600000); hide(); out.price600 = read();
    await set('client-down', 10); hide(); out.down10 = read();
    await set('client-down', 20); hide(); out.down20 = read();
    out.math = { same: scalePmiQuote(100, 400000, 5, 600000, 5, 760), tier: Math.round(scalePmiQuote(100, 400000, 5, 600000, 10, 760)) };
    return out;
  });
  if (Q.start.mi !== '$100' || Q.start.badge !== 'QUOTED') failures.push(`Q2: at Chris's numbers the PMI should be his $100 quote, marked QUOTED (${JSON.stringify(Q.start)})`);
  if (Q.price600.mi !== '$150' || Q.price600.badge !== 'EST') failures.push(`Q2: $100 quote at $400K should become $150 at $600K, marked EST (${JSON.stringify(Q.price600)})`);
  /* PMI-1 (Dec 19, 2026): the step from 5% down to 10% down now follows the rate card (0.38% -> 0.28%), so a $100 quote on
     $400K at 5% down becomes $105 on $600K at 10% down. It was $47 with the old table's 0.58% -> 0.19% step. */
  if (Q.math.same !== 150 || Q.math.tier !== 105) failures.push(`Q2: PMI scaling math is off (${JSON.stringify(Q.math)})`);
  if (Q.down10.mi !== '$' + Q.math.tier) failures.push(`Q2: moving to 10% down should use the scaled quote, $${Q.math.tier} (${JSON.stringify(Q.down10)})`);

  /* PM. PMI-1 (Chris, Dec 19, 2026: "ready to build"): the PMI estimate is the published rate card, not the old
     three-column table. Source typed here by down payment: Arch MI "Borrower-Paid Monthly, Non-Refundable Annualized
     BPMI Rates", effective Feb. 9, 2026: fixed rate, term over 20 years, standard Fannie Mae / Freddie Mac coverage.
     % of the loan per year for [under 5% down, 5% to under 10%, 10% to under 15%, 15% to under 20%].
     The old table charged exactly 5% down the under-5% rate and gave 10% down the 15%-down rate. */
  {
    const CARD = {
      760: [0.58, 0.38, 0.28, 0.19], 740: [0.70, 0.53, 0.38, 0.20], 720: [0.87, 0.66, 0.46, 0.23], 700: [0.99, 0.78, 0.55, 0.25],
      680: [1.21, 0.96, 0.65, 0.28], 660: [1.54, 1.28, 0.90, 0.38], 640: [1.65, 1.33, 0.91, 0.40], 620: [1.86, 1.42, 0.94, 0.44],
    };
    // down payment -> which CARD column it must use (both sides of every band edge)
    const DOWNS = [[3, 0], [4.99, 0], [5, 1], [7, 1], [9.99, 1], [10, 2], [12, 2], [14.99, 2], [15, 3], [17, 3], [19.99, 3]];
    const got = await lender.evaluate((downs) => {
      const pct = (x) => Math.round(x * 1e6) / 1e4;   // 0.0038 -> 0.38
      const rates = {}; Object.keys(CONFIG.pmiTable).forEach((f) => { rates[f] = downs.map((d) => pct(getPmiRate(+f, 100 - d))); });
      const mi = (down, fico) => calcAll({ income: 11000, otherDebts: 800, rate: 7, loanType: 'CONV', purchasePrice: 400000, downPct: down,
        termYears: 30, countyMillRate: 17.43, ficoVal: fico, homestead: true }).monthlyMI;
      return { rates, tiers: Object.keys(CONFIG.pmiTable).map(Number).sort((a, b) => b - a),
        dollars: { d5: mi(5, 760), d10: mi(10, 760), d15: mi(15, 680), d20: mi(20, 760) } };
    }, DOWNS.map((d) => d[0]));
    const problems = [];
    const tiers = Object.keys(CARD).map(Number).sort((a, b) => b - a);
    if (JSON.stringify(got.tiers) !== JSON.stringify(tiers)) problems.push(`score tiers are ${got.tiers.join(', ')}, expected ${tiers.join(', ')}`);
    for (const f of tiers) DOWNS.forEach(([down, col], i) => {
      const want = CARD[f][col], have = (got.rates[f] || [])[i];
      if (have !== want) problems.push(`${f} at ${down}% down is ${have}%, the card says ${want}%`);
    });
    const near = (a, b) => Math.abs(a - b) < 0.005;
    if (!near(got.dollars.d5, 120.33)) problems.push(`$400,000 at 5% down, 760+: $${got.dollars.d5.toFixed(2)}/mo, expected $120.33 (0.38% of $380,000)`);
    if (!near(got.dollars.d10, 84)) problems.push(`$400,000 at 10% down, 760+: $${got.dollars.d10.toFixed(2)}/mo, expected $84.00 (0.28% of $360,000)`);
    if (!near(got.dollars.d15, 79.33)) problems.push(`$400,000 at 15% down, 680-699: $${got.dollars.d15.toFixed(2)}/mo, expected $79.33 (0.28% of $340,000)`);
    if (got.dollars.d20 !== 0) problems.push(`20% down must have no PMI, got $${got.dollars.d20}`);
    if (problems.length) failures.push(`PM. The PMI estimate must match the published rate card — ${problems.length} wrong: ` + problems.slice(0, 12).join(' | ') + (problems.length > 12 ? ' | ...' : ''));
  }

  /* BH6: rent above the departing payment only offsets it (never added as income) and the client is told why */
  {
    const base = '?client=1&pp=400000&dp=5&inc=15000&dbt=500&rt=7&cn=Pinellas&mr=17.43&pmi=100&nm=Test';
    const read = async (q) => {
      await client.goto(PAGE + q); await client.waitForFunction(() => document.getElementById('client-back-dti') && document.getElementById('client-back-dti').textContent.trim());
      await client.waitForTimeout(300);
      return client.evaluate(() => { const d = document.getElementById('cbr-rental-detail-row'); const sh = document.getElementById('cbr-shortfall-row');
        return { back: document.getElementById('client-back-dti').textContent.trim(), note: document.getElementById('client-fm0132-text').textContent, card: d && d.style.display !== 'none' ? d.textContent : '', shortfall: !!sh && sh.style.display !== 'none' }; });
    };
    const plain = await read(base);
    const extra = await read(base + '&ren=1&grn=3000&pit=1500');   // 75% of 3000 = 2250 > 1500
    const short = await read(base + '&ren=1&grn=1000&pit=1500');   // 750 < 1500 → shortfall
    if (extra.back !== plain.back) failures.push(`BH6: extra rent must not lower DTI (with rental ${extra.back} vs without ${plain.back})`);
    if (!/Rent covers this home.s payment/.test(extra.note) || !/isn.t counted as extra income/.test(extra.note) || extra.shortfall) failures.push(`BH6: client should see the plain-words extra-rent note in How the math works (got "${extra.note}")`);
    if (/extra income/.test(extra.card)) failures.push('BH6: the extra-rent note belongs under the rent slider, not on the payment card');
    if (/isn.t counted as extra income/.test(short.note) || !short.shortfall) failures.push(`BH6: a shortfall should show the shortfall, not the extra-rent note (${JSON.stringify(short)})`);
    if (/Fannie|Freddie/i.test(extra.note)) failures.push('BH6: the client note must not use agency names');
    const lp = await context.newPage(); await lp.goto(PAGE); await lp.waitForFunction(() => typeof updateFm0132 === 'function');
    const lnote = await lp.evaluate(() => { S.rentalActive = true; S.grossRent = 3000; S.departingPitia = 1500; updateFm0132(); const a = document.getElementById('fm0132-text').textContent;
      S.grossRent = 1000; updateFm0132(); const b = document.getElementById('fm0132-text').textContent; return { a, b }; });
    await lp.close();
    if (!/Rent covers this home.s payment/.test(lnote.a) || !/isn.t counted as extra income/.test(lnote.a)) failures.push(`BH6: lender How the math works should show the extra-rent note (got "${lnote.a}")`);
    if (/extra income/.test(lnote.b) || !/Shortfall/.test(lnote.b)) failures.push(`BH6: lender shortfall should not show the extra-rent note (got "${lnote.b}")`);
  }

  /* B7: every Florida ZIP finds its county; ZIPs on a county line ask which county */
  {
    const zp = await context.newPage(); await zp.goto(PAGE); await zp.waitForFunction(() => typeof ZIP_TO_COUNTY === 'object');
    const Z = await zp.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms || 60));
      if (typeof zipCounties !== 'function') window.zipCounties = (z) => { const v = ZIP_TO_COUNTY[z]; return v ? [].concat(v) : []; };
      const keys = Object.keys(ZIP_TO_COUNTY);
      const bad = keys.filter((z) => !/^\d{5}$/.test(z) || zipCounties(z).length === 0 || zipCounties(z).length !== (Array.isArray(ZIP_TO_COUNTY[z]) ? ZIP_TO_COUNTY[z].length : 1));
      const one = (z) => { const l = zipCounties(z); return l.length === 1 ? l[0] : l.join('/'); };
      const spot = {}; for (const z of ['33511', '33578', '33579', '33594', '33572', '33707', '33601', '32746', '33841', '34638']) spot[z] = one(z);
      const type = async (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); await wait(); };
      await type('zip-input', '33558');
      const btns = [...document.querySelectorAll('#zip-result .zip-county-btn')].map((b) => b.textContent);
      const pasco = [...document.querySelectorAll('#zip-result .zip-county-btn')].find((b) => /Pasco/.test(b.textContent)); if (pasco) pasco.click(); await wait();
      const picked = { county: S.countyName, text: document.getElementById('zip-result').textContent };
      await type('zip-input', '33511'); const brandon = { county: S.countyName, btns: document.querySelectorAll('#zip-result .zip-county-btn').length };
      await type('zip-input', '99999'); const nf = document.getElementById('zip-result').textContent;
      return { count: keys.length, bad, spot, btns, picked, brandon, nf };
    });
    await zp.close();
    if (Z.count < 1000) failures.push(`B7: ZIP list should cover every Florida ZIP (has ${Z.count})`);
    if (Z.bad.length) failures.push(`B7: ZIPs pointing at unknown counties — ${Z.bad.slice(0, 10).join(', ')}`);
    const want = { '33511': 'Hillsborough', '33578': 'Hillsborough', '33579': 'Hillsborough', '33594': 'Hillsborough', '33572': 'Hillsborough', '33707': 'Pinellas', '33601': 'Hillsborough', '32746': 'Seminole', '33841': 'Polk', '34638': 'Pasco' };
    for (const z in want) if (Z.spot[z] !== want[z]) failures.push(`B7: ZIP ${z} should be ${want[z]} (got ${Z.spot[z]})`);
    if (Z.btns.join('|') !== 'Hillsborough County|Pasco County') failures.push(`B7: ZIP 33558 (Lutz) should ask Hillsborough or Pasco (got ${JSON.stringify(Z.btns)})`);
    if (Z.picked.county !== 'Pasco' || !/Pasco County/.test(Z.picked.text)) failures.push(`B7: picking Pasco should set Pasco (${JSON.stringify(Z.picked)})`);
    if (Z.brandon.county !== 'Hillsborough' || Z.brandon.btns) failures.push(`B7: Brandon 33511 should go straight to Hillsborough (${JSON.stringify(Z.brandon)})`);
    if (!/not found/i.test(Z.nf)) failures.push(`B7: an unknown ZIP should say not found (got "${Z.nf}")`);
    /* client screen: the same question and answer */
    const cz = await context.newPage(); await cz.goto(PAGE + '?client=1&pp=400000&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Test');
    await cz.waitForFunction(() => document.getElementById('client-zip'));
    const CZ = await cz.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms || 80));
      const el = document.getElementById('client-zip'); el.value = '33558'; el.dispatchEvent(new Event('input', { bubbles: true })); await wait();
      const btns = [...document.querySelectorAll('#client-zip-result .zip-county-btn')];
      const names = btns.map((b) => b.textContent); const p = btns.find((b) => /Pasco/.test(b.textContent)); if (p) p.click(); await wait(200);
      return { names, text: document.getElementById('client-zip-result').textContent };
    });
    await cz.close();
    if (CZ.names.join('|') !== 'Hillsborough County|Pasco County' || !/Pasco County detected/.test(CZ.text)) failures.push(`B7: client ZIP 33558 should ask, then pick Pasco (${JSON.stringify(CZ)})`);
  }

  /* R. Q3: Share + PDF QR rebuild exactly what is on the client's screen */
  await client.goto(PAGE + '?client=1&pp=400000&dp=5&inc=15000&dbt=500&rt=7&cn=Pinellas&mr=17.43&pmi=100&fld=1&cdd=1&ca=1200&ren=1&grn=2000&pit=1500&nm=Test');
  await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
  const R = await client.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms || 60));
    const set = async (id, v, ev) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event(ev || 'input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); await wait(); };
    const hide = () => { document.getElementById('pmi-drift-modal').style.display = 'none'; };
    await set('client-price', 560000); hide();
    await set('client-down', 10); hide();
    document.querySelector('.client-term-btn[data-cterm="25"]').click(); await wait();
    await set('client-hoa', 250);
    await set('client-ins-slider', 300);
    await set('client-flood-slider', 175);
    await set('client-cdd-annual', 1800, 'input'); await set('client-cdd-annual', 1800, 'blur');
    await set('client-rent-slider', 2600);
    // pick a different county
    const cs = document.getElementById('client-county-search'); cs.value = 'Hillsb'; cs.dispatchEvent(new Event('input', { bubbles: true })); await wait();
    const opt = [...document.querySelectorAll('#client-county-dropdown *')].find((e) => e.children.length === 0 && /Hillsborough/.test(e.textContent));
    if (opt) opt.click(); await wait(150);
    let shared = null;
    navigator.share = (d) => { shared = d; return Promise.resolve(); };
    document.getElementById('btn-share-scenario').click(); await wait();
    // QR: capture what the PDF encodes when the client saves
    // (outside libraries are blocked in tests, so stand-ins for jsPDF + the QR maker record what would be drawn)
    let qrData = null;
    window.qrcode = () => ({ addData: (d) => { qrData = d; }, make() {}, getModuleCount: () => 21, isDark: () => false });
    const fakeDoc = new Proxy({}, { get: (t, k) => {
      if (k === 'internal') return { pageSize: { getWidth: () => 215.9, getHeight: () => 279.4, width: 215.9, height: 279.4 }, getNumberOfPages: () => 1 };
      if (k === 'splitTextToSize') return (txt) => [String(txt)];
      if (k === 'getTextWidth' || k === 'getStringUnitWidth') return () => 10;
      if (k === 'getNumberOfPages') return () => 1;
      if (k === 'output') return () => 'blob:x';
      if (k === 'then') return undefined;
      return () => fakeDoc;
    } });
    window.jspdf = { jsPDF: function () { return fakeDoc; } };
    window.fetch = async () => ({ ok: true, json: async () => ({ ok: true }) });
    CONFIG.turnstileSiteKey = 'test-site-key'; tsLoadFailed = false; tsWidgetId = 1;
    window.turnstile = { reset() {}, execute() { setTimeout(() => { const p = tsPending; tsPending = null; p.resolve('T'); }, 10); } };
    document.getElementById('save-email').value = 'a@example.com';
    document.getElementById('save-label').value = 'x';
    document.getElementById('save-address').value = '1 Main St';
    const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = ''; b.click();
    await wait(1500);
    return { url: shared && shared.url, qrData, county: opt ? opt.textContent.trim() : null };
  });
  const CLIENT_SCREEN = /^(cbr-|client-back-dti|client-front-dti|client-price-val|client-down-pct|client-down-amt|client-hoa-val|client-flood|client-cdd|client-rent|client-county-result|client-ins)/;
  const before = await readScreen(client, CLIENT_SCREEN);
  if (!R.url) failures.push('Q3: Share did not produce a link');
  else {
    await client.goto(R.url.replace(/^.*\?/, PAGE + '?'));
    await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
    await client.waitForTimeout(150);
    const after = await readScreen(client, CLIENT_SCREEN);
    const diffs = Object.keys(Object.assign({}, before, after)).filter((k) => before[k] !== after[k]).map((k) => `${k}: "${before[k]}" → "${after[k]}"`);
    if (diffs.length) failures.push(`Q3: the shared link reopens different numbers — ${diffs.join('; ')}`);
    if (!before['cbr-mi']) failures.push(`Q3 test setup: expected an estimated PMI (${JSON.stringify(before)})`);   /* B6 hides the page's own EST/QUOTED badge (check-b6 #16) */
  }
  if (!R.county) failures.push('Q3 test setup: could not pick Hillsborough');
  if (R.qrData !== R.url) failures.push(`Q3: the PDF QR code should open the same numbers as Share (QR ${R.qrData}, share ${R.url})`);

  /* S. Bug hunt Nov 10: no stray tags in the payment card, stale rental line hides, the FHA note is readable.
        B6 look (Dec 14, 2026): one light look (v9.3.0 removed night mode; see test NM); the FHA note is checked for
        contrast against whatever card it sits on (at least 4.5:1). */
  await client.goto(PAGE + '?client=1&pp=350000&lt=FHA&dp=3.5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&hoa=300&fld=1&ren=1&grn=2500&pit=1800');
  await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
  const S2 = await client.evaluate(async () => {
    const grid = document.getElementById('client-compact-grid');
    const stray = ['cbr-pmi-badge', 'cbr-ufmip-note', 'cbr-rental-detail-row'].filter((id) => !grid.contains(document.getElementById(id)));
    const uf = document.getElementById('cbr-ufmip-note'); const ufColor = getComputedStyle(uf).color;
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = (c) => { const v = rgb(c).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    let bgEl = uf, bg = 'rgb(255, 255, 255)';
    while (bgEl) { const b = getComputedStyle(bgEl).backgroundColor; const a = rgb(b); if (a.length >= 3 && (a.length < 4 || a[3] > 0.5)) { bg = b; break; } bgEl = bgEl.parentElement; }
    const L1 = lum(ufColor), L2 = lum(bg); const ufContrast = Math.round(((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)) * 10) / 10;
    const s = document.getElementById('client-rent-slider'); const set = async (v) => { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 40)); };
    await set(0); const shownAt0 = document.getElementById('cbr-rental-detail-row').checkVisibility();
    await set(3000); const shownAt3000 = document.getElementById('cbr-rental-detail-row').checkVisibility(); const box3 = document.getElementById('client-fm0132-text').textContent; const noteAt3000 = /Rent covers this home.s payment/.test(box3) && /isn.t counted as extra income/.test(box3);
    return { stray, ufVisible: uf.checkVisibility(), ufColor, ufBg: bg, ufContrast, shownAt0, shownAt3000, noteAt3000 };
  });
  if (S2.stray.length) failures.push(`Payment card: ${S2.stray.join(', ')} should sit inside the breakdown, not loose under the status pill`);
  if (!S2.ufVisible || !(S2.ufContrast >= 4.5)) failures.push(`FHA note should be visible and readable on its card (contrast ${S2.ufContrast}:1, needs 4.5) (${JSON.stringify(S2)})`);
  if (!S2.shownAt0 || S2.shownAt3000) failures.push(`Rental "how the math works" line should show only while there is a shortfall (${JSON.stringify(S2)})`);
  if (!S2.noteAt3000) failures.push(`BH6: dragging the rent above the payment should show the plain-words note in How the math works (${JSON.stringify(S2)})`);

  /* S3. v8.57.8 (Chris, Dec 12, 2026): the client HOA slider moves in $5 steps (was $25), so a $347 fee lands on $345, not $350 */
  {
    const S3 = await client.evaluate(async () => {
      const e = document.getElementById('client-hoa');
      e.value = 347; e.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 40));
      return { step: e.step, value: e.value, shown: document.getElementById('client-hoa-val').textContent };
    });
    if (S3.step !== '5' || S3.value !== '345' || S3.shown !== '$345/mo') failures.push(`HOA slider: should move in $5 steps, so $347 lands on $345/mo (${JSON.stringify(S3)})`);
  }
  /* S4. v8.57.9 (Chris, Dec 12, 2026): the HOA amount has a comma, like the slider's "$2,000/mo" label, both from the link and when dragged */
  {
    await client.goto(PAGE + '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&hoa=1250');
    await client.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
    const S4 = await client.evaluate(async () => {
      const opened = document.getElementById('client-hoa-val').textContent;
      const e = document.getElementById('client-hoa'); e.value = 1500; e.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 40));
      return { opened, dragged: document.getElementById('client-hoa-val').textContent };
    });
    if (S4.opened !== '$1,250/mo' || S4.dragged !== '$1,500/mo') failures.push(`HOA amount: should show a comma, $1,250/mo from the link and $1,500/mo after dragging (${JSON.stringify(S4)})`);
  }

  /* S5. v8.57.10 (Chris, Dec 13, 2026): the client's Apply Now button goes to the apply link in the lender settings
     (christoclose.com/application, his own short link to the APM application), not the home page, and opens in a new tab */
  {
    const S5 = await client.evaluate(() => { const a = document.getElementById('client-apply-link'); return a ? { href: a.href, setting: CONFIG.lender.applyUrl, target: a.target, rel: a.rel, shown: getComputedStyle(a).display !== 'none' } : null; });
    if (!S5 || S5.href !== 'https://christoclose.com/application' || S5.href !== S5.setting || S5.target !== '_blank' || !/noopener/.test(S5.rel) || !S5.shown) failures.push(`Apply Now: should go to the lender setting's apply link (christoclose.com/application) in a new tab (${JSON.stringify(S5)})`);
  }

  /* S6. Bigger pills (Chris, Dec 13, 2026): on a phone, Income and Other Debts are bigger pills, Income above Other Debts */
  {
    const pg = await context.newPage(); await pg.setViewportSize({ width: 393, height: 852 });
    pg.on('pageerror', (e) => pageErrors.push('bigger pills: ' + e.message));
    await pg.goto(PAGE + '?client=1&pp=500000&dp=5&inc=11000&dbt=2019&rt=6.5&cn=Pinellas&mr=17.43');
    await pg.waitForFunction(() => document.querySelectorAll('#client-chips > span').length === 2);
    const S6 = await pg.evaluate(() => {
      const c = Array.from(document.querySelectorAll('#client-chips > span')).map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), font: parseFloat(getComputedStyle(e).fontSize), val: parseFloat(getComputedStyle(e.querySelector('.chip-val')).fontSize), text: e.textContent }; });
      return c;
    });
    await pg.close();
    if (!(S6[0].text.includes('Income') && S6[1].text.includes('Other Debts') && S6[0].bottom <= S6[1].top && S6[0].font >= 15 && S6[1].font >= 15 && S6[0].val >= 17 && S6[1].val >= 17))
      failures.push(`Income and Other Debts pills: on a phone they should be bigger (15px label, 17px amount) with Income above Other Debts (${JSON.stringify(S6)})`);
  }

  /* PD. Paid-off debts (Chris, Dec 13, 2026; his mock v3 OK'd). Lender: each debt has a name and a "client can mark this
     paid off" switch (ON for new debts); the link carries them as dl. Client: "Curious how your numbers change if you pay off
     a debt?" (closed; pulses at 40%+ DTI until tapped); checking a debt takes its payment out of the DTI; Share and Save
     carry the choices; the email and PDF say what was assumed paid off. Old links and saved clients work as before. */
  {
    const PDF = []; const pg = await context.newPage(); await pg.setViewportSize({ width: 393, height: 852 });
    pg.on('pageerror', (e) => pageErrors.push('paid-off debts: ' + e.message)); pg.setDefaultTimeout(5000);
    const P = (m) => failures.push('Paid-off debts: ' + m);
    try {
    // 1. Lender screen
    await pg.goto(PAGE); await pg.waitForFunction(() => typeof addDebtRow === 'function');
    const L = await pg.evaluate(() => {
      if (typeof setDebtList !== 'function' || !document.querySelector('#debt-list .debt-name')) return { missing: true };
      setDebtList([919, 900, 200, 50, 75], ['Car', 'Vi<sa>|~', 'Store card', '', 'Gym'], [true, true, false, true, true], [50000, 14200, 3100, '', '']);
      const rows = () => Array.from(document.querySelectorAll('#debt-list .debt-row'));
      const out = { names: rows().map((r) => r.querySelector('.debt-name').value), dl: buildClientParams().dl, total: S.otherDebts,
        needs: rows().map((r) => r.querySelector('.debt-allow-note').textContent), prof: (({ debts, dn, dk, db }) => ({ debts, dn, dk, db }))(mcProfileFromScreen()) };
      rows()[0].querySelector('.debt-remove').click();
      out.moved = { name: rows()[0].querySelector('.debt-name').value, amt: document.getElementById('other-debts').value, payoff: (rows()[0].querySelector('.debt-payoff') || {}).value, allow: rows()[0].querySelector('.debt-allow-box').checked, rows: rows().length };
      addDebtRow('', false); out.newOn = rows().pop().querySelector('.debt-allow-box').checked;
      setDebtList([100, 50]); out.noNames = buildClientParams().dl === undefined;
      out.oldClient = rows().map((r) => r.querySelector('.debt-name').value + '/' + r.querySelector('.debt-allow-box').checked).join(',');
      setDebtList([]);
      return out;
    });
    if (L.missing) P('the lender screen has no debt name boxes');
    else {
      if (L.names.join('|') !== 'Car|Vi sa|Store card||Gym' || L.total !== 2144) P(`debt names should be plain text, none of < > | ~ (${JSON.stringify(L.names)}, total ${L.total})`);
      if (L.dl !== 'Car~919~50000~1|Vi sa~900~14200~1|Store card~200~3100~0|~50~~1|Gym~75~~1') P(`the client link should list each debt as name~payment~payoff~switch (${L.dl})`);
      if (L.needs.join('|') !== '||| (add a name and a payoff amount)| (add a payoff amount)') P(`a switched-on debt without a name or payoff amount should say what to add (${JSON.stringify(L.needs)})`);
      if (JSON.stringify(L.prof) !== JSON.stringify({ debts: [919, 900, 200, 50, 75], dn: ['Car', 'Vi sa', 'Store card', '', 'Gym'], dk: [true, true, false, true, true], db: [50000, 14200, 3100, 0, 0] })) P(`a saved client should keep each debt's name, switch and payoff amount (${JSON.stringify(L.prof)})`);
      if (L.moved.name !== 'Vi sa' || L.moved.amt !== '900' || L.moved.payoff !== '14200' || L.moved.allow !== true || L.moved.rows !== 4) P(`removing the first debt moves the next one up with its name, payoff and switch (${JSON.stringify(L.moved)})`);
      if (!L.newOn) P('a new debt\'s switch should start ON');
      if (!L.noNames) P('with no debt names, the link should carry no debt list (the client sees just the total, as before)');
      if (L.oldClient !== '/true,/true') P(`an older saved client (no names) loads with empty names and switches ON (${L.oldClient})`);
    }

    // 2. Client screen
    const DL = 'Car~919~50000~1|Visa~900~14200~1|Store card~200~3100~0';
    const Q = '?client=1&pp=500000&dp=5&rt=6.5&cn=Pinellas&mr=17.43&inc=11000&dbt=2019&ts=Dec%2013%2C%202026';
    const dtiOf = async (q) => { await pg.goto(PAGE + q); await pg.waitForFunction(() => /%/.test(document.getElementById('client-back-dti').textContent)); return pg.textContent('#client-back-dti'); };
    const dtiCar = await dtiOf(Q.replace('dbt=2019', 'dbt=1100'));
    const dtiAll = await dtiOf(Q);
    const shown = () => pg.evaluate(() => { const e = document.getElementById('payoff'); return !!e && !e.hidden && e.offsetParent !== null; });
    if (await shown()) P('a link with no debt list (an older link) should not show the question');
    await pg.goto(PAGE + Q + '&dl=' + encodeURIComponent(DL)); await pg.waitForFunction(() => /%/.test(document.getElementById('client-back-dti').textContent));
    const C = await pg.evaluate(async (dtiAll) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const e = (id) => document.getElementById(id);
      const vis = (id) => { const x = e(id); return !!x && !x.hidden && x.offsetParent !== null; };
      if (!e('payoff')) return { missing: true };
      const ask = document.querySelector('#payoff .payoff-ask');
      const out = { shown: vis('payoff'), open: vis('payoff-body'), pulse: ask.classList.contains('pulse'), anim: getComputedStyle(ask).animationName, q: ask.textContent.trim(), dti: e('client-back-dti').textContent };
      e('payoff-ask').click(); await wait(60);
      out.ask = { open: vis('payoff-body'), pulse: ask.classList.contains('pulse'), boxes: document.querySelectorAll('.payoff-box').length, fixed: Array.from(document.querySelectorAll('.payoff-row.fixed .payoff-name')).map((x) => x.firstChild.textContent),
        rows: Array.from(document.querySelectorAll('.payoff-row')).map((r) => r.querySelector('.payoff-name').firstChild.textContent + ' ' + r.querySelector('.payoff-amt').textContent + ' / ' + ((r.querySelector('.payoff-sub') || {}).textContent || '')),
        total: !document.getElementById('payoff-total').hidden,
        intro: e('payoff-body').textContent.replace(/\s+/g, ' ').trim(), dti: e('client-back-dti').textContent };
      document.querySelector('.payoff-box[data-i="0"]').click(); await wait(60);
      out.car = { dti: e('client-back-dti').textContent, chips: e('client-chips').textContent, paid: !!document.querySelector('.payoff-row.paid'), total: vis('payoff-total') && Array.from(e('payoff-total').children).map((x) => x.textContent.trim()).join(' ') };
      e('payoff-ask').click(); await wait(60);
      out.off = { dti: e('client-back-dti').textContent, chips: e('client-chips').textContent, open: vis('payoff-body'), checked: document.querySelectorAll('.payoff-box:checked').length, pulse: ask.classList.contains('pulse'), total: !e('payoff-total').hidden };
      e('payoff-ask').click(); document.querySelector('.payoff-box[data-i="0"]').click(); await wait(60);
      return out;
    }, dtiAll);
    if (C.missing) P('the client screen has no "pay off a debt?" question');
    else {
      if (!C.shown || C.open || C.q !== 'Curious how your numbers change if you pay off a debt?') P(`the question should show, closed (${JSON.stringify({ shown: C.shown, open: C.open, q: C.q })})`);
      if (!C.pulse || C.anim !== 'payoff-pulse') P(`at ${C.dti} DTI (40% or more) the question should pulse (${C.pulse}, ${C.anim})`);
      if (!C.ask.open || C.ask.pulse) P('tapping the question opens the list and stops the pulse');
      if (C.ask.boxes !== 2 || C.ask.fixed.join() !== 'Store card' || C.ask.total || C.ask.rows.join(' | ') !== 'Car $919/mo / Payoff about $50,000 | Visa $900/mo / Payoff about $14,200 | Store card $200/mo / Payoff about $3,100') P(`each debt shows its name, payment and payoff; only allowed ones get a box; no total yet (${JSON.stringify(C.ask)})`);
      if (!/monthly payment your credit report lists/.test(C.ask.intro) || !/how much it takes to pay it off/.test(C.ask.intro) || !/Estimate only\. Talk to Chris before paying anything off\./.test(C.ask.intro)) P(`the list should explain the credit-report monthly payment and the payoff amount (${C.ask.intro})`);
      if (C.ask.dti !== dtiAll) P('opening the question alone should not change the DTI');
      if (C.car.dti !== dtiCar || !/Other Debts \(after payoff\): \$1,100\/mo/.test(C.car.chips) || !C.car.paid) P(`checking Car ($919) should give the same DTI as a $1,100 debt link (${C.car.dti} vs ${dtiCar}; ${C.car.chips})`);
      if (C.car.total !== 'Payoff total for what you checked about $50,000') P(`checking Car shows "Payoff total for what you checked: about $50,000" (${C.car.total})`);
      if (C.off.dti !== dtiAll || !/Other Debts: \$2,019\/mo/.test(C.off.chips) || C.off.open || C.off.checked || C.off.pulse || C.off.total) P(`unchecking the question puts every debt back and doesn't pulse again (${JSON.stringify(C.off)})`);
    }

    // 3. Share and Save carry the choice; the email and PDF say what was assumed paid off
    const SV = await pg.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const sent = []; let shared = null; const texts = [];
      window.fetch = (u, o) => { if (/send-scenario/.test(String(u))) sent.push(JSON.parse(o.body)); return Promise.resolve({ ok: true, status: 200, json: async () => ({ ok: true }) }); };
      let shareText = '';
      navigator.share = (d) => { shared = d.url; shareText = d.text; return Promise.resolve(); };
      const doc = new Proxy({}, { get(t, k) {
        if (k === 'text') return (x) => { [].concat(x).forEach((y) => texts.push(String(y))); return doc; };
        if (k === 'splitTextToSize') return (x) => [String(x)];
        if (k === 'getTextWidth' || k === 'getStringUnitWidth') return () => 10;
        if (k === 'getFontSize') return () => 10;
        if (k === 'getNumberOfPages') return () => 1;
        if (k === 'internal') return { pageSize: { getWidth: () => 215.9, getHeight: () => 279.4, width: 215.9, height: 279.4 }, getFontSize: () => 10, scaleFactor: 2.83 };
        if (k === 'output') return () => 'blob:x';
        if (typeof k === 'symbol') return undefined;
        return () => doc;
      } });
      window.jspdf = { jsPDF: function(){ return doc; } };
      CONFIG.turnstileSiteKey = '';
      document.getElementById('btn-share-scenario').click(); await wait(100);
      document.getElementById('save-email').value = 'a@example.com';
      document.getElementById('save-label').value = 'x';
      document.getElementById('save-address').value = '1 Main St';
      const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = '';
      b.click(); await wait(2500);
      return { shared, shareText, body: sent[0] && { other: sent[0].params.other_debts, note: sent[0].params.pdf_note, total: sent[0].params.total_obligations, link: sent[0].linkParams }, pdf: texts.filter((x) => /paid off|Other Monthly/i.test(x)) };
    });
    const sharedQ = SV.shared && new URL(SV.shared).searchParams;
    if (!sharedQ || sharedQ.get('po') !== '0' || sharedQ.get('dl') !== DL || sharedQ.get('dbt') !== '2019') P(`Share should carry the debt list and what the client checked (po=0) (${SV.shared})`);
    if (!SV.body || SV.body.other !== '$1,100 (assumes paid off: Car ($919/mo, payoff about $50,000))' || !SV.body.link || SV.body.link.po !== '0' || SV.body.link.dl !== DL) P(`Save: the email says what was assumed paid off, and the QR link keeps the choice (${JSON.stringify(SV.body)})`);
    /* LENDER FLAG (Dec 13, 2026): what the scenario depends on, and the DTI without it, in the email (CC'd to the lender), the PDF and the share text */
    const FLAG = 'Assumes Car paid off before closing (payoff about $50,000). Without that, back-end DTI is ' + dtiAll + ' (over the limit).';
    if (!SV.body || SV.body.note !== FLAG) P(`the email's line under the DTI bar should flag the payoff and the DTI without it (${SV.body && SV.body.note})`);
    if (!SV.pdf.includes(FLAG)) P(`the PDF should flag the payoff and the DTI without it under the DTI bar (${JSON.stringify(SV.pdf)})`);
    if (!/\(including taxes & insurance\), assuming we pay off Car\. You can adjust/.test(SV.shareText || '')) P(`the share text should say "assuming we pay off Car" (${SV.shareText})`);
    if (!SV.pdf.some((x) => x === 'Assumes paid off before closing: Car ($919/mo, payoff about $50,000)')) P(`the PDF should say what was assumed paid off (${JSON.stringify(SV.pdf)})`);
    /* v9.2.1 (Chris, Dec 15, 2026: "lets build it"): over the limit with nothing paid off, the email's flag box (pdf_note) stays
       empty. The B6 email's status pill already says "DTI is over the limit", so the box said it twice. */
    await pg.goto(PAGE + Q); await pg.waitForFunction(() => /%/.test(document.getElementById('client-back-dti').textContent));
    const OV = await pg.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const sent = [];
      window.fetch = (u, o) => { if (/send-scenario/.test(String(u))) sent.push(JSON.parse(o.body)); return Promise.resolve({ ok: true, status: 200, json: async () => ({ ok: true }) }); };
      const doc = new Proxy({}, { get(t, k) {
        if (k === 'splitTextToSize') return (x) => [String(x)];
        if (k === 'getTextWidth' || k === 'getStringUnitWidth' || k === 'getFontSize') return () => 10;
        if (k === 'getNumberOfPages') return () => 1;
        if (k === 'internal') return { pageSize: { getWidth: () => 215.9, getHeight: () => 279.4, width: 215.9, height: 279.4 }, getFontSize: () => 10, scaleFactor: 2.83 };
        if (k === 'output') return () => 'blob:x';
        if (typeof k === 'symbol') return undefined;
        return () => doc;
      } });
      window.jspdf = { jsPDF: function(){ return doc; } };
      CONFIG.turnstileSiteKey = '';
      document.getElementById('save-email').value = 'a@example.com';
      document.getElementById('save-label').value = 'x';
      document.getElementById('save-address').value = '1 Main St';
      const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = '';
      b.click(); await wait(2500);
      return sent[0] ? { status: sent[0].params.dti_status, note: sent[0].params.pdf_note } : null;
    });
    if (!OV || OV.status !== 'OVER LIMIT' || OV.note !== '') P(`over the limit with nothing paid off, the email's flag box stays empty: the status already says it (${JSON.stringify(OV)})`);

    // 4. Links: a shared link opens with the choice checked; odd lists or choices are ignored, never shown as markup
    const open = async (q) => { await pg.goto(PAGE + q); await pg.waitForFunction(() => /%/.test(document.getElementById('client-back-dti').textContent)); return pg.evaluate(() => {
      const e = document.getElementById('payoff'); return { shown: !!e && !e.hidden, checked: Array.from(document.querySelectorAll('.payoff-box:checked')).map((b) => b.getAttribute('data-i')).join(), open: !!e && e.classList.contains('open'), dti: document.getElementById('client-back-dti').textContent, img: !!document.querySelector('#payoff img'), hit: !!window.__poHit, names: Array.from(document.querySelectorAll('.payoff-name')).map((x) => x.firstChild.textContent) }; }); };
    const R1 = await open(Q + '&dl=' + encodeURIComponent(DL) + '&po=0');
    if (!R1.shown || !R1.open || R1.checked !== '0' || R1.dti !== dtiCar) P(`a shared link with po=0 opens with Car checked (${JSON.stringify(R1)})`);
    const R2 = await open(Q + '&dl=' + encodeURIComponent(DL) + '&po=2,7,x');
    if (R2.checked !== '' || R2.open || R2.dti !== dtiAll) P(`po for a debt the client may not mark (or no such debt) is ignored (${JSON.stringify(R2)})`);
    const R3 = await open(Q.replace('dbt=2019', 'dbt=2000') + '&dl=' + encodeURIComponent(DL));
    if (R3.shown) P('a debt list that doesn\'t add up to the link\'s debt total is ignored');
    const R4 = await open(Q.replace('dbt=2019', 'dbt=100') + '&dl=' + encodeURIComponent('<img src=x onerror=window.__poHit=1>~100~500~1'));
    if (R4.img || R4.hit || R4.names.some((n) => /[<>]/.test(n))) P(`a debt name is plain text, never markup (${JSON.stringify(R4)})`);
    const R6 = await open(Q + '&dl=' + encodeURIComponent('Car~919~~1|Visa~900~14200~1|Store card~200~3100~0'));
    const blank = await pg.evaluate(() => Array.from(document.querySelectorAll('.payoff-box')).map((b) => b.getAttribute('data-i')).join());
    if (!R6.shown || blank !== '1') P(`a debt with no payoff amount shows without a box to check (${blank})`);
    const R7 = await open(Q + '&dl=' + encodeURIComponent('Car~919~1|Visa~900~1|Store card~200~0'));
    if (R7.shown) P('a debt list without payoff amounts (the old 3-part form) is ignored');
    const R5 = await open(Q.replace('inc=11000', 'inc=30000') + '&dl=' + encodeURIComponent(DL));
    const low = await pg.evaluate(() => document.querySelector('#payoff .payoff-ask').classList.contains('pulse'));
    if (!R5.shown || low) P(`under 40% DTI (${R5.dti}) the question shows without pulsing`);
    } catch (e) { P('the test could not finish: ' + e.message.split('\n')[0]); }
    finally { await pg.close(); }
    // reduce motion: no pulse animation
    const rctx = await browser.newContext({ reducedMotion: 'reduce' });
    try {
      const rp = await rctx.newPage(); rp.setDefaultTimeout(5000);
      await rp.goto(PAGE + '?client=1&pp=500000&dp=5&rt=6.5&cn=Pinellas&mr=17.43&inc=11000&dbt=2019&dl=' + encodeURIComponent('Car~919~50000~1|Visa~900~14200~1|Store card~200~3100~0'));
      const rm = await rp.evaluate(() => { const a = document.querySelector('#payoff .payoff-ask'); return a ? { pulse: a.classList.contains('pulse'), anim: getComputedStyle(a).animationName } : null; });
      if (!rm || rm.anim !== 'none') failures.push(`Paid-off debts: with "reduce motion" on, the question must not pulse (${JSON.stringify(rm)})`);
    } catch (e) { failures.push('Paid-off debts: reduce-motion check could not finish: ' + e.message.split('\n')[0]); }
    finally { await rctx.close(); }
  }

  /* NM. Night mode is gone (v9.3.0, Chris, Dec 17, 2026: "yea lets work steps 0-4", step 1 of removing the old layer).
     The B6 look is one light look, but the old page still switched to night at 7 PM and the B6 startup script switched
     it back a few milliseconds later. At 11:30 PM, on a client link and on the lender screen: the page never turns night
     on, there is no night/day button, no night switch in the code, and no night rule in the styles. */
  {
    const problems = [];
    for (const q of ['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', '']) {
      const nctx = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US' });
      await nctx.addInitScript(() => {
        const RealDate = Date, late = new RealDate(); late.setHours(23, 30, 0, 0);
        const off = late.getTime() - RealDate.now();
        window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + off); } static now() { return RealDate.now() + off; } };
        window.__night = 0;
        const toggle = DOMTokenList.prototype.toggle, add = DOMTokenList.prototype.add;
        DOMTokenList.prototype.toggle = function (n, f) { if (n === 'dark-mode' && f !== false) window.__night++; return toggle.apply(this, arguments); };
        DOMTokenList.prototype.add = function (...n) { if (n.includes('dark-mode')) window.__night++; return add.apply(this, arguments); };
      });
      const np = await nctx.newPage();
      try {
        await np.goto(PAGE + q); await np.waitForTimeout(800);
        const r = await np.evaluate(() => ({
          night: window.__night, nowDark: document.body.classList.contains('dark-mode'),
          button: !!document.getElementById('mode-toggle'), code: typeof window.applyMode !== 'undefined' || typeof window.isDayTime !== 'undefined',
          css: Array.from(document.querySelectorAll('style')).some((st) => /dark-mode|#mode-toggle/.test(st.textContent)),
        }));
        const where = q ? 'client link' : 'lender screen';
        if (r.night || r.nowDark) problems.push(`${where}: night mode switched on ${r.night} time(s) at 11:30 PM`);
        if (r.button) problems.push(`${where}: the night/day button is still in the page`);
        if (r.code) problems.push(`${where}: the night/day switch (applyMode / isDayTime) is still in the code`);
        if (r.css) problems.push(`${where}: night-mode style rules are still in the page`);
      } catch (e) { problems.push('could not finish: ' + e.message.split('\n')[0]); }
      finally { await nctx.close(); }
    }
    if (problems.length) failures.push('NM. Night mode should be gone — ' + problems.join(' | '));
  }

  /* HG. The old help guide is gone (v9.3.1, Chris, Dec 17, 2026: "yea lets work steps 0-4", step 1 of removing the old
     layer). The "?" has started the tour since Dec 3, 2026; the old 12-page guide (a drawer, about 13 KB of code and 12
     screenshots) was hidden and could no longer be opened. Now: no drawer in the page, no guide code or picture list in
     the file, no guide styles, and the "?" still starts the tour. */
  {
    const problems = [];
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const leftovers = ['helpSteps', 'openHelp', 'closeHelp', 'HELP_IMG', 'help-img/', 'id="help-drawer"', 'id="help-overlay"'].filter((k) => src.includes(k));
    if (leftovers.length) problems.push('still in the file: ' + leftovers.join(', '));
    const gp = await context.newPage(); await gp.setViewportSize({ width: 390, height: 844 });
    try {
      await gp.goto(PAGE + '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah');
      await gp.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
      await gp.evaluate(() => { const o = document.getElementById('client-onboard'); if (o) o.style.display = 'none'; });
      const r = await gp.evaluate(() => ({
        drawer: !!document.getElementById('help-drawer') || !!document.getElementById('help-overlay'),
        css: Array.from(document.querySelectorAll('style')).some((st) => /#help-(drawer|overlay|close)\b|\.help-title\b/.test(st.textContent)),
      }));
      if (r.drawer) problems.push('the drawer is still in the page');
      if (r.css) problems.push('its style rules are still in the page');
      await gp.evaluate(() => {
        const top = document.getElementById('help-btn-top');
        (top && getComputedStyle(top).display !== 'none' ? top : document.getElementById('help-btn')).click();
      });
      await gp.waitForTimeout(500);
      const tour = await gp.evaluate(() => { const t = document.getElementById('b6-tour'); return !!t && !t.hidden; });
      if (!tour) problems.push('the "?" no longer starts the tour');
    } catch (e) { problems.push('could not finish: ' + e.message.split('\n')[0]); }
    finally { await gp.close(); }
    if (problems.length) failures.push('HG. The old help guide should be gone — ' + problems.join(' | '));
  }

  /* FO. The old look's fonts are gone (v9.3.2, Chris, Dec 17, 2026: "yea lets work steps 0-4", step 1 of removing the
     old layer). Bebas Neue, Montserrat and Raleway had 8 font rules, but every B6 screen sets its own fonts, so no text
     used them and no browser fetched them. Now: no font rule for them, and on the client and lender screens (phone and
     computer) no text is set in them, so removing the rules cannot change a letter. */
  {
    const problems = [];
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const rules = [...src.matchAll(/@font-face\s*{[^}]*font-family:\s*'([^']+)'/g)].map((m) => m[1]).filter((f) => /Bebas|Montserrat|Raleway/.test(f));
    if (rules.length) problems.push(rules.length + ' font rule(s) still in the page (' + [...new Set(rules)].join(', ') + ')');
    for (const [q, w] of [['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', 390], ['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', 1280], ['', 390], ['', 1280]]) {
      const fp = await context.newPage(); await fp.setViewportSize({ width: w, height: 900 });
      try {
        await fp.goto(PAGE + q); await fp.waitForTimeout(800);
        const used = await fp.evaluate(() => {
          const out = [];
          for (const e of document.querySelectorAll('body *')) {
            if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
            const fam = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim();
            if (/Bebas|Montserrat|Raleway/.test(fam)) out.push((e.id || String(e.className) || e.tagName).slice(0, 30) + ' (' + fam + ')');
          }
          return out;
        });
        if (used.length) problems.push(`${q ? 'client' : 'lender'} ${w}px: text set in an old-look font: ${used.slice(0, 5).join(', ')}`);
      } catch (e) { problems.push('could not finish: ' + e.message.split('\n')[0]); }
      finally { await fp.close(); }
    }
    if (problems.length) failures.push("FO. The old look's fonts should be gone — " + problems.join(' | '));
  }

  /* CL. One color list (v9.4.0, Chris, Dec 17, 2026: "yea lets work steps 0-4", step 2 section 1). Until v9.3.2 the
     old look's colors (:root and body) were painted over by the B6 brand settings at the end of <head>, so most
     color names were set twice. Now every color name (and radius, shadow and font name) is set once, in
     FONTS + BRAND SETTINGS, and the B6 fonts are declared there too. A white-label lender changes one list. */
  {
    const problems = [];
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const css = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const seen = {};
    for (const m of css.matchAll(/(?:^|[;{\s])(--[a-z0-9-]+)\s*:/g)) seen[m[1]] = (seen[m[1]] || 0) + 1;
    const twice = Object.keys(seen).filter((k) => seen[k] > 1);
    if (twice.length) problems.push('set more than once: ' + twice.join(', '));
    if (!seen['--b6-ink'] || !seen['--navy']) problems.push('the brand list is missing');
    const tokens = src.indexOf('SECTION: FONTS + BRAND SETTINGS'), skin = src.indexOf('<style id="b6-skin">');
    if (tokens < 0 || (skin >= 0 && src.slice(skin).includes('@font-face'))) problems.push('fonts are not declared in FONTS + BRAND SETTINGS');
    if (/html body\s*\{/.test(css)) problems.push('a second "html body" color block is back');
    if (problems.length) failures.push('CL. One color list — ' + problems.join(' | '));
  }

  /* SH. Shared pieces have one rule each (v9.5.0, Chris, Dec 17, 2026: "yea lets work steps 0-4", step 2 section 2).
     The floating "?", the "i" buttons, tip boxes, Edit buttons and sliders were each styled twice: an old rule, then a
     B6 rule at the end of <head> that beat it with !important (and beat colors typed into the buttons themselves).
     Now each has one top-level rule, without !important; the "?" has no style typed into it; no "i" button has its
     own colors; and the old tip-box edge code (clampTooltip, whose placements the B6 rule always overrode) is gone. */
  {
    const problems = [];
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const css = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const top = []; let i = 0;   // top-level rules only (inside @media and the like are skipped)
    while (i < css.length) {
      const open = css.indexOf('{', i); if (open < 0) break;
      const sel = css.slice(i, open).trim();
      let depth = 1, j = open + 1; while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
      if (!sel.startsWith('@')) top.push({ sel: sel.replace(/\s+/g, ' '), body: css.slice(open + 1, j - 1) });
      i = j;
    }
    const pieces = ['#help-btn', '.info-btn', '.info-btn:hover', '.tooltip-popup', '.tooltip-popup::before', '.pencil-btn',
      'input[type="range"]::-webkit-slider-runnable-track', 'input[type="range"]::-webkit-slider-thumb'];
    for (const pc of pieces) {
      const rules = top.filter((r) => r.sel.split(',').map((x) => x.trim()).includes(pc));
      if (rules.length !== 1) problems.push(`${pc}: ${rules.length} rules`);
      if (rules.some((r) => /!important/.test(r.body))) problems.push(`${pc}: uses !important`);
    }
    if (/<button id="help-btn"[^>]*style=/.test(src)) problems.push('the "?" has styles typed into it');
    if ([...src.matchAll(/<button class="info-btn"[^>]*style="[^"]*(background|color)/g)].length) problems.push('an "i" button has its own colors');
    if (/function clampTooltip/.test(src)) problems.push('the old tip-box edge code is still there');
    if (problems.length) failures.push('SH. Shared pieces should have one rule each — ' + problems.join(' | '));
  }

  /* HD. The client header has one rule per piece (v9.5.1, Chris, Dec 17, 2026: "Keep going", step 2 section 3a).
     It carried the old look's styles typed into the page (teal band, gold ring, white text) and the B6 rules beat
     them with 52 !important. Now no piece of the header has a typed-in style, and only three !important are left,
     each beating a stronger rule (the two-column layout rule, body.float-wait's corner "?", and the "?" buttons' own
     display while the tour runs). */
  {
    const problems = [];
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const a = src.indexOf('<div class="client-banner-wrap"'), b = src.indexOf('<!-- PROFILE CHIPS', a);
    if (a < 0 || b < 0) problems.push('header not found');
    else { const typed = (src.slice(a, b).match(/ style="/g) || []).length; if (typed) problems.push(typed + ' piece(s) with typed-in styles'); }
    const css = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const imp = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /client-banner-wrap|#help-btn-top|#client-(tel|email|apply)-link/.test(m[1]))
      .reduce((n, m) => n + (m[2].match(/!important/g) || []).length, 0);
    if (imp > 3) problems.push(imp + ' !important in header rules (expected 3: the two-column span, the hidden corner "?" on wide screens, and hiding both "?" during the tour)');
    if (problems.length) failures.push('HD. The client header should have one rule per piece — ' + problems.join(' | '));
  }

  /* DT. The client DTI section carries no typed-in style that never shows (v9.5.2, Chris, Dec 17, 2026: "Keep going",
     step 2 section 3b, part 1). 48 of its 263 typed-in settings (the old navy panel, gold borders, white text) were
     painted over by B6 rules on every screen and in every state checked (20: phone to wide, pinned, tour, welcome,
     yellow, red, FHA, paid off), so they were removed. This is a ratchet: the count may go down, never up. */
  {
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const a = src.indexOf('<div id="client-thermo-section"'), b = src.indexOf('id="client-sliders-section"', a);
    const n = a < 0 || b < 0 ? -1 : [...src.slice(a, b).matchAll(/ style="([^"]*)"/g)].reduce((t, m) => t + m[1].split(';').filter((d) => d.trim()).length, 0);
    if (n < 0) failures.push('DT. The client DTI section was not found');
    else if (n > 2) failures.push(`DT. The client DTI section has ${n} typed-in style settings; it had 2 after DTI card part 4 (v9.5.7) and may only go down`);
    /* part 2 (v9.5.3): its B6 rules' !important, 66 -> 46 (20 flags that beat nothing, in any of 20 states, are gone).
       part 3 (v9.5.4): 46 -> 36. Comments are left out of the count from here on (a kept !important now has a comment
       that names what it beats); the block had no such comment before, so the earlier numbers stand.
       DTI card part 2 (v9.5.5, Dec 18, 2026): 188 -> 161 typed-in settings, 36 -> 26 !important.
       DTI card part 3, the tiles (v9.5.6, Dec 18, 2026): 161 -> 25 typed-in settings, 26 -> 7 !important.
       DTI card part 4, the "based on" strip and hidden helpers (v9.5.7, Dec 18, 2026): 25 -> 2 typed-in settings (the
       two notes the code shows by clearing their style); their flags sit in the screen-size blocks, counted by DC. */
    const ra = src.indexOf('── The DTI section, pinned or not'), rb = src.indexOf('── Everything below: each control is its own card', ra);
    const imp = ra < 0 || rb < 0 ? -1 : (src.slice(ra - 3, rb).replace(/\/\*[\s\S]*?\*\//g, '').match(/!important/g) || []).length;
    if (imp < 0) failures.push('DT. The B6 rules for the client DTI section were not found');
    else if (imp > 7) failures.push(`DT. The client DTI section's B6 rules have ${imp} !important; 7 after DTI card part 3 (v9.5.6), may only go down`);
  }

  /* DC. The DTI card has one rule per piece, a part at a time (Chris, Dec 17, 2026: "4 publishes (Recommended)",
     "Yes, build part 1"; step 2 section 3b part 3). v9.5.4 is the frame and the two DTI numbers. Their small look (the
     bar pinned to the top of a phone) was typed into the page, the old navy pinned bar was still in the base styles,
     and the B6 rules beat both with !important (30 on these pieces). Now none of these pieces has a typed-in style,
     each has one rule for its small look, the navy bar's rules for them are gone, and 8 !important are left, all on
     the frame and all commented: 7 on the pinned frame (they hold for the instant a wide screen is pinned, which
     tools/check-states-same.js measures in its two "pin-instant" states) and the wide-screen column. The DTI numbers
     have none. The later parts (bar, message, payment box, tiles, "based on" strip) add their pieces here. */
  {
    const problems = [];
    const src = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const a = src.indexOf('<div id="client-thermo-section"'), b = src.indexOf('<!-- Bar -->', a);
    if (a < 0 || b < 0) problems.push('the frame and the DTI numbers were not found in the page');
    else { const typed = (src.slice(a, b).match(/ style="/g) || []).length; if (typed) problems.push(typed + ' piece(s) with typed-in styles'); }
    const css = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const all = [], top = [];   // every rule, and the top-level ones (not inside @media)
    const walk = (text, inside) => { let k = 0;
      while (k < text.length) { const open = text.indexOf('{', k); if (open < 0) break;
        const sel = text.slice(k, open).trim().replace(/\s+/g, ' ');
        let depth = 1, j = open + 1; while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
        const body = text.slice(open + 1, j - 1);
        if (sel.startsWith('@media') || sel.startsWith('@supports')) walk(body, true);
        else if (!sel.startsWith('@')) { all.push({ sel, body }); if (!inside) top.push({ sel, body }); }
        k = j; } };
    walk(css, false);
    const list = (sel) => sel.split(/,(?![^(]*\))/).map((x) => x.trim());
    const subject = (one) => one.split(/\s*[>+~]\s*|\s+/).pop();
    const isPiece = (one) => (/client-thermo-section/.test(one) && /^(#client-thermo-section(\.is-sticky|:not\(\.is-sticky\))?|\.b6-dti|\.b6-dti-(row|front|back|divider)|\.dti-label-text|#client-(front|back)-dti)$/.test(subject(one)))
      || /^#client-(front|back)-dti$/.test(one);
    const mine = all.filter((r) => list(r.sel).some(isPiece));
    if (!mine.length) problems.push('no rules found for the frame and the DTI numbers');
    const imp = mine.reduce((n, r) => n + (r.body.match(/!important/g) || []).length, 0);
    if (imp > 8) problems.push(imp + ' !important on the frame and the DTI numbers (expected 8: seven on the pinned frame, one for the wide-screen column)');
    const numbers = mine.filter((r) => list(r.sel).some((one) => isPiece(one) && !/^#client-thermo-section/.test(subject(one))));
    const impNumbers = numbers.reduce((n, r) => n + (r.body.match(/!important/g) || []).length, 0);
    if (impNumbers) problems.push(impNumbers + ' !important on the two DTI numbers (expected none)');
    if (mine.some((r) => /#1B3A6B|var\(--yellow\)|rgba\(255,\s*255,\s*255/i.test(r.body) || /:\s*#fff\s*(!important)?\s*(;|$)/i.test(r.body))) problems.push('the old navy pinned bar (navy, gold or white-on-navy) is back in these rules');
    for (const pc of ['#client-thermo-section', '#client-thermo-section.is-sticky', '#client-thermo-section > .b6-dti', '#client-thermo-section .b6-dti-row',
      '#client-thermo-section .b6-dti-front', '#client-thermo-section .b6-dti-back', '#client-thermo-section .b6-dti-divider', '#client-thermo-section .dti-label-text', '#client-front-dti', '#client-back-dti']) {
      const n = top.filter((r) => list(r.sel).includes(pc)).length;
      if (n !== 1) problems.push(`${pc}: ${n} top-level rules (expected 1)`);
    }
    if (problems.length) failures.push('DC. The DTI card should have one rule per piece (frame and DTI numbers) — ' + problems.join(' | '));

    /* Part 2 of 4 (v9.5.5, Chris, Dec 18, 2026: "Yes, build part 2 (Recommended)"): the bar, its two limit ticks (hidden,
       but b6-boot reads where they sit), the message under the bar and the payment box. Their 27 typed-in settings are
       now rules, and the !important that only beat them (and the old white-on-navy payment total) are gone: 17 on the
       whole page. Left out: the rules shared with the lender screen under "THE DTI BAR" (they go when the page's code
       stops painting the bar), and the one commented !important that keeps the pinned payment label dark over the
       tiles' gray rule (it goes with the tiles, part 3). */
    const p2 = [];
    for (const id of ['client-thermo-track', 'client-thermo-fill', 'client-warn-tick', 'client-max-tick', 'client-status-badge', 'client-housing-total-row', 'client-housing-label', 'client-housing-total']) {
      const tag = (src.match(new RegExp('<[a-z]+[^<>]*\\sid="' + id + '"[^<>]*>')) || [''])[0];
      if (!tag) p2.push(id + ' not found in the page'); else if (/\sstyle="/.test(tag)) p2.push('#' + id + ' has a typed-in style');
    }
    const own = (r) => !/#lender-/.test(r.sel);
    const P2 = /^#client-(thermo-track|thermo-fill|warn-tick|max-tick|status-badge|housing-total-row|housing-label|housing-total)$/;
    const p2rules = all.filter((r) => own(r) && list(r.sel).some((one) => P2.test(subject(one))));
    const p2imp = p2rules.reduce((n, r) => n + (r.body.match(/!important/g) || []).length, 0);
    if (p2imp > 0) p2.push(p2imp + ' !important on the bar, message and payment box (expected none since part 3, v9.5.6)');
    for (const pc of ['#client-thermo-track', '#client-thermo-fill', '#client-warn-tick', '#client-max-tick', '#client-status-badge',
      '#client-housing-total-row', '#client-housing-total', '#client-thermo-section.is-sticky #client-housing-label']) {
      const n = top.filter((r) => own(r) && list(r.sel).includes(pc)).length;
      if (n !== 1) p2.push(`${pc}: ${n} top-level rules (expected 1)`);
    }
    if (all.some((r) => list(r.sel).some((one) => /\.is-sticky #client-housing-(total|total-row)$/.test(one)))) p2.push('a pinned-only rule for the payment total or its box is back (the old white-on-navy total or the old pinned padding)');
    if (p2.length) failures.push('DC. The DTI bar, message and payment box should have one rule each (part 2) — ' + p2.join(' | '));

    /* Part 3 of 4 (v9.5.6, Chris, Dec 18, 2026: "Yes, build part 3 (Recommended)"): the payment tiles. Their 138 typed-in
       settings (the small pinned look) are rules now, and the 24 !important that beat them in the big card, the screen-size
       blocks and the pinned payment label are gone. Two typed-in "display:none" stay, on the rental line and the FHA/USDA
       note: the page's code shows them by clearing that style (C3). Two color rules that never showed (a red shortfall,
       a green "No MI") were removed so the look stays the same; whether to bring them back is Chris's call. */
    const p3 = [];
    const ga = src.indexOf('<div id="client-compact-grid"'), gb = src.indexOf('<!-- Status -->', ga);
    if (ga < 0 || gb < 0) p3.push('the tiles were not found in the page');
    else {
      for (const m of src.slice(ga, gb).matchAll(/<([a-z]+)([^<>]*?)\sstyle="([^"]*)"/g)) {
        const id = (m[2].match(/id="([^"]+)"/) || [])[1] || m[1];
        if (!(/^(cbr-rental-detail-row|cbr-ufmip-note)$/.test(id) && /^display:\s*none;?$/.test(m[3].trim()))) p3.push(id + ' has a typed-in style (' + m[3] + ')');
      }
    }
    const P3 = (one) => /client-compact-grid|b6-tile|#cbr-|#client-housing-label/.test(one) && !/^\.cbr-row/.test(one);
    const p3rules = all.filter((r) => list(r.sel).some(P3));
    const p3imp = p3rules.reduce((n, r) => n + (r.body.match(/!important/g) || []).length, 0);
    if (p3imp) p3.push(p3imp + ' !important on the tiles (expected none)');
    for (const pc of ['#client-thermo-section #client-compact-grid', '#client-thermo-section .b6-tile', '#client-thermo-section .b6-tile > span:first-child',
      '#client-thermo-section .b6-tile > span:last-child', '#cbr-shortfall-row', '#cbr-no-pmi-row', '#cbr-pmi-badge']) {
      const n = top.filter((r) => list(r.sel).includes(pc)).length;
      if (n !== 1) p3.push(`${pc}: ${n} top-level rules (expected 1)`);
    }
    if (p3.length) failures.push('DC. The payment tiles should have one rule per piece and no !important (part 3) — ' + p3.join(' | '));

    /* Part 4 of 4 (v9.5.7, Chris, Dec 18, 2026: "Yes, build part 4 (Recommended)"): the "Your scenario is based on" strip
       (on phones under the card; b6-boot moves it into the card on wide screens), the spacer under the section, and the
       two hidden helpers the code writes into. Their 23 typed-in settings are rules now, and the 14 !important that only
       beat them are gone: the strip's two on phones, eleven in the wide-screen and short-laptop blocks, the spacer's one.
       Left: the 6 on the pills (the page's code types a pill look onto each one; C3), each block commented. */
    const p4 = [];
    for (const [what, re] of [['the strip', /<div class="b6-basis"[^<>]*>/], ['its heading', /<div class="b6-basis-head"[^<>]*>/],
      ['the pill row', /<div id="client-chips"[^<>]*>/], ['its note', /<div class="b6-basis-note"[^<>]*>/], ['the spacer', /<div id="client-thermo-spacer"[^<>]*>/],
      ['the warn zone', /<span id="client-warn-zone"[^<>]*>/], ['the hidden total', /<span id="cbr-total"[^<>]*>/]]) {
      const tag = (src.match(re) || [''])[0];
      if (!tag) p4.push(what + ' not found in the page'); else if (/\sstyle="/.test(tag)) p4.push(what + ' has a typed-in style');
    }
    const P4 = (one) => /\.b6-basis|#client-chips|#client-thermo-spacer|#client-warn-zone|#cbr-total$/.test(one);
    const pills = (one) => /#client-chips > span$/.test(one);
    const p4rules = all.filter((r) => list(r.sel).some(P4));
    const p4imp = p4rules.filter((r) => !list(r.sel).every(pills)).reduce((n, r) => n + (r.body.match(/!important/g) || []).length, 0);
    if (p4imp) p4.push(p4imp + ' !important on the strip, spacer or helpers (expected none; only the pills keep theirs)');
    const pillImp = p4rules.filter((r) => list(r.sel).every(pills)).reduce((n, r) => n + (r.body.match(/!important/g) || []).length, 0);
    if (pillImp > 6) p4.push(pillImp + ' !important on the pills (expected at most 6)');
    for (const pc of ['.b6-basis', '.b6-basis-head', '#client-chips', '.b6-basis-note', '#client-thermo-spacer', '#client-warn-zone', '#cbr-total']) {
      const n = top.filter((r) => list(r.sel).includes(pc)).length;
      if (n !== 1) p4.push(`${pc}: ${n} top-level rules (expected 1)`);
    }
    if (p4.length) failures.push('DC. The "based on" strip, spacer and hidden helpers should have one rule each (part 4) — ' + p4.join(' | '));
  }

  /* CO. Two lines keep their own color (v9.5.8, Chris, Dec 18, 2026: "Color them (mockup first)", "Build it as shown").
     They were meant to be green and red from the start, but the gray rule for every row always beat them. With 20% down
     and a rental that costs more than 75% of its rent, "No MI" must be green (--b6-good-text) and the shortfall's name and
     amount red (--b6-over-text), before scrolling and in the pinned bar. */
  {
    const problems = [];
    const pg = await context.newPage(); await pg.setViewportSize({ width: 390, height: 844 });
    await pg.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
    try {
      await pg.goto(PAGE + '?client=1&pp=400000&dp=20&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&ren=1&grn=1500&pit=2500&nm=Test');
      await pg.waitForFunction(() => document.getElementById('client-back-dti') && document.getElementById('client-back-dti').textContent.trim() !== '—');
      for (const pinned of [false, true]) {
        if (pinned) { await pg.evaluate(() => window.scrollTo(0, 1100)); await pg.waitForTimeout(600); }
        const m = await pg.evaluate(() => {
          const want = (v) => { const d = document.createElement('div'); d.style.color = 'var(' + v + ')'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
          const col = (sel) => { const e = document.querySelector(sel); return e && getComputedStyle(e).display !== 'none' ? getComputedStyle(e).color : 'hidden'; };
          const sticky = document.getElementById('client-thermo-section').classList.contains('is-sticky');
          return { sticky, good: want('--b6-good-text'), over: want('--b6-over-text'), noMI: col('#cbr-no-pmi-row > span'), name: col('#cbr-shortfall-row > span:first-child'), amt: col('#cbr-shortfall') };
        });
        const where = pinned ? 'pinned bar' : 'big card';
        if (pinned && !m.sticky) problems.push('the bar did not pin');
        if (m.noMI !== m.good) problems.push(`${where}: "No MI" is ${m.noMI}, expected green ${m.good}`);
        if (m.name !== m.over) problems.push(`${where}: "Rental Shortfall" is ${m.name}, expected red ${m.over}`);
        if (m.amt !== m.over) problems.push(`${where}: the shortfall amount is ${m.amt}, expected red ${m.over}`);
      }
    } catch (e) { problems.push(String(e.message || e)); }
    await pg.close();
    if (problems.length) failures.push('CO. "No MI" should be green and the rental shortfall red — ' + problems.join(' | '));
  }

  /* TO. Leave property tax out (v9.7.0, Chris, Dec 20, 2026: "lets give me option on lender screen to omit taxes for any
     borrowe"; on the borrower's DTI he chose "Hide DTI until tax is added"). A switch in the lender's Tax & Insurance card.
     ON: a link can be made with no county and no tax number; the link carries nt=1 and no county, tax rate or tax amount
     (even when a county is picked or a tax is typed in); the lender's own tax line says it is left out and his payment has
     no tax in it. OFF: everything is as before. The borrower who opens an nt=1 link sees the payment WITHOUT property tax,
     plainly labeled, with sliders that move and no DTI. Typing a tax amount brings back the full payment and the DTI;
     clearing it goes back. Save Scenario stays refused until a tax is in, and the Share text never says taxes are
     included. A link without nt=1 is untouched (no county still waits for a location), and nt=1 does nothing once the
     link has a county or a tax amount. */
  {
    const problems = [];
    const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
    const BASE = { loanType: 'CONV', purchasePrice: 400000, downPct: 5, termYears: 30, rate: 7, income: 11000, otherDebts: 800,
      homestead: true, ficoVal: 760, countyMillRate: null, taxOverride: null };
    const noTax = reference(BASE);                                    // the payment with no property tax in it
    const noTax500 = reference({ ...BASE, purchasePrice: 500000 });
    const with300 = reference({ ...BASE, taxOverride: 300 });
    const lp = await context.newPage(); const cp = await context.newPage();
    lp.on('pageerror', (e) => problems.push('lender page error: ' + e.message));
    cp.on('pageerror', (e) => problems.push('client page error: ' + e.message));
    try {
      /* --- lender screen --- */
      await lp.goto(PAGE);
      await lp.waitForFunction(() => typeof calcAll === 'function' && typeof S === 'object');
      const L = await lp.evaluate(() => {
        const t = (id) => { const e = document.getElementById(id); return e ? e.textContent.trim() : null; };
        const shown = (id) => { const e = document.getElementById(id); return !!e && e.checkVisibility(); };
        const sw = document.getElementById('tax-omit-toggle');
        const out = { hasSwitch: !!sw };
        if (!sw) return out;
        const flip = (on) => { sw.checked = on; sw.dispatchEvent(new Event('change', { bubbles: true })); };
        const link = () => new URL(buildClientUrl()).search;
        Object.assign(S, { clientName: 'Test', priceTouched: true, downTouched: true, debtsTouched: true, purchasePrice: 400000, downPct: 5, rate: 7, income: 11000, otherDebts: 800 });
        refreshAll();
        out.startsOff = sw.checked === false && S.taxOmit === false;
        out.offAllowed = validateSetup();                              // no county, switch off: refused, as before
        flip(true);
        out.onAllowed = validateSetup();
        out.askGone = !document.getElementById('location-required-msg');
        out.link = link();
        out.tax = t('tax-val'); out.badge = t('tax-badge'); out.lbrTax = t('lbr-tax'); out.housing = t('lbr-housing');
        out.note = t('tax-omit-note') || ''; out.noteShown = shown('tax-omit-note');
        Object.assign(S, { countyName: 'Pinellas', countyMillRate: 17.43 }); refreshAll();
        out.linkCounty = link(); out.badgeCounty = t('tax-badge'); out.housingCounty = t('lbr-housing');
        S.taxOverride = 250; refreshAll();
        out.linkTyped = link(); out.housingTyped = t('lbr-housing');
        S.taxOverride = null;
        flip(false);
        out.linkOff = link(); out.taxOff = t('tax-val'); out.badgeOff = t('tax-badge'); out.noteShownOff = shown('tax-omit-note');
        S.taxOmit = true; refreshAll(); out.boxFollowsOn = sw.checked === true;      // a redraw keeps the switch and the setting in step
        mcApply(mcBlank()); out.resetByNewClient = S.taxOmit === false && sw.checked === false;   // a new or loaded client starts with tax included
        return out;
      });
      if (!L.hasSwitch) problems.push('lender: there is no "Leave property tax out" switch (tax-omit-toggle)');
      else {
        const has = (search, k) => new URLSearchParams(search).has(k);
        if (!L.startsOff) problems.push('lender: the switch should start OFF');
        if (L.offAllowed !== false) problems.push('lender: with the switch OFF and no county a link must still be refused');
        if (L.onAllowed !== true || !L.askGone) problems.push(`lender: with the switch ON a link should be allowed with no county (allowed ${L.onAllowed}, county message gone ${L.askGone})`);
        if (new URLSearchParams(L.link).get('nt') !== '1' || has(L.link, 'mr') || has(L.link, 'tax') || has(L.link, 'cn')) problems.push(`lender: the link should carry nt=1 and no county or tax (${L.link})`);
        if (L.tax !== '\u2014' || !/left out/i.test(L.badge || '') || L.lbrTax !== '\u2014') problems.push(`lender: the tax line should read "\u2014" with a "Left out" tag (${L.tax} / ${L.badge} / payment row ${L.lbrTax})`);
        if (L.housing !== money(noTax.housingPayment)) problems.push(`lender: the payment should be ${money(noTax.housingPayment)} with no tax in it, shows ${L.housing}`);
        if (!L.noteShown || !/property tax/i.test(L.note)) problems.push(`lender: a note should say the numbers leave out property tax (shown ${L.noteShown}: "${L.note}")`);
        if (new URLSearchParams(L.linkCounty).get('nt') !== '1' || has(L.linkCounty, 'mr') || has(L.linkCounty, 'cn') || !/left out/i.test(L.badgeCounty || '') || L.housingCounty !== money(noTax.housingPayment)) problems.push(`lender: with a county picked and the switch ON, tax must still be left out (${L.linkCounty} / ${L.badgeCounty} / ${L.housingCounty})`);
        if (has(L.linkTyped, 'tax') || L.housingTyped !== money(noTax.housingPayment)) problems.push(`lender: with a tax typed in and the switch ON, tax must still be left out (${L.linkTyped} / ${L.housingTyped})`);
        if (has(L.linkOff, 'nt') || new URLSearchParams(L.linkOff).get('mr') !== '17.43' || L.badgeOff !== 'EST' || !/^\$[\d,]+\/mo$/.test(L.taxOff || '') || L.noteShownOff) problems.push(`lender: switching OFF should bring the county estimate back (${L.linkOff} / ${L.taxOff} ${L.badgeOff} / note still shown ${L.noteShownOff})`);
        if (!L.boxFollowsOn) problems.push('lender: after a redraw the switch should match the setting');
        if (!L.resetByNewClient) problems.push('lender: loading or starting a client should turn the switch back OFF');
      }

      /* --- borrower screen --- */
      const Q = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&nm=Test&ts=' + encodeURIComponent(FIXED_DATE);
      const open = async (extra) => {
        await cp.goto(PAGE + Q + extra);
        await cp.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('client-back-dti'));
        await cp.waitForTimeout(250);
      };
      const read = () => cp.evaluate(() => {
        const t = (id) => { const e = document.getElementById(id); return e ? e.textContent.trim().replace(/\s+/g, ' ') : null; };
        const sl = document.getElementById('client-price');
        return { back: t('client-back-dti'), front: t('client-front-dti'), badge: t('client-status-badge'), fill: document.getElementById('client-thermo-fill').style.width,
          label: t('client-housing-label'), total: t('client-housing-total'), pi: t('cbr-pi'), taxTile: t('cbr-tax'), taxBox: t('client-tax-val'),
          locked: document.getElementById('client-sliders-section').classList.contains('sliders-locked'), pointer: getComputedStyle(sl).pointerEvents };
      });
      const set = (id, v) => cp.evaluate(async ({ id, v }) => {
        const el = document.getElementById(id); el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 80));
        const m = document.getElementById('pmi-drift-modal'); if (m) m.style.display = 'none';
      }, { id, v });
      const share = () => cp.evaluate(async () => {
        let shared = null; navigator.share = (d) => { shared = d; return Promise.resolve(); };
        document.getElementById('btn-share-scenario').click(); await new Promise((r) => setTimeout(r, 120));
        return shared || {};
      });
      const pending = (s) => s.back === '\u2014' && s.front === '\u2014' && /before property tax/i.test(s.label || '');

      await open('&nt=1');
      const A = await read();
      if (A.back !== '\u2014' || A.front !== '\u2014') problems.push(`borrower: DTI must stay hidden until a tax is added (back ${A.back}, front ${A.front})`);
      if (!/property tax/i.test(A.badge || '') || /location/i.test(A.badge || '')) problems.push(`borrower: the message under the bar should ask for property tax, says "${A.badge}"`);
      if (A.total !== money(noTax.housingPayment) || !/before property tax/i.test(A.label || '')) problems.push(`borrower: should show ${money(noTax.housingPayment)} labeled as before property tax, shows ${A.total} "${A.label}"`);
      if (A.pi !== money(noTax.pi) || A.taxTile !== 'Left out' || A.taxBox !== 'Not added yet') problems.push(`borrower: tiles should show P&I ${money(noTax.pi)} and property tax "Left out" / "Not added yet" (${A.pi} / ${A.taxTile} / ${A.taxBox})`);
      {   // on the smallest phone the words fit their tile and the payment box (nothing runs past an edge)
        await cp.setViewportSize({ width: 320, height: 700 }); await cp.waitForTimeout(150);
        const fit = await cp.evaluate(() => {
          const v = document.getElementById('cbr-tax'), tile = v.parentElement, cs = getComputedStyle(tile);
          const row = document.getElementById('client-housing-total-row');
          const box = document.getElementById('client-tax-val').parentElement;
          return { need: Math.ceil(v.getBoundingClientRect().width), room: Math.floor(tile.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), rowSpill: row.scrollWidth - row.clientWidth,
            boxSpill: box.scrollWidth - box.clientWidth, sideways: document.documentElement.scrollWidth - window.innerWidth };
        });
        if (fit.need > fit.room || fit.rowSpill > 0) problems.push(`borrower: on a 320px phone "Left out" needs ${fit.need}px and has ${fit.room}px; the payment box spills by ${fit.rowSpill}px`);
        /* Not checked here: whether "Not added yet" and its tag share one line. That depends on the font, and this test page
           (a file, not the site) draws with whatever font the test machine has. GitHub's machine has a wider one and wraps
           the tag to a second line, which is fine. With the site's own fonts it is one line at 320px with 10px to spare
           (measured Dec 20, 2026 on a copy served with the fonts). What must hold everywhere: nothing runs past an edge. */
        if (fit.boxSpill > 0 || fit.sideways > 0) problems.push(`borrower: on a 320px phone the tax box spills by ${fit.boxSpill}px, the page scrolls sideways by ${fit.sideways}px`);
        await cp.setViewportSize({ width: 1280, height: 720 }); await cp.waitForTimeout(100);
      }
      if (A.locked || A.pointer === 'none') problems.push('borrower: the sliders must not be frozen on a tax-left-out link');
      if (A.fill !== '0%') problems.push(`borrower: the DTI bar should be empty while DTI is hidden (width ${A.fill})`);

      await set('client-price', 500000);
      const B = await read();
      if (B.total !== money(noTax500.housingPayment) || B.back !== '\u2014') problems.push(`borrower: at $500,000 the no-tax payment should be ${money(noTax500.housingPayment)} with DTI still hidden (${B.total} / ${B.back})`);
      await set('client-price', 400000);

      const sentBefore = outsideCalls.filter((u) => /send-scenario/.test(u)).length;
      const saveMsg = await cp.evaluate(async () => {
        document.getElementById('save-email').value = 'test@example.com';
        document.getElementById('save-label').value = 'Test';
        document.getElementById('save-address').value = '1 Main St';
        document.getElementById('btn-save-scenario').click(); await new Promise((r) => setTimeout(r, 200));
        return document.getElementById('save-error').textContent;
      });
      if (!/property tax/i.test(saveMsg) || /location above/i.test(saveMsg) || outsideCalls.filter((u) => /send-scenario/.test(u)).length !== sentBefore) problems.push(`borrower: Save should be refused with a plain "add property tax" message (message: "${saveMsg}")`);

      const s1 = await share();
      if (!s1.text || /including taxes/i.test(s1.text) || !/before property tax/i.test(s1.text) || !s1.text.includes(money(noTax.housingPayment) + '/mo')) problems.push(`borrower: the Share text must say the payment is before property tax (${JSON.stringify(s1.text)})`);
      if (!s1.url || new URL(s1.url).searchParams.get('nt') !== '1' || new URL(s1.url).searchParams.has('tax')) problems.push(`borrower: the shared link should still be a tax-left-out link (${s1.url})`);

      await set('client-tax-override', 300);
      const C = await read();
      if (C.back !== with300.backDTI.toFixed(3) + '%' || C.front !== with300.frontDTI.toFixed(3) + '%') problems.push(`borrower: with $300 typed in, DTI should be ${with300.frontDTI.toFixed(3)}% / ${with300.backDTI.toFixed(3)}% (shows ${C.front} / ${C.back})`);
      if (C.total !== money(with300.housingPayment) || C.label !== 'Total Monthly Housing Payment' || C.taxTile !== '$300' || /property tax/i.test(C.badge || '')) problems.push(`borrower: with $300 typed in, the full payment should show (${C.total} "${C.label}" tax ${C.taxTile}, message "${C.badge}")`);
      const s2 = await share();
      if (!s2.text || !/including taxes/i.test(s2.text) || !s2.url || new URL(s2.url).searchParams.get('tax') !== '300') problems.push(`borrower: once a tax is in, the Share text and link should include it (${JSON.stringify(s2.text)} / ${s2.url})`);
      if (s2.url) {            // the shared link reopens the same full screen
        await cp.goto(s2.url); await cp.waitForFunction(() => document.getElementById('client-back-dti')); await cp.waitForTimeout(250);
        const C2 = await read();
        if (C2.back !== C.back || C2.total !== C.total) problems.push(`borrower: the shared link should reopen the same numbers (${C2.total} / ${C2.back})`);
        await open('&nt=1'); await set('client-tax-override', 300);
      }
      await cp.evaluate(async () => { document.getElementById('client-tax-override-clear').click(); await new Promise((r) => setTimeout(r, 80)); });
      const D = await read();
      if (!pending(D) || D.total !== money(noTax.housingPayment)) problems.push(`borrower: clearing the typed tax should go back to the before-tax view (${D.total} "${D.label}" / ${D.back})`);

      // a Florida ZIP or county works too: picking Pinellas brings the county estimate, the full payment and the DTI
      const picked = await cp.evaluate(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms || 80));
        const cs = document.getElementById('client-county-search'); cs.value = 'Pinel'; cs.dispatchEvent(new Event('input', { bubbles: true })); await wait();
        const opt = [...document.querySelectorAll('#client-county-dropdown *')].find((e) => e.children.length === 0 && /Pinellas/.test(e.textContent));
        if (opt) opt.click(); await wait(200);
        return !!opt;
      });
      const P = await read();
      const withCounty = reference({ ...BASE, countyMillRate: 17.43 });
      if (!picked || P.back !== withCounty.backDTI.toFixed(3) + '%' || P.total !== money(withCounty.housingPayment) || P.label !== 'Total Monthly Housing Payment' || P.taxTile !== money(withCounty.monthlyTax)) problems.push(`borrower: picking Pinellas County should bring the estimate and the DTI (picked ${picked}: ${P.total} "${P.label}" tax ${P.taxTile} / ${P.back})`);

      await open('');                                   // no nt: an old no-county link still waits for a location
      const E = await read();
      if (E.badge !== 'Enter your location to get started' || E.total !== '\u2014' || !E.locked) problems.push(`a link without nt=1 must be untouched (${E.total} / "${E.badge}" / frozen ${E.locked})`);

      await open('&cn=Pinellas&mr=17.43'); const F0 = await read();
      await open('&nt=1&cn=Pinellas&mr=17.43'); const F1 = await read();
      if (F0.back === '\u2014' || F1.back !== F0.back || F1.total !== F0.total || F1.label !== 'Total Monthly Housing Payment') problems.push(`nt=1 must do nothing once the link has a county (${F1.total} / ${F1.back} vs ${F0.total} / ${F0.back})`);
      await open('&nt=1&tax=250'); const G = await read();
      if (G.back === '\u2014' || G.label !== 'Total Monthly Housing Payment' || G.taxTile !== '$250') problems.push(`nt=1 must do nothing once the link has a tax amount (${G.total} "${G.label}" / ${G.back})`);
    } catch (e) { problems.push(String(e.message || e)); }
    await lp.close(); await cp.close();
    if (problems.length) failures.push('TO. Leave property tax out — ' + problems.join(' | '));
  }

  /* TF. A tax amount with no Florida county follows the price, and the sliders are not frozen (v9.8.0, Chris, Dec 20, 2026:
     "Yes, build it next", then on the card "Scale it with the price"). Found Dec 20 with a real click on the live page: a
     link with a typed tax amount and no county (what he sends for a home in another state) showed the payment but froze
     every slider under "enter your ZIP or county first"; and a price move wipes a typed tax, which with no county left
     nothing. Now, with no county: the sliders work once a tax amount is in; a price move keeps the same percent of the
     price and tags it EST; back at its own price it is the original amount, ACTUAL; the shared link carries the original
     amount plus its price (tqp) and reopens the same screen; a borrower-typed amount belongs to the price it was typed at;
     Clear goes back to the lender's amount. Unchanged: with a county a price move drops the typed tax for the county
     estimate; a link with no county and no tax still waits for a location with frozen sliders (B9). */
  {
    const problems = [];
    const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
    const BASE = { loanType: 'CONV', purchasePrice: 400000, downPct: 5, termYears: 30, rate: 7, income: 11000, otherDebts: 800,
      homestead: true, ficoVal: 760, countyMillRate: null, taxOverride: 250 };
    const R = (o) => reference({ ...BASE, ...o });
    const at400 = R({}), at500 = R({ purchasePrice: 500000, taxOverride: 312.5 }), typed500 = R({ purchasePrice: 500000, taxOverride: 300 }),
      typed400 = R({ taxOverride: 240 }), county500 = R({ purchasePrice: 500000, taxOverride: null, countyMillRate: 17.43 }), omit500 = R({ purchasePrice: 500000, taxOverride: 375 });
    const pct = (r) => r.backDTI.toFixed(3) + '%';
    const pg = await context.newPage();
    pg.on('pageerror', (e) => problems.push('page error: ' + e.message));
    try {
      const Q = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&nm=Test&ts=' + encodeURIComponent(FIXED_DATE);
      const settle = async () => { await pg.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('client-back-dti')); await pg.waitForTimeout(250); };
      const open = async (extra) => { await pg.goto(PAGE + Q + extra); await settle(); };
      const read = () => pg.evaluate(() => {
        const t = (id) => { const e = document.getElementById(id); return e ? e.textContent.trim().replace(/\s+/g, ' ') : null; };
        const sec = document.getElementById('client-sliders-section');
        return { back: t('client-back-dti'), total: t('client-housing-total'), badge: t('client-status-badge'), ask: t('location-ask'),
          tax: t('client-tax-val'), tag: t('client-tax-badge'), tile: t('cbr-tax'), locked: sec.classList.contains('sliders-locked'),
          frozen: ['client-price', 'client-down', 'client-hoa'].filter((id) => getComputedStyle(document.getElementById(id)).pointerEvents === 'none'),
          termFrozen: getComputedStyle(document.querySelector('.client-term-btn')).pointerEvents === 'none' };
      });
      const set = (id, v) => pg.evaluate(async ({ id, v }) => {
        const el = document.getElementById(id); el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((r) => setTimeout(r, 80));
        const m = document.getElementById('pmi-drift-modal'); if (m) m.style.display = 'none';
      }, { id, v });
      const clear = () => pg.evaluate(async () => { document.getElementById('client-tax-override-clear').click(); await new Promise((r) => setTimeout(r, 80)); });
      const shareUrl = () => pg.evaluate(async () => {
        let shared = null; navigator.share = (d) => { shared = d; return Promise.resolve(); };
        document.getElementById('btn-share-scenario').click(); await new Promise((r) => setTimeout(r, 120));
        return (shared || {}).url || '';
      });
      const want = (label, s, ref, tax, tag) => {
        if (s.total !== money(ref.housingPayment) || s.back !== pct(ref) || s.tax !== tax || s.tag !== tag) problems.push(`${label}: want ${money(ref.housingPayment)} / ${pct(ref)} with tax ${tax} ${tag}; shows ${s.total} / ${s.back} with tax ${s.tax} ${s.tag}`);
      };

      await open('&tax=250');                       // the lender's tax amount, no county
      const A = await read();
      want('lender tax, no county, at his price', A, at400, '$250/mo', 'ACTUAL');
      if (A.locked || A.frozen.length || A.termFrozen) problems.push(`with a tax amount in, no slider may be frozen (frozen: ${A.frozen.join(', ') || 'none'}, term buttons ${A.termFrozen}, locked ${A.locked})`);
      if (/first/i.test(A.ask || '')) problems.push(`with a tax amount in, the line above the ZIP boxes must not ask for a location "first" ("${A.ask}")`);
      await set('client-price', 500000);
      const B = await read();
      want('price moved to $500,000', B, at500, '$313/mo', 'EST');
      if (B.tile !== '$313' || B.locked) problems.push(`at $500,000 the tile should read $313 and nothing should freeze (tile ${B.tile}, locked ${B.locked})`);
      const u1 = await shareUrl(); const q1 = u1 ? new URL(u1).searchParams : new URLSearchParams();
      if (q1.get('tax') !== '250' || q1.get('tqp') !== '400000' || q1.get('pp') !== '500000') problems.push(`the shared link should carry the original $250 and its $400,000 price (${u1})`);
      if (u1) { await pg.goto(u1); await settle(); want('shared link reopened', await read(), at500, '$313/mo', 'EST'); }
      await set('client-price', 400000);
      const C = await read();
      want('back at his price', C, at400, '$250/mo', 'ACTUAL');
      const u2 = await shareUrl();
      if (!u2 || new URL(u2).searchParams.has('tqp') || new URL(u2).searchParams.get('tax') !== '250') problems.push(`at his own price the shared link needs no tqp (${u2})`);

      await set('client-price', 500000); await set('client-tax-override', 300);   // the borrower types an amount at $500,000
      want('borrower typed $300 at $500,000', await read(), typed500, '$300/mo', 'ACTUAL');
      await set('client-price', 400000);
      want('then moved to $400,000', await read(), typed400, '$240/mo', 'EST');
      await clear();                                // Clear: back to the lender's amount
      want('Clear goes back to the lender\'s amount', await read(), at400, '$250/mo', 'ACTUAL');

      await open('&cn=Pinellas&mr=17.43&tax=250');   // with a county nothing changes: a price move drops the typed tax
      await set('client-price', 500000);
      want('with a county, a price move uses the county estimate', await read(), county500, money(county500.monthlyTax) + '/mo', 'EST');

      await open('&nt=1');                          // tax left out, borrower types one, then moves the price
      await set('client-tax-override', 300); await set('client-price', 500000);
      want('tax-left-out link: typed $300 follows the price', await read(), omit500, '$375/mo', 'EST');

      await open('&tax=250');                       // picking a Florida county hands over to the county estimate
      await set('client-price', 500000);
      await pg.evaluate(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms || 80));
        const cs = document.getElementById('client-county-search'); cs.value = 'Pinel'; cs.dispatchEvent(new Event('input', { bubbles: true })); await wait();
        const opt = [...document.querySelectorAll('#client-county-dropdown *')].find((e) => e.children.length === 0 && /Pinellas/.test(e.textContent));
        if (opt) opt.click(); await wait(200);
      });
      want('county picked while the tax was a scaled guess', await read(), county500, money(county500.monthlyTax) + '/mo', 'EST');

      await open('');                               // no county, no tax: still waits for a location, sliders frozen (B9)
      const W = await read();
      if (!W.locked || !W.frozen.length || W.badge !== 'Enter your location to get started' || !/first/i.test(W.ask || '')) problems.push(`a link with no county and no tax must still wait for a location (locked ${W.locked}, "${W.badge}", "${W.ask}")`);
      await set('client-tax-override', 300);
      const X = await read();
      if (X.locked || X.frozen.length || X.back === '\u2014') problems.push(`typing a tax amount on that link should free the sliders and show the DTI (locked ${X.locked}, ${X.back})`);
      await clear();
      const Y = await read();
      if (!Y.locked || Y.badge !== 'Enter your location to get started') problems.push(`clearing it should go back to waiting for a location (locked ${Y.locked}, "${Y.badge}")`);
    } catch (e) { problems.push(String(e.message || e)); }
    await pg.close();
    if (problems.length) failures.push('TF. Tax amount with no county follows the price, sliders not frozen — ' + problems.join(' | '));
  }

  /* ME. Mark as estimate (v9.9.0, Chris, Dec 21, 2026: "i need the ability to add est tag even when i type a number in
     for flood insruance or hoi or taxes", lender screen only; the client sees the same tags; flood gets a typed box). */
  {
    const problems = [];
    const pg = await context.newPage();
    pg.on('pageerror', (e) => problems.push('page error: ' + e.message));
    const want = (label, got, exp) => { if (JSON.stringify(got) !== JSON.stringify(exp)) problems.push(`${label}: want ${JSON.stringify(exp)}, got ${JSON.stringify(got)}`); };
    try {
      await pg.goto(PAGE);
      await pg.waitForFunction(() => typeof calcAll === 'function' && typeof S === 'object');
      const lenderRun = (steps) => pg.evaluate((steps) => {
        steps.forEach(([id, v]) => {
          const el = document.getElementById(id);
          if (el.type === 'checkbox') { el.checked = v; el.dispatchEvent(new Event('change', { bubbles: true })); }
          else { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
        });
        const t = (id) => document.getElementById(id).textContent.trim();
        return { tax: t('tax-badge'), ins: t('ins-badge'), flood: t('flood-badge'), floodVal: t('flood-val'),
          rows: ['tax', 'ins', 'flood'].map((k) => !document.getElementById(k + '-est-row').hidden), pmiRow: !document.getElementById('pmi-est-row').hidden, link: buildClientUrl() };
      }, steps);
      await pg.evaluate(() => { Object.assign(S, { clientName: 'Test', priceTouched: true, downTouched: true, income: 11000, rate: 7, countyName: 'Pinellas', countyMillRate: 17.43 }); refreshAll(); });
      let L = await lenderRun([['flood-toggle', true]]);
      want('nothing typed', [L.tax, L.ins, L.flood, L.rows, L.pmiRow], ['EST', 'EST', 'EST', [false, false, true], false]);
      // v9.10.0: a slider amount can be marked actual; a typed PMI quote can be marked as an estimate
      L = await lenderRun([['flood-est-toggle', false]]);
      want('slider amount marked actual', [L.flood, new URL(L.link).searchParams.get('fla')], ['ACTUAL', '1']);
      await lenderRun([['flood-est-toggle', true]]);
      L = await lenderRun([['tax-override-input', '300'], ['ins-override-input', '150'], ['flood-override-input', '137']]);
      want('typed amounts', [L.tax, L.ins, L.flood, L.floodVal, L.rows], ['ACTUAL', 'ACTUAL', 'ACTUAL', '$137/mo', [true, true, true]]);
      const actualUrl = L.link;
      L = await lenderRun([['tax-est-toggle', true], ['ins-est-toggle', true], ['flood-est-toggle', true]]);
      want('marked as estimate', [L.tax, L.ins, L.flood], ['EST', 'EST', 'EST']);
      const q = new URL(L.link).searchParams;
      want('link values', ['tax', 'ins', 'fi', 'txe', 'ine', 'fla'].map((k) => q.get(k)), ['300', '150', '137', '1', '1', null]);
      const readClient = async (url) => {
        await pg.goto(url); await pg.waitForFunction(() => document.getElementById('client-back-dti')); await pg.waitForTimeout(250);
        return pg.evaluate(() => { const t = (id) => document.getElementById(id).textContent.trim();
          return [t('client-tax-val'), t('client-tax-badge'), t('client-ins-val'), t('client-ins-badge'), t('client-flood-val'), t('client-flood-badge')]; });
      };
      const share = () => pg.evaluate(async () => { let d = null; navigator.share = (x) => { d = x; return Promise.resolve(); };
        document.getElementById('btn-share-scenario').click(); await new Promise((r) => setTimeout(r, 150)); return (d || {}).url || ''; });
      const estUrl = L.link;
      const marked = ['$300/mo', 'EST', '$150/mo', 'EST', '$137/mo', 'EST'];
      want('client sees estimates', await readClient(estUrl), marked);
      const shared = await share();
      want('client-shared link keeps them', await readClient(shared), marked);
      want('client sees actuals on an unmarked link', await readClient(actualUrl), ['$300/mo', 'ACTUAL', '$150/mo', 'ACTUAL', '$137/mo', 'ACTUAL']);
      // clearing or re-pricing drops the mark
      await pg.goto(PAGE); await pg.waitForFunction(() => typeof S === 'object');
      await lenderRun([['tax-override-input', '300'], ['tax-est-toggle', true], ['tax-override-input', '']]);
      L = await lenderRun([['tax-override-input', '310']]);
      want('a new amount after clearing starts as ACTUAL', L.tax, 'ACTUAL');
      await lenderRun([['flood-toggle', true], ['flood-override-input', '137']]);
      L = await lenderRun([['flood-slider', '200']]);
      want('moving the flood slider is an estimate again', [L.flood, L.floodVal, L.rows[2]], ['EST', '$200/mo', true]);
      // PMI quote: QUOTED unless marked; the flood box in the payment card is tagged like its neighbors
      const tiles = async (url) => { await pg.goto(url); await pg.waitForFunction(() => document.getElementById('client-back-dti')); await pg.waitForTimeout(250);
        return pg.evaluate(() => { const on = (id) => !!document.getElementById(id).parentElement.querySelector('.b6-est.on');
          return { mi: document.getElementById('cbr-pmi-badge').textContent.trim(), miTile: on('cbr-mi'), floodTile: on('cbr-flood'), back: location.href }; }); };
      const fresh = async (steps) => { await pg.goto(PAGE); await pg.waitForFunction(() => typeof S === 'object');
        await pg.evaluate(() => { Object.assign(S, { clientName: 'Test', priceTouched: true, downTouched: true, income: 11000, rate: 7, countyName: 'Pinellas', countyMillRate: 17.43 }); refreshAll(); });
        return lenderRun(steps); };
      L = await fresh([['flood-toggle', true], ['pmi-override', '90']]);
      want('quote typed: switch shows', [L.pmiRow, new URL(L.link).searchParams.get('pme')], [true, null]);
      let C = await tiles(L.link);
      want('unmarked quote and slider flood', [C.mi, C.miTile, C.floodTile], ['QUOTED', false, true]);
      L = await fresh([['flood-toggle', true], ['flood-override-input', '137'], ['pmi-override', '90'], ['pmi-est-toggle', true]]);
      want('quote marked', new URL(L.link).searchParams.get('pme'), '1');
      C = await tiles(L.link);
      want('marked quote; actual flood has no tag', [C.mi, C.miTile, C.floodTile], ['EST', true, false]);
      const sharedQ = await share();
      C = await tiles(sharedQ);
      want('client-shared link keeps the PMI mark', [C.mi, C.miTile], ['EST', true]);
      L = await fresh([['pmi-override', '90'], ['pmi-est-toggle', true], ['pmi-override', ''], ['pmi-override', '95']]);
      want('a new quote after clearing is unmarked', new URL(L.link).searchParams.get('pme'), null);
    } catch (e) { problems.push(String(e.message || e)); }
    await pg.close();
    if (problems.length) failures.push('ME. Mark as estimate — ' + problems.join(' | '));
  }

  /* DW. Debt boxes have room (Dec 13, 2026: on a computer the monthly payment box shrank to about 21px inside and hid the
     number once the name and payoff boxes came in). At phone, tablet and computer widths, "Store card", "1919" and "50000"
     fit inside their boxes. */
  {
    const problems = [];
    for (const [w, h] of [[320, 640], [393, 852], [820, 1180], [1280, 800], [2000, 1000]]) {
      const pg = await context.newPage(); await pg.setViewportSize({ width: w, height: h });
      try {
        await pg.goto(PAGE); await pg.waitForFunction(() => typeof setDebtList === 'function');
        const m = await pg.evaluate(() => {
          setDebtList([1919, 900], ['Store card', 'Visa'], [true, true], [50000, 14200]);
          const cv = document.createElement('canvas').getContext('2d');
          const fits = (e) => { if (!e) return 'missing'; const c = getComputedStyle(e); cv.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;
            const room = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); const need = cv.measureText(e.value).width;
            return need + 2 <= room ? '' : `"${e.value}" needs ${Math.round(need)}px, has ${Math.round(room)}px`; };
          const r = document.querySelector('#debt-list .debt-row');
          return ['.debt-name', '.debt-input', '.debt-payoff'].map((sel) => fits(r.querySelector(sel))).filter(Boolean);
        });
        if (m.length) problems.push(`${w}px: ${m.join('; ')}`);
      } catch (e) { problems.push(`${w}px: ${e.message.split('\n')[0]}`); }
      await pg.close();
    }
    if (problems.length) failures.push('Debt boxes: the name, monthly payment and payoff must fit inside their boxes — ' + problems.join(' | '));
  }

  /* T. The floating ? never covers the payment card (small phones use the header ?) */
  for (const [w, h] of [[375, 548], [360, 640], [390, 664], [1280, 720]]) {
    const pg = await context.newPage();
    pg.on('pageerror', (e) => pageErrors.push(`floating buttons ${w}x${h}: ` + e.message));
    await pg.setViewportSize({ width: w, height: h });
    await pg.goto(PAGE + '?client=1&pp=400000&dp=10&pmi=120&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43');
    await pg.waitForFunction(() => typeof calcAll === 'function' && document.getElementById('cbr-mi'));
    const T = await pg.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.getElementById('client-onboard').style.display = 'none';
      const bar = [...document.querySelectorAll('body > *')].find((e) => /PREVIEW COPY/.test(e.textContent) && e.offsetHeight < 120);
      if (bar) bar.style.display = 'none';
      const ov = (a, b) => !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
      const look = () => {
        const card = document.getElementById('client-thermo-section').getBoundingClientRect();
        const shown = ['help-btn'].filter((id) => { const e = document.getElementById(id); return e.checkVisibility() && +getComputedStyle(e).opacity > 0.5; });   /* B6 hides the night/day button */
        return { shown, covering: shown.filter((id) => ov(document.getElementById(id).getBoundingClientRect(), card)), headerQ: !!(document.getElementById('help-btn-top') && document.getElementById('help-btn-top').checkVisibility()) };
      };
      scrollTo(0, 0); window.dispatchEvent(new Event('scroll')); await wait(350);
      const top = look();
      const covered = [];
      for (const y of [150, 300, 600, 1500]) { scrollTo(0, y); window.dispatchEvent(new Event('scroll')); await wait(300); const l = look(); if (l.covering.length) covered.push(y + ':' + l.covering.join('+')); }
      scrollTo(0, 0); window.dispatchEvent(new Event('scroll')); await wait(300);
      let opened = null;
      if (document.getElementById('help-btn-top') && document.getElementById('help-btn-top').checkVisibility()) { document.getElementById('help-btn-top').click(); await wait(300); opened = document.documentElement.classList.contains('b6-touring'); }   /* B6: the ? starts the tour */
      return { top, covered, opened };
    });
    if (T.top.covering.length || T.covered.length) failures.push(`${w}x${h}: floating buttons cover the payment card (${JSON.stringify(T)})`);
    if (!T.top.shown.includes('help-btn') && !T.top.headerQ) failures.push(`${w}x${h}: no ? button anywhere at the top of the page`);
    if (T.opened === false) failures.push(`${w}x${h}: the header ? did not start the tour`);
    await pg.close();
  }

  /* U. Fonts come only from this site — no visitor request to Google or any other font server */
  {
    const html = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const outside = html.match(/https?:\/\/[^"'\s)]*(fonts\.googleapis|fonts\.gstatic|typekit|use\.fontawesome|fonts\.bunny|fontshare|cloud\.typography|fast\.fonts)[^"'\s)]*/gi) || [];
    if (outside.length) failures.push(`Fonts: still loading from an outside server — ${[...new Set(outside)].join(', ')}`);
    /* V00. Launch checklist #15 (Dec 12, 2026): the site's own "page not found" page exists, is kept out of search
           results, carries the lender's NMLS / Equal Housing line, and loads nothing from other sites */
    {
      const nfPath = path.join(__dirname, '..', '404.html');
      if (!fs.existsSync(nfPath)) failures.push('Page not found: 404.html is missing, so wrong addresses show GitHub\'s own error page');
      else {
        const nf = fs.readFileSync(nfPath, 'utf8');
        if (!/<meta name="robots" content="noindex">/.test(nf)) failures.push('Page not found: 404.html must tell search engines not to list it (noindex)');
        if (!/NMLS# \d+/.test(nf) || !/Equal Housing Opportunity/.test(nf)) failures.push('Page not found: 404.html must show the NMLS number and Equal Housing Opportunity');
        const outside = [...nf.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https:\/\/christoclose\.com\/?$/.test(u) && !/^https:\/\/calc\.christoclose\.com\//.test(u));   // the site's own files are not outside
        if (outside.length) failures.push(`Page not found: 404.html loads or links to outside addresses: ${outside.join(', ')}`);
        if (!/tel:\d{10}/.test(nf) || !/mailto:/.test(nf)) failures.push('Page not found: 404.html must offer Call and Email buttons');
      }
    }
    /* V000. Launch checklist #1/#2 (Dec 12, 2026): the Privacy Policy and Terms of Use pages exist, carry the licensing
            lines, have an effective date, and hold no unfinished draft markers */
    for (const [name, rel] of [['Privacy Policy', 'privacy/index.html'], ['Terms of Use', 'terms/index.html']]) {
      const f = path.join(__dirname, '..', rel);
      if (!fs.existsSync(f)) { failures.push(`${name}: ${rel} is missing`); continue; }
      const t = fs.readFileSync(f, 'utf8');
      if (/COMPLIANCE|__[A-Z]+__|TODO/.test(t)) failures.push(`${name}: the page still holds a draft marker`);
      if (!/NMLS# 2073018/.test(t) || !/NMLS# 1850/.test(t) || !/MLD651/.test(t) || !/Equal Housing Opportunity/.test(t)) failures.push(`${name}: the page must show both NMLS numbers, the Florida license and Equal Housing Opportunity`);
      if (!/Effective [A-Z][a-z]+ \d{1,2}, \d{4}/.test(t)) failures.push(`${name}: the page must show its effective date`);
      if (!/href="\/privacy\/"/.test(t) || !/href="\/terms\/"/.test(t)) failures.push(`${name}: the page must link to both pages`);
    }
    /* V001. The client screen's footer links to both pages (full addresses: the page is also served from /preview/) */
    if (!/<a href="https:\/\/calc\.christoclose\.com\/privacy\/"[^>]*>Privacy Policy<\/a>/.test(html) || !/<a href="https:\/\/calc\.christoclose\.com\/terms\/"[^>]*>Terms of Use<\/a>/.test(html))
      failures.push('Footer: the client screen must link to the Privacy Policy and Terms of Use pages');
    /* V002. Launch checklist #8 (Dec 12, 2026): the tab / home-screen icon files exist and every page points at them */
    {
      const root = path.join(__dirname, '..');
      for (const f of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) if (!fs.existsSync(path.join(root, f))) failures.push(`Icon: ${f} is missing`);
      const need = ['rel="icon" href="https://calc.christoclose.com/favicon.ico"', 'rel="icon" href="https://calc.christoclose.com/favicon.svg"', 'rel="apple-touch-icon" href="https://calc.christoclose.com/apple-touch-icon.png"'];
      const pages = [['the calculator', html]].concat(['404.html', 'privacy/index.html', 'terms/index.html'].filter((f) => fs.existsSync(path.join(root, f))).map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
      for (const [name, t] of pages) { const miss = need.filter((n) => !t.includes(n)); if (miss.length) failures.push(`Icon: ${name} does not point at ${miss.length} of the icon files`); }
      if (fs.existsSync(path.join(root, 'favicon.svg')) && /<text\b/.test(fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8'))) failures.push('Icon: favicon.svg uses live text (it would show in a fallback font); letters must be shapes');
    }
    /* V0. Launch checklist #6 (Dec 12, 2026): a search description, the same words as the text preview, at most 160 characters */
    {
      const d = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1];
      const og = (html.match(/<meta property="og:description" content="([^"]*)">/) || [])[1];
      if (!d || !d.trim()) failures.push('Search: the page has no description for search engines (<meta name="description">)');
      else if (d.length > 160) failures.push(`Search: the description is ${d.length} characters; search engines cut it after about 160`);
      else if (d !== og) failures.push(`Search: the description should match the text-preview description ("${og}"), is "${d}"`);
    }
    /* V1. Launch checklist #10 (Dec 12, 2026): every slider has a name a screen reader can read, and no picture has an
          empty description (alt). Until v9.3.1 this also checked the old help guide's pictures; the guide is gone (test HG). */
    {
      const unnamed = [...html.matchAll(/<input\b[^>]*type="range"[^>]*>/g)].map((m) => m[0])
        .filter((t) => !/aria-label="[^"]*\S[^"]*"/.test(t) && !new RegExp('for="' + ((t.match(/id="([^"]+)"/) || [])[1] || '#') + '"').test(html));
      if (unnamed.length) failures.push(`Accessibility: ${unnamed.length} slider(s) have no name for screen readers: ${unnamed.map((t) => (t.match(/id="([^"]+)"/) || [])[1]).join(', ')}`);
      if (/<img\b[^>]*alt=""/.test(html) || /alt=""/.test(html)) failures.push('Accessibility: a picture has an empty description (alt="")');
    }
    /* V. SEC2: other sites never learn which page (and numbers) a visitor came from */
    if (!/<meta name="referrer" content="(same-origin|no-referrer)">/.test(html)) failures.push('Security: the page must tell browsers not to pass its address (with client numbers) to other sites — referrer rule missing');
    /* SEC3: every link that opens a new tab can't control or learn about this page */
    const unsafeTabs = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map((m) => m[0]).filter((a) => !/rel="[^"]*noopener[^"]*noreferrer|rel="[^"]*noreferrer[^"]*noopener/.test(a));
    if (unsafeTabs.length) failures.push(`Security: ${unsafeTabs.length} new-tab link(s) missing rel="noopener noreferrer" — ${unsafeTabs.map((a) => a.slice(0, 80)).join(' | ')}`);
    if (/window\.open\((?!''\s*,\s*'_blank'\))/.test(html)) failures.push('Security: a window.open to an outside page needs noopener');
    const urls = [...html.matchAll(/@font-face\s*{[^}]*?url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, ''));
    if (!urls.length) failures.push('Fonts: no @font-face rules found (headings would fall back to plain fonts)');
    for (const u of urls) {
      if (!u.startsWith('/dti-calculator/fonts/')) { failures.push(`Fonts: ${u} is not on this site`); continue; }
      const local = path.join(ROOT, u.replace('/dti-calculator/', ''));
      if (!fs.existsSync(local)) failures.push(`Fonts: ${u} is missing from the fonts folder`);
    }
    /* No title-font jump: the title fonts are fetched first, and never swapped in late. B6 look (Dec 14, 2026): its own
       fonts (Bricolage Grotesque for titles, DM Sans), and the old look's three title fonts are no longer fetched up front. */
    const preloads = [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font" type="font\/woff2" crossorigin>/g)].map((m) => m[1]);
    for (const f of ['bebas-neue-latin-400-normal', 'raleway-latin-800-normal', 'montserrat-latin-800-normal'])
      if (preloads.includes('/dti-calculator/fonts/' + f + '.woff2')) failures.push(`Fonts: ${f} (old look) is still fetched up front; the B6 look doesn't use it`);
    for (const f of ['bricolage-grotesque-latin-800-normal', 'dm-sans-latin-500-normal', 'dm-sans-latin-700-normal']) {
      const href = '/dti-calculator/fonts/' + f + '.woff2';
      if (!preloads.includes(href)) failures.push(`Fonts: ${f} should be preloaded (title font jumps on first visit)`);
      else if (!fs.existsSync(path.join(ROOT, 'fonts', f + '.woff2'))) failures.push(`Fonts: preloaded ${f} is missing from the fonts folder`);
    }
    if (/font-display:\s*swap/.test(html)) failures.push('Fonts: font-display: swap makes the title jump from a backup font — use block');
  }

  /* PH. Phones (ZOOM1, Nov 16, 2026). An iPhone zooms the whole page in when you tap a box whose text is under
        16px, and leaves it zoomed: the right edge and the round ? / dark-mode buttons end up off the screen.
        SAME FONTS ON EVERY TEST MACHINE: how wide a row is depends on the font, and the first version of this
        check used whatever font the machine happened to have — it passed on one computer and failed on GitHub's
        (same page, wider font: the yellow LENDER ONLY badge ran 8px off a 320px screen). So the page is opened
        as a website on this computer (http://localhost — nothing leaves the machine), which lets its own title
        fonts load the way they do for a client, and ordinary text is set in DejaVu Sans, the widest of the
        standard system fonts: a row that fits in it also fits in an iPhone's, an Android's or a Windows PC's
        own (narrower) font. */
  {
    const PH_SITE = 'http://localhost/dti-calculator/' + PAGE_FILE.split(path.sep).join('/').replace(/index\.html$/, '');   // exactly the copy under test
    const sameFonts = () => {   // runs before the page draws: ordinary text ('Segoe UI', system-ui, …) becomes DejaVu Sans
      [["local('DejaVu Sans')", '100 500'], ["local('DejaVu Sans Bold')", '600 900']].forEach(([src, weight]) => {
        const f = new FontFace('Segoe UI', src, { weight }); document.fonts.add(f); f.load().catch(() => {});
      });
    };
    const fontsUsed = async () => {   // load every font the page declares (and the DejaVu stand-in) BEFORE anything is measured — no racing the browser
      const faces = Array.from(document.fonts);
      await Promise.all(faces.map((f) => f.load().catch(() => null)));
      await document.fonts.ready;
      const mine = (f) => /Segoe UI/.test(f.family);
      return { text: faces.filter(mine).map((f) => f.status), site: faces.filter((f) => !mine(f)).map((f) => f.status) };
    };
    const look = () => {
      const typed = (e) => !['range', 'checkbox', 'radio', 'hidden', 'button', 'submit', 'file'].includes(e.type);
      const W = document.documentElement.clientWidth;
      const small = [], out = [];
      document.querySelectorAll('input, select, textarea').forEach((e) => {
        if (!typed(e)) return;
        const px = parseFloat(getComputedStyle(e).fontSize);
        if (!(px >= 16)) small.push(`${e.id || e.name || e.tagName} (${px}px)`);
        const r = e.getBoundingClientRect(); if (!(r.width > 0)) return;
        const row = e.parentElement, rr = row.getBoundingClientRect(), cs = getComputedStyle(row);
        const inner = rr.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
        Array.from(row.children).forEach((k) => { const kr = k.getBoundingClientRect(); if (kr.width > 0 && kr.right > inner + 0.6) out.push(`"${(k.id || k.textContent || k.tagName).trim().slice(0, 24)}" sticks out of its row by ${Math.round(kr.right - inner)}px`); });
        if (rr.right > W + 0.6) out.push(`the row of ${e.id} runs ${Math.round(rr.right - W)}px off the screen`);
      });
      if (document.documentElement.scrollWidth > W) {
        /* say WHAT runs past the right edge, so a red X names the culprit */
        const past = Array.from(document.querySelectorAll('body *')).filter((k) => { const kr = k.getBoundingClientRect(); return kr.width > 0 && kr.height > 0 && kr.left < W && kr.right > W + 0.6 && getComputedStyle(k).position !== 'fixed'; });
        const who = past.filter((k) => !past.some((o) => o !== k && k.contains(o))).slice(0, 4).map((k) => `"${(k.id || k.textContent || k.tagName).trim().replace(/\s+/g, ' ').slice(0, 24)}" by ${Math.round(k.getBoundingClientRect().right - W)}px`);
        out.push(`the page scrolls sideways (${document.documentElement.scrollWidth}px wide on a ${W}px screen)` + (who.length ? ` — past the right edge: ${who.join(', ')}` : ''));
      }
      return { touch: matchMedia('(any-pointer: coarse)').matches, small, out: Array.from(new Set(out)) };
    };
    for (const width of [320, 360, 390, 430]) {
      const phone = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true, timezoneId: 'America/New_York', locale: 'en-US' });
      await phone.route('**/*', (r) => {   // this computer plays the website: the page and its fonts come from this folder, nothing else is reachable
        const u = new URL(r.request().url());
        if (u.host !== 'localhost' || !u.pathname.startsWith('/dti-calculator/')) return r.abort();
        let rel = decodeURIComponent(u.pathname.slice('/dti-calculator/'.length)); if (rel === '' || rel.endsWith('/')) rel += 'index.html';
        const fp = path.join(ROOT, rel);
        return fp.startsWith(ROOT + path.sep) && fs.existsSync(fp) && fs.statSync(fp).isFile() ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' });
      });
      await phone.addInitScript(sameFonts);
      const pLender = await phone.newPage();
      await pLender.goto(PH_SITE);
      await pLender.waitForFunction(() => typeof calcAll === 'function' && typeof S === 'object');
      const url = await pLender.evaluate(() => { S.clientName = 'Test'; S.income = 9000; S.otherDebts = 500; S.purchasePrice = 400000; S.rate = 6.5; setLocation('Pinellas', COUNTIES['Pinellas']); refreshAll(); return buildClientUrl(); });
      await pLender.evaluate(() => document.querySelectorAll('#setup-page .pencil-btn').forEach((b) => b.click()));   // open every "enter your own amount" box
      const LF = await pLender.evaluate(fontsUsed);
      const L = await pLender.evaluate(look);
      const pClient = await phone.newPage();
      await pClient.goto(url);
      await pClient.waitForFunction(() => document.getElementById('client-page').style.display === 'block');
      await pClient.evaluate(() => ['client-price-pencil', 'client-ins-pencil', 'client-tax-pencil', 'tax-lookup-toggle'].forEach((id) => document.getElementById(id).click()));
      const CF = await pClient.evaluate(fontsUsed);
      const C = await pClient.evaluate(look);
      for (const [where, F] of [['lender', LF], ['client', CF]]) {
        if (F.text.length !== 2 || F.text.some((st) => st !== 'loaded')) failures.push(`Phones (${width}px), ${where} screen: this test machine could not set ordinary text in DejaVu Sans (${F.text.join(', ') || 'font not found'}), so the phone widths can't be trusted`);
        if (!F.site.length || F.site.some((st) => st !== 'loaded')) failures.push(`Phones (${width}px), ${where} screen: the page's own title fonts did not all load in the test (${F.site.filter((st) => st !== 'loaded').length} of ${F.site.length} missing), so the phone widths are not the ones a client sees`);
      }
      if (!L.touch || !C.touch) failures.push(`Phones: the test browser is not acting as a touch screen at ${width}px, so the phone checks mean nothing`);
      if (L.small.length) failures.push(`Phones (${width}px), lender screen: an iPhone zooms in and stays zoomed for boxes under 16px — ${L.small.join(', ')}`);
      if (C.small.length) failures.push(`Phones (${width}px), client screen: an iPhone zooms in and stays zoomed for boxes under 16px — ${C.small.join(', ')}`);
      if (L.out.length) failures.push(`Phones (${width}px), lender screen: ${L.out.join('; ')}`);
      if (C.out.length) failures.push(`Phones (${width}px), client screen (pencils + tax lookup open): ${C.out.join('; ')}`);
      await phone.close();
    }
    /* Desktop (no touch screen) keeps the sizes it has always had */
    const desk = await lender.evaluate(() => ({ touch: matchMedia('(any-pointer: coarse)').matches,
      income: getComputedStyle(document.getElementById('income')).fontSize, email: getComputedStyle(document.getElementById('save-email')).fontSize, address: getComputedStyle(document.getElementById('realie-address')).fontSize }));
    if (desk.touch || desk.income !== '15px' || desk.email !== '15px' || desk.address !== '14px') failures.push(`Phones: desktop text boxes should be unchanged (income 15px, email 15px, tax-lookup address 14px) — got ${JSON.stringify(desk)}`);
  }

  /* W. S5 short links, tested as the REAL site (christoclose.github.io) with a stand-in Worker */
  {
    const SITE = 'https://christoclose.github.io/dti-calculator/' + (PAGE_FILE.startsWith('preview') ? 'preview/' : '');
    const pageHtml = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const store = new Map(); const calls = []; const sentFrom = [];
    /* D3 Option B stand-in: each stored link is { p, by, root }. A link "comes from Chris" if he made it
       (PIN) or its root is one he made — same rule as the real Worker (tested in tests/worker.test.mjs). */
    const rootOf = (id) => { const rec = store.get(id); if (!rec) return null; if (rec.by === 'lender') return id; const r0 = rec.root && store.get(rec.root); return r0 && r0.by === 'lender' ? rec.root : null; };
    const NOT_FROM_CHRIS = { error: 'Saving and sharing aren’t available from this link. Please ask Chris for a fresh link.', code: 'link' };
    const NEEDS_REFRESH = { error: 'Please refresh this page and try again.', code: 'refresh' };
    const wctx = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US' });
    await wctx.route('**/*', async (r) => {
      const req = r.request(); const u = new URL(req.url());
      if (u.host === 'christoclose.github.io') {
        if (u.pathname.includes('/fonts/')) { const fp = path.join(ROOT, 'fonts', path.basename(u.pathname)); return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' }); }
        return r.fulfill({ status: 200, contentType: 'text/html', body: pageHtml });
      }
      if (u.host.includes('workers.dev')) {
        const cors = { 'access-control-allow-origin': 'https://christoclose.github.io', 'access-control-allow-headers': 'Content-Type', 'access-control-allow-methods': 'POST, OPTIONS' };
        if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        const b = JSON.parse(req.postData() || '{}'); calls.push(u.pathname);
        const reply = (st, obj) => r.fulfill({ status: st, headers: cors, contentType: 'application/json', body: JSON.stringify(obj) });
        if (u.pathname === '/link-create') {
          if (b.pin !== undefined && b.pin !== 'right-pin') return reply(401, { error: 'That PIN isn’t right.', pin: false });
          if (b.pin === undefined && !b.turnstileToken) return reply(403, { error: 'robot' });
          let root;
          if (b.pin === undefined) {
            sentFrom.push({ what: 'share', from: b.from });
            if (!b.from) return reply(403, NEEDS_REFRESH);
            root = rootOf(b.from); if (!root) return reply(403, NOT_FROM_CHRIS);
          }
          const id = 'Test' + String(store.size).padStart(6, '0');
          store.set(id, b.pin !== undefined ? { p: b.params, by: 'lender' } : { p: b.params, by: 'client', root });
          return reply(200, { ok: true, id });
        }
        if (u.pathname === '/pin-check') return b.pin === 'right-pin' ? reply(200, { ok: true }) : reply(401, { error: 'That PIN isn’t right.' });
        if (u.pathname === '/link-get') return store.has(b.id) ? reply(200, { ok: true, params: store.get(b.id).p }) : reply(404, { error: 'expired' });
        if (u.pathname === '/send-scenario') {
          sentFrom.push({ what: 'save', from: b.from });
          if (!b.from) return reply(403, NEEDS_REFRESH);
          const root = rootOf(b.from); if (!root) return reply(403, NOT_FROM_CHRIS);
          if (b.linkId && b.linkParams && !store.has(b.linkId)) store.set(b.linkId, { p: b.linkParams, by: 'save', root });
          return reply(200, { ok: true });
        }
        return reply(404, { error: 'unknown' });
      }
      return r.abort();
    });
    const pg = await wctx.newPage(); pg.on('pageerror', (e) => pageErrors.push('short links: ' + e.message));
    const SCREEN = /^(cbr-|client-back-dti|client-front-dti|client-price-val|client-down-pct|client-county-result)/;
    const LONG = 'pp=400000&dp=10&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&hoa=250&fld=1&fi=175&pmi=120&nm=Sam';
    const settle = async () => { await pg.waitForTimeout(400); };

    // 1. an old long link on the real site is retired
    await pg.goto(SITE + '?client=1&' + LONG); await settle();
    const longKind = await pg.evaluate(() => { const b = document.getElementById('link-problem'); return b && b.getAttribute('data-kind'); });
    if (longKind !== 'expired') failures.push(`Short links: an old long link on the real site should show "expired" (got ${longKind})`);

    // 1b. Lender lock: a plain visit with no PIN on this device shows the lock screen, not the setup
    await pg.goto(SITE); await settle();
    const lock1 = await pg.evaluate(() => {
      const vis = (id) => { const el = document.getElementById(id); return !!el && el.offsetParent !== null; };
      const txt = document.body.innerText;
      return { gate: vis('lender-gate'), setup: vis('setup-page'), rateWord: /show rate to client/i.test(txt), income: /gross monthly income/i.test(txt) };
    });
    if (!lock1.gate || lock1.setup || lock1.rateWord || lock1.income) failures.push(`Lender lock: a visitor without the PIN must see only the lock screen (${JSON.stringify(lock1)})`);
    if (lock1.gate) {
    await pg.fill('#gate-pin', 'wrong'); await pg.click('#gate-unlock'); await pg.waitForFunction(() => document.getElementById('gate-msg').textContent.trim());
    const lockMsg = await pg.textContent('#gate-msg');
    const stillLocked = await pg.evaluate(() => document.getElementById('setup-page').offsetParent === null);
    if (!/isn.t right/.test(lockMsg) || !stillLocked) failures.push(`Lender lock: a wrong PIN must keep it locked (msg "${lockMsg}")`);
    await pg.fill('#gate-pin', 'right-pin'); await pg.click('#gate-unlock');
    await pg.waitForFunction(() => document.getElementById('setup-page').offsetParent !== null && !document.getElementById('lender-gate'));
    if ((await pg.evaluate(() => getLenderPin())) !== 'right-pin') failures.push('Lender lock: unlocking should remember the PIN on this device');
    await pg.reload(); await settle();
    const lock2 = await pg.evaluate(() => ({ gate: !!document.getElementById('lender-gate'), setup: document.getElementById('setup-page').offsetParent !== null }));
    if (lock2.gate || !lock2.setup) failures.push(`Lender lock: a device with the PIN should go straight to the setup (${JSON.stringify(lock2)})`);
    await pg.evaluate(() => setLenderPin('old-pin')); await pg.reload(); await pg.waitForSelector('#lender-gate'); await settle();
    const lock3 = await pg.evaluate(() => ({ setup: document.getElementById('setup-page').offsetParent !== null, pin: getLenderPin() }));
    if (lock3.setup || lock3.pin) failures.push(`Lender lock: a remembered PIN that no longer works must lock again and be forgotten (${JSON.stringify(lock3)})`);
    }
    await pg.evaluate(() => setLenderPin(''));

    // 2. Chris makes a link with his PIN (wrong PIN first)
    await pg.goto(SITE); await settle();
    const made = pg.evaluate((long) => { const o = Object.fromEntries(new URLSearchParams(long)); return makeLenderLink(o).then((u) => u, (e) => 'ERR ' + e.message); }, LONG);
    await pg.waitForSelector('#lender-pin-input'); await pg.fill('#lender-pin-input', 'wrong'); await pg.click('#lender-pin-ok');
    await pg.waitForSelector('#lender-pin-input'); const retryNote = await pg.textContent('#lender-pin-box');
    await pg.fill('#lender-pin-input', 'right-pin'); await pg.click('#lender-pin-ok');
    const lenderUrl = await made;
    if (!/\?s=Test\d{6}$/.test(lenderUrl) || /pp=|inc=/.test(lenderUrl)) failures.push(`Short links: lender link should be short with no numbers (got ${lenderUrl})`);
    if (!/didn.t match/.test(retryNote)) failures.push('Short links: a wrong PIN should ask again with "didn’t match"');
    const remembered = await pg.evaluate(() => getLenderPin());
    if (remembered !== 'right-pin') failures.push('Short links: the device should remember the right PIN');

    // 3. the short link opens the same screen as the long link does on a test computer
    await pg.goto(lenderUrl); await pg.waitForFunction(() => document.getElementById('cbr-mi') && document.getElementById('client-back-dti').textContent.trim()); await settle();
    await pg.evaluate(() => { const o = document.getElementById('client-onboard'); if (o) o.style.display = 'none'; });
    const shortScreen = await readScreen(pg, SCREEN);
    const ref = await context.newPage(); await ref.goto(PAGE + '?client=1&' + LONG); await ref.waitForTimeout(400);
    const longScreen = await readScreen(ref, SCREEN); await ref.close();
    const d1 = Object.keys({ ...shortScreen, ...longScreen }).filter((k) => shortScreen[k] !== longScreen[k]);
    if (!Object.keys(shortScreen).length || d1.length) failures.push(`Short links: short link screen differs from the same numbers as a long link — ${d1.map((k) => `${k}: ${shortScreen[k]} vs ${longScreen[k]}`).join('; ') || 'empty screen'}`);
    if (/pp=|inc=/.test(pg.url())) failures.push('Short links: numbers appeared in the address bar');
    if (await pg.evaluate(() => !!document.getElementById('lender-gate') || document.documentElement.classList.contains('lender-locked'))) failures.push('Lender lock: a client link must never show the lock screen');

    // 4. client changes numbers, Share makes a new short link that reopens the same screen; Save's QR does too
    const W = await pg.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms || 80));
      const set = async (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); await wait(); };
      await set('client-price', 520000); document.getElementById('pmi-drift-modal').style.display = 'none';
      await set('client-down', 15);
      CONFIG.turnstileSiteKey = 'test-site-key'; tsLoadFailed = false; tsWidgetId = 1;
      window.turnstile = { reset() {}, execute() { setTimeout(() => { const p = tsPending; tsPending = null; if (p) p.resolve('T'); }, 10); } };
      let shared = null; navigator.share = (d) => { shared = d; return Promise.resolve(); };
      document.getElementById('btn-share-scenario').click(); await wait(600);
      let qr = null; window.qrcode = () => ({ addData: (d) => { qr = d; }, make() {}, getModuleCount: () => 21, isDark: () => false });
      const fakeDoc = new Proxy({}, { get: (t, k) => k === 'internal' ? { pageSize: { getWidth: () => 215.9, getHeight: () => 279.4, width: 215.9, height: 279.4 }, getNumberOfPages: () => 1 } : k === 'splitTextToSize' ? (x) => [String(x)] : (k === 'getTextWidth' || k === 'getStringUnitWidth') ? () => 10 : k === 'getNumberOfPages' ? () => 1 : k === 'then' ? undefined : () => fakeDoc });
      window.jspdf = { jsPDF: function () { return fakeDoc; } };
      document.getElementById('save-email').value = 'a@example.com'; document.getElementById('save-label').value = 'x'; document.getElementById('save-address').value = '1 Main St';
      const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = ''; b.click(); await wait(1800);   // PDF ~1 s after the answer (v8.57.3)
      return { share: shared && shared.url, qr };
    });
    const before = await readScreen(pg, SCREEN);
    for (const [name, url] of [['Share', W.share], ['PDF QR', W.qr]]) {
      if (!url || !/\?s=[A-Za-z0-9]{10}$/.test(url)) { failures.push(`Short links: ${name} should give a short link (got ${url})`); continue; }
      const p2 = await wctx.newPage(); await p2.goto(url); await p2.waitForFunction(() => document.getElementById('cbr-mi') && document.getElementById('client-back-dti').textContent.trim()); await p2.waitForTimeout(400);
      const after = await readScreen(p2, SCREEN); await p2.close();
      const d = Object.keys({ ...before, ...after }).filter((k) => before[k] !== after[k]);
      if (d.length) failures.push(`Short links: ${name} link reopens different numbers — ${d.map((k) => `${k}: ${before[k]} → ${after[k]}`).join('; ')}`);
    }
    // 4b. D3 Option B: Share and Save told the Worker which link this page was opened from (Chris's link)
    const lenderId = (lenderUrl.split('?s=')[1] || '');
    const fromShare = sentFrom.filter((x) => x.what === 'share').map((x) => x.from);
    const fromSave = sentFrom.filter((x) => x.what === 'save').map((x) => x.from);
    if (!fromShare.length || fromShare.some((f) => f !== lenderId)) failures.push(`Option B: Share must send the link the page was opened from (sent ${JSON.stringify(fromShare)}, expected ${lenderId})`);
    if (!fromSave.length || fromSave.some((f) => f !== lenderId)) failures.push(`Option B: Save Scenario must send the link the page was opened from (sent ${JSON.stringify(fromSave)}, expected ${lenderId})`);
    const shareId = W.share ? W.share.split('?s=')[1] : null;
    if (shareId && (!store.get(shareId) || store.get(shareId).root !== lenderId)) failures.push(`Option B: a shared link should trace back to Chris's link (${JSON.stringify(store.get(shareId))})`);

    // 4c. a share of a share still works (it traces back to Chris's link)
    const useLink = async (page, id, doSave) => {
      await page.goto(SITE + '?s=' + id); await page.waitForFunction(() => document.getElementById('cbr-mi') && document.getElementById('client-back-dti').textContent.trim()); await page.waitForTimeout(400);
      return page.evaluate(async (doSave) => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms || 80));
        const o = document.getElementById('client-onboard'); if (o) o.style.display = 'none';
        CONFIG.turnstileSiteKey = 'test-site-key'; tsLoadFailed = false; tsWidgetId = 1;
        window.turnstile = { reset() {}, execute() { setTimeout(() => { const p = tsPending; tsPending = null; if (p) p.resolve('T'); }, 10); } };
        let shared = null, alerted = null; navigator.share = (d) => { shared = d; return Promise.resolve(); }; window.alert = (m) => { alerted = String(m); };
        document.getElementById('btn-share-scenario').click(); await wait(600);
        let saveErr = '', saveOk = false;
        if (doSave) {
          window.qrcode = () => ({ addData() {}, make() {}, getModuleCount: () => 21, isDark: () => false });
          const fakeDoc = new Proxy({}, { get: (t, k) => k === 'internal' ? { pageSize: { getWidth: () => 215.9, getHeight: () => 279.4, width: 215.9, height: 279.4 }, getNumberOfPages: () => 1 } : k === 'splitTextToSize' ? (x) => [String(x)] : (k === 'getTextWidth' || k === 'getStringUnitWidth') ? () => 10 : k === 'getNumberOfPages' ? () => 1 : k === 'then' ? undefined : () => fakeDoc });
          window.jspdf = { jsPDF: function () { return fakeDoc; } };
          document.getElementById('save-email').value = 'b@example.com'; document.getElementById('save-label').value = 'y'; document.getElementById('save-address').value = '2 Main St';
          const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = ''; b.click(); await wait(800);
          const e = document.getElementById('save-error'), c = document.getElementById('save-confirm');
          saveErr = e && e.style.display !== 'none' ? e.textContent : ''; saveOk = !!c && c.style.display !== 'none';
        }
        return { share: shared && shared.url, alerted, saveErr, saveOk };
      }, doSave);
    };
    if (shareId) {
      const p3 = await wctx.newPage(); p3.on('pageerror', (e) => pageErrors.push('share of a share: ' + e.message));
      const again = await useLink(p3, shareId, true); await p3.close();
      const againId = again.share ? again.share.split('?s=')[1] : null;
      if (!againId || !store.get(againId) || store.get(againId).root !== lenderId) failures.push(`Option B: sharing from a shared link should work and still trace back to Chris's link (${JSON.stringify(again)})`);
      if (!again.saveOk || again.saveErr) failures.push(`Option B: Save Scenario from a shared link should work (${JSON.stringify(again)})`);
    }

    // 4d. a link that does NOT come from Chris opens, but Share and Save are refused with a plain message
    store.set('OldShare01', { p: Object.fromEntries(new URLSearchParams(LONG)), by: 'client' });
    const p4 = await wctx.newPage(); p4.on('pageerror', (e) => pageErrors.push('link not from Chris: ' + e.message));
    const stranger = await useLink(p4, 'OldShare01', true);
    const strangerScreen = await p4.evaluate(() => document.getElementById('client-back-dti').textContent.trim()); await p4.close();
    if (!strangerScreen) failures.push('Option B: a link not from Chris should still open and show its numbers');
    if (stranger.share || !/ask Chris for a fresh link/.test(stranger.alerted || '')) failures.push(`Option B: Share from a link not from Chris should be refused with "ask Chris for a fresh link" (${JSON.stringify(stranger)})`);
    if (stranger.saveOk || !/ask Chris for a fresh link/.test(stranger.saveErr)) failures.push(`Option B: Save from a link not from Chris should show "ask Chris for a fresh link", not "on its way" (${JSON.stringify(stranger)})`);

    // 5. an unknown / expired short link
    await pg.goto(SITE + '?s=Nope123456'); await settle();
    const expKind = await pg.evaluate(() => { const b = document.getElementById('link-problem'); return b && b.getAttribute('data-kind'); });
    if (expKind !== 'expired') failures.push(`Short links: an unknown link should say "expired" (got ${expKind})`);
    await wctx.close();
  }

  /* FX. Face ID for the lender screen (Chris, Dec 13, 2026). Real page + real Worker code + a virtual Face ID device. */
  {
    const SITE = 'https://calc.christoclose.com/' + (PAGE_FILE.startsWith('preview') ? 'preview/' : '');
    const pageHtml = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    const os = require('os'); const { pathToFileURL } = require('url');
    const wtmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fx-')), 'worker.mjs');
    fs.writeFileSync(wtmp, fs.readFileSync(path.join(ROOT, 'tax-worker.js'), 'utf8'));
    const worker = (await import(pathToFileURL(wtmp).href)).default;
    const fakeKV = () => { const m = new Map(); return { m, async get(k, t) { const v = m.has(k) ? m.get(k) : null; return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { m.set(k, v); } }; };
    const ok = { limit: async () => ({ success: true }) };
    const mkEnv = (on) => ({ LOOKUP_KV: fakeKV(), EMAIL_LIMITS_KV: fakeKV(), LOOKUP_LIMITER: ok, EMAIL_LIMITER: ok, LENDER_PIN: 'right-pin', ...(on ? { SESSION_KEY: 'k'.repeat(40) } : {}) });
    const pin = { sent: 0 };
    let opened = [];
    async function context(env, ua) {
      const ctx = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US', ...(ua ? { userAgent: ua } : {}) });
      await ctx.route('**/*', async (r) => {
        const req = r.request(); const u = new URL(req.url());
        if (u.host === 'calc.christoclose.com') {
          if (u.pathname.includes('/fonts/')) { const fp = path.join(ROOT, 'fonts', path.basename(u.pathname)); return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: '' }); }
          return r.fulfill({ status: 200, contentType: 'text/html', body: pageHtml });
        }
        if (u.host.includes('workers.dev')) {
          if (req.method() === 'POST' && JSON.parse(req.postData() || '{}').pin !== undefined) pin.sent++;
          const wr = await worker.fetch(new Request('https://w.example' + u.pathname, { method: req.method(),
            headers: { Origin: 'https://calc.christoclose.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.9' }, body: req.method() === 'POST' ? req.postData() : undefined }), env, {});
          const headers = {}; wr.headers.forEach((v, k) => { headers[k] = v; });
          return r.fulfill({ status: wr.status, headers, body: Buffer.from(await wr.arrayBuffer()) });
        }
        return r.abort();
      });
      const page = await ctx.newPage(); page.on('pageerror', (e) => pageErrors.push('Face ID: ' + e.message)); page.setDefaultTimeout(5000);
      opened.push(ctx);
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('WebAuthn.enable');
      const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
      return { ctx, page, cdp, authenticatorId };
    }
    const store = (pg) => pg.evaluate(() => ({ pin: localStorage.getItem('cc-lender-pin'), session: localStorage.getItem('cc-lender-session') }));
    const vis = (pg, id) => pg.evaluate((i) => { const e = document.getElementById(i); return !!e && e.offsetParent !== null; }, id);
    const unlocked = (pg) => pg.waitForFunction(() => document.getElementById('setup-page').offsetParent !== null && !document.getElementById('lender-gate'), null, { timeout: 5000 }).then(() => true, () => false);

    try {
    const env = mkEnv(true);
    const A = await context(env);
    const pg = A.page;
    // 1. First visit: no Face ID set up yet → the code box, no Face ID button
    await pg.goto(SITE); await pg.waitForTimeout(800);
    if (await vis(pg, 'gate-faceid') || !(await vis(pg, 'gate-pin'))) failures.push('Face ID: before any device is set up, the lock card should show only the PIN box');
    // 2. PIN unlock: the device keeps the 12-hour sign-in, NOT the PIN; the "Unlock with Face ID next time?" card shows
    await pg.fill('#gate-pin', 'right-pin'); await pg.click('#gate-unlock');
    if (!(await unlocked(pg))) failures.push('Face ID: the right PIN should still unlock the lender screen');
    await pg.waitForSelector('#faceid-offer', { timeout: 4000 }).catch(() => {});
    const s1 = await store(pg);
    if (s1.pin || !s1.session) failures.push(`Face ID: after a PIN unlock the device should keep the sign-in, not the PIN (${JSON.stringify({ pin: !!s1.pin, session: !!s1.session })})`);
    if (!(await vis(pg, 'faceid-offer'))) failures.push('Face ID: after a PIN unlock, "Unlock with Face ID next time?" should be offered');
    // 3. Set up Face ID with the virtual device
    await pg.click('#faceid-setup');
    await pg.waitForFunction(() => /is set up/.test((document.getElementById('faceid-offer') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
    const keys = JSON.parse(env.LOOKUP_KV.m.get('lo-passkeys') || '[]');
    if (keys.length !== 1 || keys[0].name !== 'Computer') failures.push(`Face ID: "Set up Face ID" should save one device in the Worker (${JSON.stringify(keys.map((k) => k.name))})`);
    if (!(await pg.evaluate(() => /is set up/.test(document.getElementById('faceid-offer').textContent)))) failures.push('Face ID: the card should say Face ID is set up');
    // 4. Links and saved clients use the sign-in (no PIN sent)
    pin.sent = 0;
    const inTime = (pr) => Promise.race([pr, new Promise((r) => setTimeout(() => r('TIMED OUT (a PIN box opened?)'), 4000))]);
    const made = await pg.evaluate((src) => { const inTime = eval(src); return inTime(makeLenderLink({ pp: '400000', inc: '9000', rt: '6.5', cn: 'Pinellas', mr: '17.43', nm: 'Testing' }).then((u) => u, (e) => 'ERR ' + e.message)); }, inTime.toString());
    await pg.evaluate(() => { const b = document.getElementById('lender-pin-box'); if (b) b.remove(); });
    const mcList = await pg.evaluate((src) => { const inTime = eval(src); return inTime(mcCall({ action: 'list' }).then((b) => !!(b && Array.isArray(b.clients)))); }, inTime.toString());
    const madeId = /\?s=([A-Za-z0-9]{10})$/.exec(made || '');
    if (!madeId || JSON.parse(env.LOOKUP_KV.m.get('link:' + madeId[1]) || '{}').by !== 'lender' || !mcList || pin.sent) failures.push(`Face ID: making a link and saved clients should work with the sign-in and send no PIN (${made}, ${mcList}, pin sent ${pin.sent})`);
    // 5. Next visit after the sign-in ended: "Unlock with Face ID" (no PIN box), and it works
    await pg.evaluate(() => localStorage.removeItem('cc-lender-session'));
    await pg.goto(SITE); await pg.waitForSelector('#gate-faceid', { timeout: 4000 }).catch(() => {});
    if (!(await vis(pg, 'gate-faceid')) || await vis(pg, 'gate-pin')) failures.push('Face ID: once set up, the lock card should show "Unlock with Face ID" and hide the code box');
    const label = await pg.evaluate(() => (document.getElementById('gate-faceid') || {}).textContent || '');
    if (!/Unlock with Face ID/.test(label)) failures.push(`Face ID: the button should say "Unlock with Face ID" on a phone or PC (got "${label}")`);
    pin.sent = 0;
    await pg.click('#gate-faceid');
    if (!(await unlocked(pg)) || !(await store(pg)).session || pin.sent) failures.push(`Face ID: "Unlock with Face ID" should unlock with no PIN (pin sent ${pin.sent})`);
    // 6. "Use backup code instead" shows the code box, and the code still works
    await pg.evaluate(() => localStorage.removeItem('cc-lender-session'));
    await pg.goto(SITE); await pg.waitForSelector('#gate-use-code', { timeout: 4000 }).catch(() => {});
    await pg.click('#gate-use-code');
    if (!(await vis(pg, 'gate-pin')) || await vis(pg, 'gate-faceid') || !(await vis(pg, 'gate-use-faceid'))) failures.push('Face ID: "Use backup code instead" should show the code box and a way back');
    await pg.fill('#gate-pin', 'right-pin'); await pg.click('#gate-unlock');
    if (!(await unlocked(pg))) failures.push('Face ID: the backup code should still unlock');
    // 7. A sign-in the Worker no longer accepts (ended or changed) locks again on the next visit
    await pg.evaluate(() => { const o = JSON.parse(localStorage.getItem('cc-lender-session')); o.s = o.s.slice(0, -3) + 'abc'; localStorage.setItem('cc-lender-session', JSON.stringify(o)); });
    await pg.goto(SITE); await pg.waitForSelector('#lender-gate', { timeout: 4000 }).catch(() => {});
    if (!(await vis(pg, 'lender-gate'))) failures.push('Face ID: a sign-in the Worker refuses should lock the screen again');
    // 8. An old device that remembers the PIN gets a sign-in instead and forgets the PIN
    await pg.evaluate(() => { localStorage.removeItem('cc-lender-session'); localStorage.setItem('cc-lender-pin', 'right-pin'); });
    await pg.goto(SITE); await pg.waitForTimeout(1200);
    const s8 = await store(pg);
    if (s8.pin || !s8.session) failures.push(`Face ID: a device that remembered the PIN should switch to a sign-in and forget the PIN (${JSON.stringify({ pin: !!s8.pin, session: !!s8.session })})`);
    await A.ctx.close();

    // 9. On a Mac the button says Touch ID
    const M = await context(env, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36');
    await M.page.goto(SITE); await M.page.waitForSelector('#gate-faceid', { timeout: 4000 }).catch(() => {});
    const macLabel = await M.page.evaluate(() => (document.getElementById('gate-faceid') || {}).textContent || '');
    if (!/Unlock with Touch ID/.test(macLabel)) failures.push(`Face ID: on a Mac the button should say "Unlock with Touch ID" (got "${macLabel}")`);
    await M.ctx.close();

    // 10. Face ID switched off in the Worker (no SESSION_KEY): the old PIN way works exactly as before
    const offEnv = mkEnv(false);
    const O = await context(offEnv);
    await O.page.goto(SITE); await O.page.waitForTimeout(800);
    const offFace = await vis(O.page, 'gate-faceid');
    await O.page.fill('#gate-pin', 'right-pin'); await O.page.click('#gate-unlock');
    const offOk = await unlocked(O.page); await O.page.waitForTimeout(500);
    const s10 = await store(O.page);
    if (offFace || !offOk || s10.pin !== 'right-pin' || s10.session || await vis(O.page, 'faceid-offer')) failures.push(`Face ID off: the PIN should unlock and be remembered as before, with no Face ID parts (${JSON.stringify({ offFace, offOk, pin: !!s10.pin, session: !!s10.session })})`);

    // 11. Face ID devices (item 1, Dec 13, 2026): a folded list with "this device"; a NEW device signs in with the phone
    //     (QR code), gets "Set up Face ID on this device too?", and sets up; Remove needs Face ID; a code-only device
    //     can't add one (no offer) but sees the list.
    {
      const envD = mkEnv(true);
      const F1 = await context(envD);
      await F1.page.goto(SITE); await F1.page.waitForTimeout(800);
      await F1.page.fill('#gate-pin', 'right-pin'); await F1.page.click('#gate-unlock'); await unlocked(F1.page);
      await F1.page.waitForSelector('#faceid-setup', { timeout: 4000 }); await F1.page.click('#faceid-setup');
      await F1.page.waitForFunction(() => { const d = document.getElementById('faceid-devices'); return d && /\(1\)/.test(d.querySelector('summary').textContent); }, null, { timeout: 5000 }).catch(() => {});
      const d1 = await F1.page.evaluate(() => { const d = document.getElementById('faceid-devices'); return d ? { open: d.open, sum: d.querySelector('summary').textContent, here: !!d.querySelector('.faceid-here'), rows: d.querySelectorAll('.faceid-dev').length } : null; });
      if (!d1 || d1.open || d1.sum !== 'Face ID devices (1)' || !d1.here || d1.rows !== 1) failures.push(`Face ID devices: after setup, a folded "Face ID devices (1)" line with "This device" (${JSON.stringify(d1)})`);
      const { credentials } = await F1.cdp.send('WebAuthn.getCredentials', { authenticatorId: F1.authenticatorId });
      // a new computer: its own (empty) Face ID, plus the phone nearby that holds the first device's passkey
      const F2 = await context(envD);
      // 'usb' stands in for the phone: like a phone over a QR code, it is a "cross-platform" authenticator (GitHub's browser has no 'cable')
      const { authenticatorId: phone } = await F2.cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'usb', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
      for (const c of credentials) await F2.cdp.send('WebAuthn.addCredential', { authenticatorId: phone, credential: c });
      await F2.page.goto(SITE); await F2.page.waitForSelector('#gate-faceid', { timeout: 4000 }).catch(() => {});
      await F2.page.click('#gate-faceid'); await unlocked(F2.page);
      await F2.page.waitForSelector('#faceid-offer', { timeout: 4000 }).catch(() => {});
      const offer = await F2.page.evaluate(() => { const o = document.getElementById('faceid-offer'); return o ? o.textContent : ''; });
      if (!/Set up Face ID on this device too\?/.test(offer) || !/You just signed in with your phone/.test(offer) || !/Set up this device/.test(offer)) failures.push(`Face ID devices: a new device that signed in with the phone should offer "Set up Face ID on this device too?" (${offer.slice(0, 120)})`);
      await F2.cdp.send('WebAuthn.removeVirtualAuthenticator', { authenticatorId: phone });   // the phone goes back in the pocket
      if (offer) { await F2.page.click('#faceid-setup'); await F2.page.waitForFunction(() => /is set up/.test((document.getElementById('faceid-offer') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {}); }
      const keys2 = JSON.parse(envD.LOOKUP_KV.m.get('lo-passkeys') || '[]');
      await F2.page.waitForFunction(() => { const d = document.getElementById('faceid-devices'); return d && /\(2\)/.test(d.querySelector('summary').textContent); }, null, { timeout: 5000 }).catch(() => {});
      const d2 = await F2.page.evaluate(() => { const d = document.getElementById('faceid-devices'); return d ? { sum: d.querySelector('summary').textContent, here: Array.from(d.querySelectorAll('.faceid-dev')).map((r) => !!r.querySelector('.faceid-here')) } : null; });
      if (keys2.length !== 2 || !d2 || d2.sum !== 'Face ID devices (2)' || d2.here.join() !== 'false,true') failures.push(`Face ID devices: the new device should be set up (2 devices, "This device" on the new one) (${keys2.length}, ${JSON.stringify(d2)})`);
      // Remove the first device from the new one: confirm, Face ID, gone
      await F2.page.evaluate(() => { document.getElementById('faceid-devices').open = true; });
      await F2.page.locator('#faceid-devices .faceid-remove').first().click();
      await F2.page.waitForSelector('.faceid-confirm', { timeout: 3000 }).catch(() => {});
      const ask = await F2.page.evaluate(() => (document.querySelector('.faceid-confirm') || {}).textContent || '');
      await F2.page.waitForTimeout(600);   // the Face ID check is fetched before the tap
      await F2.page.click('.faceid-yes').catch(() => {});
      await F2.page.waitForFunction(() => { const d = document.getElementById('faceid-devices'); return d && /\(1\)/.test(d.querySelector('summary').textContent); }, null, { timeout: 5000 }).catch(() => {});
      const keys3 = JSON.parse(envD.LOOKUP_KV.m.get('lo-passkeys') || '[]');
      const f1Ended = await F1.page.evaluate(() => linkCall('/session-check', { session: getSession() }).then((r) => r.status));
      if (!/^Remove iPhone\?|^Remove Computer\?|^Remove .+\?/.test(ask) || !/confirm with Face ID first/.test(ask) || keys3.length !== 1 || f1Ended !== 401) failures.push(`Face ID devices: Remove should ask, check Face ID, remove the device and end its sign-in (${ask.slice(0, 80)} | ${keys3.length} | ${f1Ended})`);
      // A device that only has the backup code: sees the list, but no offer to add itself
      const F3 = await context(envD);
      await F3.page.goto(SITE); await F3.page.waitForSelector('#gate-use-code', { timeout: 4000 }).catch(() => {});
      await F3.page.click('#gate-use-code'); await F3.page.fill('#gate-pin', 'right-pin'); await F3.page.click('#gate-unlock'); await unlocked(F3.page);
      await F3.page.waitForTimeout(1500);
      const d3 = await F3.page.evaluate(() => ({ offer: !!document.getElementById('faceid-offer'), list: !!document.getElementById('faceid-devices') }));
      if (d3.offer || !d3.list) failures.push(`Face ID devices: with only the backup code, no "Set up Face ID" offer (the Worker refuses it), but the list shows (${JSON.stringify(d3)})`);
    }
    } catch (e) {
      failures.push('Face ID: the test could not finish — ' + String(e.message || e).split('\n')[0]);
    } finally {
      for (const c of opened) await c.close().catch(() => {});
    }
  }

  /* PT. The PDF tools only when needed (Chris, Dec 14, 2026: "Yes, build it"). The PDF maker (jsPDF) and the QR maker no
     longer download when the page opens (lender or client). They start when the Save card comes near the screen, with
     the same files and integrity hashes as before; and Save's PDF waits for them (up to CONFIG.pdfToolsWaitMs) instead of
     falling back to plain text while they are still on their way. */
  {
    const JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    const JS_SRI = 'sha512-qZvrmS2ekKPF2mSznTQsxqPgnpkI4DNTlrdUmTzrDgektczlKNRRhy5X5AAOnx5S09ydFYWWNSfcEqDTTHgtNA==';
    const QR_URL = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
    const QR_SRI = 'sha512-ZDSPMa/JM1D+7kdg2x3BsruQ6T/JpJo3jWDWkCZsP+5yVyp1KfESqLI+7RqB5k24F7p2cV7i2YHh/890y6P6Sw==';
    const F = (m) => failures.push('PDF TOOLS: ' + m);
    const tools = (pg) => pg.evaluate(() => [...document.querySelectorAll('script[src*="cdnjs.cloudflare.com"]')].map((e) => ({ src: e.src, sri: e.getAttribute('integrity') || e.integrity, co: e.crossOrigin })));
    // 1. Nothing on open: lender screen and client screen
    if ((await tools(lender)).length) F('the lender screen loads the PDF tools on open (it never makes a PDF)');
    const crypto = require('crypto'), os = require('os');
    const STAND_IN = 'window.jspdf = { jsPDF: function(){ var d = new Proxy({}, { get: function(t, k){ if (k === "save") return function(){ window.__pdfSaved = Date.now(); }; if (k === "splitTextToSize") return function(x){ return [String(x)]; }; if (k === "getTextWidth") return function(){ return 10; }; if (k === "internal") return { pageSize: { getWidth: function(){ return 215.9; }, getHeight: function(){ return 279.4; } } }; return function(){ return d; }; } }); return d; } };';
    const standInSri = 'sha512-' + crypto.createHash('sha512').update(STAND_IN).digest('base64');
    const html = fs.readFileSync(path.resolve(ROOT, PAGE_FILE), 'utf8');
    if (!html.includes("src: '" + JS_URL + "', sri: '" + JS_SRI + "'") || !html.includes("src: '" + QR_URL + "', sri: '" + QR_SRI + "'")) F('the PDF tools list must keep the same files and integrity hashes as before');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pt-'));
    const tmpPage = path.join(tmpDir, 'index.html');
    fs.writeFileSync(tmpPage, html.split(JS_SRI).join(standInSri));   // test copy only: lets the stand-in PDF maker pass the integrity check
    const run = async (delayMs, waitMs) => {
      const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, timezoneId: 'America/New_York', locale: 'en-US' });
      const asked = [];
      await ctx.route('**/*', async (r) => {
        const u = r.request().url();
        if (u.startsWith('file:')) return r.continue();
        if (u === JS_URL) { asked.push('pdf'); if (delayMs < 0) return; await new Promise((ok) => setTimeout(ok, delayMs)); return r.fulfill({ status: 200, contentType: 'application/javascript', body: STAND_IN, headers: { 'access-control-allow-origin': '*' } }); }
        if (u === QR_URL) { asked.push('qr'); return r.abort(); }
        return r.abort();
      });
      const pg = await ctx.newPage();
      try {
        await pg.goto('file://' + tmpPage + '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Test', { timeout: 15000 });
      } catch (e) {   // e.g. a page that still waits for the PDF tools before it can open
        await ctx.close();
        return { error: 'the page did not open (' + String(e.message || e).split('\n')[0] + ')', onOpen: [], asked, els: [], pdfAfter: null, fallbackAfter: null };
      }
      await pg.waitForTimeout(800);
      const onOpen = await tools(pg);
      const out = await pg.evaluate(async ({ waitMs }) => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        if (waitMs) CONFIG.pdfToolsWaitMs = waitMs;
        let tAnswer = 0, fallback = 0;
        window.fetch = async () => { await wait(200); tAnswer = Date.now(); return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
        window.open = () => { fallback = Date.now(); return { document: document.implementation.createHTMLDocument('x'), print: () => {} }; };
        document.getElementById('save-email').value = 'a@example.com';
        document.getElementById('save-label').value = 'x';
        document.getElementById('save-address').value = '1 Main St';
        const b = document.getElementById('btn-save-scenario'); b.disabled = false; b.style.display = '';
        b.click();
        for (let i = 0; i < 80 && !window.__pdfSaved && !fallback; i++) await wait(100);
        const els = [...document.querySelectorAll('script[src*="cdnjs.cloudflare.com"]')].map((e) => ({ src: e.src, sri: e.getAttribute('integrity') || e.integrity, co: e.crossOrigin }));
        return { pdfAfter: window.__pdfSaved ? window.__pdfSaved - tAnswer : null, fallbackAfter: fallback ? fallback - tAnswer : null, els };
      }, { waitMs });
      await ctx.close();
      return Object.assign({ onOpen, asked }, out);
    };
    // 2. The PDF maker arrives 2.5 s late: Save waits for it and makes the real PDF (no plain-text fallback)
    const late = await run(2500, 0);
    if (late.error) F('PDF maker arriving late: ' + late.error);
    if (late.onOpen.length) F(`the client screen loads the PDF tools on open: ${JSON.stringify(late.onOpen)}`);
    if (!late.asked.includes('pdf') || !late.asked.includes('qr')) F(`Save should ask for both tools (asked: ${JSON.stringify(late.asked)})`);
    const pdfEl = late.els.find((e) => e.src === JS_URL);
    if (!pdfEl || pdfEl.co !== 'anonymous') F(`the PDF maker should be added with its integrity hash and crossorigin anonymous: ${JSON.stringify(late.els)}`);
    if (late.fallbackAfter !== null) F(`Save fell back to plain text instead of waiting for the PDF maker (${late.fallbackAfter} ms after the answer)`);
    if (late.pdfAfter === null || late.pdfAfter < 1800) F(`the PDF should be made once the PDF maker arrives, about 2.5 s after it was asked for (made ${late.pdfAfter} ms after the answer)`);
    // 3. The PDF maker never arrives: after CONFIG.pdfToolsWaitMs the plain-text fallback opens (Save never hangs)
    const never = await run(-1, 1500);
    if (never.error) F('PDF maker never arriving: ' + never.error);
    if (never.pdfAfter !== null) F('a PDF was made with no PDF maker');
    if (never.fallbackAfter === null || never.fallbackAfter < 2000 || never.fallbackAfter > 4500) F(`with no PDF maker the plain-text fallback should open about 2.5 s after the answer (1 s + the 1.5 s wait); opened after ${never.fallbackAfter} ms`);
    // 4. Coming near the Save card starts the downloads before any tap
    {
      const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
      const asked = [];
      await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith('file:')) return r.continue(); if (/cdnjs/.test(u)) asked.push(u === JS_URL ? 'pdf' : 'qr'); return r.abort(); });
      const pg = await ctx.newPage();
      await pg.goto(PAGE + '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Test');
      await pg.waitForTimeout(800);
      const before = asked.length;
      await pg.evaluate(() => document.getElementById('btn-save-scenario').scrollIntoView());
      await pg.waitForTimeout(800);
      if (before) F(`the client screen asked for the PDF tools before the Save card came near (${before} request(s))`);
      if (!asked.includes('pdf') || !asked.includes('qr')) F(`scrolling near the Save card should start both downloads (asked: ${JSON.stringify(asked)})`);
      await ctx.close();
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  if (!P.welcomeOpen || !P.welcomeClosedByBack || !P.stillOnCalculator) failures.push(`UX12: Back should close the welcome popup and stay on the calculator (${JSON.stringify(P)})`);
  if (!sk.during || !sk.after) failures.push(`UX1: the tax lookup should show a placeholder card while loading (${JSON.stringify(sk)})`);

  await browser.close();

  for (const e of pageErrors) failures.push('Page error — ' + e);

  /* Q9: --update only saves new locked numbers when EVERY other check passed
     (independent math, screens agree, feature checks, no page errors).
     The locked-number comparison is the only check allowed to differ. */
  if (UPDATE && failures.length) {
    console.log(`\nREFUSED: new numbers were NOT saved — ${failures.length} other check(s) failed. Fix these first:`);
    failures.forEach((f) => console.log('  ✗ ' + f));
    process.exit(1);
  }
  if (UPDATE) {
    fs.writeFileSync(EXPECTED_FILE, JSON.stringify(actual, null, 2) + '\n');
    console.log(`Locked values written for ${scenarios.length} scenarios → tests/expected.json`);
  }

  notes.forEach((n) => console.log('NOTE  ' + n));
  if (failures.length) {
    console.log(`\nFAILED (${PAGE_FILE}) — ${failures.length} difference(s):`);
    failures.forEach((f) => console.log('  ✗ ' + f));
    process.exit(1);
  }
  console.log(`\nPASSED (${PAGE_FILE}, ${lenderVersion}) — ${scenarios.length} scenarios: math engine, reference math, lender screen, client link, client screen.`);
})().catch((e) => { console.error(e); process.exit(1); });
