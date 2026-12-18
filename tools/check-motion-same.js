// tools/check-motion-same.js — step 2 helper (Dec 17, 2026).
// Usage: node tools/check-motion-same.js <before.html> <after.html> "<scope selector>"
// The three "same" checks switch transitions and animations off to measure, so they cannot judge them. This one leaves
// motion alone and compares every transition and animation setting of every piece in scope, before vs after: on a phone,
// with the DTI bar pinned, on a computer, and in the instant a computer is pinned. Run it whenever a transition or
// animation setting moves (for example from a typed-in style into a rule).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const [fa, fb, scope] = process.argv.slice(2);
const Q = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
const STATES = [{ name: 'phone320', w: 320, h: 700 }, { name: 'phone390', w: 390, h: 844 }, { name: 'phone390-pinned', w: 390, h: 844, scroll: 900 }, { name: 'tablet820', w: 820, h: 1180 },
  { name: 'computer1280', w: 1280, h: 800 }, { name: 'computer1280-pin-instant', w: 1280, h: 800, pin: true },
  { name: 'phone390-red', w: 390, h: 844, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' }];
const PROPS = ['transition-property', 'transition-duration', 'transition-timing-function', 'transition-delay', 'transition-behavior', 'animation-name', 'animation-duration',
  'animation-timing-function', 'animation-delay', 'animation-iteration-count', 'animation-direction', 'animation-fill-mode', 'animation-play-state', 'will-change'];
(async () => {
  const br = await chromium.launch(); let bad = 0;
  const read = async (file, st) => {
    const html = fs.readFileSync(path.resolve(ROOT, file), 'utf8');
    const ctx = await br.newContext({ viewport: { width: st.w, height: st.h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
    const p = await ctx.newPage();
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host === 'localhost' && u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: html });
      if (u.pathname.startsWith('/dti-calculator/fonts/')) return r.fulfill({ status: 200, body: fs.readFileSync(path.join(ROOT, u.pathname.replace('/dti-calculator/', ''))) }); return r.abort(); });
    await p.goto('http://localhost/' + (st.q || Q)); await p.waitForTimeout(1500);
    if (st.scroll) { await p.evaluate((y) => window.scrollTo(0, y), st.scroll); await p.waitForTimeout(900); }
    const out = await p.evaluate(({ scope, PROPS, pin }) => { if (pin) document.getElementById('client-thermo-section').classList.add('is-sticky');
      const els = [...new Set([...document.querySelectorAll(scope)].flatMap((r) => [r, ...r.querySelectorAll('*')]))];
      return els.map((e, i) => { const o = []; for (const ps of [null, '::before', '::after']) { const c = getComputedStyle(e, ps); o.push(PROPS.map((k) => c.getPropertyValue(k)).join(' / ')); }
        return [(e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.')) + '#' + i, o.join(' || ')]; }); }, { scope, PROPS, pin: !!st.pin });
    await ctx.close(); return out;
  };
  for (const st of STATES) { const [A, B] = [await read(fa, st), await read(fb, st)]; let d = 0;
    if (A.length !== B.length) { console.log(st.name + ': different number of pieces', A.length, B.length); bad++; continue; }
    A.forEach(([k, v], i) => { if (v !== B[i][1]) { d++; if (d <= 5) console.log(`${st.name}: ${k}\n  before: ${v.slice(0, 300)}\n  after:  ${B[i][1].slice(0, 300)}`); } });
    console.log(`${st.name}: ${A.length} pieces, ${d} different`); bad += d; }
  console.log(bad ? `MOTION DIFFERENT (${bad})` : 'TRANSITIONS AND ANIMATIONS THE SAME in every state');
  await br.close();
})();
