// tools/check-states-same.js — step 2 helper (Dec 17, 2026).
// Usage: node tools/check-states-same.js <before.html> <after.html> "<scope selector>"
// Every computed style and box of every element in scope, plus hover on its links and buttons, before vs after,
// at 23 screen sizes and states (320 to 1600 wide, scrolled, welcome card, tour stops, yellow, red, FHA, paid off, and the
// instant a wide screen is pinned).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const [fa, fb, scope] = process.argv.slice(2);
const Q = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
const STATES = [
  { name: 'phone320', w: 320, h: 700 }, { name: 'phone390', w: 390, h: 844 }, { name: 'tablet820', w: 820, h: 1180 }, { name: 'tablet760', w: 760, h: 1000 },
  { name: 'laptop1000', w: 1000, h: 800 }, { name: 'computer1280', w: 1280, h: 800 }, { name: 'short1280', w: 1280, h: 640 }, { name: 'wide1600', w: 1600, h: 900 },
  { name: 'phone390-scrolled', w: 390, h: 844, scroll: 900 }, { name: 'phone390-welcome', w: 390, h: 844, welcome: true },
  { name: 'phone390-tour3', w: 390, h: 844, tour: 3 }, { name: 'computer1280-tour3', w: 1280, h: 800, tour: 3 }, { name: 'phone390-tour1', w: 390, h: 844, tour: 1 },
  { name: 'phone390-yellow', w: 390, h: 844, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=560000' },
  { name: 'phone390-red', w: 390, h: 844, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' },
  { name: 'phone390-red-scrolled', w: 390, h: 844, scroll: 900, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' },
  { name: 'computer1280-red', w: 1280, h: 800, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' },
  { name: 'phone390-fha', w: 390, h: 844, q: '?client=1&lt=FHA&pp=375000&dp=3.5&inc=9500&dbt=700&rt=6.5&cn=Hillsborough&mr=18.24&ts=x&nm=Jordan&fld=1&fi=150&cdd=1&ca=1800&hoa=120' },
  { name: 'phone390-payoff', w: 390, h: 844, q: '?client=1&pp=650000&dp=10&inc=16000&dbt=2019&rt=6.5&cn=Pinellas&mr=17.43&ts=x&nm=Alex&dl=' + encodeURIComponent('Car~919~50000~1|Visa~900~12000~1|Store card~200~3000~0') },
  { name: 'computer1280-payoff', w: 1280, h: 800, q: '?client=1&pp=650000&dp=10&inc=16000&dbt=2019&rt=6.5&cn=Pinellas&mr=17.43&ts=x&nm=Alex&dl=' + encodeURIComponent('Car~919~50000~1|Visa~900~12000~1|Store card~200~3000~0') },
  // The instant a wide screen is pinned (Dec 17, 2026). Wide screens never show the pinned bar, but the page's own scroll
  // code can add "is-sticky" there and measure the section's height before the b6-boot step "no pinning" takes it off
  // again (same task, so it is never drawn). Here the class is added and everything is read in one go, before that step runs.
  { name: 'computer1280-pin-instant', w: 1280, h: 800, pinInstant: true }, { name: 'tablet820-pin-instant', w: 820, h: 1180, pinInstant: true },
  // a tablet on its side with little height: the upright-tablet rules and the short-laptop rules both apply
  { name: 'tablet900-short', w: 900, h: 700 },
];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;   // ONLY=name1,name2 checks some states
(async () => {
  const br = await chromium.launch();
  const shot = async (file, st, hover) => {
    const html = fs.readFileSync(path.resolve(ROOT, file), 'utf8').replace(/version: '[0-9.]+'/, "version: '0.0.0'");
    const ctx = await br.newContext({ viewport: { width: st.w, height: st.h } });
    if (!st.welcome) await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
    const p = await ctx.newPage();
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host === 'localhost' && u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: html });
      if (u.pathname.startsWith('/dti-calculator/fonts/')) return r.fulfill({ status: 200, body: fs.readFileSync(path.join(ROOT, u.pathname.replace('/dti-calculator/', ''))) }); return r.abort(); });
    await p.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
    await p.goto('http://localhost/' + (st.q || Q)); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });   // no timing noise (pulses); transition and animation settings are not compared by this tool — check-styles-same.js covers them
    if (st.scroll) { await p.evaluate((y) => window.scrollTo(0, y), st.scroll); await p.waitForTimeout(500); }
    if (st.tour) { await p.evaluate(() => { const t = document.getElementById('help-btn-top'); (t && getComputedStyle(t).display !== 'none' ? t : document.getElementById('help-btn')).click(); }); await p.waitForTimeout(+(process.env.TOUR_WAIT || 400));
      for (let k = 1; k < st.tour; k++) { await p.evaluate(() => { const n = [...document.querySelectorAll('#b6-tour button')].find((b) => /next/i.test(b.textContent)); if (n) n.click(); }); await p.waitForTimeout(+(process.env.TOUR_WAIT || 400)); } }
    const out = await p.evaluate(({ scope, pin }) => {
      if (pin) document.getElementById('client-thermo-section').classList.add('is-sticky');
      const roots = [...document.querySelectorAll(scope)]; const watch = [...new Set(roots.flatMap((r) => [r, ...r.querySelectorAll('*')]))];
      return watch.map((e, i) => { const o = []; for (const ps of [null, '::before', '::after']) { const cs = getComputedStyle(e, ps); for (let k = 0; k < cs.length; k++) o.push((ps || '') + cs[k] + '=' + cs.getPropertyValue(cs[k])); }
        const r = e.getBoundingClientRect(); o.push('rect=' + [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(','));
        return [((e.dataset && e.dataset.sx ? 'sx' + e.dataset.sx + ' ' : '') + (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.'))) + '#' + i, o]; });
    }, { scope, pin: !!st.pinInstant });
    // hover each link/button in scope
    const hov = [];
    const n = await p.locator(scope + ' a, ' + scope + ' button').count();
    for (let k = 0; k < n; k++) { const loc = p.locator(scope + ' a, ' + scope + ' button').nth(k); if (!(await loc.isVisible())) continue; await loc.hover({ force: true }); await p.waitForTimeout(30);
      hov.push(await loc.evaluate((e) => { const cs = getComputedStyle(e); return ['background-color','color','border-top-color','box-shadow','text-decoration-line','opacity','transform'].map((n) => n + '=' + cs.getPropertyValue(n)).join(';'); })); }
    await ctx.close(); return { out, hov };
  };
  let bad = 0;
  for (const st of STATES.filter((x) => !ONLY || ONLY.includes(x.name))) {
    const [A, B] = [await shot(fa, st), await shot(fb, st)];
    let d = 0;
    if (A.out.length !== B.out.length) { console.log(st.name + ': different number of elements', A.out.length, B.out.length); bad++; continue; }
    // compare by property name: Chrome does not always list custom properties (--b6-…) in the same order
    const asMap = (list) => { const m = new Map(); for (const x of list) { const i = x.indexOf('='); m.set(x.slice(0, i), x.slice(i + 1)); } return m; };
    A.out.forEach(([k, a], i) => { const ma = asMap(a), mb = asMap(B.out[i][1]); const diff = [...new Set([...ma.keys(), ...mb.keys()])].filter((n) => ma.get(n) !== mb.get(n));
      if (diff.length) { d++; if (d <= 6) console.log(`${st.name}: ${k}: ` + diff.slice(0, 4).map((n) => `${n}: ${ma.get(n)} -> ${mb.get(n)}`).join(' | ').slice(0, 400)); } });
    A.hov.forEach((h, i) => { if (h !== B.hov[i]) { d++; console.log(`${st.name}: hover ${i}: ${h} -> ${B.hov[i]}`.slice(0, 400)); } });
    console.log(`${st.name}: ${A.out.length} elements, ${A.hov.length} hovers, ${d} different`); bad += d;
  }
  console.log(bad ? `DIFFERENT (${bad})` : 'SAME in every state');
  await br.close();
})();
