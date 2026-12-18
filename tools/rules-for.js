// tools/rules-for.js — step 2 helper (Dec 17, 2026).
// Usage: node tools/rules-for.js <page file> "<target selector>" "<prop1,prop2,...>" [pseudo e.g. ::before]
// Opens the page as a client link (390 and 1280) and as the lender screen, and lists every style rule
// that matches the target elements and sets one of the properties (with !important or not), plus typed-in styles.
// Ask for both spellings of a property (background,background-color or padding,padding-top): a rule written as
// "background: var(--x)" only answers to "background".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = process.env.REPO || path.join(__dirname, '..');
const [file, target, propsArg, pseudo] = process.argv.slice(2);
const props = propsArg.split(',');
(async () => {
  const html = fs.readFileSync(path.resolve(ROOT, file), 'utf8');
  const b = await chromium.launch();
  const seen = new Map();
  for (const [q, w] of [['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', 390], ['?client=1&pp=400000&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah', 1280], ['', 390], ['', 1280]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    const p = await ctx.newPage();
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host === 'localhost' && u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: html }); return r.abort(); });
    await p.goto('http://localhost/' + q); await p.waitForTimeout(1200);
    const out = await p.evaluate(({ target, props, pseudo }) => {
      const els = [...document.querySelectorAll(target)];
      const res = [];
      const walk = (rules, media) => {
        for (const r of rules) {
          if (r.cssRules && !r.selectorText) { walk(r.cssRules, (media ? media + ' & ' : '') + (r.conditionText || r.media && r.media.mediaText || '@')); continue; }
          if (!r.selectorText || !r.style) continue;
          const sets = props.filter((pr) => r.style.getPropertyValue(pr) !== '');
          if (!sets.length) continue;
          for (const sel of r.selectorText.split(/,(?![^(]*\))/)) {
            let s = sel.trim();
            const hasPseudo = pseudo ? s.includes(pseudo) : !/::/.test(s);
            if (!hasPseudo) continue;
            if (pseudo) s = s.split(pseudo)[0] || '*';
            s = s.replace(/:(hover|active|focus|focus-visible|focus-within)/g, '');
            let hit = 0; try { hit = els.filter((e) => e.matches(s)).length; } catch (e) { continue; }
            if (hit) res.push({ sel: sel.trim(), media: media || '', decl: sets.map((pr) => pr + ': ' + r.style.getPropertyValue(pr) + (r.style.getPropertyPriority(pr) ? ' !important' : '')).join('; '), hit });
          }
        }
      };
      for (const sh of document.styleSheets) { try { walk(sh.cssRules, ''); } catch (e) {} }
      const inline = els.map((e) => props.filter((pr) => e.style.getPropertyValue(pr)).map((pr) => pr + ': ' + e.style.getPropertyValue(pr)).join('; ')).filter(Boolean);
      return { count: els.length, res, inline: [...new Set(inline)] };
    }, { target, props, pseudo: pseudo || '' });
    for (const r of out.res) { const k = r.media + ' | ' + r.sel + ' | ' + r.decl; seen.set(k, (seen.get(k) || '') + (q ? 'C' : 'L') + w + ' '); }
    for (const i of out.inline) { const k = 'INLINE | ' + i; seen.set(k, (seen.get(k) || '') + (q ? 'C' : 'L') + w + ' '); }
    console.log(`# ${q ? 'client' : 'lender'} ${w}px: ${out.count} element(s)`);
    await ctx.close();
  }
  for (const [k, v] of seen) console.log(k, '   [' + v.trim() + ']');
  await b.close();
})();
