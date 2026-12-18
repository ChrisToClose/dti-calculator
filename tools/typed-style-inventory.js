// tools/typed-style-inventory.js — step 2 helper (Dec 17, 2026). READ-ONLY: changes nothing.
// Usage: node tools/typed-style-inventory.js <tagged.html> [out.json]
//   <tagged.html> is a copy made by tools/tag-typed-styles.py (every piece with a typed-in style has data-sx="N").
// For every tagged piece, in 15 screen states (320 to 1600 wide, pinned, yellow, red, FHA), it sorts each typed-in
// setting into one of five kinds, which says how to move it into a rule:
//   A  always shows, nothing else sets it            -> move it as it is
//   B  always shows, a weaker rule also sets it      -> once moved, that weaker rule fights it: list them, check which wins
//   C  shows on some screens, an !important rule beats it on others -> move it; the !important may then be droppable
//   D  beaten by !important in every state measured  -> it never shows (confirm in the states this does not visit)
//   E  the page's code also sets this property       -> leave it for the code clean-up (C2/C3) unless the part needs it
// It lists the !important rules that beat typed-in settings and the weaker rules beside them. A typed-in style beats
// every plain rule silently, so kind B is where a moved style can change something (a dead "padding: 0" came alive
// that way on Dec 17, 2026). Always confirm the real change with check-states-same, check-styles-same and check-look-same.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const [file, outFile] = process.argv.slice(2);
const base = '?client=1&dp=5&inc=11000&dbt=800&rt=7&cn=Pinellas&mr=17.43&ts=x&nm=Sarah';
const Q = base + '&pp=400000', YEL = base + '&pp=560000', RED = base + '&pp=700000';
const FHA = '?client=1&lt=FHA&pp=375000&dp=3.5&inc=9500&dbt=700&rt=6.5&cn=Hillsborough&mr=18.24&ts=x&nm=Jordan&fld=1&fi=150&cdd=1&ca=1800&hoa=120';
const STATES = [
  { name: 'phone320', w: 320, h: 700 }, { name: 'phone390', w: 390, h: 844 }, { name: 'phone390-pinned', w: 390, h: 844, scroll: 900 },
  { name: 'tablet760', w: 760, h: 1000 }, { name: 'tablet820', w: 820, h: 1180 }, { name: 'laptop1000', w: 1000, h: 800 },
  { name: 'computer1280', w: 1280, h: 800 }, { name: 'short1280', w: 1280, h: 640 }, { name: 'wide1600', w: 1600, h: 900 },
  { name: 'phone390-yellow', w: 390, h: 844, q: YEL }, { name: 'phone390-red', w: 390, h: 844, q: RED }, { name: 'phone390-red-pinned', w: 390, h: 844, q: RED, scroll: 900 },
  { name: 'phone390-fha', w: 390, h: 844, q: FHA }, { name: 'phone390-fha-pinned', w: 390, h: 844, q: FHA, scroll: 900 }, { name: 'short1280-fha', w: 1280, h: 640, q: FHA },
];
(async () => {
  const html = fs.readFileSync(path.resolve(ROOT, file), 'utf8');
  const br = await chromium.launch();
  // the typed-in styles as written in the page, each setting with its longhand properties
  const items = [...html.matchAll(/<([a-zA-Z0-9]+)([^<>]*?) data-sx="(\d+)"\s+style="([^"]*)"([^<>]*)>/g)].map((m) => ({ sx: m[3], tag: m[1], attrs: (m[2] + ' ' + m[5]).trim(), style: m[4] }));
  const pg = await br.newPage();
  const source = await pg.evaluate((items) => items.map((it) => { const s = document.createElement('div').style; s.cssText = it.style; const all = {}; for (let i = 0; i < s.length; i++) all[s[i]] = s.getPropertyValue(s[i]);
    const per = it.style.split(';').map((x) => x.trim()).filter(Boolean).map((d) => { const t = document.createElement('div').style; t.cssText = d; const l = []; for (let i = 0; i < t.length; i++) l.push(t[i]); return { d, l }; });
    return { ...it, all, per }; }), items);
  await pg.close();
  const seen = {};
  for (const st of STATES) {
    const ctx = await br.newContext({ viewport: { width: st.w, height: st.h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {} });
    const p = await ctx.newPage();
    await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.host === 'localhost' && u.pathname === '/') return r.fulfill({ status: 200, contentType: 'text/html', body: html });
      if (u.pathname.startsWith('/dti-calculator/fonts/')) return r.fulfill({ status: 200, body: fs.readFileSync(path.join(ROOT, u.pathname.replace('/dti-calculator/', ''))) }); return r.abort(); });
    await p.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
    await p.goto('http://localhost/' + (st.q || Q)); await p.waitForTimeout(1500);
    if (st.scroll) { await p.evaluate((y) => window.scrollTo(0, y), st.scroll); await p.waitForTimeout(600); }
    seen[st.name] = await p.evaluate(() => {
      const rules = [];
      const walk = (list, media, ok) => { for (const r of list) {
        if (r.cssRules && !r.selectorText) { const cond = r.conditionText || (r.media && r.media.mediaText) || ''; walk(r.cssRules, (media ? media + ' & ' : '') + cond, ok && (r.type === 4 ? window.matchMedia(cond).matches : true)); continue; }
        if (r.selectorText && r.style) rules.push({ r, media, ok }); } };
      for (const sh of document.styleSheets) { try { walk(sh.cssRules, '', true); } catch (e) {} }
      return [...document.querySelectorAll('[data-sx]')].map((e) => {
        const now = {}; for (let i = 0; i < e.style.length; i++) now[e.style[i]] = e.style.getPropertyValue(e.style[i]);
        const hits = {}; for (const prop of Object.keys(now)) hits[prop] = [];
        for (const { r, media, ok } of rules) { if (!ok) continue;
          for (const sel of r.selectorText.split(/,(?![^(]*\))/)) { const s = sel.trim(); if (/::(before|after)|:(hover|active|focus)/.test(s)) continue;
            let m = false; try { m = e.matches(s); } catch (x) {} if (!m) continue;
            for (const prop of Object.keys(now)) { const v = r.style.getPropertyValue(prop); if (v !== '') hits[prop].push({ sel: s, media, v, imp: !!r.style.getPropertyPriority(prop) }); } } }
        return { sx: e.dataset.sx, now, hits };
      });
    });
    await ctx.close();
  }
  await br.close();
  const KIND = { A: 'always shows, nothing else sets it', B: 'always shows, a weaker rule also sets it', C: 'shows on some screens, overridden on others', D: 'beaten in every state measured', E: "the page's code also sets it" };
  const total = { A: 0, B: 0, C: 0, D: 0, E: 0 }; const report = [];
  for (const x of source) {
    const row = { sx: x.sx, piece: '<' + x.tag + ' ' + x.attrs + '>', settings: [] };
    for (const d of x.per) {
      let code = false, wins = 0, beaten = 0; const stronger = new Set(), weaker = new Set();
      for (const lh of d.l) for (const st of STATES) {
        const e = seen[st.name].find((y) => y.sx === x.sx); if (!e) continue;
        if (e.now[lh] === undefined || e.now[lh] !== x.all[lh]) { code = true; continue; }
        const hits = e.hits[lh] || []; const imps = hits.filter((h) => h.imp);
        if (imps.length) { beaten++; imps.forEach((h) => stronger.add((h.media ? '[' + h.media + '] ' : '') + h.sel)); } else wins++;
        hits.filter((h) => !h.imp && h.sel !== '*').forEach((h) => weaker.add((h.media ? '[' + h.media + '] ' : '') + h.sel + ' { ' + lh + ': ' + h.v + ' }'));
      }
      const kind = code ? 'E' : beaten && !wins ? 'D' : beaten ? 'C' : weaker.size ? 'B' : 'A';
      total[kind]++; row.settings.push({ setting: d.d, kind, beatenBy: [...stronger], weakerRules: [...weaker] });
    }
    report.push(row);
  }
  for (const r of report) { console.log(`\nsx${r.sx} ${r.piece.slice(0, 90)}`);
    for (const s of r.settings) { console.log(`  ${s.kind}  ${s.setting}`); s.beatenBy.forEach((b) => console.log(`       beaten by: ${b.slice(0, 170)}`)); s.weakerRules.forEach((b) => console.log(`       weaker rule: ${b.slice(0, 170)}`)); } }
  console.log(`\n${source.length} pieces, ${Object.values(total).reduce((a, b) => a + b, 0)} typed-in settings:`);
  for (const k of Object.keys(KIND)) console.log(`  ${k}  ${String(total[k]).padStart(3)}  ${KIND[k]}`);
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(report, null, 1));
})();
