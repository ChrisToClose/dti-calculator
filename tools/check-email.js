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
   5. On a computer the payment breakdown sits beside the loan details; on a phone they stack; nothing
      makes the email scroll sideways; the photo shows at 66 x 66.
   6. The photo (email/headshot-b6.png): 198 x 198, see-through corners, and the sky ring is OUTSIDE the
      photo (Chris spotted the first version's ring sitting inside the photo's edge on his phone).
   7. Dark mode, in a rough model of the Gmail iPhone app (which recolors every plain color and leaves
      one-color "gradients" and pictures alone; Chris's phone, Dec 6, 2026):
      - the DTI bar keeps its true green, yellow and red;
      - the header stays navy with white words (Chris chose "try to keep it navy");
      - if the small style block is dropped on the way, the header falls back to Gmail's recoloring and
        its words stay readable (the navy and the word fix come from that one block on purpose);
      - the brand line is all white in Gmail, light and dark, and keeps its sky-blue letters elsewhere
        (punch 5, Dec 12, 2026: real Gmail turned the sky letters peach);
      - the "Reopen your scenario" button stays navy with white words, and stays readable if the style
        block is lost (punch 6, Dec 12, 2026: real Gmail turned it pale lavender).
      The real Gmail app is confirmed on Chris's phone before this design goes live (step 3).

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
      const body = { params: Object.assign({ to_email: 'test@example.com' }, c.page), turnstileToken: 'tok', from: 'LenderLnk1', page: 'b6' };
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
    tags: { EST: 3 }, link: 'https://calc.christoclose.com/b6/?s=AbCdEfGhJk' },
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
  { name: 'paid off', page: Object.assign({}, BASE, { other_debts: '$1,100', pdf_note: 'Assumes Car paid off before closing (payoff about $50,000). Without that, back-end DTI is 55.571% (over the limit).' }),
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
          const cols = [...document.querySelectorAll('div')].filter((d) => /inline-block/.test(d.getAttribute('style') || '') && /min-width:50%/.test(d.getAttribute('style') || ''))
            .map((d) => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.width, r.bottom]; });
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
        const side = width === 700 ? got.cols.length === 2 && Math.abs(got.cols[0][1] - got.cols[1][1]) < 1 && got.cols[1][0] > got.cols[0][0]
          : got.cols.length === 2 && got.cols[1][1] >= got.cols[0][3] - 1;
        report(got.sideways <= 0 && side && got.img && got.img[0] > 0 && Math.round(got.img[1]) === 66 && Math.round(got.img[2]) === 66,
          where + ': ' + (width === 700 ? 'two columns' : 'one column') + ', no sideways scrolling, photo at 66 x 66',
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
      const look = async (doc, label) => {
        const page = await browser.newPage({ viewport: { width: 700, height: 900 } });
        await page.setContent(doc, { waitUntil: 'load' });
        const boxes = await page.evaluate(() => {
          const title = [...document.querySelectorAll('div')].find((d) => d.textContent.trim() === 'Housing Payment Calculator');
          const head = title && title.closest('td[bgcolor]');
          const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; };
          const brand = head && head.querySelector('div[style*="font-size:13px"]');
          const reopen = [...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Reopen your scenario');
          return { title: title && box(title), head: head && box(head), bar: [...document.querySelectorAll('td[height="10"]')].map(box),
            brand: brand && box(brand), reopen: reopen && box(reopen) };
        });
        const shot = async (clip) => {
          const png = await page.screenshot({ clip: { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.max(1, Math.round(clip.width)), height: Math.max(1, Math.round(clip.height)) } });
          const p2 = await browser.newPage();
          const px = await p2.evaluate(async (b64) => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
            const x = c.getContext('2d'); x.drawImage(img, 0, 0); return Array.from(x.getImageData(0, 0, img.width, img.height).data);
          }, png.toString('base64'));
          await p2.close();
          const out = []; for (let i = 0; i < px.length; i += 4) out.push([px[i], px[i + 1], px[i + 2]]); return out;
        };
        const head = boxes.head ? (await shot({ x: boxes.head.x + boxes.head.width - 14, y: boxes.head.y + 6, width: 6, height: 6 }))[0] : [255, 255, 255];
        const titlePx = boxes.title ? await shot(boxes.title) : [];
        const words = titlePx.reduce((best, p) => (contrast(p, head) > contrast(best, head) ? p : best), head);
        const bar = [];
        for (const b of boxes.bar) bar.push((await shot({ x: b.x + b.width / 2 - 1, y: b.y + b.height / 2 - 1, width: 2, height: 2 }))[0]);
        // the brand line: how many of its pixels are sky blue, and its brightest letters
        const brandPx = boxes.brand ? await shot(boxes.brand) : [];
        const skyPx = brandPx.filter((p) => near(p, SKY, 40)).length;
        const brandWords = brandPx.reduce((best, p) => (contrast(p, head) > contrast(best, head) ? p : best), head);
        // the Reopen button: its color just inside the left end, and its words
        let reopen = null;
        if (boxes.reopen) {
          const r = boxes.reopen;
          const bg = (await shot({ x: r.x + 10, y: r.y + r.height / 2 - 1, width: 2, height: 2 }))[0];
          const txt = await shot({ x: r.x + 30, y: r.y + 4, width: Math.max(1, r.width - 60), height: Math.max(1, r.height - 8) });
          const w = txt.reduce((best, p) => (contrast(p, bg) > contrast(best, bg) ? p : best), bg);
          reopen = { bg, words: w, ratio: contrast(bg, w) };
        }
        await page.close();
        return { label, head, words, ratio: contrast(head, words), bar, skyPx, brandWords, reopen };
      };
      const light = await look(html, 'as written');
      const dark = await look(gmailDark(html, false), 'Gmail dark');
      const dropped = await look(gmailDark(html, true), 'Gmail dark, style block lost');
      const fmt = (r) => r.label + ': header ' + r.head.join(',') + ', words ' + r.words.join(',') + ', contrast ' + r.ratio.toFixed(1) + ':1, bar ' + r.bar.map((c) => c.join(',')).join(' / ');
      report(near(light.head, NAVY, 12) && light.ratio >= 7, 'as written: navy header with white words', fmt(light));
      const barOk = (r) => r.bar.length === 3 && r.bar.every((c, i) => near(c, ZONES[i][1], 12));
      report(barOk(light) && barOk(dark), 'Gmail dark mode: the DTI bar keeps its true green, yellow and red', fmt(dark));
      report(near(dark.head, NAVY, 12) && dark.ratio >= 7 && lum(dark.words) > 0.75, 'Gmail dark mode: the header stays navy with white words', fmt(dark));
      report(dropped.ratio >= 4.5, 'Gmail dark mode with the style block lost: the header\'s words stay readable', fmt(dropped));
      // punch 5: the brand line
      const gLight = await look(gmailLight(html), 'Gmail light');
      const fb = (r) => r.label + ': ' + r.skyPx + ' sky-blue pixels, brightest letters ' + r.brandWords.join(',');
      report(light.skyPx > 20, 'other mail apps: the brand line keeps its sky-blue letters', fb(light));
      report([gLight, dark].every((r) => r.skyPx === 0 && lum(r.brandWords) > 0.75), 'Gmail, light and dark: the brand line is all white', fb(gLight) + ' | ' + fb(dark));
      // punch 6: the Reopen button
      const fr = (r) => r.label + ': ' + (r.reopen ? 'button ' + r.reopen.bg.join(',') + ', words ' + r.reopen.words.join(',') + ', contrast ' + r.reopen.ratio.toFixed(1) + ':1' : 'no button');
      report(!!light.reopen && near(light.reopen.bg, NAVY, 12) && light.reopen.ratio >= 7, 'as written: the Reopen button is navy with white words', fr(light));
      report(!!dark.reopen && near(dark.reopen.bg, NAVY, 12) && lum(dark.reopen.words) > 0.75 && dark.reopen.ratio >= 7, 'Gmail dark mode: the Reopen button stays navy with white words', fr(dark));
      report(!!dropped.reopen && dropped.reopen.ratio >= 4.5, 'Gmail dark mode with the style block lost: the Reopen button stays readable', fr(dropped));
    }
  } finally {
    await browser.close();
  }
  console.log(failed ? '\n' + failed + ' check(s) failed.' : '\nAll email checks passed.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
