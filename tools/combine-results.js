// tools/combine-results.js — step 2 helper (Dec 17, 2026).
// node tools/combine-results.js <tagged.html> <number of states run> <out prefix> <A.json> [B.json ...]
// Merges JSON_OUT files from split runs of tools/find-unused-styles.js and writes:
//   <prefix>-plan.json    typed-in settings to remove: { "<sx number>": ["decl", ...] }
//   <prefix>-byrule.json  per rule: which !important longhands are removable ("rem") and which are needed ("need")
// Rules built in: a typed-in setting goes only if NO state changed AND it was seen in every state (an element that is
// outside the scope on some screens is skipped); results are grouped by element + property because code rewrites some
// styles while running; transition / animation settings are never removed (the tool turns transitions off to measure).
const fs = require('fs'); const [tagged, nStates, out, ...files] = process.argv.slice(2);
const m = new Map();
for (const f of files) for (const [k, v] of JSON.parse(fs.readFileSync(f))) { const o = m.get(k) || { desc: v.desc, changed: false, seen: 0 }; o.changed = o.changed || v.changed; o.seen += v.seen; m.set(k, o); }
const src = fs.readFileSync(tagged, 'utf8'); const g = new Map();
for (const [k, v] of m) { if (!k.startsWith('inline|')) continue; const p = k.split('|'); const sx = (p[1].match(/^sx(\d+) /) || [])[1]; if (!sx) continue;
  const key = sx + '|' + p[3]; const o = g.get(key) || { changed: false, seen: 0 }; o.changed = o.changed || v.changed; o.seen += v.seen; g.set(key, o); }
const plan = {}; let n = 0, partial = 0;
for (const [key, o] of g) { if (o.changed) continue; const [sx, prop] = key.split('|'); if (/^(transition|animation)/.test(prop)) continue;
  if (o.seen < +nStates) { partial++; continue; }
  const mm = src.match(new RegExp('data-sx="' + sx + '"[^>]*?style="([^"]*)"')); if (!mm) continue;
  const d = mm[1].split(';').map((x) => x.trim()).filter(Boolean).filter((x) => x.split(':')[0].trim() === prop); if (!d.length) continue;
  (plan[sx] = plan[sx] || []).push(...d); n += d.length; }
fs.writeFileSync(out + '-plan.json', JSON.stringify(plan));
console.log('typed-in settings to remove:', n, 'on', Object.keys(plan).length, 'elements; skipped (not seen in every state):', partial);
const byRule = new Map();
for (const [k, o] of m) { if (!k.startsWith('important|')) continue; const [, media, sel, prop] = k.split('|'); const rk = media + ' || ' + sel;
  const r = byRule.get(rk) || { rem: [], need: [] }; (o.changed ? r.need : r.rem).push(prop); byRule.set(rk, r); }
fs.writeFileSync(out + '-byrule.json', JSON.stringify([...byRule]));
let all = 0, some = 0; for (const [, r] of byRule) { if (!r.need.length) all++; else if (r.rem.length) some++; }
console.log('rules with !important:', byRule.size, '| every flag removable:', all, '| some removable:', some);
