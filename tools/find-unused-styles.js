// tools/find-unused-styles.js — step 2 helper (Dec 17, 2026).
// Usage: node tools/find-unused-styles.js preview/index.html "<scope selector>" "<regex for rule selectors>"
// Removes ONE typed-in style (as written in the page) or ONE !important flag at a time, in a real browser, at
// 10 screen sizes and states, and lists which change nothing anywhere ("REMOVABLE") and which do ("NEEDED").
// Each verdict is for that one setting alone: two settings can each look removable while holding each other up,
// so after removing several, ALWAYS confirm with tools/check-states-same.js (it caught exactly that once).
// It only watches elements inside the scope: a piece that moves in and out of it by screen size (like .b6-basis) is not
// watched where it sits outside, so also confirm with tools/check-styles-same.js (whole page) and check-look-same.js.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const [file, scope, ruleRe] = process.argv.slice(2);
const html = fs.readFileSync(path.resolve(ROOT, file), 'utf8');
const Q = '?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
const STATES0 = [
  { name: 'phone320', w: 320, h: 700 }, { name: 'phone390', w: 390, h: 844 }, { name: 'tablet820', w: 820, h: 1180 },
  { name: 'laptop1000', w: 1000, h: 800 }, { name: 'computer1280', w: 1280, h: 800 }, { name: 'short1280', w: 1280, h: 640 },
  { name: 'phone390-scrolled', w: 390, h: 844, scroll: 900 }, { name: 'phone390-welcome', w: 390, h: 844, welcome: true },
  { name: 'phone390-tour3', w: 390, h: 844, tour: 3 }, { name: 'computer1280-tour3', w: 1280, h: 800, tour: 3 },
  { name: 'phone390-yellow', w: 390, h: 844, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=560000' },
  { name: 'phone390-red', w: 390, h: 844, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' },
  { name: 'phone390-red-scrolled', w: 390, h: 844, scroll: 900, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' },
  { name: 'computer1280-red', w: 1280, h: 800, q: '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah&pp=700000' },
  { name: 'phone390-fha', w: 390, h: 844, q: '?client=1&lt=FHA&pp=375000&dp=3.5&inc=9500&dbt=700&rt=6.5&cn=Hillsborough&mr=18.24&ts=x&nm=Jordan&fld=1&fi=150&cdd=1&ca=1800&hoa=120' },
  { name: 'phone390-payoff', w: 390, h: 844, q: '?client=1&pp=650000&dp=10&inc=16000&dbt=2019&rt=6.5&cn=Pinellas&mr=17.43&ts=x&nm=Alex&dl=' + encodeURIComponent('Car~919~50000~1|Visa~900~12000~1|Store card~200~3000~0') },
  { name: 'computer1280-payoff', w: 1280, h: 800, q: '?client=1&pp=650000&dp=10&inc=16000&dbt=2019&rt=6.5&cn=Pinellas&mr=17.43&ts=x&nm=Alex&dl=' + encodeURIComponent('Car~919~50000~1|Visa~900~12000~1|Store card~200~3000~0') },
];
const STATES = process.env.ONLY ? STATES0.filter((x) => process.env.ONLY.split(',').includes(x.name)) : STATES0;   // ONLY=name1,name2 runs some states (for splitting a long run)
if (process.env.JSON_OUT) process.on('exit', () => {});
(async () => {
  const br = await chromium.launch();
  const verdict = new Map();   // candidate key -> { desc, changed: bool }
  for (const st of STATES) {
    const ctx = await br.newContext({ viewport: { width: st.w, height: st.h } });   // NOT reducedMotion: the page then gives everything a 0.01ms transition, and a value read right after a change is still the old one
    if (!st.welcome) await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
    const p = await ctx.newPage();
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host === 'localhost' && u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: html });
      if (u.pathname.startsWith('/dti-calculator/fonts/')) return r.fulfill({ status: 200, body: fs.readFileSync(path.join(ROOT, u.pathname.replace('/dti-calculator/', ''))) }); return r.abort(); });
    await p.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
    await p.goto('http://localhost/' + (st.q || Q)); await p.waitForTimeout(1500);
    if (st.scroll) { await p.evaluate((y) => window.scrollTo(0, y), st.scroll); await p.waitForTimeout(500); }
    if (st.tour) { await p.evaluate(() => { const t = document.getElementById('help-btn-top'); (t && getComputedStyle(t).display !== 'none' ? t : document.getElementById('help-btn')).click(); }); await p.waitForTimeout(400);
      for (let k = 1; k < st.tour; k++) { await p.evaluate(() => { const n = [...document.querySelectorAll('#b6-tour button')].find((b) => /next/i.test(b.textContent)); if (n) n.click(); }); await p.waitForTimeout(400); } }
    await p.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });   // a changed value shows at once
    const res = await p.evaluate(({ scope, ruleRe, NOINLINE }) => {
      const roots = [...document.querySelectorAll(scope)];
      const watch = [...new Set(roots.flatMap((r) => [r, ...r.querySelectorAll('*')]))];
      const snap = () => watch.map((e) => { const out = []; for (const ps of [null, '::before', '::after']) { const cs = getComputedStyle(e, ps); for (let i = 0; i < cs.length; i++) out.push(cs[i] + '=' + cs.getPropertyValue(cs[i])); } const r = e.getBoundingClientRect(); out.push('rect=' + [r.x, r.y, r.width, r.height].map(Math.round).join(',')); return out.join(';'); });
      const base = snap();
      const same = () => { const now = snap(); return now.every((v, i) => v === base[i]); };
      const out = []; 
      // (1) inline settings, one declaration at a time exactly as written in the page, restored exactly
      const splitDecl = (t) => { const out = []; let d = 0, cur = ''; for (const ch of t) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ';' && !d) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
      if (!NOINLINE) watch.forEach((e, ei) => {
        const orig = e.getAttribute('style'); if (!orig) return;
        const decls = splitDecl(orig);
        decls.forEach((dcl, di) => {
          e.setAttribute('style', decls.filter((x, j) => j !== di).join(';'));
          const ok = same();
          e.setAttribute('style', orig);
          out.push({ key: 'inline|' + ((e.dataset && e.dataset.sx ? 'sx' + e.dataset.sx + ' ' : '') + (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.'))) + '|' + ei + '|' + dcl.split(':')[0].trim() + '|' + di, desc: dcl, changed: !ok });
        });
      });
      // (2) !important flags on matching rules
      const re = new RegExp(ruleRe);
      const walk = (rules, media) => { for (const r of rules) { if (r.cssRules && !r.selectorText) { walk(r.cssRules, (r.conditionText || (r.media && r.media.mediaText) || '')); continue; }
        if (!r.selectorText || !r.style || !re.test(r.selectorText)) continue;
        const props = []; for (let i = 0; i < r.style.length; i++) props.push(r.style[i]);
        for (const pr of props) { if (r.style.getPropertyPriority(pr) !== 'important') continue;
          const saved = r.style.cssText; const v = r.style.getPropertyValue(pr);
          if (v) r.style.setProperty(pr, v, ''); else { r.style.cssText = saved.replace(/!important/g, ''); }
          const ok = same(); r.style.cssText = saved;
          out.push({ key: 'important|' + media + '|' + r.selectorText + '|' + pr, desc: pr + ': ' + v, changed: !ok }); } } };
      for (const sh of document.styleSheets) { try { walk(sh.cssRules, ''); } catch (e) {} }
      return { out, dbg: [] };
    }, { scope, ruleRe, NOINLINE: !!process.env.NOINLINE });
    if (res.dbg.length) console.error(st.name, res.dbg.join(' | '));
    for (const c of res.out) { const v = verdict.get(c.key) || { desc: c.desc, changed: false, seen: 0 }; v.changed = v.changed || c.changed; v.seen++; verdict.set(c.key, v); }
    console.error(`${st.name}: ${res.out.length} candidates checked`);
    await ctx.close();
  }
  if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify([...verdict]));
  const dead = [...verdict].filter(([, v]) => !v.changed), live = [...verdict].filter(([, v]) => v.changed);
  console.log(`REMOVABLE (${dead.length}):`); for (const [k, v] of dead) console.log('  ' + k + '  [' + v.desc + '] seen in ' + v.seen + ' states');
  console.log(`NEEDED (${live.length}):`); for (const [k, v] of live) console.log('  ' + k + '  [' + v.desc + ']');
  await br.close();
})();
