/* ============================================================
   Checks on the new "Save Scenario" email design (Chris, Dec 6, 2026). Runs by itself on GitHub with the
   B6 test page checks (see .github/workflows/b6-check.yml), and by hand:

     node tools/check-email.js

   The design (email/scenario-email-b6.html, built by tools/make-email.js) is NOT IN USE YET. Today's
   emails still use email/scenario-email-template.html. These checks protect the new design until it is.

   1. email/scenario-email-b6.html is exactly what tools/make-email.js would build right now.
   2. Every blank is one the page or the email service fills in, and every "only when" / "unless" block closes.
   3. Filled in by the REAL email service (tax-worker.js, run here with nothing sent) from test values
      (never a real client), it reads right: rows with nothing in them are left
      out, the EST / ACTUAL / QUOTED tags and the tax note follow the numbers, the "Reopen your scenario"
      button shows only with a saved link, "For:" only with names, and the status words follow the DTI.
   4. White label: with the lender renamed, nothing of Chris's shows anywhere (name, phone, NMLS #, email,
      website, company, brand, tagline). "Equal Housing Opportunity" is always there.
   5. One column on a computer and on a phone (Chris's Dec 15 mockup): the payment breakdown card sits above
      the loan details card at the same width; nothing makes the email scroll sideways (not even a paid-off
      debt's long "Other Monthly Debts" value); the photo shows at 66 x 66.
   6. The photo (email/headshot-b6.png): 198 x 198, see-through corners, and the sky ring is OUTSIDE the
      photo (Chris spotted the first version's ring sitting inside the photo's edge on his phone).
   7. Dark mode, in a rough model of the Gmail iPhone app (which recolors every plain color and leaves
      one-color "gradients" and pictures alone; Chris's phone, Dec 6, 2026). Chris, Dec 15, 2026: "I dont want
      the email susceptible to light/dark mode", "Dark blue, white text", sides "guaranteed white". As written,
      in Gmail light and in Gmail dark, every piece keeps its own color and its white words:
      - the white sides, the dark navy panel, the header, the scenario card, the DTI card, the total payment,
        the status pill, the Reopen button, a breakdown row, a total row and the Questions button;
      - the DTI bar keeps its true green, yellow and red;
      - if the small style block is dropped on the way, Gmail recolors colors and words together and every
        piece stays readable (the colors and the word fix come from that one block on purpose);
      - the brand line is all white in Gmail, light and dark, and keeps its sky-blue letters elsewhere
        (punch 5, Dec 12, 2026: real Gmail turned the sky letters peach).
      The real Gmail app is confirmed on Chris's phone before this design goes live.

   To prove a check catches a problem, point it at a broken copy:
     EMAIL_FILE=/path/broken.html PHOTO_FILE=/path/old.png node tools/check-email.js
   ============================================================ */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const ROOT = path.resolve(__dirname, '..');
const { PAGE_BLANKS, SERVICE_BLANKS } = require('./make-email.js');
const EMAIL_FILE = process.env.EMAIL_FILE || path.join(ROOT, 'email', 'scenario-email-b6.html');
const PHOTO_FILE = process.env.PHOTO_FILE || path.join(ROOT, 'email', 'headshot-b6.png');
let failed = 0;
function report(ok, what, detail) { console.log((ok ? '  ok    ' : '  FAIL  ') + what + (detail ? '\n          ' + detail : '')); if (!ok) failed++; }

// ---- The blanks, filled in the way EmailJS does: a plain blank is made safe for a web page; an "only when"
// block shows when the value is not empty; an "unless" block when it is.
const TAG = /\{\{([#^/]?)\s*([a-z_]+)\s*\}\}/g;
function parse(tpl) {
  const root = { kids: [] }, stack = [root];
  let last = 0, m;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(tpl))) {
    const top = stack[stack.length - 1];
    if (m.index > last) top.kids.push({ t: 'text', v: tpl.slice(last, m.index) });
    if (m[1] === '#' || m[1] === '^') { const n = { t: m[1], v: m[2], kids: [] }; top.kids.push(n); stack.push(n); }
    else if (m[1] === '/') { if (top.v !== m[2]) throw new Error('the block "' + m[2] + '" closes out of order'); stack.pop(); }
    else top.kids.push({ t: 'var', v: m[2] });
    last = TAG.lastIndex;
  }
  if (last < tpl.length) stack[stack.length - 1].kids.push({ t: 'text', v: tpl.slice(last) });
  if (stack.length !== 1) throw new Error('the block "' + stack[stack.length - 1].v + '" never closes');
  return root;
}
const SAFE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '/': '&#x2F;', '`': '&#x60;', '=': '&#x3D;' };
const full = (x) => !(x === undefined || x === null || x === '' || x === false || x === 0);
function render(tpl, data) {
  const out = (n) => n.kids.map((k) => k.t === 'text' ? k.v
    : k.t === 'var' ? (data[k.v] == null ? '' : String(data[k.v]).replace(/[&<>"'/`=]/g, (c) => SAFE[c]))
    : k.t === '#' ? (full(data[k.v]) ? out(k) : '')
    : (full(data[k.v]) ? '' : out(k))).join('');
  return out(parse(tpl));
}

// ---- Test values. The page's own fields, as the page sends them (test scenario only, never a client).
const BASE = {
  scenario_label: 'Test scenario', property_address: '123 Test St, St. Petersburg', client_names: 'Sarah',
  loan_type: 'CONV', purchase_price: '$400,000', down_payment: '5% ($20,000)', rate: 'Not disclosed', term: '30 years',
  county: 'Pinellas', mill_rate: '17.43', homestead: 'Yes', monthly_pi: '$2,528', monthly_tax: '$508', monthly_ins: '$167',
  flood: 'None', hoa: 'None', cdd: 'None', pmi: '$184', rental_active: 'No', gross_rent: 'N/A', rental_shortfall: 'None',
  housing_payment: '$3,387', other_debts: '$800', total_obligations: '$4,187', front_dti: '30.790%', back_dti: '38.062%',
  dti_status: 'Looks Good', prepared_date: 'December 6, 2026', tax_tag: 'EST', ins_tag: 'EST', mi_tag: 'EST',
  bar_ok: 78.2, bar_warn: 12.7, bar_over: 9.1, bar_pos: 69.2, dti_warn: 43, dti_max: 50,
};
// The lender, read from the calculator page's own settings (nothing of Chris's is typed here). Since Dec 14, 2026 the
// B6 look lives in preview/index.html (the /b6/ test page is retired).
const pageHtml = fs.readFileSync(path.join(ROOT, 'preview', 'index.html'), 'utf8');
const L = new Function('return ({' + pageHtml.match(/lender:\s*\{([\s\S]*?)\},\s*\/\*/)[1] + '})')();
const brandBits = pageHtml.match(/class="b6-brand"[^>]*>([\s\S]*?)<\/div>/)[1].split(/<span class="b6-to">|<\/span>/);
const PHOTO = 'data:image/png;base64,' + fs.readFileSync(PHOTO_FILE).toString('base64');

// ---- The rest of the fields come from the REAL email service (tax-worker.js), so the design and the service
// are checked together. It runs here with stand-ins for EmailJS, the human check and storage: nothing is sent.
// "Pat Example" is the same service with its lender block swapped, to check white label end to end.
const WORKER_SRC = fs.readFileSync(path.join(ROOT, 'tax-worker.js'), 'utf8');
const PAT_LENDER = `const LENDER = {
  name: 'Pat Example', title: 'Loan Advisor', company: 'Example Home Loans', nmls: '1234567',
  phone: '5550100199', phoneDisplay: '555.010.0199', website: 'https://example.com', tagline: '',
  brand: ['Pat', 'Home', "'s"], photoUrl: 'https://calc.example.com/email/headshot-b6.png', calcUrl: 'https://calc.example.com/',
};`;
async function loadWorker(name, src) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ce-')), name + '.mjs');
  fs.writeFileSync(file, src);
  return (await import(pathToFileURL(file).href)).default;
}
async function serviceParams(cases) {
  const chris = await loadWorker('chris', WORKER_SRC);
  const patSrc = WORKER_SRC.replace(/const LENDER = \{[\s\S]*?\n\};/, PAT_LENDER).replace(/lenderEmail: '[^']*'/, "lenderEmail: 'pat@example.com'");
  if (patSrc === WORKER_SRC || !/name: 'Pat Example'/.test(patSrc)) throw new Error('could not swap the email service\'s lender block');
  const pat = await loadWorker('pat', patSrc);
  const realFetch = globalThis.fetch;
  let captured = null;
  globalThis.fetch = async (url, opts) => {
    url = String(url);
    if (url.includes('api.emailjs.com')) { captured = JSON.parse(opts.body).template_params; return new Response('OK', { status: 200 }); }
    if (url.includes('turnstile/v0/siteverify')) return new Response(JSON.stringify({ success: true, hostname: 'calc.christoclose.com' }), { status: 200 });
    throw new Error('unexpected outside call: ' + url);
  };
  const kv = () => { const m = new Map(); return { async get(k, t) { const v = m.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, async put(k, v) { m.set(k, v); } }; };
  const out = [];
  try {
    for (const c of cases) {
      const env = { EMAILJS_PRIVATE_KEY: 'x', TURNSTILE_SECRET: 's', EMAIL_LIMITS_KV: kv(), LOOKUP_KV: kv(), EMAIL_LIMITER: { limit: async () => ({ success: true }) } };
      await env.LOOKUP_KV.put('link:LenderLnk1', JSON.stringify({ p: { pp: '400000', inc: '11000', rt: '7' }, by: 'lender', created: Date.now() }));
      const body = { params: Object.assign({ to_email: 'test@example.com' }, c.page), turnstileToken: 'tok', from: 'LenderLnk1', page: 'preview' };   // a preview-page Save (the 'b6' page name was retired Dec 17, 2026)
      if (c.link !== false) Object.assign(body, { linkId: 'AbCdEfGhJk', linkParams: { pp: '400000', inc: '11000', rt: '7' } });
      captured = null;
      const r = await (c.lender === 'pat' ? pat : chris).fetch(new Request('https://w.example/send-scenario', { method: 'POST',
        headers: { Origin: 'https://calc.christoclose.com', 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify(body) }), env, {});
      if (r.status !== 200 || !captured) throw new Error('the email service did not send "' + c.name + '": ' + r.status + ' ' + (await r.text()));
      // The photo is shown from this folder (this check has no internet); its web address is checked by the service's own tests.
      out.push(Object.assign({}, captured, { photo_url: PHOTO }));
    }
  } finally { globalThis.fetch = realFetch; }
  return out;
}
const UNTIL = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(Date.now() + 90 * 86400000));
const CHRIS_FIRST = L.name.split(' ')[0];
const CASES = [
  { name: 'usual', page: BASE,
    has: ['For: Sarah', 'Reopen your scenario', 'Link works until ' + UNTIL, 'Ratios look good!', 'Property tax is an estimate.',
      'Ask ' + CHRIS_FIRST + ' about it.', 'Mortgage Insurance', 'Equal Housing Opportunity', 'Prepared by ' + L.name, 'You: 38.062%'],
    not: ['Flood Insurance', 'HOA', 'Community Fee', 'Interest Rate', 'Rental Property Shortfall', 'Current home', 'ACTUAL', 'QUOTED', 'paid off before closing', '{{', '}}'],
    tags: { EST: 3 }, link: 'https://calc.christoclose.com/preview/?s=AbCdEfGhJk' },
  { name: 'red zone', page: Object.assign({}, BASE, { dti_status: 'OVER LIMIT', back_dti: '52.336%', front_dti: '42.336%', bar_pos: 95.2 }),
    has: ['DTI is over the limit. Give ' + CHRIS_FIRST + ' a call.', '52.336%'], not: ['Ratios look good!'] },
  { name: 'yellow zone', page: Object.assign({}, BASE, { dti_status: 'Approaching Limit', back_dti: '45.100%', bar_pos: 82.0 }),
    has: ['DTI is approaching the limit'], not: ['Ratios look good!'] },
  { name: 'longest', page: Object.assign({}, BASE, { client_names: 'Sarah & Mike', rate: '7.000%', flood: '$150/mo', hoa: '$350/mo',
      cdd: '$1,800/yr ($150/mo)', rental_active: 'Yes', gross_rent: '$2,200', rental_shortfall: '$950', housing_payment: '$4,037',
      total_obligations: '$5,787', back_dti: '41.335%', bar_pos: 75.2 }),
    has: ['For: Sarah & Mike', 'Flood Insurance', 'HOA', 'Community Fee (CDD)', 'Interest Rate', '7.000%', 'Rental Property Shortfall',
      'Current home (becoming a rental)', 'Gross Monthly Rent', '$2,200'] },
  { name: 'own numbers', page: Object.assign({}, BASE, { monthly_tax: '$450', monthly_ins: '$210', pmi: '$95', tax_tag: 'ACTUAL', ins_tag: 'ACTUAL', mi_tag: 'QUOTED' }),
    has: ['Depending on when the home last sold, a new owner’s second-year property tax bill can be quite different.'],
    not: ['Property tax is an estimate', 'EST'], tags: { ACTUAL: 2, QUOTED: 1 } },
  { name: 'FHA', page: Object.assign({}, BASE, { loan_type: 'FHA', down_payment: '3.5% ($14,000)', mi_tag: '' }),
    has: ['Mortgage Insurance', 'FHA back-end DTI limits'], not: ['QUOTED'], tags: { EST: 2 } },
  // Paid-off debts (Dec 13, 2026): when the client checks a debt as paid off, the lender flag line shows under the status
  { name: 'paid off', page: Object.assign({}, BASE, { other_debts: '$1,100 (assumes paid off: Car, Student loan)', pdf_note: 'Assumes Car paid off before closing (payoff about $50,000). Without that, back-end DTI is 55.571% (over the limit).' }),
    has: ['Assumes Car paid off before closing (payoff about $50,000). Without that, back-end DTI is 55.571% (over the limit).'] },
  { name: 'no saved link', page: BASE, link: false, not: ['Reopen your scenario', 'Link works until'] },
  { name: 'no names', page: Object.assign({}, BASE, { client_names: '' }), not: ['For:'] },
  { name: 'no DTI', page: (() => { const p = Object.assign({}, BASE, { dti_status: 'N/A', back_dti: 'N/A', front_dti: 'N/A' });
      for (const k of ['bar_ok', 'bar_warn', 'bar_over', 'bar_pos', 'dti_warn', 'dti_max']) delete p[k]; return p; })(),
    has: ['N/A'], not: ['You:', 'back-end DTI limits', 'Ratios look good!'] },
  { name: 'lender renamed', page: BASE, lender: 'pat', white: true,
    has: ['Prepared by Pat Example', 'Ask Pat about it.', 'Questions? Call Pat: 555.010.0199', 'Contact Pat for current pricing',
      'Loan Advisor', 'Example Home Loans', 'NMLS# 1234567', 'Equal Housing Opportunity', 'PatHome\'s'] },
];
// Everything of Chris's, from the page's own settings, that must never show for another lender.
const CHRIS_BITS = [L.name, L.name.split(' ')[0], L.name.split(' ').slice(-1)[0], L.nmls, L.phone, L.phoneDisplay,
  L.emailParts.join('@'), L.emailParts[1], L.website.replace(/^https?:\/\//, '').replace(/\/$/, ''), L.company, L.title, brandBits.join(''), 'Employee Owned'];

// ---- A rough model of the Gmail iPhone app in dark mode: every plain color is flipped (dark to light,
// light to dark); one-color gradients and pictures are left alone. Gmail's own wrapper is added the way
// Gmail adds it, so its "u + .body" rules apply. dropStyle: the style block lost on the way.
const flip = (hex) => '#' + (0xFFFFFF ^ parseInt(hex.slice(1), 16)).toString(16).padStart(6, '0');
function gmailDark(html, dropStyle) {
  let h = dropStyle ? html.replace(/<style>[\s\S]*?<\/style>/, '') : html;
  h = h.replace(/<body class="body"([^>]*)>/, '<body><u></u><div class="body"$1>').replace('</body>', '</div></body>');
  h = h.replace(/(background-color|background|color)\s*:\s*(#[0-9a-fA-F]{6})\b/g, (m, k, c) => k + ':' + flip(c));
  return h.replace(/bgcolor="(#[0-9a-fA-F]{6})"/g, (m, c) => 'bgcolor="' + flip(c) + '"');
}
// Gmail with its wrapper but no recoloring (Gmail in light mode)
const gmailLight = (html) => html.replace(/<body class="body"([^>]*)>/, '<body><u></u><div class="body"$1>').replace('</body>', '</div></body>');
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const near = (a, b, tol) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= tol;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const SKY = rgb('#9CD3FF'), NAVY = rgb('#13213F'), ZONES = [['green', rgb('#27AE60')], ['yellow', rgb('#F5B041')], ['red', rgb('#E74C3C')]];

(async () => {
  const tpl = fs.readFileSync(EMAIL_FILE, 'utf8');

  // 1. Is the saved design current?
  if (!process.env.EMAIL_FILE) {
    const r = spawnSync(process.execPath, [path.join(__dirname, 'make-email.js'), '--check'], { encoding: 'utf8' });
    report(r.status === 0, 'email/scenario-email-b6.html matches a fresh build', r.status === 0 ? '' : (r.stderr || r.stdout || '').trim());
  }

  // 2. The blanks
  const known = new Set(PAGE_BLANKS.concat(SERVICE_BLANKS));
  const used = new Set(); let m; TAG.lastIndex = 0;
  while ((m = TAG.exec(tpl))) used.add(m[2]);
  const strays = (tpl.replace(TAG, '').match(/\{\{|\}\}/g) || []).length;
  const unknown = [...used].filter((n) => !known.has(n));
  report(!strays && !unknown.length, 'every blank is one the page or the email service fills in',
    (strays ? strays + ' broken double braces. ' : '') + (unknown.length ? 'Unknown: ' + unknown.join(', ') : ''));
  let parsed = true;
  try { parse(tpl); } catch (e) { parsed = false; report(false, 'every "only when" and "unless" block closes', e.message); }
  if (parsed) report(true, 'every "only when" and "unless" block closes');
  const inline = (tpl.replace(/<style>[\s\S]*?<\/style>/g, '').match(/[\s;"]background\s*:/g) || []).length;
  report(!inline, 'colors are written as "background-color" (some sending tools drop the short form)', inline ? inline + ' short forms' : '');
  if (!parsed) { console.log('\n' + failed + ' check(s) failed.'); process.exit(1); }

  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    // 2b. The "only when" / "unless" blocks stay put when a browser reads the unfilled file (Dec 15, 2026: EmailJS's own
    // preview showed the Reopen block's tags above the header, because tags between table rows get moved out of the table).
    {
      const page = await browser.newPage();
      await page.setContent(tpl, { waitUntil: 'domcontentloaded' });
      const seen = await page.evaluate(() => {
        const out = [], re = /\{\{[#^/][a-z_]+\}\}/g;
        const walk = (n) => {
          if (n.nodeType === 1) { for (const a of n.attributes) out.push(...(a.value.match(re) || [])); }
          if (n.nodeType === 3 || n.nodeType === 8) out.push(...(n.nodeValue.match(re) || []));
          for (const c of n.childNodes) walk(c);
        };
        walk(document.documentElement);
        return out;
      });
      await page.close();
      const want = tpl.match(/\{\{[#^/][a-z_]+\}\}/g) || [];
      const ok = seen.join() === want.join();
      let at = 0; while (at < want.length && seen[at] === want[at]) at++;
      report(ok, 'the "only when" and "unless" blocks stay in place when a browser reads the file',
        ok ? '' : 'first moved tag: ' + (want[at] || seen[at]) + ' (tag ' + (at + 1) + ' of ' + want.length + ')');
    }

    // 3, 4, 5. Each test case, on a computer and on a phone
    const filled = await serviceParams(CASES);
    CASES.forEach((c, i) => { c.data = filled[i]; });
    for (const c of CASES) {
      const html = render(tpl, c.data);
      if (c.link) report(c.data.reopen_url === c.link, c.name + ': the Reopen button goes to the saved link', c.data.reopen_url);
      for (const width of [700, 375]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.setContent(html, { waitUntil: 'load' });
        // By hand only: EMAIL_PICTURES=<folder> saves a picture of each case (nothing is saved on GitHub)
        if (process.env.EMAIL_PICTURES) await page.screenshot({ path: path.join(process.env.EMAIL_PICTURES, c.name.replace(/\W+/g, '-') + '-' + width + '.png'), fullPage: true });
        const got = await page.evaluate(() => {
          const img = document.querySelector('img');
          // the breakdown card and the loan details card: [left, top, width, bottom]
          const cols = ['Monthly payment breakdown', 'Loan details'].map((h) => {
            const d = [...document.querySelectorAll('div')].find((x) => x.children.length === 0 && x.textContent.trim() === h);
            const t = d && d.closest('table.gm-card');
            if (!t) return null;
            const r = t.getBoundingClientRect(); return [r.left, r.top, r.width, r.bottom];
          }).filter(Boolean);
          return { text: document.body.innerText.replace(/\s+/g, ' '), sideways: document.documentElement.scrollWidth - innerWidth,
            img: img ? [img.naturalWidth, img.getBoundingClientRect().width, img.getBoundingClientRect().height] : null, cols };
        });
        await page.close();
        const where = c.name + ', ' + (width === 700 ? 'computer' : 'phone');
        if (width === 700) {
          const missing = (c.has || []).filter((t) => !got.text.includes(t));
          const extra = (c.not || []).filter((t) => got.text.includes(t) || html.includes(t) && /\{\{|\}\}/.test(t));
          report(!missing.length && !extra.length, where + ': reads right',
            (missing.length ? 'Missing: ' + missing.join(' | ') + '. ' : '') + (extra.length ? 'Should not show: ' + extra.join(' | ') : ''));
          if (c.tags) {
            const counts = {}; for (const w of ['EST', 'ACTUAL', 'QUOTED']) counts[w] = (got.text.match(new RegExp('(?<![A-Z])' + w + '(?![A-Za-z])', 'g')) || []).length;
            const want = Object.assign({ EST: 0, ACTUAL: 0, QUOTED: 0 }, c.tags);
            const okTags = Object.keys(want).every((k) => counts[k] === want[k]);
            report(okTags, where + ': the EST / ACTUAL / QUOTED tags', okTags ? '' : 'Got ' + JSON.stringify(counts) + ', want ' + JSON.stringify(want));
          }
          if (c.white) {
            const leaks = CHRIS_BITS.filter((b) => b && html.toLowerCase().includes(String(b).toLowerCase()));
            report(!leaks.length, where + ': nothing of Chris\'s shows (white label)', leaks.length ? 'Found: ' + leaks.join(' | ') : '');
          }
        }
        const side = got.cols.length === 2 && got.cols[1][1] >= got.cols[0][3] - 1 && Math.abs(got.cols[0][2] - got.cols[1][2]) < 1;
        report(got.sideways <= 0 && side && got.img && got.img[0] > 0 && Math.round(got.img[1]) === 66 && Math.round(got.img[2]) === 66,
          where + ': one column (breakdown above loan details), no sideways scrolling, photo at 66 x 66',
          'sideways by ' + got.sideways + ' px; columns ' + JSON.stringify(got.cols.map((x) => x.map(Math.round))) + '; photo ' + JSON.stringify(got.img));
      }
    }

    // 6. The photo
    {
      const page = await browser.newPage();
      await page.setContent('<img id="p" src="' + PHOTO + '">', { waitUntil: 'load' });
      const p = await page.evaluate(() => {
        const img = document.getElementById('p'), N = img.naturalWidth, c = document.createElement('canvas');
        c.width = N; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, N, c.height).data, at = (px, py) => { const i = (py * N + px) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
        let rim = 0, off = [];
        for (let deg = 0; deg < 360; deg += 2) {
          for (const back of [1, 2, 3.5, 5]) {
            const r = N / 2 - back, px = Math.round(N / 2 - 0.5 + r * Math.cos(deg * Math.PI / 180)), py = Math.round(N / 2 - 0.5 + r * Math.sin(deg * Math.PI / 180));
            const v = at(px, py);
            if (v[3] > 40) { rim++; if (Math.abs(v[0] - 156) + Math.abs(v[1] - 211) + Math.abs(v[2] - 255) > 18) off.push(deg + '°: ' + v.slice(0, 3).join(',')); }
          }
        }
        return { w: N, h: img.naturalHeight, corners: [at(0, 0)[3], at(N - 1, 0)[3], at(0, N - 1)[3], at(N - 1, N - 1)[3]], middle: at(N >> 1, N >> 1)[3], rim, off: off.slice(0, 4), offCount: off.length };
      });
      await page.close();
      report(p.w === 198 && p.h === 198, 'the photo is 198 x 198 (sharp at 66 x 66 on phones)', 'it is ' + p.w + ' x ' + p.h);
      report(p.corners.every((a) => a === 0) && p.middle === 255, 'the photo\'s corners are see-through', 'corners ' + p.corners.join(','));
      report(p.rim > 100 && p.offCount === 0, 'the sky ring is outside the photo: nothing but ring color at the rim',
        p.offCount + ' rim spots are not the ring color, e.g. ' + p.off.join(' | '));
    }

    // 7. Dark mode, in the rough Gmail iPhone model
    {
      const html = render(tpl, CASES[0].data);
      // Each piece: how to find it, the color it must keep, where to read its color, where its words are.
      // bg 'edge' = just inside the left end, halfway down (pills and rows); 'corner' = just inside the top right corner (cards).
      const PIECES = [
        { name: 'header', color: '#13213F', find: 'td.gmail-navy', bg: 'corner', text: 'Housing Payment Calculator' },
        { name: 'scenario card', color: '#1E3A5F', find: 'table.gm-card', bg: 'corner', text: 'Test scenario' },
        { name: 'DTI card', color: '#1E3A5F', find: 'table.gm-card', has: 'BACK-END DTI', bg: 'corner', text: '38.062%' },
        { name: 'total payment', color: '#2F6FB5', find: 'table.gm-total', bg: 'corner' },
        { name: 'status pill', color: '#17803F', find: 'table.gm-status', bg: 'edge', locked: true },
        { name: 'Reopen button', color: '#2A73D6', find: 'table.gm-button', bg: 'edge' },
        { name: 'breakdown row', color: '#264A73', find: 'table.gm-row', bg: 'edge' },
        { name: 'total row', color: '#13213F', find: 'table.gm-navy', bg: 'edge' },
        { name: 'Questions button', color: '#1E3A5F', find: 'table.gm-card[align="center"]', bg: 'edge' },
      ];
      const look = async (doc, label) => {
        const page = await browser.newPage({ viewport: { width: 700, height: 900 } });
        await page.setContent(doc, { waitUntil: 'load' });
        await page.evaluate(() => window.scrollTo(0, 0));
        const boxes = await page.evaluate((pieces) => {
          const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, width: r.width, height: r.height }; };
          const leaf = (root, t) => [...root.querySelectorAll('div')].find((d) => d.children.length === 0 && d.textContent.trim() === t);
          const out = {};
          for (const p of pieces) {
            const el = [...document.querySelectorAll(p.find)].find((e) => !p.has || e.textContent.includes(p.has));
            if (!el) { out[p.name] = null; continue; }
            const words = p.text ? leaf(el, p.text) : el;
            out[p.name] = { box: box(el), words: words ? box(words) : box(el) };
          }
          const panel = document.querySelector('table.gm-panel');
          const head = document.querySelector('td.gmail-navy');
          const brand = head && head.querySelector('div[style*="font-size:13px"]');
          return { pieces: out, panel: panel && box(panel), page: { width: innerWidth, height: document.documentElement.scrollHeight },
            bar: [...document.querySelectorAll('td[height="10"]')].map(box), brand: brand && box(brand), head: head && box(head) };
        }, PIECES);
        const shot = async (clip) => {
          const png = await page.screenshot({ fullPage: true, clip: { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.max(1, Math.round(clip.width)), height: Math.max(1, Math.round(clip.height)) } });
          const p2 = await browser.newPage();
          const px = await p2.evaluate(async (b64) => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const x = c.getContext('2d'); x.drawImage(img, 0, 0); return Array.from(x.getImageData(0, 0, img.width, img.height).data);
          }, png.toString('base64'));
          await p2.close();
          const out = []; for (let i = 0; i < px.length; i += 4) out.push([px[i], px[i + 1], px[i + 2]]); return out;
        };
        const dot = async (x, y) => (await shot({ x: x - 1, y: y - 1, width: 2, height: 2 }))[0];
        const result = { label, pieces: {} };
        // the white sides: halfway down, between the window's left edge and the panel
        result.sides = boxes.panel ? await dot(Math.max(2, boxes.panel.x / 2), boxes.panel.y + boxes.panel.height / 2) : null;
        // the navy panel: just inside its left edge, halfway down (a gap between the cards)
        result.panel = boxes.panel ? await dot(boxes.panel.x + 4, boxes.panel.y + boxes.panel.height / 2) : null;
        for (const p of PIECES) {
          const b = boxes.pieces[p.name];
          if (!b) { result.pieces[p.name] = null; continue; }
          const B = b.box;
          const bg = p.bg === 'edge' ? await dot(B.x + 4, B.y + B.height / 2) : await dot(B.x + B.width - 8, B.y + 8);
          const txt = await shot(b.words);
          const w = txt.reduce((best, q) => (contrast(q, bg) > contrast(best, bg) ? q : best), bg);
          result.pieces[p.name] = { bg, words: w, ratio: contrast(bg, w) };
        }
        result.bar = [];
        for (const b of boxes.bar) result.bar.push(await dot(b.x + b.width / 2, b.y + b.height / 2));
        // the brand line: how many of its pixels are sky blue, and its brightest letters against the header
        const brandPx = boxes.brand ? await shot(boxes.brand) : [];
        const headBg = result.pieces.header ? result.pieces.header.bg : [0, 0, 0];
        result.skyPx = brandPx.filter((q) => near(q, SKY, 40)).length;
        result.brandWords = brandPx.reduce((best, q) => (contrast(q, headBg) > contrast(best, headBg) ? q : best), headBg);
        await page.close();
        return result;
      };
      const views = [await look(html, 'as written'), await look(gmailLight(html), 'Gmail light'), await look(gmailDark(html, false), 'Gmail dark')];
      const dropped = await look(gmailDark(html, true), 'Gmail dark, style block lost');
      const [light, gLight, dark] = views;
      const WHITE = [255, 255, 255];
      for (const v of views) {
        report(!!v.sides && near(v.sides, WHITE, 6) && !!v.panel && near(v.panel, rgb('#0D1830'), 12),
          v.label + ': white sides around the dark navy panel', 'sides ' + (v.sides || []).join(',') + ', panel ' + (v.panel || []).join(','));
        const bad = PIECES.filter((p) => { const r = v.pieces[p.name]; return !r || !near(r.bg, rgb(p.color), 12) || lum(r.words) < 0.75 || r.ratio < 4.5; })
          .map((p) => { const r = v.pieces[p.name]; return p.name + (r ? ' (color ' + r.bg.join(',') + ', words ' + r.words.join(',') + ', ' + r.ratio.toFixed(1) + ':1)' : ' (not found)'); });
        report(!bad.length, v.label + ': every piece keeps its color and its white words (header, cards, total, status, buttons, rows)', bad.join(' | '));
      }
      const barOk = (r) => r.bar.length === 3 && r.bar.every((c, i) => near(c, ZONES[i][1], 12));
      report(barOk(light) && barOk(dark), 'Gmail dark mode: the DTI bar keeps its true green, yellow and red',
        light.bar.map((c) => c.join(',')).join(' / ') + ' | ' + dark.bar.map((c) => c.join(',')).join(' / '));
      // style block lost: colors and words recolored together. The status pill's color is written on the pill
      // itself (it carries meaning), so its words, recolored dark, sit on the true color: 3:1 is the floor there.
      const unreadable = PIECES.filter((p) => { const r = dropped.pieces[p.name]; return !r || r.ratio < (p.locked ? 3 : 4.5); })
        .map((p) => { const r = dropped.pieces[p.name]; return p.name + (r ? ' ' + r.ratio.toFixed(1) + ':1' : ' (not found)'); });
      report(!unreadable.length, 'Gmail dark mode with the style block lost: every piece stays readable', unreadable.join(' | '));
      // punch 5: the brand line
      const fb = (r) => r.label + ': ' + r.skyPx + ' sky-blue pixels, brightest letters ' + r.brandWords.join(',');
      report(light.skyPx > 20, 'other mail apps: the brand line keeps its sky-blue letters', fb(light));
      report([gLight, dark].every((r) => r.skyPx === 0 && lum(r.brandWords) > 0.75), 'Gmail, light and dark: the brand line is all white', fb(gLight) + ' | ' + fb(dark));
      // By hand only: EMAIL_PICTURES also saves the four views of the usual case
      if (process.env.EMAIL_PICTURES) {
        const docs = [['as-written', html], ['gmail-light', gmailLight(html)], ['gmail-dark', gmailDark(html, false)], ['gmail-dark-style-lost', gmailDark(html, true)]];
        for (const [n, d] of docs) {
          for (const width of [700, 375]) {
            const page = await browser.newPage({ viewport: { width, height: 900 } });
            await page.setContent(d, { waitUntil: 'load' });
            await page.screenshot({ path: path.join(process.env.EMAIL_PICTURES, 'view-' + n + '-' + width + '.png'), fullPage: true });
            await page.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
  console.log(failed ? '\n' + failed + ' check(s) failed.' : '\nAll email checks passed.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
