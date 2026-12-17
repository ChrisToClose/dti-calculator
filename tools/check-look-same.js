/* ============================================================
   Step 0 of removing the old layer (Chris, Dec 17, 2026: "lets work steps 0-4"): the screenshot safety net.

     node tools/check-look-same.js

   Opens the live page (index.html) and the preview page (preview/index.html) in the same browser, puts both
   through the same screens and compares the pictures pixel by pixel. While the old layer comes out (old styles,
   night mode, the old help guide, the B6 startup patches), nothing a client or the lender sees may change, so
   every picture must match. A screen that differs is listed with how many pixels changed and where.

   The screens: client links in each DTI zone, FHA with flood, CDD and HOA, and paid-off debts; on a phone, an
   upright iPad and a computer, top to bottom. The welcome card, every stop of the client and lender tours, every
   "i" tip, the tax lookup, the price editor, the payoff list with a debt checked, the lender screen filled in,
   and the lender lock screen.

   Both pages get the same version number, the same date and time, no motion and no blinking cursor, so those
   never count as a difference. Nothing goes out to the internet: the page's own fonts come from fonts/,
   everything else is refused (the same way for both pages).

   Settings (all optional):
     LOOK_BEFORE=file    the page as it should look (default index.html, the live page)
     LOOK_AFTER=file     the page being checked (default preview/index.html)
     LOOK_PICTURES=dir   save before / after / difference pictures for every screen that differs
     LOOK_ONLY=word      only screens whose name contains the word
     LOOK_ALL=1          with LOOK_PICTURES: save every "after" picture too, to look through the screens
     LOOK_NOISE=n        let each color channel move by up to n (of 255) without counting (default 10; 0 = exact)
   ============================================================ */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const BEFORE = path.resolve(ROOT, process.env.LOOK_BEFORE || 'index.html');
const AFTER = path.resolve(ROOT, process.env.LOOK_AFTER || 'preview/index.html');
const PICTURES = process.env.LOOK_PICTURES ? path.resolve(process.env.LOOK_PICTURES) : '';
const ONLY = (process.env.LOOK_ONLY || '').toLowerCase();
const ALL = !!(PICTURES && process.env.LOOK_ALL);   // with LOOK_PICTURES: also save every "after" picture
// The browser draws with one painting thread and no GPU shortcuts, so the same page gives the same pixels every
// time. (With the usual settings, the same page drawn twice came out a dozen edge pixels different now and then.)
const STEADY = ['--num-raster-threads=1', '--disable-partial-raster', '--disable-gpu-rasterization', '--force-color-profile=srgb', '--disable-skia-runtime-opts'];
// How far a color channel may move (of 255) and still count as the same. The edge of a round photo under the
// tour's dimming came out up to 4 points different from one drawing of the same page to the next (and a real
// photo up to 9). 10 of 255 is far too little to see; any real change (words, a border, a color, a shift) is more.
const NOISE = process.env.LOOK_NOISE ? +process.env.LOOK_NOISE : 10;
const FIXED_TIME = new Date('2026-12-17T10:00:00');   // a weekday morning (the old night look switched on at 7 PM)

// Both pages get the same version number, so the footer's "v9.x.x" never counts as a difference. And every photo
// built into the page becomes the same plain pale-blue square: the browser shades a scaled-down photo a few points
// differently from one drawing to the next, even for the same page. The photo's place, size and ring still count.
const PLAIN = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO48/I7AAVhAr1nDpzBAAAAAElFTkSuQmCC';   // 1x1, #DCE9F7
const prepare = (html) => html.replace(/version:\s*'[0-9.]+'/, "version: '0.0.0'").replace(/data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+/g, PLAIN);
const PAGES = { before: prepare(fs.readFileSync(BEFORE, 'utf8')), after: prepare(fs.readFileSync(AFTER, 'utf8')) };

// Client links (the long form works on test computers). Sarah: $11,000 income, $800 debts, Pinellas.
const SARAH = 'client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
const LINKS = {
  green: '?' + SARAH + '&pp=400000',
  yellow: '?' + SARAH + '&pp=560000',
  red: '?' + SARAH + '&pp=700000',
  fha: '?client=1&lt=FHA&pp=375000&dp=3.5&inc=9500&dbt=700&rt=6.5&cn=Hillsborough&mr=18.24&ts=x&nm=Jordan&fld=1&fi=150&cdd=1&ca=1800&hoa=120',
  payoff: '?client=1&pp=650000&dp=10&inc=16000&dbt=2019&rt=6.5&cn=Pinellas&mr=17.43&ts=x&nm=Alex&dl=' +
    encodeURIComponent('Car~919~50000~1|Visa~900~12000~1|Store card~200~3000~0'),
};
const PHONE = [390, 844], IPAD = [820, 1180], COMPUTER = [1280, 800];

// Each screen: a name, a window size, what to open, and what to do before the picture.
// "full" pictures the whole page top to bottom; otherwise just what is on screen.
const SCREENS = [];
for (const [zone, q] of Object.entries(LINKS)) {
  for (const [label, size] of [['phone', PHONE], ['iPad', IPAD], ['computer', COMPUTER]]) {
    SCREENS.push({ name: `client ${zone}, ${label}`, size, url: q, full: true });
  }
}
for (const [label, size] of [['phone', PHONE], ['computer', COMPUTER]]) {
  SCREENS.push({ name: `client welcome card, ${label}`, size, url: LINKS.green, welcome: true });
  SCREENS.push({ name: `client tour, ${label}`, size, url: LINKS.green, tour: 'client' });
  SCREENS.push({ name: `client payoff list with Car checked, ${label}`, size, url: LINKS.payoff, full: true, act: async (p) => {
    await p.evaluate(() => document.getElementById('payoff-ask').click());
    await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('.payoff-box[data-i="0"]').click());
  } });
  SCREENS.push({ name: `lender screen filled in, ${label}`, size, url: '', full: true, lender: true });
  SCREENS.push({ name: `lender tour, ${label}`, size, url: '', lender: true, tour: 'lender' });
  SCREENS.push({ name: `lender lock screen, ${label}`, size, url: '', realSite: true });
}
SCREENS.push({ name: 'client "i" tips, phone', size: PHONE, url: LINKS.green, tips: '#client-page .info-btn[data-tip^="ctip-"]' });
SCREENS.push({ name: 'lender "i" tips, phone', size: PHONE, url: '', lender: true, tips: '#setup-page .info-btn[data-tip]' });
SCREENS.push({ name: 'client tax lookup open, phone', size: PHONE, url: LINKS.green, act: async (p) => {
  await p.evaluate(() => { const t = document.getElementById('tax-lookup-toggle'); t.scrollIntoView({ block: 'start' }); t.click(); });
} });
SCREENS.push({ name: 'client price editor open, phone', size: PHONE, url: LINKS.green, act: async (p) => {
  await p.evaluate(() => { const b = document.getElementById('client-price-pencil'); b.scrollIntoView({ block: 'center' }); b.click(); });
} });

// Same for both pages: no motion, no blinking cursor, no smooth scrolling.
const STILL = '*,*::before,*::after{transition:none !important;animation:none !important;caret-color:transparent !important;scroll-behavior:auto !important}';

async function openScreen(browser, which, s) {
  const ctx = await browser.newContext({ viewport: { width: s.size[0], height: s.size[1] }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  await ctx.clock.setFixedTime(FIXED_TIME);
  await ctx.addInitScript(({ welcome, still }) => {
    try { if (!welcome) localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {}
    document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = still; document.head.appendChild(st); });
  }, { welcome: !!s.welcome, still: STILL });
  const host = s.realSite ? 'calc.christoclose.com' : 'localhost';
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.host === host && (u.pathname === '/' || u.pathname === '/index.html')) return route.fulfill({ status: 200, contentType: 'text/html', body: PAGES[which] });
    const font = u.host === host && u.pathname.startsWith('/dti-calculator/fonts/') ? path.join(ROOT, 'fonts', path.basename(u.pathname)) : '';
    return font && fs.existsSync(font) ? route.fulfill({ path: font }) : route.abort();
  });
  const p = await ctx.newPage();
  p.on('dialog', (d) => d.dismiss().catch(() => {}));
  await p.goto((s.realSite ? 'https://' : 'http://') + host + '/' + s.url);
  await p.waitForTimeout(1200);
  await p.evaluate(async () => { await document.fonts.ready; });
  if (s.lender) {
    await p.evaluate(() => { S.income = 9000; S.otherDebts = 500; S.purchasePrice = 400000; setLocation('Pinellas', COUNTIES['Pinellas']); refreshAll(); });
    await p.waitForTimeout(300);
  }
  return { ctx, p };
}

// Before every picture: every image fully decoded, then a moment for the browser's final (sharp) scaling of the
// photos. Without it the round photo was sometimes caught in its quick first drawing.
async function shoot(p, full) {
  await p.evaluate(async () => { await Promise.all(Array.from(document.images).map((i) => (i.complete && i.naturalWidth ? i.decode() : Promise.resolve()).catch(() => {}))); });
  await p.waitForTimeout(250);
  return p.screenshot({ fullPage: !!full, animations: 'disabled', caret: 'hide' });
}

// Every picture one screen makes (most make one; tours and tips make one per stop).
async function pictures(browser, which, s) {
  const { ctx, p } = await openScreen(browser, which, s);
  const out = [];
  try {
    if (s.act) { await s.act(p); await p.waitForTimeout(400); }
    if (s.tour) {
      await p.evaluate((lender) => {
        const top = document.getElementById('help-btn-top');
        (!lender && top && getComputedStyle(top).display !== 'none' ? top : document.getElementById('help-btn')).click();
      }, s.tour === 'lender');
      await p.waitForTimeout(400);
      const stops = await p.evaluate(() => { const c = document.querySelector('#b6-tour .b6-tour-count'); return c ? parseInt(c.textContent.split(' of ')[1], 10) : 0; });
      for (let i = 0; i < stops; i++) {
        await p.waitForTimeout(350);
        out.push({ label: `stop ${i + 1} of ${stops}`, png: await shoot(p, false) });
        await p.click('#b6-tour .b6-tour-next');
      }
      if (!stops) out.push({ label: 'the tour did not open', png: await shoot(p, false) });
    } else if (s.tips) {
      const ids = await p.evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.dataset.tip), s.tips);
      for (const id of ids) {
        // Each tip from the same start (top of the page, then one jump to it): the pinned DTI bar shows more or
        // less depending on how the page got there, so the scroll history must be the same every time.
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(400);
        await p.evaluate(({ sel, id }) => { const b = Array.from(document.querySelectorAll(sel)).find((x) => x.dataset.tip === id); b.scrollIntoView({ block: 'center' }); }, { sel: s.tips, id });
        await p.waitForTimeout(600);
        await p.evaluate(({ sel, id }) => Array.from(document.querySelectorAll(sel)).find((x) => x.dataset.tip === id).click(), { sel: s.tips, id });
        await p.waitForTimeout(400);
        out.push({ label: id, png: await shoot(p, false) });
        await p.evaluate((id) => { const c = document.querySelector('[data-close="' + id + '"]'); if (c) c.click(); }, id);
        await p.waitForTimeout(150);
      }
    } else {
      out.push({ label: '', png: await shoot(p, s.full) });
    }
  } finally {
    await ctx.close();
  }
  return out;
}

// Compare two pictures inside a blank page (no extra tools needed): size, changed pixels, where.
// With the steady drawing settings above, a pixel that moves by more than NOISE is a real change.
async function compare(page, a, b) {
  if (a.equals(b)) return { same: true };
  return page.evaluate(async ({ a, b, wantDiff, NOISE }) => {
    const load = async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); return img; };
    const [A, B] = [await load(a), await load(b)];
    if (A.width !== B.width || A.height !== B.height) return { same: false, size: [A.width, A.height, B.width, B.height] };
    const w = A.width, h = A.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, w, h).data;
    x.clearRect(0, 0, w, h); x.drawImage(B, 0, 0); const img = x.getImageData(0, 0, w, h); const db = img.data;
    let n = 0, L = w, T = h, R = -1, Bt = -1;
    for (let i = 0; i < da.length; i += 4) {
      if (Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]), Math.abs(da[i + 3] - db[i + 3])) > NOISE) {
        n++; const px = (i / 4) % w, py = Math.floor(i / 4 / w);
        if (px < L) L = px; if (px > R) R = px; if (py < T) T = py; if (py > Bt) Bt = py;
        if (wantDiff) { db[i] = 255; db[i + 1] = 0; db[i + 2] = 0; db[i + 3] = 255; }
      }
    }
    let diff = '';
    if (wantDiff && n) { x.putImageData(img, 0, 0); diff = c.toDataURL('image/png').split(',')[1]; }
    return n ? { same: false, pixels: n, box: [L, T, R, Bt], diff } : { same: true };
  }, { a: a.toString('base64'), b: b.toString('base64'), wantDiff: !!PICTURES, NOISE });
}

(async () => {
  const browser = await chromium.launch({ args: STEADY });
  const scratch = await browser.newPage();
  const safe = (t) => t.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
  if (PICTURES) fs.mkdirSync(PICTURES, { recursive: true });
  let checked = 0;
  const differs = [];
  console.log(`Comparing ${path.relative(ROOT, AFTER)} with ${path.relative(ROOT, BEFORE)}, screen by screen:`);
  try {
    for (const s of SCREENS) {
      if (ONLY && !s.name.toLowerCase().includes(ONLY)) continue;
      const [before, after] = [await pictures(browser, 'before', s), await pictures(browser, 'after', s)];
      const n = Math.max(before.length, after.length);
      const bad = [];
      if (before.length !== after.length) bad.push(`${before.length} pictures before, ${after.length} after`);
      for (let i = 0; i < n; i++) {
        const A = before[i], B = after[i];
        if (!A || !B) continue;
        checked++;
        const r = await compare(scratch, A.png, B.png);
        if (ALL) fs.writeFileSync(path.join(PICTURES, safe(s.name + ' ' + (A.label || '')) + '-after.png'), B.png);
        if (r.same) continue;
        const what = (A.label ? A.label + ': ' : '') + (r.size ? `size ${r.size[0]}x${r.size[1]} → ${r.size[2]}x${r.size[3]}` :
          `${r.pixels} pixels differ, in the area from (${r.box[0]}, ${r.box[1]}) to (${r.box[2]}, ${r.box[3]})`);
        bad.push(what);
        if (PICTURES) {
          const base = path.join(PICTURES, safe(s.name + ' ' + (A.label || '')));
          fs.writeFileSync(base + '-before.png', A.png);
          fs.writeFileSync(base + '-after.png', B.png);
          if (r.diff) fs.writeFileSync(base + '-diff.png', Buffer.from(r.diff, 'base64'));
        }
      }
      console.log((bad.length ? '  DIFFERS ' : '  same    ') + s.name + (n > 1 ? ` (${n} pictures)` : '') + (bad.length ? '\n            ' + bad.join('\n            ') : ''));
      if (bad.length) differs.push(s.name);
    }
  } finally {
    await browser.close();
  }
  if (!checked) { console.log('\nNo screens matched LOOK_ONLY.'); process.exit(1); }
  if (differs.length) {
    console.log(`\nLOOK CHANGED: ${differs.length} screen(s) differ from ${path.relative(ROOT, BEFORE)} (${checked} pictures compared).` +
      (PICTURES ? ' Pictures saved in ' + PICTURES : ' Run again with LOOK_PICTURES=folder to see them.'));
    process.exit(1);
  }
  console.log(`\nLOOKS THE SAME: all ${checked} pictures match ${path.relative(ROOT, BEFORE)} pixel for pixel (each color within ${NOISE} of 255).`);
})().catch((e) => { console.error(e); process.exit(1); });
