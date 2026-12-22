/* ============================================================
   WORKER TESTS — Save Scenario protection (Q7)
   Run: node tests/worker.test.mjs
   Loads the real tax-worker.js with a fake EmailJS, a fake
   Turnstile check and fake KV storage — nothing real is sent.
   Exit code 0 = all good, 1 = something is wrong.
   ============================================================ */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// WORKER_FILE=... runs these tests on another copy (used to prove a new test fails on the old code)
const src = fs.readFileSync(process.env.WORKER_FILE || path.join(ROOT, 'tax-worker.js'), 'utf8');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wt-')), 'worker.mjs');
fs.writeFileSync(tmp, src);
const worker = (await import(pathToFileURL(tmp).href)).default;

const ORIGIN = 'https://christoclose.github.io';
const failures = [];
const check = (name, cond, detail) => { if (!cond) failures.push(name + (detail ? ' — ' + detail : '')); };

/* Fake outside world */
let emailsSent = 0;
let lastEmail = null;
let emailjsStatus = 200;   // set to 500 to make the fake EmailJS refuse
let turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
let realieCalls = 0;
let pinellasAccounts = [];   // fake Pinellas Tax Collector accounts (see acct() below)
let pinellasDown = null;     // null = county site answers normally; 'http-500' / 'html' / 'no-tables' = it is broken
let pinellasBlankMany = false; // true = like the real county: a search that matches several units gets a BLANK page
let pinellasFailNext = 0;   // fail this many county requests with a 503, then behave
let pinellasSearches = [];   // what was typed into the county search box
let googleCalls = 0, lastGoogleBody = null;
/* A fake Pinellas Tax Collector account. Rates are the full-price millage per authority; the bill's
   "Charged" column is shown AFTER the 4% early-payment discount, like the real site on Dec 21, 2026. */
const acct = (street, o = {}) => ({ id: 'R' + (100000 + Math.abs([...street].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 899999), street, city: 'ST PETERSBURG', year: 2026,
  rates: o.rates || [['GENERAL FUND', 4.4989], ['SCHOOL-STATE LAW', 3.0250], ['ST PETERSBURG', 6.4525]],
  taxable: o.taxable || { 'GENERAL FUND': 357730, 'SCHOOL-STATE LAW': 384141, 'ST PETERSBURG': 357730 },
  assessed: o.assessed || 409141, exemptions: o.exemptions || [['ADDITIONAL HOMESTEAD', 26411], ['HOMESTEAD', 25000]], type: o.type || 'Real Estate', ...o });
const fullPrice = (a) => Math.round(a.rates.reduce((s, [n, r]) => s + Math.round(a.taxable[n] * r) / 1000, 0) * 100) / 100;
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tr = (cells, th) => '<tr>' + cells.map((c) => `<${th ? 'th' : 'td'}>${c}</${th ? 'th' : 'td'}>`).join('') + '</tr>';
function siteDetailHtml(a) {
  const tax = fullPrice(a), charged = Math.round(tax * 0.96 * 100) / 100;
  const tbl = (id, head, rows) => `<table id="${id}">${tr(head, true)}${rows.map((r) => tr(r)).join('')}</table>`;
  return `<html><body><table class="property-info-table" id="MainContent_PropertyGeneralInfo"><tr><td>Property Tax Account: <b>${a.id}</b> SECRET OWNER</td></tr></table>
  <b>Year:</b> ${a.year} <b>Property Type:</b> ${a.type}
  ${a.down === 'no-tables' ? '' : tbl('MainContent_PropertyContainer_tpTaxes_TaxesGrid', ['Authority/Fund', 'Tax Rate', 'Charged', 'Paid', 'Due'],
    [...a.rates.map(([n, r]) => [n, r.toFixed(4), money(Math.round(a.taxable[n] * r * 0.96) / 1000), '$0.00', '$0.00']), ['TOTAL', a.rates.reduce((s, [, r]) => s + r, 0).toFixed(4), money(charged), '$0.00', '$0.00']])}
  ${tbl('MainContent_PropertyContainer_tpAssessments_ExemptionsGrid', ['Exemption', 'Amount'], a.exemptions.map(([n, v]) => [n, v.toLocaleString('en-US')]))}
  ${tbl('MainContent_PropertyContainer_tpAssessments_TaxableValuesGrid', ['Authority', 'Assessed', 'Exemption', 'Taxable'],
    a.rates.map(([n]) => [n, a.assessed.toLocaleString('en-US'), (a.assessed - a.taxable[n]).toLocaleString('en-US'), a.taxable[n].toLocaleString('en-US')]))}
  </body></html>`;
}
function siteResultsHtml(list, total) {
  return `<html><body><span>Showing records 1-${list.length} of ${total || list.length} records found.</span>` + list.map((a, i) =>
    `<div id="MainContent_ListView1_PropertyTaxResults_${i}" class="card mb-3 result-table"><div class="card-body"><h5 class="card-title"><a href="PropertyDetail?p=${a.id}&amp;y=${a.year}&amp;b=1${i}">${a.id} - SECRET OWNER</a></h5>
     <div class="row"><div class="col-12 col-md-6 mb-2"><i><b>Mailing Address</b></i><br> SECRET OWNER<br>1 MAIL ST</div><div class="col-12 col-md-6 mb-2"><i><b>Property Address</b></i><br />\r\n   ${a.street.replace(/^(\d+) /, '$1  ')}</br>${a.city}\r\n  </div></div></div></div>`).join('') + '</body></html>';
}
function pinellasSite(url, opts) {
  const u = new URL(url);
  if (pinellasFailNext > 0) { pinellasFailNext--; return new Response('Busy', { status: 503 }); }
  if (pinellasDown === 'http-500') return new Response('Server Error', { status: 500 });
  if (u.pathname === '/AccountSearch' && (!opts || !opts.method || opts.method === 'GET')) {
    if (pinellasDown === 'html') return new Response('<html>Maintenance</html>', { status: 200 });
    return new Response('<html><form><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="vs123" /><input type="hidden" name="__EVENTVALIDATION" value="ev456" /></form></html>',
      { status: 200, headers: { 'Set-Cookie': 'ASP.NET_SessionId=abc; path=/; HttpOnly' } });
  }
  if (u.pathname === '/AccountSearch') {
    const form = new URLSearchParams(String(opts.body));
    const cookie = (opts.headers && (opts.headers.Cookie || opts.headers.cookie)) || '';
    if (!/ASP.NET_SessionId=abc/.test(cookie) || form.get('__VIEWSTATE') !== 'vs123' || form.get('__EVENTTARGET') !== 'ctl00$MainContent$btnSearch') return new Response('<html>Session expired</html>', { status: 200 });
    const q = form.get('ctl00$MainContent$txtSearchCriteria').toUpperCase().trim();
    pinellasSearches.push(q);
    const hits = pinellasAccounts.filter((a) => a.street.toUpperCase().startsWith(q));
    if (pinellasBlankMany && hits.length > 1 && !hits.some((a) => a.street.toUpperCase() === q)) return new Response('<html><body>Search the tax rolls</body></html>', { status: 200 });
    return new Response(hits.length ? siteResultsHtml(hits.slice(0, 10), hits.length) : '<html><span>No Records Found</span></html>', { status: 200 });
  }
  if (u.pathname === '/PropertyDetail') {
    const a = pinellasAccounts.find((x) => x.id === u.searchParams.get('p'));
    if (!a) return new Response('Not found', { status: 404 });
    return new Response(siteDetailHtml({ ...a, down: pinellasDown }), { status: 200 });
  }
  return new Response('?', { status: 404 });
}
/* A fake Manatee County Property Appraiser (the real one answers {cols, rows} and sends up to 1,000 rows, whatever the page size). */
let manateeParcels = [];
const manCols = (...t) => t.map((title) => ({ title, type: 'text' }));
function manateeSite(url, opts) {
  const u = new URL(url);
  if (u.pathname.endsWith('pao-model-parcel-search-results.php')) {
    const q = String(new URLSearchParams(String(opts.body)).get('Address') || '').toUpperCase().trim();
    const rows = manateeParcels.filter((p) => p.situs.some((x) => x.includes(q))).map((p) => [p.id, 'REAL PROPERTY', ';SECRET OWNER;', ';' + p.situs.join(';') + ';', p.city || 'BRADENTON']);
    return new Response(JSON.stringify({ cols: manCols('Parcel ID', 'Property Type', 'Owner(s)', 'Situs Address', 'Postal City'), rows }), { status: 200 });
  }
  const p = manateeParcels.find((x) => x.id === u.searchParams.get('parid'));
  if (!p) return new Response('{}', { status: 404 });
  if (u.pathname.endsWith('pao-model-value-history.php')) {
    return new Response(JSON.stringify({ cols: manCols('January&nbsp;1 Tax Year', 'Homestead Exemption', 'Land Value', 'Improvements Value', 'Just/Market Value', 'Non-School Assessed Value', 'School Assessed Value', 'County Taxable Value', 'School Taxable Value', 'Municipality Taxable Value', 'Ind. Spc. Dist Taxable Value', 'Ad Valorem Taxes', 'Non-Ad Valorem Taxes'), rows: p.values }), { status: 200 });
  }
  if (u.pathname.endsWith('pao-model-sales.php')) {
    return new Response(JSON.stringify({ cols: manCols('Sale Date', 'BOOK', 'PAGE', 'Instrument Type', 'Vacant / Improved', 'Qualification Code', 'Sale Price', 'Grantee'), rows: p.sales || [] }), { status: 200 });
  }
  return new Response('?', { status: 404 });
}
/* A fake Pasco Property Appraiser: the search form's hidden key is "MWI" (the old Worker hardcoded K\\I, which the county now refuses). */
let pascoParcels = [];
function pascoSite(url) {
  const u = new URL(url);
  if (u.pathname === '/' || u.pathname === '') return new Response('<form><input type="hidden" name="pid" value="add"><input type="hidden" name="key" value="MWI"></form>', { status: 200 });
  if (u.pathname.endsWith('default.aspx')) {
    if (u.searchParams.get('key') !== 'MWI') return new Response('<html><body>No records</body></html>', { status: 200 });
    const num = u.searchParams.get('add1'), st = String(u.searchParams.get('add2') || '').toUpperCase();
    const rows = pascoParcels.filter((p) => [p.situs, p.alt].filter(Boolean).some((x) => x.startsWith(num + ' ') && (x + ' ').replace(/ (DRIVE|STREET|COURT|BOULEVARD|DR|ST)(?= |$)/, '').startsWith(num + ' ' + st + ' '))).map((p) => `<tr><td class="data"><a href="map.aspx"><span class="visually-hidden">View on Map Parcel ${p.dash}</span><img alt=""></a></td><td class="data"><span class="d-block text-center"><a href="parcel.aspx?parcel=${p.id}"><span class="visually-hidden">View Parcel Card For </span>${p.dash}</a></span></td><td class="data"><span>SECRET OWNER</span></td><td class="data"><span class="d-block text-center">${p.situs}${p.alt ? ' <span>Matched Alternate: ' + p.alt + '</span>' : ''}</span></td></tr>`);
    return new Response('<table><tr><td><table><thead><tr><th>Map</th><th>Parcel</th><th>Owner</th><th>Address</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></td></tr></table>', { status: 200 });
  }
  const p = pascoParcels.find((x) => x.dash === u.searchParams.get('parcel') || x.id === u.searchParams.get('parcel'));
  if (!p) return new Response('', { status: 404 });
  if (u.pathname.endsWith('estimate-taxes.aspx')) {
    return new Response(`<table id="tblMillage"><tr><th>Authority Name</th><th>Type</th><th>Taxable Value</th><th>Millage Rate</th><th>Estimated Taxes</th></tr><tr><td>County</td><td>County</td><td>$${p.taxable.toLocaleString()}</td><td>7.4</td><td>$1.00</td></tr><tr><td>Total Ad Valorem Taxes</td><td>$${p.adv.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr></table><p>Total Taxes and Assessments $${p.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>`, { status: 200 });
  }
  return new Response(`<table id="tblValueBreakdown"><tr><th>Value type</th><th>Amount</th></tr><tr><td>Just Value</td><td>$${p.just.toLocaleString()}</td></tr><tr><td>Building</td><td>$${(p.just - 30000).toLocaleString()}</td></tr></table><table id="tblTaxableValues"><tr><th>Metric</th><th>Non-School</th><th>School</th></tr><tr><td>Assessed</td><td>$${p.just.toLocaleString()}</td><td>$${p.just.toLocaleString()}</td></tr><tr><td>Homestead Exemption</td><td>-$${p.hs.toLocaleString()}</td><td>-$25,000</td></tr><tr><td>Taxable Value</td><td>$${p.taxable.toLocaleString()}</td><td>$1</td></tr></table><table id="tblSaleLines"><tr><th>Month/Year</th><th>Book/Page</th><th>Type</th><th>DOR</th><th>Cond</th><th>Amount</th></tr><tr><td>5/2024</td><td>x</td><td>Deed</td><td>01</td><td>I</td><td>$0</td></tr><tr><td>7/2019</td><td>x</td><td>Warranty Deed</td><td>01</td><td>I</td><td>$310,000</td></tr></table>`, { status: 200 });
}
let realieAnswer = { status: 200, body: { property: {
  propertyIdentification: { county: 'MIAMI-DADE', currentOwner: { ownerName: 'SECRET OWNER' } },
  propertyLocation: { addressFull: '1 TEST ST APT 5, MIAMI, FL 33101', unitNumberStripped: '5' },
  valuationInformation: { totalAssessedValue: 300000, exemptions: [{ exemptionType: 'Homestead' }] },
  taxInformation: { taxAmount: 3911.5, taxYear: 2024 }, mortgages: [{ amount: 1 }] }, otherResults: [] } };
globalThis.fetch = async function (url, opts) {
  url = String(url);
  if (url.includes('pinellas.floridatax.us')) return pinellasSite(url, opts);
  if (url.includes('manateepao.gov')) return manateeSite(url, opts);
  if (url.includes('search.pascopa.com')) return pascoSite(url);
  if (url.includes('api.emailjs.com')) { lastEmail = JSON.parse(arguments[1].body); if (emailjsStatus !== 200) return new Response('Nope', { status: emailjsStatus }); emailsSent++; return new Response('OK', { status: 200 }); }
  if (url.includes('places.googleapis.com/v1/places:autocomplete')) { googleCalls++; lastGoogleBody = JSON.parse(arguments[1].body); return new Response(JSON.stringify({ suggestions: [
    { placePrediction: { placeId: 'ChIJ_abcdefghij123', text: { text: '4900 Brittany Dr S, St. Petersburg, FL, USA' }, structuredFormat: { mainText: { text: '4900 Brittany Dr S' }, secondaryText: { text: 'St. Petersburg, FL, USA' } } } },
    { queryPrediction: { text: { text: 'ignored' } } } ] }), { status: 200 }); }
  if (url.includes('places.googleapis.com/v1/places/')) { googleCalls++; return new Response(JSON.stringify({ formattedAddress: '4900 Brittany Dr S #1808, St. Petersburg, FL 33715, USA', addressComponents: [
    { longText: '4900', shortText: '4900', types: ['street_number'] }, { longText: 'Brittany Drive South', shortText: 'Brittany Dr S', types: ['route'] },
    { longText: '1808', shortText: '1808', types: ['subpremise'] }, { longText: 'St. Petersburg', shortText: 'St. Petersburg', types: ['locality', 'political'] },
    { longText: 'Pinellas County', shortText: 'Pinellas County', types: ['administrative_area_level_2', 'political'] },
    { longText: 'Florida', shortText: 'FL', types: ['administrative_area_level_1'] }, { longText: '33715', shortText: '33715', types: ['postal_code'] } ] }), { status: 200 }); }
  if (url.includes('app.realie.ai')) { realieCalls++; return new Response(JSON.stringify(realieAnswer.body), { status: realieAnswer.status }); }
  if (url.includes('turnstile/v0/siteverify')) return new Response(JSON.stringify(turnstileAnswer), { status: 200 });
  throw new Error('unexpected outside call: ' + url);
};
function fakeKV() {
  const m = new Map(); const ttl = new Map();
  return {
    m, ttl,
    async get(k, type) { const v = m.has(k) ? m.get(k) : null; return v == null ? null : type === 'json' ? JSON.parse(v) : v; },
    async put(k, v, opts) { m.set(k, v); ttl.set(k, opts && opts.expirationTtl); },
  };
}

/* D3 Option B: Save Scenario and client-made links must come from a link Chris made.
   LENDER_LINK is a stand-in for one of his links; seedLender() puts it in the fake storage. */
const LINK_REQUIRED_NOW = /const LINK_REQUIRED = true;/.test(src);
const LENDER_LINK = 'ChrisLnk01';
function seedLender(env, id = LENDER_LINK, ageDays = 0) {
  if (!env.LOOKUP_KV) env.LOOKUP_KV = fakeKV();
  env.LOOKUP_KV.m.set('link:' + id, JSON.stringify({ p: { pp: '400000', inc: '11000', rt: '7' }, by: 'lender', created: Date.now() - ageDays * 86400000 }));
  return id;
}
const okLimiter = { limit: async () => ({ success: true }) };

let n = 0;
function params(to, extra) {
  return { to_email: to, scenario_label: 'Test ' + (++n), property_address: '1 Main St', housing_payment: '$3,000', ...extra };
}
async function send(env, p, token, from, w) {
  const body = { params: p };
  if (token !== undefined) body.turnstileToken = token;
  if (from === undefined) { seedLender(env); body.from = LENDER_LINK; } else if (from !== null) body.from = from;
  const r = await (w || worker).fetch(new Request('https://w.example/send-scenario', {
    method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
    body: JSON.stringify(body),
  }), env, {});
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
const baseEnv = () => ({ GOOGLE_PLACES_KEY: 'gk', REALIE_API_KEY: 'rk', LOOKUP_KV: null, EMAILJS_PRIVATE_KEY: 'x', TURNSTILE_SECRET: 's', EMAIL_LIMITS_KV: fakeKV(), LOOKUP_LIMITER: okLimiter, EMAIL_LIMITER: okLimiter });

/* 1. A valid send works and is counted */
{
  const env = baseEnv(); emailsSent = 0;
  const r = await send(env, params('a@example.com'), 'tok');
  check('valid send accepted', r.status === 200 && r.body.ok, JSON.stringify(r));
  check('valid send reaches EmailJS', emailsSent === 1);
  check('send is counted (recipient, site day, site month, duplicate, link)', env.EMAIL_LIMITS_KV.m.size === 5, 'keys: ' + [...env.EMAIL_LIMITS_KV.m.keys()].join(','));
  check('recipient address is not stored in plain text', ![...env.EMAIL_LIMITS_KV.m.keys(), ...env.EMAIL_LIMITS_KV.m.values()].some((x) => String(x).includes('a@example.com')));
}
/* 2. A bad Turnstile token is refused, nothing sent */
{
  const env = baseEnv(); emailsSent = 0;
  turnstileAnswer = { success: false, 'error-codes': ['invalid-input-response'] };
  const r = await send(env, params('b@example.com'), 'bad');
  check('bad human-check token refused', r.status === 403 && emailsSent === 0, JSON.stringify(r));
  turnstileAnswer = { success: true, hostname: 'evil.example' };
  const r2 = await send(env, params('b@example.com'), 'tok');
  check('token from another website refused', r2.status === 403 && emailsSent === 0, JSON.stringify(r2));
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
}
/* 3. Token present but no secret configured → refuse */
{
  const env = baseEnv(); delete env.TURNSTILE_SECRET; emailsSent = 0;
  const r = await send(env, params('c@example.com'), 'tok');
  check('no Turnstile secret = refuse', r.status === 503 && emailsSent === 0, JSON.stringify(r));
}
/* 4. No storage → refuse (fail closed) */
{
  const env = baseEnv(); delete env.EMAIL_LIMITS_KV; emailsSent = 0;
  const r = await send(env, params('d@example.com'), 'tok');
  check('no limit storage = refuse', r.status === 503 && emailsSent === 0, JSON.stringify(r));
}
/* 5. 10 per hour per recipient (Chris, Dec 11, 2026: raised from 5) */
{
  check('per-recipient hourly limit: set to 10', /perRecipientPerHour: 10,/.test(src));
  const env = baseEnv(); emailsSent = 0;
  const results = [];
  for (let i = 0; i < 11; i++) results.push((await send(env, params('e@example.com'), 'tok')).status);
  check('10 per hour allowed, 11th refused', results.slice(0, 10).every((s) => s === 200) && results[10] === 429 && emailsSent === 10, results.join(','));
  const other = await send(env, params('f@example.com'), 'tok');
  check('another recipient is not blocked', other.status === 200);
}
/* 6. 15 per day per recipient (sends spread over the last 24h) */
{
  const env = baseEnv(); emailsSent = 0;
  const now = Date.now();
  // seed: 15 earlier sends, each 2h+ apart, all within 24h? 15 sends over 23h → ~1.5h apart
  const seeded = Array.from({ length: 15 }, (_, i) => now - (2 + i * 1.4) * 3600000);
  const keyed = [...(await (async () => { await send(env, params('g@example.com'), 'tok'); return env.EMAIL_LIMITS_KV.m.keys(); })())].find((k) => k.startsWith('rcpt:'));
  env.EMAIL_LIMITS_KV.m.set(keyed, JSON.stringify(seeded));
  emailsSent = 0;
  const r = await send(env, params('g@example.com'), 'tok');
  check('16th in 24 hours refused', r.status === 429 && emailsSent === 0 && /today/.test(r.body.error || ''), JSON.stringify(r));
  env.EMAIL_LIMITS_KV.m.set(keyed, JSON.stringify(seeded.slice(0, 14)));
  const r2 = await send(env, params('g@example.com'), 'tok');
  check('15th in 24 hours allowed', r2.status === 200, JSON.stringify(r2));
}
/* 7. 30 per day site-wide (Chris: 50 → 20 on Dec 7, → 30 on Dec 11, 2026) */
{
  check('site cap: set to 30 emails a day', /sitePerDay: 30,/.test(src));
  const env = baseEnv(); emailsSent = 0;
  await send(env, params('h@example.com'), 'tok');
  const siteKey = [...env.EMAIL_LIMITS_KV.m.keys()].find((k) => k.startsWith('site:'));
  env.EMAIL_LIMITS_KV.m.set(siteKey, '29');
  emailsSent = 0;
  const r1 = await send(env, params('i@example.com'), 'tok');
  check('30th email of the day site-wide goes out', r1.status === 200 && emailsSent === 1, JSON.stringify(r1));
  const r = await send(env, params('i2@example.com'), 'tok');
  check('31st email of the day site-wide refused', r.status === 429 && emailsSent === 1 && /daily limit/.test(r.body.error || ''), JSON.stringify(r));
}
/* 7b. 190 per calendar month site-wide (Chris, Dec 11, 2026): EmailJS's free plan has 200 a month */
{
  check('monthly cap: set to 190 emails a month', /sitePerMonth: 190,/.test(src));
  const env = baseEnv(); emailsSent = 0;
  const month = 'month:' + new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).slice(0, 7);
  await send(env, params('m0@example.com'), 'tok');
  check('each sent email is counted for the month (Eastern calendar month)', env.EMAIL_LIMITS_KV.m.get(month) === '1', JSON.stringify([...env.EMAIL_LIMITS_KV.m.keys()]));
  check('the month count is kept past the end of the month (40 days)', env.EMAIL_LIMITS_KV.ttl.get(month) === 3456000, 'ttl: ' + env.EMAIL_LIMITS_KV.ttl.get(month));
  env.EMAIL_LIMITS_KV.m.set(month, '189');
  emailsSent = 0;
  const r1 = await send(env, params('m1@example.com'), 'tok');
  check('190th email of the month goes out', r1.status === 200 && emailsSent === 1 && env.EMAIL_LIMITS_KV.m.get(month) === '190', JSON.stringify(r1));
  const r = await send(env, params('m2@example.com'), 'tok');
  check('191st email of the month refused with its own message, nothing sent, nothing counted',
    r.status === 429 && emailsSent === 1 && /limit for this month/.test(r.body.error || '') && env.EMAIL_LIMITS_KV.m.get(month) === '190', JSON.stringify(r));
  check('the monthly message tells the client to contact the lender directly', /contact Chris directly\.$/.test(r.body.error || ''), r.body.error);
  // a send refused by the DAILY cap must not use up the month
  const env2 = baseEnv(); emailsSent = 0;
  await send(env2, params('m3@example.com'), 'tok');
  const day2 = [...env2.EMAIL_LIMITS_KV.m.keys()].find((k) => k.startsWith('site:'));
  env2.EMAIL_LIMITS_KV.m.set(day2, '30');
  const before = env2.EMAIL_LIMITS_KV.m.get(month);
  await send(env2, params('m4@example.com'), 'tok');
  check('a send refused by the daily cap is not counted for the month', env2.EMAIL_LIMITS_KV.m.get(month) === before);
}
/* 8. Exact duplicate within a minute is ignored (reported OK, sent once) */
{
  const env = baseEnv(); emailsSent = 0;
  const p = params('j@example.com');
  const r1 = await send(env, p, 'tok');
  const r2 = await send(env, { ...p }, 'tok2');
  check('duplicate sent only once', r1.status === 200 && r2.status === 200 && r2.body.duplicate === true && emailsSent === 1, JSON.stringify([r1, r2, emailsSent]));
}
/* 8b. Client names in the email (Nov 19, 2026): passed through as plain text, capped at 200 characters */
{
  const env = baseEnv();
  await send(env, params('names@example.com', { client_names: 'Sarah & Mike' }), 'tok');
  check('client names reach the email', lastEmail.template_params.client_names === 'Sarah & Mike', JSON.stringify(lastEmail.template_params.client_names));
  await send(env, params('names2@example.com', { client_names: 'x'.repeat(500) }), 'tok');
  check('client names capped at 200 characters', lastEmail.template_params.client_names.length === 200);
}
/* 9. Lender CC is still forced by the Worker */
{
  check('lender CC still set by the Worker', /params\.cc_email = EMAILJS_SETTINGS\.lenderEmail/.test(src));
}
/* 9b. DTI bar numbers: only real numbers 0–100 pass; badge colour set by the Worker */
{
  const env = baseEnv();
  await send(env, params('m@example.com', { bar_ok: 71.7, bar_warn: '11.7', bar_over: 16.6, bar_pos: '<b>x</b>', dti_warn: 150, dti_max: -1, dti_status: 'Approaching Limit', status_color: 'red;background:url(x)' }), 'tok');
  const p = lastEmail && lastEmail.template_params || {};
  check('bar numbers kept', p.bar_ok === '71.7' && p.bar_warn === '11.7' && p.bar_over === '16.6', JSON.stringify(p));
  check('bad bar values dropped', p.bar_pos === undefined && p.dti_warn === undefined && p.dti_max === undefined, JSON.stringify(p));
  check('status colour chosen by the Worker, not the browser', p.status_color === '#E8A317', p.status_color);
  await send(env, params('n@example.com', { dti_status: 'whatever' }), 'tok');
  check('unknown status gets the neutral colour', lastEmail.template_params.status_color === '#2B7FA4');
}
/* 11. Realie fallback for counties without a county lookup (C6) */
async function lookup(env, body) {
  const r = await worker.fetch(new Request('https://w.example/realie-lookup', {
    method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify(body),
  }), env, {});
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV(); realieCalls = 0;
  const q = { address: '1 Test St', unit: '5', state: 'FL', county: 'Miami-Dade', city: 'Miami' };
  const r1 = await lookup(env, q);
  check('Realie used for an unsupported county', r1.status === 200 && r1.body.source === 'realie' && r1.body.guidance_only === true && r1.body.annual_tax === 3911.5 && r1.body.tax_year === 2024 && r1.body.is_homesteaded === true, JSON.stringify(r1));
  check('no owner or mortgage data passed on', !/SECRET OWNER|mortgage/i.test(JSON.stringify(r1.body)));
  const r2 = await lookup(env, q);
  check('second lookup of the same address comes from the 30-day save (not paid again)', r2.status === 200 && r2.body.cached === true && realieCalls === 1, 'calls ' + realieCalls);
  // monthly cap
  const monthKey = [...env.LOOKUP_KV.m.keys()].find((k) => k.startsWith('realie-month:'));
  env.LOOKUP_KV.m.set(monthKey, '50'); realieCalls = 0;
  const r3 = await lookup(env, { ...q, address: '2 Test St' });
  check('monthly cap of 50 stops new Realie lookups', r3.status === 500 && realieCalls === 0 && /enter it with the pencil/.test(r3.body.error || ''), JSON.stringify(r3));
}
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  const r = await lookup(env, { address: '1 Test St', unit: '5', state: 'FL', county: 'Broward' });
  check('address found in a different county is refused', r.status === 500 && /Miami-Dade County, not Broward/.test(r.body.error || ''), JSON.stringify(r));
  const r2 = await lookup(env, { address: '1 Test St', unit: '7', state: 'FL', county: 'Miami-Dade' });
  check('different unit is refused', r2.status === 500 && /Unit 7/.test(r2.body.error || ''), JSON.stringify(r2));
  const saved = realieAnswer;
  realieAnswer = { status: 200, body: { ...saved.body, otherResults: [{}] } };
  const r3 = await lookup(env, { address: '9 Test St', state: 'FL', county: 'Miami-Dade' });
  check('several matches are refused (no guessing)', r3.status === 500 && /More than one/.test(r3.body.error || ''), JSON.stringify(r3));
  realieAnswer = { status: 404, body: { error: 'not found' } };
  const r4 = await lookup(env, { address: '8 Test St', state: 'FL', county: 'Miami-Dade' });
  check('not found gives a clear message', r4.status === 500 && /couldn.t find that address/.test(r4.body.error || ''), JSON.stringify(r4));
  realieAnswer = saved;
  const env2 = baseEnv(); delete env2.REALIE_API_KEY; env2.LOOKUP_KV = fakeKV(); realieCalls = 0;
  const r5 = await lookup(env2, { address: '1 Test St', state: 'FL', county: 'Miami-Dade' });
  check('no Realie key = friendly refusal, no call', r5.status === 500 && realieCalls === 0, JSON.stringify(r5));
}
/* 12. Q5 wrong-property guard (Pinellas) — never auto-use a property that isn't an exact match */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  const ask = async (address, unit) => (await lookup(env, { address, unit: unit || '', state: 'FL', county: 'Pinellas', city: 'St Petersburg' })).body;
  pinellasAccounts = [acct('100 MAIN AVE')];
  let r = await ask('100 Main St');
  check('Q5: typed Main St, only Main Ave exists → asks to confirm', r.needs_confirmation === true && /100 MAIN AVE/.test(r.address_confirmed || ''), JSON.stringify(r));
  pinellasAccounts = [acct('100 S MAIN ST')];
  r = await ask('100 N Main St');
  check('Q5: typed N Main, only S Main exists → never auto-used (asks to confirm or says not found)', r.needs_confirmation === true || /not found/i.test(r.error || ''), JSON.stringify(r));
  pinellasAccounts = [acct('100 MAIN ST'), acct('100 MAIN AVE')];
  r = await ask('100 Main St');
  check('Q5: exact match → used without asking', r.needs_confirmation === false && /^100 MAIN ST/.test(r.address_confirmed || ''), JSON.stringify(r));
  r = await ask('100 Main Street');
  check('Q5: "Street" spelled out still counts as an exact match', r.needs_confirmation === false, JSON.stringify(r));
  pinellasAccounts = [acct('1299 SAVONA DR NE')];
  r = await ask('1299 Savona Dr');
  check('Q5: typed without N/S/E/W but the county has NE → asks to confirm', r.needs_confirmation === true && /1299 SAVONA DR NE/.test(r.address_confirmed || ''), JSON.stringify(r));
  pinellasAccounts = [acct('4900 BRITTANY DR S 409'), acct('4900 BRITTANY DR S 410')];
  r = await ask('4900 Brittany Dr S', '409');
  check('Q5: condo unit found on the county record → used without asking, written as UNIT 409', r.needs_confirmation === false && /4900 BRITTANY DR S UNIT 409/.test(r.address_confirmed || '') && r.unit_verified === true, JSON.stringify(r));
  r = await ask('4900 Brittany Dr S Apt 410');
  check('Q5: unit typed inside the address is picked up too', r.needs_confirmation === false && /UNIT 410/.test(r.address_confirmed || ''), JSON.stringify(r));
  r = await ask('4900 Brittany Dr S', '999');
  check('condo unit that does not exist → "not found" asking to check the unit', /not found/i.test(r.error || '') && /unit 999/i.test(r.error || ''), JSON.stringify(r));
  pinellasAccounts = [acct('200 OCEAN DR 5'), acct('200 OCEAN DR 6')];
  r = await ask('200 Ocean Dr');
  check('condo typed without a unit → asks for the Unit / Apt #', /Unit \/ Apt #/.test(r.error || ''), JSON.stringify(r));
  pinellasAccounts = [acct('300 PINE ST', { type: 'Real Estate' }), acct('300 PINE ST', { type: 'Real Estate' })];
  r = await ask('300 Pine St');
  check('two accounts at one address → asks for the unit', /2 accounts/.test(r.error || ''), JSON.stringify(r));
}
/* 12b. Unit required: a big building makes the county answer with a blank page; the Worker must say "enter the unit" and flag it */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  const ask = async (address, unit) => (await lookup(env, { address, unit: unit || '', state: 'FL', county: 'Pinellas', city: 'St Petersburg' })).body;
  pinellasBlankMany = true;
  pinellasAccounts = [acct('4900 BRITTANY DR S 409'), acct('4900 BRITTANY DR S 410'), acct('4900 BRITTANY DR S 411')];
  let r = await ask('4900 Brittany Dr S');
  check('blank county page + no unit typed → asks for the Unit / Apt # and flags needs_unit', r.needs_unit === true && /Unit \/ Apt #/.test(r.error || ''), JSON.stringify(r));
  check('that answer is not the generic "not found" and not the "county down" message', !/not found/i.test(r.error || '') && !/aren't answering/i.test(r.error || ''), JSON.stringify(r));
  r = await ask('4900 Brittany Dr S', '410');
  check('same building with the unit typed → finds the bill, no needs_unit', r.needs_unit === undefined && !r.error && /UNIT 410/.test(r.address_confirmed || ''), JSON.stringify(r));
  r = await ask('99999 Nowhere Blvd');
  check('an address that truly does not exist → plain "not found", NOT flagged as needing a unit', /not found/i.test(r.error || '') && r.needs_unit === undefined, JSON.stringify(r));
  pinellasBlankMany = false;
  pinellasAccounts = [acct('200 OCEAN DR 5'), acct('200 OCEAN DR 6')];
  r = await ask('200 Ocean Dr');
  check('building the county does list (several units) → asks for the unit and flags needs_unit', r.needs_unit === true && /2 units/.test(r.error || ''), JSON.stringify(r));
}
/* 12c. Manatee: reads the county's {cols, rows} answer, picks the RIGHT property by street address, takes the newest year that has a bill */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  const ask = async (address, unit) => (await lookup(env, { address, unit: unit || '', state: 'FL', county: 'Manatee', city: 'Bradenton' })).body;
  manateeParcels = [
    { id: '1000000008', situs: ['49 US 301 N', '117 5TH ST E'], values: [['2026', 'No', '1', '1', '1531618', '1531618', '1531618', null, null, null, null, '0.00', '0.00']] },
    { id: '2000000001', situs: ['17 5TH ST E'], values: [['2026', 'Yes', '800000', '700000', '827537', '776126', '802537', '776126', '802537', null, null, '15096.99', '1217.67'], ['2025', 'Yes', '1', '1', '805781', '755059', '780781', '755059', '780781', null, null, '14633.76', '1202.20']],
      sales: [['2024-05-01 00:00:00', '1', '1', 'DE', 'I', '01', '1', 'X'], ['2021-03-10 00:00:00', '1', '1', 'WD', 'I', '01', '640000', 'Y']] },
    { id: '3000000002', situs: ['1701 5TH ST E'], values: [['2026', 'No', '1', '1', '500000', '500000', '500000', '500000', '500000', null, null, '0.00', '0.00'], ['2025', 'No', '1', '1', '480000', '480000', '480000', '480000', '480000', null, null, '7000.50', '300.25']] },
    { id: '4000000003', situs: ['900 BAY DR 101'], values: [['2026', 'Yes', '1', '1', '300000', '300000', '300000', '250000', '275000', null, null, '4000.00', '500.00']] },
    { id: '4000000004', situs: ['900 BAY DR 102'], values: [['2026', 'Yes', '1', '1', '310000', '310000', '310000', '260000', '285000', null, null, '4200.00', '500.00']] },
  ];
  let r = await ask('17 5th St E');
  check('Manatee: picks the property whose street matches (not the first row the county sent); tax = ad valorem + non-ad valorem', r.annual_tax === 16314.66 && r.tax_year === 2026 && r.county === 'Manatee' && r.is_homesteaded === true, JSON.stringify(r));
  check('Manatee: address confirmed matches what was typed → no "is this the right property?" question', r.needs_confirmation === false && /17 5TH ST E/.test(r.address_confirmed || ''), JSON.stringify(r));
  check('Manatee: values read by column name (just value, taxable) and the last real sale (not the $1 transfer)', r.just_value === 827537 && r.taxable_value === 776126 && r._internal.last_sale_price === 640000, JSON.stringify(r));
  r = await ask('1701 5th St E');
  check('Manatee: newest row not billed yet ($0) → uses the newest row that has a bill (2025)', r.annual_tax === 7300.75 && r.tax_year === 2025, JSON.stringify(r));
  r = await ask('900 Bay Dr');
  check('Manatee: two units at one street address → asks for the Unit / Apt # and flags needs_unit', r.needs_unit === true && /Unit \/ Apt #/.test(r.error || ''), JSON.stringify(r));
  r = await ask('900 Bay Dr', '102');
  check('Manatee: unit typed → picks that unit', r.annual_tax === 4700 && !r.error, JSON.stringify(r));
  r = await ask('99999 Nowhere Blvd');
  check('Manatee: address not on record → plain "not found"', /not found/i.test(r.error || '') && r.needs_unit === undefined, JSON.stringify(r));
}
/* 12d. Pasco: reads the search form's key, matches the street, takes the county's Estimate Taxes page (incl. non-ad valorem), flags it as an estimate */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  const ask = async (address, unit) => (await lookup(env, { address, unit: unit || '', state: 'FL', county: 'Pasco', city: 'New Port Richey' })).body;
  pascoParcels = [
    { id: '1626360060000007090', dash: '36-26-16-0060-00000-7090', situs: '10001 MILANO DRIVE', just: 996080, hs: 51411, taxable: 944669, adv: 16052.11, total: 16626.79 },
    { id: '1626360060000007091', dash: '36-26-16-0060-00000-7091', situs: '10001 MILANO COURT', just: 400000, hs: 0, taxable: 400000, adv: 8000, total: 8000 },
    { id: '1626050030207000100', dash: '05-26-16-0030-20700-0100', situs: '5304 MAIN STREET', alt: '5310 MAIN (STREET)', just: 382609, hs: 0, taxable: 382609, adv: 8604.57, total: 9539.91 },
    { id: '1425010000001000001', dash: '01-25-14-0000-00100-0001', situs: '700 BAY DRIVE 101', just: 200000, hs: 0, taxable: 200000, adv: 3000, total: 3100 },
    { id: '1425010000001000002', dash: '01-25-14-0000-00100-0002', situs: '700 BAY DRIVE 102', just: 210000, hs: 0, taxable: 210000, adv: 3200, total: 3300 },
  ];
  let r = await ask('10001 Milano Dr');
  check('Pasco: finds the home with the key read from the search page, tax = estimate total incl. non-ad valorem, labeled as an estimate', r.annual_tax === 16626.79 && r.is_estimate === true && /estimate/i.test(r._note || '') && r.county === 'Pasco', JSON.stringify(r));
  check('Pasco: reads value, homestead and last real sale (not the $0 transfer)', r.just_value === 996080 && r.is_homesteaded === true && r.homestead_value === 51411 && r._internal.last_sale_price === 310000, JSON.stringify(r));
  check('Pasco: matched street → no "is this the right property?" question and no owner name leaked', r.needs_confirmation === false && !/SECRET/.test(JSON.stringify(r)), JSON.stringify(r));
  r = await ask('5310 Main St');
  check('Pasco: a parcel the county matches on its ALTERNATE address (5304 / 5310 Main) is found, with its own total ($9,539.91), and the matched line is shown', r.annual_tax === 9539.91 && r.is_homesteaded === false && /5310 MAIN/.test(r.address_confirmed || '') && r.needs_confirmation === false, JSON.stringify(r));
  r = await ask('700 Bay Dr');
  check('Pasco: two units at one address → asks for the Unit / Apt # (needs_unit)', r.needs_unit === true, JSON.stringify(r));
  r = await ask('700 Bay Dr', '102');
  check('Pasco: unit typed → that unit', r.annual_tax === 3300 && !r.error, JSON.stringify(r));
  r = await ask('99999 Nowhere Blvd');
  check('Pasco: not on record → plain "not found"', /not found/i.test(r.error || '') && r.needs_unit === undefined, JSON.stringify(r));
}
/* 12a. Pinellas numbers come from the Tax Collector bill: FULL-PRICE tax (not the discounted "Charged"), exemptions, millage */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  const a = acct('1299 SAVONA DR NE');
  pinellasAccounts = [a]; pinellasSearches = [];
  const r = (await lookup(env, { address: '1299 Savona Dr NE', unit: '', state: 'FL', county: 'Pinellas', city: 'St. Petersburg' })).body;
  check('Pinellas: annual tax is the full-price bill (rates x taxable), not the discounted charge', r.annual_tax === fullPrice(a) && r.annual_tax > 5000, JSON.stringify(r));
  check('Pinellas: tax year is the bill year', r.tax_year === 2026, JSON.stringify(r));
  check('Pinellas: homestead + additional homestead read', r.is_homesteaded === true && r.homestead_value === 51411 && r.all_exemptions.length === 2, JSON.stringify(r));
  check('Pinellas: assessed and county taxable value read', r.assessed_value === 409141 && r.taxable_value === 357730, JSON.stringify(r));
  check('Pinellas: millage is the sum of the bill rates', Math.abs(r._internal.millage_per_thousand - 13.9764) < 0.0001, JSON.stringify(r._internal));
  check('Pinellas: exact address needs no confirmation', r.needs_confirmation === false && r.county === 'Pinellas', JSON.stringify(r));
  check('Pinellas: link goes to the county bill and owner name is not returned', /pinellas\.floridatax\.us\/PropertyDetail/.test(r.tax_record_link || '') && !JSON.stringify(r).includes('SECRET OWNER'), JSON.stringify(r));
  check('Pinellas: searched by the typed street address', pinellasSearches[0] === '1299 SAVONA DR NE', JSON.stringify(pinellasSearches));
  pinellasAccounts = [acct('77 ELM ST', { exemptions: [] })];
  const r2 = (await lookup(env, { address: '77 Elm St', unit: '', state: 'FL', county: 'Pinellas', city: 'St. Petersburg' })).body;
  check('Pinellas: no exemptions → not homesteaded', r2.is_homesteaded === false && r2.homestead_value === 0, JSON.stringify(r2));
  pinellasAccounts = [acct('88 OAK ST')];
  pinellasSearches = [];
  const r3 = (await lookup(env, { address: '88 Oak Street', unit: '', state: 'FL', county: 'Pinellas', city: 'St. Petersburg' })).body;
  check('Pinellas: "Street" is searched as the county writes it (ST)', pinellasSearches[0] === '88 OAK ST' && r3.annual_tax > 0, JSON.stringify([pinellasSearches, r3]));
}
/* 12b. Pinellas county site down or changed — plain words, no county jargon, tells him what to do */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV();
  pinellasAccounts = [acct('1299 SAVONA DR NE')];
  for (const mode of ['http-500', 'html', 'no-tables']) {
    pinellasDown = mode;
    const r = await lookup(env, { address: '1299 Savona Dr NE', unit: '', state: 'FL', county: 'Pinellas', city: 'St. Petersburg' });
    const msg = (r.body && r.body.error) || '';
    check('Pinellas down (' + mode + '): friendly message tells him to type the tax or retry', /pencil/i.test(msg) && /try again later/i.test(msg), JSON.stringify(r));
    check('Pinellas down (' + mode + '): no technical text (MapServer, status code) shown', !/MapServer|not started|status \d|returned an error|VIEWSTATE/i.test(msg), JSON.stringify(r));
  }
  pinellasDown = null;
  // one bad answer from the county → the second try succeeds and nobody sees an error
  pinellasFailNext = 1;
  const again = await lookup(env, { address: '1299 Savona Dr NE', unit: '', state: 'FL', county: 'Pinellas', city: 'St Petersburg' });
  check('Pinellas hiccup: one bad answer is retried and the lookup works', again.body && again.body.annual_tax > 0, JSON.stringify(again));
  // two in a row → stop, and the message carries the step code
  pinellasFailNext = 2;
  const twice = await lookup(env, { address: '1299 Savona Dr NE', unit: '', state: 'FL', county: 'Pinellas', city: 'St Petersburg' });
  check('Pinellas down twice: message ends with the step code', /\(Code P1-503\)$/.test((twice.body && twice.body.error) || ''), JSON.stringify(twice));
  check('Pinellas: only one retry', pinellasFailNext === 0, String(pinellasFailNext));
  const ok = await lookup(env, { address: '1299 Savona Dr NE', unit: '', state: 'FL', county: 'Pinellas', city: 'St Petersburg' });
  check('Pinellas back up: normal lookup still works', ok.body && ok.body.annual_tax > 0, JSON.stringify(ok));
}
/* 13. Q5 — the 3 scraper counties report whether the address came from the county (no echoing the typed one) */
{
  check('Q5: Hillsborough flags when the county gave no address', /addressVerified: !!countySite/.test(src));
  check('Q5: Pasco flags when the county gave no address', /addressVerified: !!situs,/.test(src));
  check('Q5: Manatee flags when the county gave no address', /addressVerified: !!matchedLine,/.test(src));
}
/* 14. ADDR1 Google address autocomplete */
async function post(env, path, body) {
  const r = await worker.fetch(new Request('https://w.example' + path, {
    method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify(body),
  }), env, {});
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV(); googleCalls = 0;
  let r = await post(env, '/address-suggest', { input: '4900 Britt', sessionToken: 'abc12345-6789' });
  check('autocomplete returns address suggestions', r.status === 200 && r.body.suggestions.length === 1 && r.body.suggestions[0].main === '4900 Brittany Dr S' && r.body.suggestions[0].placeId === 'ChIJ_abcdefghij123', JSON.stringify(r));
  check('autocomplete asks Google for US addresses, favouring Florida', lastGoogleBody && lastGoogleBody.includedRegionCodes[0] === 'us' && lastGoogleBody.locationBias && lastGoogleBody.sessionToken === 'abc12345-6789');
  r = await post(env, '/address-suggest', { input: '49' });
  check('fewer than 4 letters → no Google call', r.body.suggestions.length === 0 && googleCalls === 1);
  r = await post(env, '/address-details', { placeId: 'ChIJ_abcdefghij123', sessionToken: 'abc12345-6789' });
  check('picking a suggestion returns street, unit, city, county, state, ZIP', r.body.street === '4900 Brittany Dr S' && r.body.unit === '1808' && r.body.city === 'St. Petersburg' && r.body.county === 'Pinellas' && r.body.state === 'FL' && r.body.zip === '33715', JSON.stringify(r));
  r = await post(env, '/address-details', { placeId: 'bad id!' });
  check('bad place id refused', r.status === 400);
  const monthKey = [...env.LOOKUP_KV.m.keys()].find((k) => k.startsWith('gplaces-month:'));
  env.LOOKUP_KV.m.set(monthKey, '4000'); googleCalls = 0;
  r = await post(env, '/address-suggest', { input: '4900 Britt' });
  check('monthly cap of 4,000 stops Google calls (plain typing after)', r.body.suggestions.length === 0 && r.body.unavailable === true && googleCalls === 0, JSON.stringify(r));
  const env2 = baseEnv(); delete env2.GOOGLE_PLACES_KEY; env2.LOOKUP_KV = fakeKV(); googleCalls = 0;
  r = await post(env2, '/address-suggest', { input: '4900 Britt' });
  check('no Google key → no suggestions, no call', r.body.suggestions.length === 0 && googleCalls === 0);
}
/* 10. Save without the human check (Chris, Dec 7, 2026): switched off for Save so iPhones can send;
   a bad check is still refused, and Share still always needs it */
{
  check('human check: switched off for Save (Dec 7, 2026)', /const TURNSTILE_REQUIRED = false;/.test(src));
  const env = baseEnv(); emailsSent = 0;
  const r = await send(env, params('k@example.com'));
  check('human check: a Save with no check goes out', r.status === 200 && emailsSent === 1, JSON.stringify(r));
  const env2 = baseEnv(); delete env2.TURNSTILE_SECRET; emailsSent = 0;
  const r2 = await send(env2, params('k2@example.com'));
  check('human check: a Save with no check doesn\'t need the check\'s secret key', r2.status === 200 && emailsSent === 1, JSON.stringify(r2));
  turnstileAnswer = { success: false, 'error-codes': ['invalid-input-response'] }; emailsSent = 0;
  const r3 = await send(baseEnv(), params('k3@example.com'), 'bad');
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
  check('human check: a Save with a bad check is still refused', r3.status === 403 && emailsSent === 0, JSON.stringify(r3));
  const r4 = await send(baseEnv(), params('k4@example.com'), undefined, null);
  check('human check: a Save still needs one of Chris\'s links', r4.status === 403 && emailsSent === 0, JSON.stringify(r4));
  const env5 = baseEnv(); env5.LOOKUP_KV = fakeKV(); seedLender(env5);
  const share = await worker.fetch(new Request('https://w.example/link-create', { method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
    body: JSON.stringify({ params: { pp: '400000', inc: '11000', rt: '7' }, from: LENDER_LINK }) }), env5, {});
  const shareBody = await share.json().catch(() => ({}));
  check('human check: Share with no check is still refused', share.status === 403 && /robot/.test(shareBody.error || ''), share.status + ' ' + JSON.stringify(shareBody));
}

/* 15. Short client links (S5): lender PIN or human check, 90-day storage, refusals */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV(); env.LENDER_PIN = 'correct horse 42';
  const P = { pp: '400000', dp: '10', inc: '11000', dbt: '800', rt: '7', cn: 'Pinellas', mr: '17.43', nm: 'Sam', evil: '<script>' };
  let r = await post(env, '/link-create', { params: P, pin: 'correct horse 42' });
  check('lender with the right PIN gets a 10-character link id', r.status === 200 && /^[A-Za-z0-9]{10}$/.test(r.body.id), JSON.stringify(r));
  const id = r.body.id;
  const rec = JSON.parse(env.LOOKUP_KV.m.get('link:' + id));
  check('only known link fields are stored (junk dropped)', rec.p.pp === '400000' && rec.p.nm === 'Sam' && rec.p.evil === undefined && rec.by === 'lender', JSON.stringify(rec));
  r = await post(env, '/link-get', { id });
  check('reading a link returns its numbers', r.status === 200 && r.body.params.inc === '11000', JSON.stringify(r));
  {  /* co-borrower (Nov 16, 2026): nm2 is kept, capped at 40 characters like nm */
    const r2 = await post(env, '/link-create', { params: Object.assign({}, P, { nm2: 'Mike' + 'x'.repeat(60) }), pin: 'correct horse 42' });
    const rec2 = JSON.parse(env.LOOKUP_KV.m.get('link:' + r2.body.id));
    check('co-borrower name (nm2) is stored with the link, max 40 characters', r2.status === 200 && rec2.p.nm2 && rec2.p.nm2.startsWith('Mike') && rec2.p.nm2.length === 40, JSON.stringify(rec2.p.nm2));
  }
  {  /* tax left out (Dec 20, 2026): nt=1 ("Chris left property tax out of this link") is kept, with no county or tax in the link */
    const r3 = await post(env, '/link-create', { params: { pp: '400000', dp: '5', inc: '11000', dbt: '800', rt: '7', nm: 'Sam', nt: '1' }, pin: 'correct horse 42' });
    const rec3 = r3.body && r3.body.id ? JSON.parse(env.LOOKUP_KV.m.get('link:' + r3.body.id)) : { p: {} };
    const back = r3.body && r3.body.id ? await post(env, '/link-get', { id: r3.body.id }) : { body: { params: {} } };
    check('tax left out (nt) is stored with the link and comes back when the link is opened', r3.status === 200 && rec3.p.nt === '1' && rec3.p.mr === undefined && rec3.p.tax === undefined && back.body.params.nt === '1', JSON.stringify(rec3.p));
  }
  {  /* tax follows the price (Dec 20, 2026): tqp (the price a tax amount belongs to, on a link with no county) is kept */
    const r4 = await post(env, '/link-create', { params: { pp: '500000', dp: '5', inc: '11000', dbt: '800', rt: '7', nm: 'Sam', tax: '250', tqp: '400000' }, pin: 'correct horse 42' });
    const rec4 = r4.body && r4.body.id ? JSON.parse(env.LOOKUP_KV.m.get('link:' + r4.body.id)) : { p: {} };
    check('the price a tax amount belongs to (tqp) is stored with the link', r4.status === 200 && rec4.p.tqp === '400000' && rec4.p.tax === '250' && rec4.p.pp === '500000', JSON.stringify(rec4.p));
  }
  {  /* property type (Dec 21, 2026): pt (CONDO, TOWN or HOUSE, for the insurance estimate) is kept with the link */
    const r5 = await post(env, '/link-create', { params: { pp: '550000', dp: '10', inc: '14000', dbt: '400', rt: '6.75', nm: 'Sam', cn: 'Pinellas', mr: '17.43', pt: 'TOWN' }, pin: 'correct horse 42' });
    const rec5 = r5.body && r5.body.id ? JSON.parse(env.LOOKUP_KV.m.get('link:' + r5.body.id)) : { p: {} };
    check('the property type (pt) is stored with the link', r5.status === 200 && rec5.p.pt === 'TOWN' && rec5.p.pp === '550000', JSON.stringify(rec5.p));
  }
  {  /* lender address (Dec 1, 2026): ad (the house's address) is kept, capped at 120 characters */
    const addr = '456 Oak Ave, St. Petersburg, FL';
    const r3 = await post(env, '/link-create', { params: Object.assign({}, P, { ad: addr }), pin: 'correct horse 42' });
    const rec3 = JSON.parse(env.LOOKUP_KV.m.get('link:' + r3.body.id));
    const back = await post(env, '/link-get', { id: r3.body.id });
    check('property address (ad) is stored with the link and comes back when the link is read', r3.status === 200 && rec3.p.ad === addr && back.body.params.ad === addr, JSON.stringify(rec3.p.ad));
    const r4 = await post(env, '/link-create', { params: Object.assign({}, P, { ad: '9 ' + 'Long '.repeat(60) + 'Rd' }), pin: 'correct horse 42' });
    const rec4 = JSON.parse(env.LOOKUP_KV.m.get('link:' + r4.body.id));
    check('property address (ad) is cut at 120 characters', r4.status === 200 && !!rec4.p.ad && rec4.p.ad.length === 120, String(rec4.p.ad && rec4.p.ad.length));
  }
  r = await post(env, '/link-get', { id: 'Nope123456' });
  check('unknown/expired link → "expired"', r.status === 404 && r.body.error === 'expired');
  r = await post(env, '/link-get', { id: '../../etc' });
  check('malformed link id refused without a storage read', r.status === 404);
  r = await post(env, '/link-create', { params: P, pin: 'wrong' });
  check('wrong PIN refused', r.status === 401 && r.body.pin === false, JSON.stringify(r));
  for (let i = 0; i < 12; i++) r = await post(env, '/link-create', { params: P, pin: 'guess' + i });
  check('too many wrong PINs → locked for the hour (even the right one)', r.status === 429 && (await post(env, '/link-create', { params: P, pin: 'correct horse 42' })).status === 429, JSON.stringify(r));
  const env2 = baseEnv(); env2.LOOKUP_KV = fakeKV(); env2.LENDER_PIN = 'pin'; seedLender(env2);
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
  r = await post(env2, '/link-create', { params: P, turnstileToken: 'tok', from: LENDER_LINK });
  check('client Share with a human check gets a link', r.status === 200 && JSON.parse(env2.LOOKUP_KV.m.get('link:' + r.body.id)).by === 'client', JSON.stringify(r));
  r = await post(env2, '/link-create', { params: P });
  check('no PIN and no human check → refused', r.status === 403);
  turnstileAnswer = { success: false };
  r = await post(env2, '/link-create', { params: P, turnstileToken: 'bad' });
  check('failed human check → refused', r.status === 403);
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
  r = await post(env2, '/link-create', { params: { pp: '400000' }, turnstileToken: 'tok', from: LENDER_LINK });
  check('missing income/rate → refused', r.status === 400);
  const dayKey = [...env2.LOOKUP_KV.m.keys()].find((k) => k.startsWith('linkday:'));
  env2.LOOKUP_KV.m.set(dayKey, '300');
  r = await post(env2, '/link-create', { params: P, turnstileToken: 'tok', from: LENDER_LINK });
  check('client links capped at 300/day', r.status === 429);
  r = await post(env2, '/link-create', { params: P, pin: 'pin' });
  check('lender links are not affected by the client cap', r.status === 200);
  const big = await worker.fetch(new Request('https://w.example/link-create', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '9.9.9.9' }, body: JSON.stringify({ params: P, pin: 'x'.repeat(9000) }) }), env2, {});
  check('oversized request refused', big.status === 400);
  /* Save Scenario stores the PDF QR link under the id the page picked, only after a good send */
  const env3 = baseEnv(); env3.LOOKUP_KV = fakeKV(); seedLender(env3); emailsSent = 0;
  const sr = await worker.fetch(new Request('https://w.example/send-scenario', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
    body: JSON.stringify({ params: params('qr@example.com'), turnstileToken: 'tok', from: LENDER_LINK, linkId: 'QrLink2345', linkParams: P }) }), env3, {});
  check('Save Scenario stores the PDF QR link after sending', sr.status === 200 && emailsSent === 1 && JSON.parse(env3.LOOKUP_KV.m.get('link:QrLink2345') || '{}').by === 'save');
  const sr2 = await worker.fetch(new Request('https://w.example/send-scenario', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
    body: JSON.stringify({ params: params('qr2@example.com'), turnstileToken: 'tok', from: LENDER_LINK, linkId: 'QrLink2345', linkParams: { ...P, inc: '1' } }) }), env3, {});
  check('a Save can never overwrite an existing link', sr2.status === 200 && JSON.parse(env3.LOOKUP_KV.m.get('link:QrLink2345')).p.inc === '11000');
}

/* ── 16. calc.christoclose.com is allowed; look-alikes are not ── */
{
  const env4 = baseEnv(); env4.LOOKUP_KV = fakeKV(); seedLender(env4);
  const ask = (origin) => worker.fetch(new Request('https://w.example/link-get', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'Nothing234' }) }), env4, {});
  let r = await ask('https://calc.christoclose.com');
  check('calc.christoclose.com may call the Worker', r.status === 404 && r.headers.get('access-control-allow-origin') === 'https://calc.christoclose.com', r.status);
  r = await ask('https://christoclose.github.io');
  check('github.io still allowed', r.status === 404);
  for (const bad of ['https://evil.christoclose.com', 'https://calc.christoclose.com.evil.example', 'http://calc.christoclose.com']) {
    r = await ask(bad);
    check('look-alike refused: ' + bad, r.status === 403);
  }
  const pre = await worker.fetch(new Request('https://w.example/link-get', { method: 'OPTIONS', headers: { Origin: 'https://calc.christoclose.com' } }), env4, {});
  check('calc preflight ok', pre.status === 204);
  turnstileAnswer = { success: true, hostname: 'calc.christoclose.com' };
  r = await post(env4, '/link-create', { params: { pp: '400000', inc: '9000', rt: '6' }, turnstileToken: 'tok', from: LENDER_LINK });
  check('human check from calc.christoclose.com accepted', r.status === 200, r.status);
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
}

/* ── 17. D3 Option B (Chris, Nov 14): Save Scenario + client-made links only from a link Chris made ── */
{
  const SWITCH = /const LINK_REQUIRED = (true|false);/;
  check('Option B switch is in the Worker', SWITCH.test(src));
  check('Option B is switched ON (the live page, v8.45.0 on, sends its link)', LINK_REQUIRED_NOW);
  /* "strict" = this same Worker file with the switch ON; "lenient" = the same file with it OFF
     (the emergency off-switch). Both are tested whichever way the real switch is set. */
  const tmp2 = path.join(path.dirname(tmp), 'worker-strict.mjs');
  fs.writeFileSync(tmp2, src.replace(SWITCH, 'const LINK_REQUIRED = true;'));
  const strict = (await import(pathToFileURL(tmp2).href)).default;
  const tmp3 = path.join(path.dirname(tmp), 'worker-lenient.mjs');
  fs.writeFileSync(tmp3, src.replace(SWITCH, 'const LINK_REQUIRED = false;'));
  const lenient = (await import(pathToFileURL(tmp3).href)).default;
  const postTo = async (w, env, path_, body) => {
    const r = await w.fetch(new Request('https://w.example' + path_, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify(body) }), env, {});
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const P = { pp: '400000', dp: '10', inc: '11000', dbt: '800', rt: '7', cn: 'Pinellas', mr: '17.43', nm: 'Sam' };
  const DAY = 86400000;
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };

  /* Save Scenario */
  let env = baseEnv(); seedLender(env); emailsSent = 0;
  let r = await send(env, params('ob1@example.com'), 'tok', null, strict);
  check('B: Save without a link is refused, with "refresh" (old open pages)', r.status === 403 && r.body.code === 'refresh' && /refresh/i.test(r.body.error) && emailsSent === 0, JSON.stringify(r));
  check('B: a refused Save is not counted against anyone', env.EMAIL_LIMITS_KV.m.size === 0, [...env.EMAIL_LIMITS_KV.m.keys()].join(','));
  r = await send(env, params('ob1@example.com'), 'tok', 'Nope123456', strict);
  check('B: Save from an unknown / ended link is refused', r.status === 403 && r.body.code === 'link' && /ask Chris/.test(r.body.error) && emailsSent === 0, JSON.stringify(r));
  for (const bad of ['../../etc', 'short', 12345, { id: LENDER_LINK }, [LENDER_LINK], true]) {
    r = await send(env, params('ob1@example.com'), 'tok', bad, strict);
    check('B: Save with a malformed link (' + JSON.stringify(bad) + ') is refused', r.status === 403 && emailsSent === 0, JSON.stringify(r));
  }
  r = await send(env, params('ob1@example.com'), 'tok', LENDER_LINK, strict);
  check('B: Save from a link Chris made goes through', r.status === 200 && r.body.ok && emailsSent === 1, JSON.stringify(r));
  turnstileAnswer = { success: false };
  r = await send(env, params('ob2@example.com'), 'bad', LENDER_LINK, strict);
  check('B: a good link does not replace the human check', r.status === 403 && emailsSent === 1, JSON.stringify(r));
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
  const envNoKv = baseEnv(); emailsSent = 0;
  r = await send(envNoKv, params('ob3@example.com'), 'tok', LENDER_LINK, strict);
  check('B: no link storage = refuse (fail closed)', r.status === 403 && emailsSent === 0, JSON.stringify(r));

  /* Client-made links (Share) */
  env = baseEnv(); env.LENDER_PIN = 'pin'; seedLender(env, LENDER_LINK, 80);   // Chris's link is 80 days old → 10 days left
  r = await postTo(strict, env, '/link-create', { params: P, turnstileToken: 'tok' });
  check('B: Share without a link is refused', r.status === 403 && r.body.code === 'refresh', JSON.stringify(r));
  r = await postTo(strict, env, '/link-create', { params: P, turnstileToken: 'tok', from: 'Nope123456' });
  check('B: Share from an unknown link is refused', r.status === 403 && r.body.code === 'link', JSON.stringify(r));
  r = await postTo(strict, env, '/link-create', { params: P, turnstileToken: 'tok', from: LENDER_LINK, by: 'lender', root: 'Attacker01' });
  const child = r.body.id; const childRec = child ? JSON.parse(env.LOOKUP_KV.m.get('link:' + child)) : {};
  check('B: Share from Chris\'s link works and remembers it as the root', r.status === 200 && childRec.by === 'client' && childRec.root === LENDER_LINK, JSON.stringify([r, childRec]));
  const childTtl = env.LOOKUP_KV.ttl.get('link:' + child);
  check('B: a shared link ends when Chris\'s link ends (10 days left, not a fresh 90)', childTtl > 9.9 * 86400 && childTtl <= 10 * 86400, 'ttl seconds: ' + childTtl);
  check('B: the reply says when the shared link ends', Math.abs(new Date(r.body.expires).getTime() - (Date.now() + 10 * DAY)) < 60000, r.body.expires);
  r = await postTo(strict, env, '/link-create', { params: P, turnstileToken: 'tok', from: child });
  const grand = r.body.id; const grandRec = grand ? JSON.parse(env.LOOKUP_KV.m.get('link:' + grand)) : {};
  check('B: a share of a share still traces back to Chris\'s link', r.status === 200 && grandRec.root === LENDER_LINK && env.LOOKUP_KV.ttl.get('link:' + grand) <= 10 * 86400, JSON.stringify([r, grandRec]));
  emailsSent = 0;
  r = await send(env, params('ob4@example.com'), 'tok', child, strict);
  check('B: Save from a shared link works while Chris\'s link is alive', r.status === 200 && emailsSent === 1, JSON.stringify(r));
  r = await postTo(strict, env, '/link-create', { params: P, pin: 'pin' });
  check('B: Chris (PIN) can always make a link, no "from" needed', r.status === 200 && JSON.parse(env.LOOKUP_KV.m.get('link:' + r.body.id)).by === 'lender' && env.LOOKUP_KV.ttl.get('link:' + r.body.id) === 90 * 86400, JSON.stringify(r));

  /* Save's QR link also carries the root */
  const sr = await strict.fetch(new Request('https://w.example/send-scenario', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
    body: JSON.stringify({ params: params('ob5@example.com'), turnstileToken: 'tok', from: child, linkId: 'QrLinkB234', linkParams: P }) }), env, {});
  const qrRec = JSON.parse(env.LOOKUP_KV.m.get('link:QrLinkB234') || '{}');
  check('B: the PDF QR link from a Save traces back to Chris\'s link and ends with it', sr.status === 200 && qrRec.by === 'save' && qrRec.root === LENDER_LINK && env.LOOKUP_KV.ttl.get('link:QrLinkB234') <= 10 * 86400, JSON.stringify(qrRec));

  /* Links that do NOT come from Chris */
  env.LOOKUP_KV.m.set('link:OldShare01', JSON.stringify({ p: P, by: 'client', created: Date.now() }));                       // made before Option B (no root)
  env.LOOKUP_KV.m.set('link:SelfRoot01', JSON.stringify({ p: P, by: 'client', created: Date.now(), root: 'SelfRoot01' }));   // points at itself
  env.LOOKUP_KV.m.set('link:FakeRoot01', JSON.stringify({ p: P, by: 'client', created: Date.now(), root: 'OldShare01' }));   // points at a non-lender link
  env.LOOKUP_KV.m.set('link:BrokenRec1', '{not json');
  emailsSent = 0;
  for (const id of ['OldShare01', 'SelfRoot01', 'FakeRoot01', 'BrokenRec1']) {
    r = await send(env, params('ob6@example.com'), 'tok', id, strict);
    const c = await postTo(strict, env, '/link-create', { params: P, turnstileToken: 'tok', from: id });
    check('B: link ' + id + ' (not from Chris) can\'t Save or Share', r.status === 403 && r.body.code === 'link' && c.status === 403 && emailsSent === 0, JSON.stringify([r, c]));
  }
  r = await postTo(strict, env, '/link-get', { id: 'OldShare01' });
  check('B: such a link can still be opened and read', r.status === 200 && r.body.params.inc === '11000', JSON.stringify(r));

  /* When Chris's link is gone, shares of it stop too */
  env.LOOKUP_KV.m.delete('link:' + LENDER_LINK); emailsSent = 0;
  r = await send(env, params('ob7@example.com'), 'tok', child, strict);
  check('B: once Chris\'s link has ended, its shares can\'t Save', r.status === 403 && r.body.code === 'link' && emailsSent === 0, JSON.stringify(r));
  seedLender(env, LENDER_LINK, 90);   // exactly at its 90 days: nothing left
  r = await send(env, params('ob7@example.com'), 'tok', LENDER_LINK, strict);
  check('B: a link Chris made that is past its 90 days is refused even if still stored', r.status === 403 && emailsSent === 0, JSON.stringify(r));

  /* The emergency off-switch: with the switch OFF, a page that sends no link works again,
     and a link that IS sent is still checked */
  {
    env = baseEnv(); env.LENDER_PIN = 'pin'; seedLender(env); emailsSent = 0;
    r = await send(env, params('ob8@example.com'), 'tok', null, lenient);
    check('B off: Save without a link works', r.status === 200 && emailsSent === 1, JSON.stringify(r));
    r = await send(env, params('ob9@example.com'), 'tok', 'Nope123456', lenient);
    check('B off: a link that IS sent is still checked', r.status === 403 && r.body.code === 'link' && emailsSent === 1, JSON.stringify(r));
    r = await postTo(lenient, env, '/link-create', { params: P, turnstileToken: 'tok' });
    check('B off: Share without a link works', r.status === 200 && JSON.parse(env.LOOKUP_KV.m.get('link:' + r.body.id)).root === undefined, JSON.stringify(r));
    r = await postTo(lenient, env, '/link-create', { params: P, turnstileToken: 'tok', from: LENDER_LINK });
    check('B off: a page that sends its link still gets the root', r.status === 200 && JSON.parse(env.LOOKUP_KV.m.get('link:' + r.body.id)).root === LENDER_LINK, JSON.stringify(r));
  }
  /* And the Worker exactly as it is deployed behaves like "strict" */
  if (LINK_REQUIRED_NOW) {
    env = baseEnv(); env.LENDER_PIN = 'pin'; seedLender(env); emailsSent = 0;
    r = await send(env, params('ob10@example.com'), 'tok', null);
    check('B on (as deployed): Save without a link is refused with "please refresh"', r.status === 403 && r.body.code === 'refresh' && emailsSent === 0, JSON.stringify(r));
    r = await post(env, '/link-create', { params: P, turnstileToken: 'tok' });
    check('B on (as deployed): Share without a link is refused with "please refresh"', r.status === 403 && r.body.code === 'refresh', JSON.stringify(r));
    r = await send(env, params('ob11@example.com'), 'tok', LENDER_LINK);
    check('B on (as deployed): Save from a link Chris made sends the email', r.status === 200 && emailsSent === 1, JSON.stringify(r));
  }
  console.log('Link from Chris required (Option B): ' + (LINK_REQUIRED_NOW ? 'YES' : 'NO (emergency off-switch is set)'));
}

/* 20. Saved clients (Chris, Nov 16, 2026): up to 5, behind the PIN, only the client's profile kept */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV(); env.LENDER_PIN = 'correct horse 42';
  const PIN = 'correct horse 42';
  let r = await post(env, '/clients', { pin: 'wrong', action: 'list' });
  check('saved clients: wrong PIN refused', r.status === 401 && !r.body.clients, JSON.stringify(r));
  r = await post(env, '/clients', { action: 'list' });
  check('saved clients: no PIN refused', r.status === 401, JSON.stringify(r));
  r = await post(env, '/clients', { pin: PIN, action: 'list' });
  check('saved clients: empty list to start, 5 spots', r.status === 200 && r.body.clients.length === 0 && r.body.slots === 5, JSON.stringify(r));
  const sarah = { nm: 'Sarah', nm2: 'Mike', inc: 9000, debts: [400, 24, 80, 119, -5, 'x'], lt: 'FHA', tm: 30, rt: 6.375, fco: 700, ren: false,
                  email: 'leak@example.com', address: '1 Main St', tax: 999, evil: '<script>' };
  r = await post(env, '/clients', { pin: PIN, action: 'save', client: sarah });
  const saved = r.body.clients && r.body.clients[0];
  check('saved clients: save keeps name, co-borrower, income, each debt, loan type, rate, credit score', r.status === 200 && saved.nm === 'Sarah' && saved.nm2 === 'Mike' && saved.inc === 9000 && saved.debts.join(',') === '400,24,80,119' && saved.lt === 'FHA' && saved.rt === 6.375 && saved.fco === 700 && /^[A-Za-z0-9]{8}$/.test(saved.id), JSON.stringify(r));
  check('saved clients: anything else (email, address, tax, junk) is NOT stored', saved && saved.email === undefined && saved.address === undefined && saved.tax === undefined && saved.evil === undefined && !env.LOOKUP_KV.m.get('lo-clients').includes('leak@'), JSON.stringify(saved));
  r = await post(env, '/clients', { pin: PIN, action: 'save', id: saved.id, client: Object.assign({}, sarah, { inc: 9500, debts: [400, 30] }) });
  check('saved clients: saving with the same id updates, not adds', r.status === 200 && r.body.clients.length === 1 && r.body.clients[0].inc === 9500 && r.body.clients[0].debts.join(',') === '400,30', JSON.stringify(r.body));
  {  /* down payment (Nov 18, 2026): kept to the half percent, 0-50; junk or missing = not set */
    const d = async (dp) => { const e2 = baseEnv(); e2.LOOKUP_KV = fakeKV(); e2.LENDER_PIN = PIN; const x = await post(e2, '/clients', { pin: PIN, action: 'save', client: { nm: 'D', dp } }); return x.body.clients[0].dp; };
    const got = [await d(10), await d(3.5), await d(0), await d('12.5'), await d(80), await d(-1), await d('abc'), await d(undefined)];
    check('saved clients: down payment % kept (10, 3.5, 0, 12.5); out of range or junk = not set', JSON.stringify(got) === JSON.stringify([10, 3.5, 0, 12.5, null, null, null, null]), JSON.stringify(got));
  }
  r = await post(env, '/clients', { pin: PIN, action: 'save', client: { inc: 5000 } });
  check('saved clients: a client with no name is refused', r.status === 400, JSON.stringify(r));
  r = await post(env, '/clients', { pin: PIN, action: 'save', client: { nm: '<b>Bob</b>', inc: 'lots', rt: 99, lt: 'JUMBO', tm: 7, fco: 1 } });
  const bob = r.body.clients && r.body.clients[1];
  check('saved clients: bad values are cleaned (no tags, 0 income, no rate, CONV, 30 yr, 760)', bob && bob.nm === 'bBob/b' && bob.inc === 0 && bob.rt === null && bob.lt === 'CONV' && bob.tm === 30 && bob.fco === 760, JSON.stringify(bob));
  for (const n of ['C3', 'C4', 'C5']) await post(env, '/clients', { pin: PIN, action: 'save', client: { nm: n, inc: 1 } });
  r = await post(env, '/clients', { pin: PIN, action: 'save', client: { nm: 'Sixth', inc: 1 } });
  check('saved clients: a 6th client is refused with "spots are full"', r.status === 409 && r.body.full === true && /full/.test(r.body.error), JSON.stringify(r));
  r = await post(env, '/clients', { pin: PIN, action: 'delete', id: saved.id });
  check('saved clients: delete removes just that one', r.status === 200 && r.body.clients.length === 4 && !r.body.clients.some((c) => c.id === saved.id), JSON.stringify(r.body));
  r = await post(env, '/clients', { pin: PIN, action: 'save', client: { nm: 'Sixth', inc: 1 } });
  check('saved clients: after a delete there is room again', r.status === 200 && r.body.clients.length === 5, JSON.stringify(r.body));
  r = await post(env, '/clients', { pin: PIN, action: 'nuke' });
  check('saved clients: unknown action refused', r.status === 400);
  for (let i = 0; i < 12; i++) r = await post(env, '/clients', { pin: 'guess' + i, action: 'list' });
  check('saved clients: guessing the PIN locks out for the hour (even the right PIN)', r.status === 429 && (await post(env, '/clients', { pin: PIN, action: 'list' })).status === 429, JSON.stringify(r));
}

/* ── 18. The new email design's fields (Dec 6, 2026): lender block, status, hidden rows, tags,
   "Reopen your scenario" link (saved BEFORE the email goes out), which page, the test design ── */
{
  const DAY = 86400000;
  const P18 = { pp: '400000', inc: '11000', rt: '7' };
  // The email service's lender block says the same as the page's lender settings
  const pageSrc = fs.readFileSync(path.join(ROOT, 'preview', 'index.html'), 'utf8');
  const pageLender = new Function('return ({' + pageSrc.match(/lender:\s*\{([\s\S]*?)\},\s*\/\*/)[1] + '})')();
  const lenderSrc = src.match(/const LENDER = \{([\s\S]*?)\n\};/);
  let L = null;
  try { L = lenderSrc && new Function('return ({' + lenderSrc[1] + '\n})')(); } catch (e) { L = null; }
  check('email: the service has one lender block', !!L);
  if (L) {
    const same = ['name', 'title', 'company', 'nmls', 'phone', 'phoneDisplay', 'website'].filter((k) => L[k] !== pageLender[k]);
    check('email: lender block matches the page\'s lender settings', !same.length, 'differs: ' + same.join(', '));
    const lenderEmail = (src.match(/lenderEmail: '([^']+)'/) || [])[1];
    check('email: lender email matches the page', lenderEmail === pageLender.emailParts.join('@'), lenderEmail);
    const b6Src = fs.readFileSync(path.join(ROOT, 'preview', 'index.html'), 'utf8');   // the B6 look lives in the page since Dec 14, 2026
    const brand = (b6Src.match(/class="b6-brand"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '';
    check('email: brand line matches the page\'s header', L.brand && L.brand.join('') === brand.replace(/<[^>]+>/g, ''), JSON.stringify([L.brand, brand]));
    check('email: the photo address is the made photo file', /^https:\/\/calc\.christoclose\.com\/email\/headshot-b6\.png$/.test(L.photoUrl || '') && fs.existsSync(path.join(ROOT, 'email', 'headshot-b6.png')), L.photoUrl);
  }

  const save = async (env, p, extra) => {
    const r = await worker.fetch(new Request('https://w.example/send-scenario', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
      body: JSON.stringify(Object.assign({ params: p, turnstileToken: 'tok', from: LENDER_LINK }, extra || {})) }), env, {});
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const fresh = () => { const env = baseEnv(); env.LOOKUP_KV = fakeKV(); seedLender(env); return env; };
  const longDate = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(ms));

  // A full Save from the preview page
  let env = fresh(); emailsSent = 0; lastEmail = null;
  let r = await save(env, params('e18a@example.com', { dti_status: 'Looks Good', flood: 'None', hoa: '$350/mo', cdd: 'None', pmi: '$184',
    rental_active: 'Yes', rental_shortfall: 'None', rate: 'Not disclosed', tax_tag: 'ACTUAL', ins_tag: 'EST', mi_tag: 'QUOTED',
    bar_ok: 78.2, bar_warn: 12.7, bar_over: 9.1, bar_pos: 69.2, dti_warn: 43, dti_max: 50 }), { linkId: 'Reopen2345', linkParams: P18, page: 'preview' });
  let tp = (lastEmail && lastEmail.template_params) || {};
  check('email: a Save from the preview page is sent', r.status === 200 && emailsSent === 1, JSON.stringify(r));
  check('email: lender details filled in by the service', tp.lender_name === 'Chris Greenidge' && tp.lender_first === 'Chris' && tp.lender_title === 'Senior Loan Officer'
    && tp.lender_nmls === '2073018' && tp.lender_phone === '7276421374' && tp.lender_phone_display === '727.642.1374' && tp.lender_site === 'christoclose.com'
    && tp.lender_site_url === 'https://christoclose.com' && tp.lender_company === 'American Pacific Mortgage' && tp.lender_tagline === 'Proud to be Employee Owned'
    && tp.brand_start === 'Chris' && tp.brand_mid === 'To' && tp.brand_end === "Close's" && /headshot-b6\.png$/.test(tp.photo_url || ''), JSON.stringify(tp));
  check('email: status words and colors', tp.status_words === 'Ratios look good!' && tp.status_bg === '#E8F7EE' && tp.status_ink === '#17803F' && tp.hide_bar === '', JSON.stringify(tp));
  check('email: empty rows hidden, filled rows shown', tp.hide_flood === '1' && tp.hide_hoa === '' && tp.hide_cdd === '1' && tp.hide_pmi === ''
    && tp.hide_shortfall === '1' && tp.hide_rate === '1' && tp.show_rental === '1', JSON.stringify(tp));
  check('email: the small tags follow the page', tp.tax_actual === '1' && tp.tax_est === '' && tp.ins_est === '1' && tp.ins_actual === '' && tp.mi_quoted === '1' && tp.mi_est === '', JSON.stringify(tp));
  check('email: "Reopen your scenario" goes to the preview page with the saved link', tp.reopen_url === 'https://calc.christoclose.com/preview/?s=Reopen2345', tp.reopen_url);
  check('email: the link\'s end date is shown', tp.link_until === longDate(Date.now() + 90 * DAY), tp.link_until);
  check('email: a Save from the preview page uses the normal design', lastEmail && lastEmail.template_id === (src.match(/templateId: '([^']+)'/) || [])[1], lastEmail && lastEmail.template_id);
  check('email: the raw tag words are not passed on', tp.tax_tag === undefined && tp.mi_tag === undefined, JSON.stringify(tp));

  // Other pages, and a page name that isn't one of ours
  for (const [pg, base] of [[undefined, 'https://calc.christoclose.com/'], ['preview', 'https://calc.christoclose.com/preview/'], ['live', 'https://calc.christoclose.com/'], ['https://evil.example/', 'https://calc.christoclose.com/'], ['__proto__', 'https://calc.christoclose.com/']]) {
    env = fresh(); lastEmail = null;
    const id = 'PageLk' + String(Math.random()).slice(2, 6);
    r = await save(env, params('e18b@example.com'), Object.assign({ linkId: id, linkParams: P18 }, pg === undefined ? {} : { page: pg }));
    tp = (lastEmail && lastEmail.template_params) || {};
    check('email: page ' + JSON.stringify(pg) + ' → reopen link on ' + base, r.status === 200 && tp.reopen_url === base + '?s=' + id, JSON.stringify([r, tp.reopen_url]));
  }

  // Tag words that aren't allowed are dropped
  env = fresh(); lastEmail = null;
  await save(env, params('e18c@example.com', { tax_tag: 'QUOTED', ins_tag: '<b>x</b>', mi_tag: 'ACTUAL' }), { linkId: 'TagLnk2345', linkParams: P18 });
  tp = (lastEmail && lastEmail.template_params) || {};
  check('email: tag words that aren\'t allowed are dropped', tp.tax_est === '' && tp.tax_actual === '' && tp.ins_est === '' && tp.ins_actual === '' && tp.mi_est === '' && tp.mi_quoted === '', JSON.stringify(tp));

  // Red zone; and no known status (no DTI) → the page's words, plain colors, no bar
  env = fresh(); lastEmail = null;
  await save(env, params('e18d@example.com', { dti_status: 'OVER LIMIT', bar_ok: 78, bar_warn: 12, bar_over: 10, bar_pos: 95, dti_warn: 43, dti_max: 50 }));
  tp = (lastEmail && lastEmail.template_params) || {};
  check('email: red zone words name the lender', tp.status_words === 'DTI is over the limit. Give Chris a call.' && tp.status_ink === '#C0392B' && tp.hide_bar === '', JSON.stringify(tp));
  env = fresh(); lastEmail = null;
  await save(env, params('e18e@example.com', { dti_status: 'N/A' }));
  tp = (lastEmail && lastEmail.template_params) || {};
  check('email: no DTI → the page\'s status words, plain colors, no bar', tp.status_words === 'N/A' && tp.status_bg === '#EEF3F9' && tp.hide_bar === '1', JSON.stringify(tp));
  check('email: no link sent → no Reopen button', tp.reopen_url === '' && tp.link_until === '', JSON.stringify(tp));

  // The link is saved BEFORE the email goes out: it works even when the email can't be sent
  env = fresh(); emailsSent = 0; emailjsStatus = 500;
  r = await save(env, params('e18f@example.com'), { linkId: 'Failed2345', linkParams: P18 });
  emailjsStatus = 200;
  check('email: EmailJS refuses → error shown, but the PDF\'s link is saved', r.status === 502 && emailsSent === 0 && JSON.parse(env.LOOKUP_KV.m.get('link:Failed2345') || '{}').by === 'save', JSON.stringify(r));
  env = fresh();
  const siteKeyNow = 'site:' + new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  env.EMAIL_LIMITS_KV.m.set(siteKeyNow, '50'); emailsSent = 0;
  r = await save(env, params('e18g@example.com'), { linkId: 'Limits2345', linkParams: P18 });
  check('email: daily limit reached → no email, but the PDF\'s link is saved', r.status === 429 && emailsSent === 0 && !!env.LOOKUP_KV.m.get('link:Limits2345'), JSON.stringify(r));
  // A quick second tap (same email, new PDF): the email isn't sent twice, but the second PDF's link works
  env = fresh(); emailsSent = 0;
  const twice = params('e18h@example.com');
  await save(env, twice, { linkId: 'FirstT2345', linkParams: P18 });
  r = await save(env, { ...twice }, { linkId: 'SecndT2345', linkParams: P18 });
  check('email: a second quick tap sends once, and both PDFs\' links work', r.body.duplicate === true && emailsSent === 1 && !!env.LOOKUP_KV.m.get('link:FirstT2345') && !!env.LOOKUP_KV.m.get('link:SecndT2345'), JSON.stringify(r));
  // Human check failed, or not from Chris's link → nothing saved, nothing sent
  env = fresh(); emailsSent = 0; turnstileAnswer = { success: false };
  r = await save(env, params('e18i@example.com'), { linkId: 'Robot02345', linkParams: P18 });
  turnstileAnswer = { success: true, hostname: 'christoclose.github.io' };
  check('email: failed human check → no link saved', r.status === 403 && !env.LOOKUP_KV.m.get('link:Robot02345'), JSON.stringify(r));
  // The id is already taken → still sent, without the button
  env = fresh(); env.LOOKUP_KV.m.set('link:Taken02345', JSON.stringify({ p: P18, by: 'client', created: Date.now() })); lastEmail = null;
  r = await save(env, params('e18j@example.com'), { linkId: 'Taken02345', linkParams: P18 });
  tp = (lastEmail && lastEmail.template_params) || {};
  check('email: link not saved → sent without the Reopen button', r.status === 200 && tp.reopen_url === '' && tp.link_until === '', JSON.stringify([r, tp.reopen_url]));

  // Clean-up (Chris, Dec 17, 2026: "yea lets work steps 0-4"): the test-email switch (testTemplateId) and the
  // retired b6 test page name are gone. A Save that still says page 'b6' counts as the live page.
  check('email: the test-email switch is gone', !/testTemplateId/.test(src) && !/b6:\s*'b6\/'/.test(src));
  const normal = (src.match(/templateId: '([^']+)'/) || [])[1];
  {
    const e = fresh(); lastEmail = null;
    await worker.fetch(new Request('https://w.example/send-scenario', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' },
      body: JSON.stringify({ params: params('e18k@example.com'), turnstileToken: 'tok', from: LENDER_LINK, page: 'b6', linkId: 'OldB6Pg345', linkParams: P18 }) }), e, {});
    const t = (lastEmail && lastEmail.template_params) || {};
    check('email: a Save marked with the old "b6" page name gets the normal design and the live page\'s Reopen link',
      lastEmail && lastEmail.template_id === normal && t.reopen_url === 'https://calc.christoclose.com/?s=OldB6Pg345', JSON.stringify([lastEmail && lastEmail.template_id, t.reopen_url]));
  }
  // Publish day (Chris, Dec 17, 2026: "lets fix that so it looks the same"): as deployed, a Save from the live page
  // and a Save from the preview page get the same email design, and it is the B6 one (email/scenario-email-b6.html).
  const viaReal = async (pg) => {
    lastEmail = null;
    await worker.fetch(new Request('https://w.example/send-scenario', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.6' },
      body: JSON.stringify({ params: params('e18m@example.com'), turnstileToken: 'tok', from: LENDER_LINK, page: pg }) }), fresh(), {});
    return lastEmail && lastEmail.template_id;
  };
  const [rp, rl] = [await viaReal('preview'), await viaReal('live')];
  check('email: as deployed, live and preview Saves get the same design, the B6 one ("Calculator email TEST (B6)", template_gl2uyw4)',
    rp === rl && rl === 'template_gl2uyw4', JSON.stringify([rp, rl]));
}

/* 20b. The tax-bill photo reader is gone (Chris, Dec 17, 2026: "yea lets work steps 0-4"). It was switched off
   Oct 28, 2026 and nothing on the site used it. Its code and its ANTHROPIC_API_KEY secret are removed (git history
   keeps the code). Now /tax-lookup is an unknown address like any other, and nothing here can call Anthropic. */
{
  const env = baseEnv(); env.ANTHROPIC_API_KEY = 'should-never-be-used';
  let outside = 0; const realFetch = globalThis.fetch;
  globalThis.fetch = async (...a) => { outside++; return realFetch(...a); };
  try {
    const r = await worker.fetch(new Request('https://w.example/tax-lookup', { method: 'POST', headers: { Origin: ORIGIN, 'CF-Connecting-IP': '1.2.3.4' }, body: 'x' }), env, {});
    check('photo reader gone: /tax-lookup is "not found" and calls nothing outside', r.status === 404 && outside === 0, JSON.stringify([r.status, outside]));
  } finally { globalThis.fetch = realFetch; }
  check('photo reader gone: no Anthropic address, key or switch in the Worker', !/api\.anthropic\.com|ANTHROPIC_API_KEY|PHOTO_READER/.test(src));
}

/* 21. Per-link address cap (Chris, Dec 6, 2026): each of his links, with every link made from it, can email
   at most 5 DIFFERENT addresses a day. Saving more scenarios to the same people is fine. */
{
  const CAP = 5;   // Chris's number (Dec 6, 2026)
  check('link cap: set to ' + CAP + ' different addresses a day', new RegExp('addressesPerLinkPerDay: ' + CAP + ',').test(src));
  const env = baseEnv(); seedLender(env); emailsSent = 0; emailjsStatus = 200;
  const lk = env.LOOKUP_KV;
  const r = [];
  for (let i = 1; i <= CAP; i++) r.push(await send(env, params('p' + i + '@example.com'), 'tok'));
  check('link cap: ' + CAP + ' different addresses from one link all go out', r.every((x) => x.status === 200) && emailsSent === CAP, JSON.stringify(r));
  const over = await send(env, params('p' + (CAP + 1) + '@example.com'), 'tok');
  check('link cap: one more different address that day is refused, nothing sent',
    over.status === 429 && emailsSent === CAP && new RegExp(CAP + ' different email addresses today').test(over.body.error || ''), JSON.stringify(over));
  check('link cap: the message names the lender, not a typed name', /contact Chris directly/.test(over.body.error || '') && /LENDER\.name\.split/.test(src));
  const again = await send(env, params('P2@Example.com'), 'tok');
  check('link cap: more scenarios to an address already used still go out (any capitals)', again.status === 200 && emailsSent === CAP + 1, JSON.stringify(again));

  // A link a client made from Chris's link (Share) shares his link's allowance
  lk.m.set('link:ClientLk01', JSON.stringify({ p: { pp: '400000' }, by: 'client', root: LENDER_LINK, created: Date.now() }));
  const viaClient = await send(env, params('pz@example.com'), 'tok', 'ClientLk01');
  check('link cap: a link made from his link counts toward the same allowance', viaClient.status === 429 && emailsSent === CAP + 1, JSON.stringify(viaClient));

  // Another of Chris's links has its own allowance
  seedLender(env, 'ChrisLnk02');
  const other = await send(env, params('pz@example.com'), 'tok', 'ChrisLnk02');
  check('link cap: another of his links is not blocked', other.status === 200 && emailsSent === CAP + 2, JSON.stringify(other));

  // Kept scrambled, per day, cleaned up after 2 days
  const keys = [...env.EMAIL_LIMITS_KV.m.keys()].filter((k) => k.startsWith('linkto:'));
  check('link cap: one count per link per day', keys.length === 2 && keys.every((k) => /^linkto:[0-9a-f]{32}:\d{4}-\d{2}-\d{2}$/.test(k)), keys.join(','));
  check('link cap: no link code or address kept in plain text', keys.every((k) => !k.includes(LENDER_LINK) && !k.includes('ChrisLnk02'))
    && keys.every((k) => !String(env.EMAIL_LIMITS_KV.m.get(k)).includes('@')));
  check('link cap: count is cleaned up after 2 days', keys.every((k) => env.EMAIL_LIMITS_KV.ttl.get(k) === 172800));

  // A send that fails does not use up one of the addresses
  const env2 = baseEnv(); seedLender(env2); emailsSent = 0;
  for (let i = 1; i < CAP; i++) await send(env2, params('q' + i + '@example.com'), 'tok');
  emailjsStatus = 500;
  const failed = await send(env2, params('qfail@example.com'), 'tok');
  emailjsStatus = 200;
  const retry = await send(env2, params('qlast@example.com'), 'tok');
  check('link cap: a failed send does not use up an address', failed.status === 502 && retry.status === 200 && emailsSent === CAP, JSON.stringify([failed.status, retry.status, emailsSent]));
}

/* 22. Face ID for the lender screen (passkeys), Chris Dec 13, 2026 — "can we do faceid instead of a pin?"
   A fake Face ID device made here (a real P-256 key pair) answers the Worker the way an iPhone would.
   Also: wrong PIN / backup codes have a limit across the whole site, with one alert email. */
{
  const { subtle } = globalThis.crypto;
  const RP = 'calc.christoclose.com', GOOD = 'https://calc.christoclose.com';
  const te = (t) => new TextEncoder().encode(t);
  const enc = (b) => Buffer.from(b).toString('base64url');
  const rpHash = async (rp = RP) => new Uint8Array(await subtle.digest('SHA-256', te(rp)));
  async function device() {
    const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const raw = new Uint8Array(await subtle.exportKey('raw', kp.publicKey));
    return { kp, spki: new Uint8Array(await subtle.exportKey('spki', kp.publicKey)), x: raw.slice(1, 33), y: raw.slice(33, 65), credId: crypto.getRandomValues(new Uint8Array(16)) };
  }
  async function setupAnswer(dev, challenge, o = {}) {
    const cd = te(JSON.stringify({ type: o.type || 'webauthn.create', challenge, origin: o.origin || GOOD, crossOrigin: false }));
    const cose = [0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20, ...dev.x, 0x22, 0x58, 0x20, ...dev.y];
    const ad = Uint8Array.from([...await rpHash(o.rp), o.flags ?? 0x45, 0, 0, 0, 0, ...new Uint8Array(16), 0, dev.credId.length, ...dev.credId, ...cose]);
    return { credentialId: enc(dev.credId), publicKey: enc(o.spki || dev.spki), publicKeyAlgorithm: -7, clientDataJSON: enc(cd), authenticatorData: enc(ad), name: o.name || 'iPhone' };
  }
  const toDer = (raw) => { const part = (v) => { let i = 0; while (i < 31 && v[i] === 0) i++; v = v.slice(i); if (v[0] & 0x80) v = Uint8Array.from([0, ...v]); return [0x02, v.length, ...v]; };
    const b = [...part(raw.slice(0, 32)), ...part(raw.slice(32))]; return Uint8Array.from([0x30, b.length, ...b]); };
  async function signinAnswer(dev, challenge, o = {}) {
    const cd = te(JSON.stringify({ type: o.type || 'webauthn.get', challenge, origin: o.origin || GOOD }));
    const ad = Uint8Array.from([...await rpHash(o.rp), o.flags ?? 0x05, 0, 0, 0, 0]);
    const data = new Uint8Array([...ad, ...new Uint8Array(await subtle.digest('SHA-256', cd))]);
    const raw = new Uint8Array(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, (o.signer || dev).kp.privateKey, data));
    return { credentialId: enc((o.as || dev).credId), clientDataJSON: enc(cd), authenticatorData: enc(ad), signature: enc(toDer(raw)) };
  }
  const postIp = async (w, env, path, body, ip) => {
    const r = await w.fetch(new Request('https://w.example' + path, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': ip || '1.2.3.4' }, body: JSON.stringify(body) }), env, {});
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const P = (env, path, body, ip) => postIp(worker, env, path, body, ip);
  const LENDER_AUTH_CHALLENGE_SECONDS = Number((src.match(/challengeSeconds: (\d+)/) || [])[1] || 120);
  const realNow = Date.now;
  const later = (sec) => { Date.now = () => realNow() + sec * 1000; };
  const KEY = 'k'.repeat(40), PIN = 'old-pin-4321';
  const fresh = () => { const e = baseEnv(); e.LOOKUP_KV = fakeKV(); e.LENDER_PIN = PIN; e.SESSION_KEY = KEY; return e; };
  const setup = async (env, dev, o = {}) => {
    const opt = await P(env, '/passkey-setup', { step: 'options', pin: PIN });
    return P(env, '/passkey-setup', Object.assign({ step: 'finish', pin: PIN }, await setupAnswer(dev, o.challenge || opt.body.challenge, o)));
  };
  const signin = async (env, dev, o = {}) => {
    const opt = await P(env, '/passkey-signin', { step: 'options' });
    return P(env, '/passkey-signin', Object.assign({ step: 'finish' }, await signinAnswer(dev, o.challenge || opt.body.challenge, o)));
  };

  // Settings Chris chose
  check('Face ID: stay signed in 12 hours, 10 wrong codes a day site-wide, alert to sold@christoclose.com',
    /sessionHours: 12,/.test(src) && /backupTriesPerDay: 10,/.test(src) && /alertEmail: 'sold@christoclose.com'/.test(src) && /rpId: 'calc.christoclose.com'/.test(src));

  // Off until Chris adds SESSION_KEY in Cloudflare: the PIN works exactly as before
  {
    const e = fresh(); delete e.SESSION_KEY;
    const r = await P(e, '/passkey-setup', { step: 'options', pin: PIN });
    const pc = await P(e, '/pin-check', { pin: PIN });
    const e2 = fresh(); e2.SESSION_KEY = 'short';
    const r2 = await P(e2, '/passkey-signin', { step: 'options' });
    check('Face ID: off (and nothing breaks) until SESSION_KEY is set; a short key counts as not set',
      r.status === 503 && r.body.off && pc.status === 200 && pc.body.ok && pc.body.session === undefined && r2.status === 503, JSON.stringify([r, pc, r2]));
  }

  // Setting up Face ID needs Chris's PIN (or a sign-in)
  {
    const e = fresh();
    const none = await P(e, '/passkey-setup', { step: 'options' });
    const wrong = await P(e, '/passkey-setup', { step: 'options', pin: 'nope' });
    const right = await P(e, '/passkey-setup', { step: 'options', pin: PIN });
    check('Face ID setup: refused without the PIN or with a wrong one', none.status === 401 && wrong.status === 401, JSON.stringify([none, wrong]));
    check('Face ID setup: asks for Face ID / Touch ID on calc.christoclose.com only',
      right.status === 200 && right.body.rp && right.body.rp.id === RP && right.body.authenticatorSelection && right.body.authenticatorSelection.userVerification === 'required' && right.body.pubKeyCredParams && right.body.pubKeyCredParams[0].alg === -7 && typeof right.body.challenge === 'string', JSON.stringify(right));
    const dev = await device();
    const done = await P(e, '/passkey-setup', Object.assign({ step: 'finish', pin: PIN }, await setupAnswer(dev, right.body.challenge)));
    const stored = JSON.parse(e.LOOKUP_KV.m.get('lo-passkeys') || '[]');
    check('Face ID setup: works and signs Chris in', done.status === 200 && done.body.ok && typeof done.body.session === 'string' && done.body.devices === 1, JSON.stringify(done));
    check('Face ID setup: only the public half of the key, a name and a date are kept',
      stored.length === 1 && Object.keys(stored[0]).sort().join() === 'added,id,name,pk' && stored[0].name === 'iPhone' && stored[0].id === enc(dev.credId), JSON.stringify(stored));
    const again = await P(e, '/passkey-setup', Object.assign({ step: 'finish', session: done.body.session }, await setupAnswer(await device(), right.body.challenge)));
    check('Face ID setup: a challenge works only once', again.status === 400 && again.body.reason === 'reused', JSON.stringify(again));
  }

  // Setup answers that must be refused
  {
    const cases = [
      ['from another website', { origin: 'https://evil.example' }, 'origin'],
      ['for another site name', { rp: 'evil.example' }, 'site'],
      ['without Face ID / Touch ID (no user check)', { flags: 0x41 }, 'face'],
      ['of the wrong kind', { type: 'webauthn.get' }, 'type'],
      ['whose key doesn’t match the device’s', { spkiFrom: true }, 'key'],
      ['with a made-up challenge', { challenge: enc(te('made-up')) }, 'challenge'],
    ];
    for (const [what, o, why] of cases) {
      const e = fresh();
      const dev = await device();
      if (o.spkiFrom) o.spki = (await device()).spki;
      const r = await setup(e, dev, o);
      check('Face ID setup: refused when the answer is ' + what, r.status === 400 && r.body.reason === why && !e.LOOKUP_KV.m.get('lo-passkeys'), JSON.stringify(r));
    }
    const e = fresh();
    const opt = await P(e, '/passkey-setup', { step: 'options', pin: PIN });
    later(LENDER_AUTH_CHALLENGE_SECONDS + 1);
    const late = await P(e, '/passkey-setup', Object.assign({ step: 'finish', pin: PIN }, await setupAnswer(await device(), opt.body.challenge)));
    Date.now = realNow;
    check('Face ID setup: a challenge older than 2 minutes is refused', late.status === 400 && late.body.reason === 'challenge', JSON.stringify(late));
    const e5 = fresh(); const d1 = await device();
    await setup(e5, d1);   // the first with the backup code; the others with a fresh Face ID sign-in from it (Dec 13 rule 4)
    for (let i = 1; i < 5; i++) {
      const si = await signin(e5, d1), oi = await P(e5, '/passkey-setup', { step: 'options', session: si.body.session });
      await P(e5, '/passkey-setup', Object.assign({ step: 'finish', session: si.body.session }, await setupAnswer(await device(), oi.body.challenge)));
    }
    const s6 = await signin(e5, d1);
    const sixth = await P(e5, '/passkey-setup', { step: 'options', session: s6.body.session });
    check('Face ID setup: at most 5 devices', JSON.parse(e5.LOOKUP_KV.m.get('lo-passkeys') || '[]').length === 5 && sixth.status === 409, JSON.stringify(sixth));
  }

  // Signing in with Face ID
  {
    const e0 = fresh();
    const none = await P(e0, '/passkey-signin', { step: 'options' });
    check('Face ID sign-in: says so when no device is set up yet', none.status === 200 && none.body.none === true, JSON.stringify(none));
    const e = fresh(); const dev = await device(); await setup(e, dev);
    const opt = await P(e, '/passkey-signin', { step: 'options' });
    check('Face ID sign-in: offers the set-up device', opt.status === 200 && opt.body.rpId === RP && (opt.body.allowCredentials || []).some((c) => c.id === enc(dev.credId)), JSON.stringify(opt));
    const ans = await signinAnswer(dev, opt.body.challenge);
    const ok = await P(e, '/passkey-signin', Object.assign({ step: 'finish' }, ans));
    check('Face ID sign-in: the right device and Face ID sign Chris in for 12 hours',
      ok.status === 200 && typeof ok.body.session === 'string' && Math.abs(ok.body.expires - (Math.floor(Date.now() / 1000) + 12 * 3600)) <= 2, JSON.stringify(ok));
    const replay = await P(e, '/passkey-signin', Object.assign({ step: 'finish' }, ans));
    check('Face ID sign-in: the same answer can’t be used twice', replay.status === 401 && replay.body.reason === 'reused', JSON.stringify(replay));
    const other = await device();
    const bad = [
      ['signed by a different key', await signin(e, dev, { signer: other }), 'signature'],
      ['from a device that isn’t set up', await signin(e, other), 'unknown'],
      ['from another website', await signin(e, dev, { origin: 'https://evil.example' }), 'origin'],
      ['without Face ID / Touch ID', await signin(e, dev, { flags: 0x01 }), 'face'],
      ['for another site name', await signin(e, dev, { rp: 'evil.example' }), 'site'],
    ];
    for (const [what, r, why] of bad) check('Face ID sign-in: refused when ' + what, r.status === 401 && r.body.reason === why && !r.body.session, JSON.stringify(r));
    const s = String(ok.body.session || 'none.none');
    const link = await P(e, '/link-create', { params: { pp: '400000', inc: '9000', rt: '6.5', cn: 'Pinellas', mr: '17.43' }, session: s });
    const clients = await P(e, '/clients', { action: 'list', session: s });
    const chk = await P(e, '/session-check', { session: s });
    check('Face ID sign-in: works for making client links, saved clients and the sign-in check',
      link.status === 200 && JSON.parse(e.LOOKUP_KV.m.get('link:' + link.body.id) || '{}').by === 'lender' && clients.status === 200 && Array.isArray(clients.body.clients) && chk.status === 200, JSON.stringify([link, clients, chk]));
    const tampered = s.slice(0, -2) + (s.slice(-2) === 'AA' ? 'BB' : 'AA');
    const t = await P(e, '/clients', { action: 'list', session: tampered });
    check('Face ID sign-in: a changed sign-in is refused ("sign in again")', t.status === 401 && t.body.session === false, JSON.stringify(t));
    later(12 * 3600 + 5);
    const old = await P(e, '/clients', { action: 'list', session: s });
    Date.now = realNow;
    check('Face ID sign-in: ends after 12 hours', old.status === 401 && old.body.session === false, JSON.stringify(old));
    const list = await P(e, '/passkeys', { action: 'list', session: s });
    check('Face ID devices: the list shows names and dates only', list.status === 200 && (list.body.devices || []).length === 1 && list.body.devices[0].name === 'iPhone' && list.body.devices[0].pk === undefined, JSON.stringify(list));
    const fs1 = await signin(e, dev);   // removing needs a fresh Face ID sign-in (Dec 13 rule 5)
    await P(e, '/passkeys', { action: 'remove', id: enc(dev.credId), session: fs1.body.session });
    const gone = await P(e, '/clients', { action: 'list', session: s });
    const gone2 = await signin(e, dev);
    check('Face ID devices: removing a device ends its sign-ins and it can’t sign in again', gone.status === 401 && gone2.status === 401, JSON.stringify([gone, gone2]));
  }

  // The PIN / backup code also gives a 12-hour sign-in, which ends if the code is changed in Cloudflare
  {
    const e = fresh();
    const pc = await P(e, '/pin-check', { pin: PIN });
    const use = await P(e, '/clients', { action: 'list', session: pc.body.session });
    e.LENDER_PIN = 'new-long-backup-code-0001';
    const after = await P(e, '/clients', { action: 'list', session: pc.body.session });
    check('backup code: a right code gives a sign-in; changing the code in Cloudflare ends it',
      pc.status === 200 && typeof pc.body.session === 'string' && use.status === 200 && after.status === 401 && after.body.session === false, JSON.stringify([pc, use, after]));
  }

  // Wrong PIN / backup codes: a limit for the whole site, and Face ID keeps working
  {
    const e = fresh(); const dev = await device(); await setup(e, dev);
    const tries = [];
    for (let i = 0; i < 10; i++) tries.push((await P(e, '/pin-check', { pin: 'guess' + i }, '10.0.0.' + i)).status);
    const right = await P(e, '/pin-check', { pin: PIN }, '10.0.1.1');
    const face = await signin(e, dev);
    check('backup code: 10 wrong codes from 10 different addresses lock it for the day, even the right one',
      tries.every((x) => x === 401) && right.status === 429 && right.body.locked === true && /Face ID/.test(right.body.error || ''), JSON.stringify([tries, right]));
    check('backup code: while it’s locked, Face ID still signs Chris in', face.status === 200 && typeof face.body.session === 'string', JSON.stringify(face));
    const key = [...e.LOOKUP_KV.m.keys()].find((k) => k.startsWith('pinfail-site:'));
    check('backup code: the day’s count is cleaned up after 2 days', key && e.LOOKUP_KV.ttl.get(key) === 172800, key);
  }

  // One alert email when the code locks (needs the alert design in EmailJS; without it, the log only)
  {
    const e = fresh(); emailsSent = 0; lastEmail = null; emailjsStatus = 200;
    for (let i = 0; i < 12; i++) await P(e, '/pin-check', { pin: 'g' + i }, '10.1.0.' + i);
    check('alert: nothing is emailed while the alert design isn’t set up', emailsSent === 0, String(emailsSent));
    const altSrc = src.replace(/alertTemplateId: '[^']*'/, "alertTemplateId: 'template_alert1'");
    const tmp2 = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wt2-')), 'worker.mjs');
    fs.writeFileSync(tmp2, altSrc);
    const w2 = (await import(pathToFileURL(tmp2).href)).default;
    const e2 = fresh(); emailsSent = 0; lastEmail = null;
    for (let i = 0; i < 15; i++) await postIp(w2, e2, '/pin-check', { pin: 'g' + i }, '10.2.0.' + i);
    const month = [...e2.EMAIL_LIMITS_KV.m.entries()].find(([k]) => k.startsWith('month:'));
    check('alert: exactly one email to sold@christoclose.com when the code locks', altSrc !== src && emailsSent === 1 && lastEmail && lastEmail.template_id === 'template_alert1'
      && lastEmail.template_params.to_email === 'sold@christoclose.com' && /locked/.test(lastEmail.template_params.subject) && !/old-pin|guess|g1/.test(JSON.stringify(lastEmail)), JSON.stringify(lastEmail));
    check('alert: it counts toward the monthly email allowance', month && month[1] === '1', JSON.stringify(month));
  }
  // Lock design rules 4-6 (Chris, Dec 13, 2026, 8:25 PM): once a device has Face ID, only a fresh Face ID sign-in from a
  // device already set up can add or remove one; the backup code adds only the first; each add/remove emails an alert.
  {
    const altSrc = src.replace(/alertTemplateId: '[^']*'/, "alertTemplateId: 'template_alert1'");
    const tmp3 = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wt3-')), 'worker.mjs'); fs.writeFileSync(tmp3, altSrc);
    const w3 = (await import(pathToFileURL(tmp3).href)).default;
    const Q = (env, p, b) => postIp(w3, env, p, b);
    const e = fresh(); emailsSent = 0; lastEmail = null; emailjsStatus = 200;
    const A = await device(), B = await device(), C = await device();
    const o1 = await Q(e, '/passkey-setup', { step: 'options', pin: PIN });
    const first = await Q(e, '/passkey-setup', Object.assign({ step: 'finish', pin: PIN }, await setupAnswer(A, o1.body.challenge, { name: 'iPhone' })));
    const firstAlert = emailsSent === 1 && lastEmail && /New Face ID device added/.test(lastEmail.template_params.subject) && /"iPhone"/.test(lastEmail.template_params.message) && lastEmail.template_params.to_email === 'sold@christoclose.com';
    check('Face ID rule 4: the backup code adds the first device, and an alert email goes out', first.status === 200 && first.body.devices === 1 && firstAlert, JSON.stringify([first.status, lastEmail]));
    const code = await Q(e, '/pin-check', { pin: PIN });
    const byPin = await Q(e, '/passkey-setup', { step: 'options', pin: PIN });
    const byCode = await Q(e, '/passkey-setup', { step: 'options', session: code.body.session });
    const signA = async () => { const o = await Q(e, '/passkey-signin', { step: 'options' }); return Q(e, '/passkey-signin', Object.assign({ step: 'finish' }, await signinAnswer(A, o.body.challenge))); };
    const sA = await signA();
    later(6 * 60);
    const byOld = await Q(e, '/passkey-setup', { step: 'options', session: sA.body.session });
    Date.now = realNow;
    check('Face ID rule 4: a second device can’t be added with the backup code, a code sign-in, or a Face ID sign-in older than 5 minutes',
      [byPin, byCode, byOld].every((r) => r.status === 403 && r.body.needsFaceId === true) && code.status === 200 && typeof code.body.session === 'string', JSON.stringify([byPin, byCode, byOld]));
    const sneak = await Q(e, '/passkey-setup', Object.assign({ step: 'finish', pin: PIN }, await setupAnswer(C, 'x')));
    check('Face ID rule 4: skipping straight to the finish step is refused the same way', sneak.status === 403 && sneak.body.needsFaceId === true && JSON.parse(e.LOOKUP_KV.m.get('lo-passkeys') || '[]').length === 1, JSON.stringify(sneak));
    emailsSent = 0;
    const sA2 = await signA();
    const o2 = await Q(e, '/passkey-setup', { step: 'options', session: sA2.body.session });
    const second = await Q(e, '/passkey-setup', Object.assign({ step: 'finish', session: sA2.body.session }, await setupAnswer(B, o2.body.challenge, { name: 'Mac' })));
    check('Face ID rule 4: a fresh Face ID sign-in from a device already set up adds a second device (alert email)',
      o2.status === 200 && second.status === 200 && second.body.devices === 2 && emailsSent === 1 && lastEmail && /"Mac"/.test(lastEmail.template_params.message), JSON.stringify([o2.status, second]));
    const list = await Q(e, '/passkeys', { action: 'list', session: code.body.session });
    const a = (list.body.devices || []).find((d) => d.name === 'iPhone'), b = (list.body.devices || []).find((d) => d.name === 'Mac');
    check('Face ID devices: the list shows each device’s name, date added and last used (any sign-in can see it)',
      list.status === 200 && a && typeof a.used === 'number' && b && b.used === null && typeof b.added === 'number' && a.pk === undefined, JSON.stringify(list));
    const listB = await Q(e, '/passkeys', { action: 'list', session: second.body.session });
    check('Face ID devices: the list marks the device you\u2019re signed in on (none for a code sign-in)',
      (listB.body.devices || []).filter((d) => d.here).map((d) => d.name).join() === 'Mac' && (list.body.devices || []).every((d) => d.here === false), JSON.stringify([listB.body, list.body]));
    const sB = second.body.session;
    const rmPin = await Q(e, '/passkeys', { action: 'remove', id: enc(B.credId), pin: PIN });
    const rmCode = await Q(e, '/passkeys', { action: 'remove', id: enc(B.credId), session: code.body.session });
    later(6 * 60);
    const rmOld = await Q(e, '/passkeys', { action: 'remove', id: enc(B.credId), session: sA2.body.session });
    Date.now = realNow;
    check('Face ID rule 5: a device can’t be removed with the backup code, a code sign-in, or an old Face ID sign-in',
      [rmPin, rmCode, rmOld].every((r) => r.status === 403 && r.body.needsFaceId === true) && JSON.parse(e.LOOKUP_KV.m.get('lo-passkeys') || '[]').length === 2, JSON.stringify([rmPin, rmCode, rmOld]));
    emailsSent = 0;
    const sA3 = await signA();
    const rm = await Q(e, '/passkeys', { action: 'remove', id: enc(B.credId), session: sA3.body.session });
    const bGone = await Q(e, '/clients', { action: 'list', session: sB });
    check('Face ID rule 5: a fresh Face ID sign-in removes a device, ends its sign-ins, and emails an alert',
      rm.status === 200 && (rm.body.devices || []).length === 1 && bGone.status === 401 && emailsSent === 1 && lastEmail && /removed/.test(lastEmail.template_params.subject) && /"Mac"/.test(lastEmail.template_params.message), JSON.stringify([rm, bGone.status, lastEmail && lastEmail.template_params]));
    check('Face ID rule 6: the alert emails carry no client data or keys', lastEmail && !/pk|session|old-pin|income|\$\d/.test(JSON.stringify(lastEmail.template_params)), JSON.stringify(lastEmail && lastEmail.template_params));
    emailjsStatus = 500;
    const sA4 = await signA();
    const o3 = await Q(e, '/passkey-setup', { step: 'options', session: sA4.body.session });
    const third = await Q(e, '/passkey-setup', Object.assign({ step: 'finish', session: sA4.body.session }, await setupAnswer(C, o3.body.challenge, { name: 'iPad' })));
    emailjsStatus = 200;
    check('Face ID rule 6: if the alert email fails, adding the device still works', third.status === 200 && third.body.devices === 2, JSON.stringify(third));
  }
}

/* 23. Paid-off debts (Chris, Dec 13, 2026): the client link carries each debt's name, payment and whether the client
   may mark it paid off ("dl"), plus what the client marked ("po"); saved clients keep the names and switches. */
{
  const env = baseEnv(); env.LOOKUP_KV = fakeKV(); env.LENDER_PIN = 'pin-777';
  const dl = 'Car~919~50000~1|Visa~900~14200~1|Store card~200~~0';
  const made = await post(env, '/link-create', { pin: 'pin-777', params: { pp: '500000', inc: '11000', dbt: '2019', rt: '6.5', cn: 'Pinellas', mr: '17.43', dl, po: '0' } });
  const got = made.body.id ? await post(env, '/link-get', { id: made.body.id }) : { body: {} };
  check('paid-off debts: a link keeps the debt list and the client’s paid-off choices', got.status === 200 && got.body.params && got.body.params.dl === dl && got.body.params.po === '0' && got.body.params.dbt === '2019', JSON.stringify(got));
  const long = Array.from({ length: 20 }, (_, i) => ('Student loan account ' + i).padEnd(24, 'x') + '~1234.56~123456.78~1').join('|');   // 20 full-length names: over 800 characters
  const made2 = await post(env, '/link-create', { pin: 'pin-777', params: { pp: '500000', inc: '11000', dbt: '1', rt: '6.5', dl: long + '<script>' } });
  const got2 = await post(env, '/link-get', { id: made2.body.id });
  const dl2 = (got2.body && got2.body.params && typeof got2.body.params.dl === 'string') ? got2.body.params.dl : '';
  check('paid-off debts: a long list (20 debts with payoff amounts) is kept up to 1,100 characters, without < or >', long.length > 800 && dl2.length === Math.min(1100, long.length + 6) && !/[<>]/.test(dl2), String(dl2.length));

  const c = { nm: 'Sam', inc: 9000, debts: [919, 0, 900, 200], dn: ['Car', 'Empty one', 'Vi<sa>', 'Store~card|x'], dk: [true, true, true, false], db: [50000, 5, 'x', 3100.555] };
  const sv = await post(env, '/clients', { pin: 'pin-777', action: 'save', client: c });
  const kept = sv.body.clients && sv.body.clients[0];
  check('saved clients: each debt keeps its name, switch and payoff amount, in step (an empty debt drops with its name)',
    kept && kept.debts.join(',') === '919,900,200' && Array.isArray(kept.db) && kept.db.join(',') === '50000,0,3100.56' && Array.isArray(kept.dn) && Array.isArray(kept.dk) && kept.dn.join('|') === 'Car|Visa|Storecardx' && kept.dk.join(',') === 'true,true,false', JSON.stringify(kept));
  const sv2 = await post(env, '/clients', { pin: 'pin-777', action: 'save', client: { nm: 'Old page', inc: 5000, debts: [100, 50] } });
  const old = sv2.body.clients && sv2.body.clients.find((x) => x.nm === 'Old page');
  check('saved clients: a save from an older page (no names) still works; switches start ON', old && old.debts.join(',') === '100,50' && Array.isArray(old.db) && old.db.join(',') === '0,0' && Array.isArray(old.dn) && Array.isArray(old.dk) && old.dn.join('|') === '|' && old.dk.join(',') === 'true,true', JSON.stringify(old));
}

if (failures.length) {
  console.log(`\nWORKER TESTS FAILED — ${failures.length}:`);
  failures.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('\nWORKER TESTS PASSED — Face ID sign-in (passkeys) + site-wide backup-code limit + alert; Save Scenario: no human check needed (a bad one refused; Share still needs it), 10/hour + 15/day per recipient, 5 addresses/day per link, 30/day + 190/month site, duplicates, fail-closed; links from Chris only (Option B rule tested on and off).');
