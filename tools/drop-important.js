// tools/drop-important.js — step 2 helper (Dec 17, 2026).
// node tools/drop-important.js <page.html> <prefix-byrule.json> [skip regex, default "lender|spacer"]
// Drops !important inside <style id="b6-skin"> ONLY where every longhand of that declaration proved removable in every
// state, and never on a rule whose selector matches the skip regex (rules that reach pieces the run did not watch).
// Edits the page in place. Then confirm with check-states-same, check-styles-same and check-look-same.
const { chromium } = require('playwright'); const fs = require('fs');
const P = process.argv[2]; const SKIP = new RegExp(process.argv[4] || 'lender|spacer');
(async () => {
  const byRule = new Map(JSON.parse(fs.readFileSync(process.argv[3])).map(([k, r]) => [k, { rem: r.rem, need: r.need }]));
  let src = fs.readFileSync(P, 'utf8');
  const skinA = src.indexOf('<style id="b6-skin">'), skinB = src.indexOf('</style>', skinA);
  let css = src.slice(skinA, skinB);
  const b = await chromium.launch(); const p = await b.newPage();
  const longhands = async (decl) => p.evaluate((d) => { const s = document.createElement('div').style; s.cssText = d.replace(/!important/, ''); const o = []; for (let i = 0; i < s.length; i++) o.push(s[i]); return o; }, decl);
  const norm = (x) => x.replace(/\s+/g, ' ').trim();
  let dropped = 0, kept = 0; const log = [];
  // walk top-level and @media blocks in the b6-skin text
  const re = /(@media[^{]*)\{|([^{}]+)\{([^{}]*)\}|\}/g; let m, media = '', depth = 0; const edits = [];
  while ((m = re.exec(css))) {
    if (m[1]) { media = norm(m[1].replace('@media', '')); depth++; continue; }
    if (m[0] === '}') { if (depth) { depth--; media = ''; } continue; }
    const selRaw = m[2].replace(/\/\*[\s\S]*?\*\//g, ''); const sel = norm(selRaw); const body = m[3];
    if (SKIP.test(sel)) continue;
    // CSSOM writes :not(.x) etc. the same; match on normalized selector text
    const key = [...byRule.keys()].find((k) => { const [md, s] = k.split(' || '); return norm(s) === sel && norm(md) === (media || ''); });
    if (!key) continue;
    const { rem, need } = byRule.get(key);
    let newBody = body;
    for (const dm of body.matchAll(/([a-z-]+)\s*:\s*([^;]*?)\s*!important/g)) {
      const lh = await longhands(dm[0]);
      const ok = lh.length && lh.every((l) => rem.includes(l)) && !lh.some((l) => need.includes(l));
      if (ok) { newBody = newBody.replace(dm[0], dm[0].replace(/\s*!important/, '')); dropped++; } else { kept++; log.push('kept: ' + sel.slice(0, 60) + ' | ' + dm[0].slice(0, 60)); }
    }
    if (newBody !== body) edits.push([m.index + m[0].indexOf(body), body, newBody]);
  }
  for (const [at, oldB, newB] of edits.sort((x, y) => y[0] - x[0])) css = css.slice(0, at) + newB + css.slice(at + oldB.length);
  src = src.slice(0, skinA) + css + src.slice(skinB);
  fs.writeFileSync(P, src);
  console.log('dropped', dropped, 'kept', kept);
  await b.close();
})();
