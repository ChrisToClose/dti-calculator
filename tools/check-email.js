/* ============================================================
   Checks on the new "Save Scenario" email design (Chris, Dec 6, 2026). Runs by itself on GitHub with the
   B6 test page checks (see .github/workflows/b6-check.yml), and by hand:

     node tools/check-email.js

   The design (email/scenario-email-b6.html, built by tools/make-email.js) is NOT IN USE YET. Today's
   emails still use email/scenario-email-template.html. These checks protect the new design until it is.

   1. email/scenario-email-b6.html is exactly what tools/make-email.js would build right now.
   2. Every blank is one the page or the email service fills in, and every "only when" / "unless" block closes.
   3. Filled in with test values (never a real client), it reads right: rows with nothing in them are left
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
        its words stay readable (the navy and the word fix come from that one block on purpose).
      The real Gmail app is confirmed on Chris's phone before this design goes live (step 3).

   To prove a check catches a problem, point it at a broken copy:
     EMAIL_FILE=/path/broken.html PHOTO_FILE=/path/old.png node tools/check-email.js
   ============================================================ */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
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
  dti_status: 'Looks Good', prepared_date: 'December 6, 2026',
  bar_ok: '78.2', bar_warn: '12.7', bar_over: '9.1', bar_pos: '69.2', dti_warn: '43', dti_max: '50',
};
// The lender, read from the test page's own settings (nothing of Chris's is typed here).
const pageHtml = fs.readFileSync(path.join(ROOT, 'b6', 'index.html'), 'utf8');
const L = new Function('return ({' + pageHtml.match(/lender:\s*\{([\s\S]*?)\},\s*\/\*/)[1] + '})')();
const brandBits = pageHtml.match(/class="b6-brand"[^>]*>([\s\S]*?)<\/div>/)[1].split(/<span class="b6-to">|<\/span>/);
const CHRIS = {
  lender_name: L.name, lender_first: L.name.split(' ')[0], lender_title: L.title, lender_company: L.company,
  lender_nmls: L.nmls, lender_phone: L.phone, lender_phone_display: L.phoneDisplay, lender_email: L.emailParts.join('@'),
  lender_site: L.website.replace(/^https?:\/\//, '').replace(/\/$/, ''), lender_site_url: L.website,
  lender_tagline: 'Proud to be Employee Owned', brand_start: brandBits[0], brand_mid: brandBits[1], brand_end: brandBits[2],
};
const PAT = {
  lender_name: 'Pat Example', lender_first: 'Pat', lender_title: 'Loan Advisor', lender_company: 'Example Home Loans',
  lender_nmls: '1234567', lender_phone: '5550100199', lender_phone_display: '555.010.0199', lender_email: 'pat@example.com',
  lender_site: 'example.com', lender_site_url: 'https://example.com', lender_tagline: '',
  brand_start: 'Pat', brand_mid: 'Home', brand_end: "'s",
};
const PHOTO = 'data:image/png;base64,' + fs.readFileSync(PHOTO_FILE).toString('base64');
// What the email service adds (step 2 builds this into tax-worker.js; these are its planned values).
function service(page, lender, extra) {
  const first = lender.lender_first;
  const status = { 'Looks Good': ['Ratios look good!', '#E8F7EE', '#17803F'],
    'Approaching Limit': ['DTI is approaching the limit', '#FEF6E2', '#9A6200'],
    'OVER LIMIT': ['DTI is over the limit. Give ' + first + ' a call.', '#FDF0F0', '#C0392B'] }[page.dti_status];
  const on = (x) => (x ? '1' : '');
  return Object.assign({}, page, lender, {
    photo_url: PHOTO, status_words: status[0], status_bg: status[1], status_ink: status[2],
    hide_flood: on(page.flood === 'None'), hide_hoa: on(page.hoa === 'None'), hide_cdd: on(page.cdd === 'None'),
    hide_pmi: on(page.pmi === 'None'), hide_shortfall: on(page.rental_shortfall === 'None'), hide_rate: on(page.rate === 'Not disclosed'),
    show_rental: on(page.rental_active === 'Yes'),
    tax_est: '1', tax_actual: '', ins_est: '1', ins_actual: '', mi_est: on(page.loan_type === 'CONV'), mi_quoted: '',
    reopen_url: 'https://calc.christoclose.com/b6/?s=AbCdEfGhJk', link_until: 'March 6, 2027',
  }, extra || {});
}
const CASES = [
  { name: 'usual', data: service(BASE, CHRIS),
    has: ['For: Sarah', 'Reopen your scenario', 'Link works until March 6, 2027', 'Ratios look good!', 'Property tax is an estimate.',
      'Ask ' + CHRIS.lender_first + ' about it.', 'Mortgage Insurance', 'Equal Housing Opportunity', 'Prepared by ' + L.name],
    not: ['Flood Insurance', 'HOA', 'Community Fee', 'Interest Rate', 'Rental Property Shortfall', 'Current home', 'ACTUAL', 'QUOTED', '{{', '}}'],
    tags: { EST: 3 } },
  { name: 'red zone', data: service(Object.assign({}, BASE, { dti_status: 'OVER LIMIT', back_dti: '52.336%', front_dti: '42.336%', bar_pos: '95.2' }), CHRIS),
    has: ['DTI is over the limit. Give ' + CHRIS.lender_first + ' a call.', '52.336%'], not: ['Ratios look good!'] },
  { name: 'yellow zone', data: service(Object.assign({}, BASE, { dti_status: 'Approaching Limit', back_dti: '45.100%', bar_pos: '82.0' }), CHRIS),
    has: ['DTI is approaching the limit'], not: ['Ratios look good!'] },
  { name: 'longest', data: service(Object.assign({}, BASE, { client_names: 'Sarah & Mike', rate: '7.000%', flood: '$150/mo', hoa: '$350/mo',
      cdd: '$1,800/yr ($150/mo)', rental_active: 'Yes', gross_rent: '$2,200', rental_shortfall: '$950', housing_payment: '$4,037',
      total_obligations: '$5,787', back_dti: '41.335%', bar_pos: '75.2' }), CHRIS),
    has: ['For: Sarah & Mike', 'Flood Insurance', 'HOA', 'Community Fee (CDD)', 'Interest Rate', '7.000%', 'Rental Property Shortfall',
      'Current home (becoming a rental)', 'Gross Monthly Rent', '$2,200'] },
  { name: 'own numbers', data: service(Object.assign({}, BASE, { monthly_tax: '$450', monthly_ins: '$210', pmi: '$95' }), CHRIS,
      { tax_est: '', tax_actual: '1', ins_est: '', ins_actual: '1', mi_est: '', mi_quoted: '1' }),
    has: ['Depending on when the home last sold, a new owner’s second-year property tax bill can be quite different.'],
    not: ['Property tax is an estimate', 'EST'], tags: { ACTUAL: 2, QUOTED: 1 } },
  { name: 'FHA', data: service(Object.assign({}, BASE, { loan_type: 'FHA', down_payment: '3.5% ($14,000)' }), CHRIS),
    has: ['Mortgage Insurance', 'FHA back-end DTI limits'], not: ['QUOTED'], tags: { EST: 2 } },
  { name: 'no saved link', data: service(BASE, CHRIS, { reopen_url: '', link_until: '' }), not: ['Reopen your scenario', 'Link works until'] },
  { name: 'no names', data: service(Object.assign({}, BASE, { client_names: '' }), CHRIS), not: ['For:'] },
  { name: 'lender renamed', data: service(BASE, PAT, { reopen_url: 'https://calc.example.com/?s=AbCdEfGhJk' }), white: true,
    has: ['Prepared by Pat Example', 'Ask Pat about it.', 'Questions? Call Pat: 555.010.0199', 'Contact Pat for current pricing',
      'Loan Advisor', 'Example Home Loans', 'NMLS# 1234567', 'Equal Housing Opportunity', 'PatHome\'s'] },
];
// Everything of Chris's, from the page's own settings, that must never show for another lender.
const CHRIS_BITS = [L.name, L.name.split(' ')[0], L.name.split(' ').slice(-1)[0], L.nmls, L.phone, L.phoneDisplay,
  L.emailParts.join('@'), L.emailParts[1], CHRIS.lender_site, L.company, L.title, brandBits.join(''), 'Employee Owned'];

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
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const near = (a, b, tol) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= tol;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const NAVY = rgb('#13213F'), ZONES = [['green', rgb('#27AE60')], ['yellow', rgb('#F5B041')], ['red', rgb('#E74C3C')]];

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
    for (const c of CASES) {
      const html = render(tpl, c.data);
      for (const width of [700, 375]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.setContent(html, { waitUntil: 'load' });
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
          return { title: title && box(title), head: head && box(head), bar: [...document.querySelectorAll('td[height="10"]')].map(box) };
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
        await page.close();
        return { label, head, words, ratio: contrast(head, words), bar };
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
    }
  } finally {
    await browser.close();
  }
  console.log(failed ? '\n' + failed + ' check(s) failed.' : '\nAll email checks passed.');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
