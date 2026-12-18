// tools/check-styles-same.js — the second safety net for step 2 (Dec 17, 2026), beside tools/check-look-same.js.
// Usage: node tools/check-styles-same.js [before.html] [after.html]   (defaults: index.html = live, preview/index.html)
// Pictures can't see hover colors; this can. For the client link and the lender screen (390 and 1280 wide), compares every computed style of every element
// (and its ::before / ::after) between the two pages; then hovers each Edit, "i" and "?" button and compares again.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const [A, B] = [args[0] || 'index.html', args[1] || 'preview/index.html'].map((f) => fs.readFileSync(path.resolve(ROOT, f), 'utf8'));
const prep = (h) => h.replace(/version: '[0-9.]+'/, "version: '0.0.0'");
(async () => {
  const br = await chromium.launch({ args: ['--force-color-profile=srgb'] });
  let total = 0;
  // The very first page in a fresh browser sometimes isn't settled when it is measured (seen once, Dec 17, 2026),
  // so one throwaway load comes first.
  const warm = true;
  const snap = async (html, q, w, hoverSel) => {
    const ctx = await br.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
    const p = await ctx.newPage();
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host === 'localhost' && u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: prep(html) });
      if (u.pathname.startsWith('/dti-calculator/fonts/')) return r.fulfill({ status: 200, body: fs.readFileSync(path.join(ROOT, u.pathname.replace('/dti-calculator/', ''))) }); return r.abort(); });
    await p.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
    await p.goto('http://localhost/' + q); await p.waitForTimeout(1500);
    const out = {};
    const grab = async (tag) => Object.assign(out, await p.evaluate((tag) => {
      const res = {}; const els = document.querySelectorAll('body *'); let i = 0;
      for (const e of els) {
        const key = tag + '|' + (e.id ? '#' + e.id : e.tagName + ':' + (i++)) ;
        for (const pse of [null, '::before', '::after']) {
          const cs = getComputedStyle(e, pse); const o = [];
          for (let k = 0; k < cs.length; k++) { const n = cs[k]; if (/^(transition|animation)/.test(n) && pse) continue; o.push(n + '=' + cs.getPropertyValue(n)); }
          res[key + (pse || '')] = o.join(';');
        }
      }
      return res;
    }, tag));
    await grab('rest');
    if (hoverSel) {
      const n = await p.locator(hoverSel).count();
      for (let k = 0; k < n; k++) { const loc = p.locator(hoverSel).nth(k); if (!(await loc.isVisible())) continue; await loc.hover({ force: true }); await p.waitForTimeout(50);
        Object.assign(out, await p.evaluate(([sel, k]) => { const e = document.querySelectorAll(sel)[k]; const cs = getComputedStyle(e); const o = {}; o['hover|' + sel + k] = ['background-color','color','border-top-color','box-shadow','text-decoration-line'].map((n) => n + '=' + cs.getPropertyValue(n)).join(';'); return o; }, [hoverSel, k])); }
    }
    await ctx.close(); return out;
  };
  if (warm) await snap(A, '', 390, null);
  for (const [q, w] of [['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', 390], ['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', 1280], ['', 390], ['', 1280]]) {
    const sel = '.pencil-btn, .info-btn, #help-btn';
    const [a, b] = [await snap(A, q, w, sel), await snap(B, q, w, sel)];
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]); let diffs = 0;
    for (const k of keys) {
      if (a[k] === b[k]) continue;
      const pa = Object.fromEntries((a[k] || '').split(';').map((x) => x.split(/=(.*)/s)));
      const pb = Object.fromEntries((b[k] || '').split(';').map((x) => x.split(/=(.*)/s)));
      const props = [...new Set([...Object.keys(pa), ...Object.keys(pb)])].filter((n) => pa[n] !== pb[n]);
      if (!props.length) continue;   // same values listed in another order (Chrome does that with custom properties): not a difference
      diffs++; if (diffs <= 12) console.log(`${q ? 'client' : 'lender'} ${w}: ${k}: ` + props.map((n) => `${n}: ${pa[n]} -> ${pb[n]}`).join(' | ').slice(0, 400));
    }
    console.log(`${q ? 'client' : 'lender'} ${w}px: ${keys.size} styles compared, ${diffs} different`);
    total += diffs;
  }
  console.log(total ? `DIFFERENT in ${total} place(s)` : 'COMPUTED STYLES THE SAME everywhere (including hover on Edit, i and ? buttons)');
  await br.close();
  if (total) process.exitCode = 1;
})();
