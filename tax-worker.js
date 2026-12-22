// ChrisToClose DTI Calculator — Tax Lookup + Scenario Email Worker
// Secrets:  EMAILJS_PRIVATE_KEY (EmailJS private key — lets this Worker send "Save Scenario" emails)
//           TURNSTILE_SECRET (Cloudflare Turnstile secret key — the "I'm human" check on Save Scenario)
// Bindings: LOOKUP_LIMITER, EMAIL_LIMITER — Cloudflare rate limiters, configured in wrangler.jsonc
//           EMAIL_LIMITS_KV — KV storage for Save Scenario send counts (wrangler.jsonc)
//           LOOKUP_KV — same storage; also holds short client links (link:<id>, 90 days;
//                       a client-made link ends with the link Chris made — D3 Option B)
// Secrets:  LENDER_PIN — Chris's private PIN for making client links from the lender screen
//           SESSION_KEY — Face ID sign-ins (Dec 13, 2026): a long random value, 32+ characters, set by Chris
//           LOOKUP_KV — same KV storage: saved Realie answers + monthly Realie cap
// Secret:   REALIE_API_KEY — Realie public-record lookups for counties without a county lookup
//           GOOGLE_PLACES_KEY — Google address autocomplete in the tax lookup (Places API (New) only)
// County lookups: Hillsborough (JSON), Pinellas (county GIS JSON), Pasco (HTML), Manatee (JSON)

// ── Security settings ──────────────────────────────────────────────
// Only these websites may call this Worker. Add a preview or white-label site here when needed.
const ALLOWED_ORIGINS = ['https://christoclose.github.io', 'https://calc.christoclose.com'];

// Give up on a slow county website after this many milliseconds.
const COUNTY_TIMEOUT_MS = 8000;

// "Save Scenario" email — sent from here via the EmailJS REST API so the
// browser never talks to EmailJS directly. IDs below are not secret; the
// private key is the EMAILJS_PRIVATE_KEY Worker secret. (White-label: per-LO values.)
const EMAILJS_SETTINGS = {
  serviceId: 'service_zj9mg9w', // "ChrisToClose sold" (sold@christoclose.com). Was service_jmgkuj5 (APM Outlook) — APM's Microsoft 365 blocked EmailJS, Nov 9, 2026.
  templateId: 'template_gl2uyw4', // B6-look email (email/scenario-email-b6.html), the normal design for every Save since publish day (Dec 2026). The Nov 9 design, template_y4abscl (email/scenario-email-template.html), stays in EmailJS as the undo: put its ID back here.
  publicKey: 'NyULYxc1h8OKkvdOA',
  lenderEmail: 'cgreenidge@apmortgage.com', // always CC'd; cannot be changed by the browser
  // Dec 13, 2026: a plain EmailJS design for security alerts (To = {{to_email}}, Subject = {{subject}},
  // body = {{message}}). Empty = no alert email; the alert is only written to the Worker log.
  alertTemplateId: '',
};
// Save Scenario abuse limits (Q7, Chris decided Nov 9, 2026 — decision D3 Option A).
// D3 Option B ("only people with a link Chris made") is added below: see LINK_REQUIRED.
const EMAIL_LIMITS = {
  perRecipientPerHour: 10,  // same recipient address, rolling 60 minutes. Chris, Dec 11, 2026: raised from 5
  perRecipientPerDay: 15,   // same recipient address, rolling 24 hours
  sitePerDay: 30,           // whole site, per calendar day (Eastern time). Chris: 50 → 20 on Dec 7, → 30 on Dec 11, 2026
  // Chris, Dec 11, 2026: whole site, per calendar month (Eastern time). EmailJS's free plan allows 200 emails a
  // month; stopping at 190 means the plan never runs out by surprise (and leaves room for test sends). Each Save
  // is one EmailJS email (the copy to Chris rides on it). Raise this if the EmailJS plan is upgraded.
  sitePerMonth: 190,
  duplicateWindowSec: 60,   // the exact same email again within this window is ignored
  // Chris, Dec 6, 2026: each of his client links (with every link made from it) can email at most this
  // many DIFFERENT addresses per calendar day (Eastern time). A client can save as many scenarios as they
  // like to themselves, a spouse or an agent; someone with a copied link can't email strangers with it.
  addressesPerLinkPerDay: 5,
};
// Turnstile ("I'm human" check) for SAVE SCENARIO only. While false, a Save WITHOUT a token is
// accepted; a Save WITH a bad token is always refused. Share (link-create) always needs the check,
// whatever this says.
// History: switched on Nov 9, 2026 (v8.30.8). Switched OFF Dec 7, 2026 (Chris): on iPhones the
// automatic PDF took over the page (Safari) or interrupted the check (Chrome, code 300030) while
// Save waited for it, so the email never went out. Save is protected instead by: a link Chris made
// (LINK_REQUIRED), 5 addresses a day per link, 30 a day and 190 a month site-wide, the per-recipient and per-device
// limits, the duplicate block, and a copy of every Save to Chris. Emergency: set back to true.
const TURNSTILE_REQUIRED = false;
const TURNSTILE_HOSTNAMES = ['christoclose.github.io', 'calc.christoclose.com'];

// Only these template fields are accepted from the browser (anything else is dropped).
const SCENARIO_FIELDS = [
  'to_email', 'scenario_label', 'property_address', 'client_names', 'loan_type', 'purchase_price', 'down_payment',
  'rate', 'term', 'county', 'mill_rate', 'homestead', 'monthly_pi', 'monthly_tax', 'monthly_ins',
  'flood', 'hoa', 'cdd', 'pmi', 'rental_active', 'gross_rent', 'rental_shortfall', 'housing_payment',
  'other_debts', 'total_obligations', 'front_dti', 'back_dti', 'dti_status', 'pdf_note',
  'prepared_date', 'disclaimer',
];
// Numbers for the email's DTI bar (0–100). Anything that isn't a number in range is dropped.
const SCENARIO_NUMBER_FIELDS = ['bar_ok', 'bar_warn', 'bar_over', 'bar_pos', 'dti_warn', 'dti_max'];
// Colour of the status badge / DTI figures, chosen here from the status text (not from the browser).
const STATUS_COLORS = { 'Looks Good': '#27AE60', 'Approaching Limit': '#E8A317', 'OVER LIMIT': '#E74C3C' };

// ── The lender, for the B6-look email (Dec 6, 2026). White label: this is the email service's one lender block.
// The same values as CONFIG.lender in the page (tests/worker.test.mjs fails if they ever differ).
// Set here, never taken from the browser, so nobody can send an email that claims to be from someone else.
const LENDER = {
  name: 'Chris Greenidge', title: 'Senior Loan Officer',
  company: 'American Pacific Mortgage', nmls: '2073018',
  phone: '7276421374', phoneDisplay: '727.642.1374',
  website: 'https://christoclose.com',
  tagline: 'Proud to be Employee Owned',            // shown after "Equal Housing Opportunity" in the small print
  brand: ['Chris', 'To', "Close's"],                // the header's brand line: light blue, white, light blue
  photoUrl: 'https://calc.christoclose.com/email/headshot-b6.png',   // made by tools/make-email-photo.py
  calcUrl: 'https://calc.christoclose.com/',        // where the "Reopen your scenario" button goes
};
// The status pill in the B6-look email: words and colors, chosen here from the status the page sent.
// Same words as the PDF. {first} is the lender's first name.
const EMAIL_STATUS = {
  'Looks Good':        { words: 'Ratios look good!',                        bg: '#E8F7EE', ink: '#17803F' },
  'Approaching Limit': { words: 'DTI is approaching the limit',             bg: '#FEF6E2', ink: '#9A6200' },
  'OVER LIMIT':        { words: 'DTI is over the limit. Give {first} a call.', bg: '#FDF0F0', ink: '#C0392B' },
};
// Which calculator page a Save came from (the page says so; anything else counts as the live page).
// Only decides where the "Reopen your scenario" button goes. Every page gets the same email design (templateId).
const EMAIL_PAGES = { live: '', preview: 'preview/' };

// ── Short client links (S5, Chris Nov 10) ──
// Client numbers live here (90 days, then Cloudflare deletes them) instead of in the link.
// Links are made by Chris (lender PIN, secret LENDER_PIN) or by a client who passed the
// "I'm human" check (Share / Save Scenario). Old long links are retired on the page.
const LINK_LIMITS = {
  ttlDays: 90,
  clientPerDay: 300,        // client-made links (Share + Save), whole site, per day (Eastern)
  pinTriesPerHour: 10,      // wrong-PIN attempts per visitor per hour
};

// ── FACE ID SIGN-IN FOR THE LENDER SCREEN (passkeys) — Chris, Dec 13, 2026 ──
// Chris: "can we do faceid instead of a pin?" Plan: project doc claude/DTI-Calculator-FACE-ID-PLAN.md.
// - Secret SESSION_KEY (a long random value Chris pastes in Cloudflare, 32+ characters) signs the 2-minute
//   Face ID challenges and the 12-hour sign-ins. Without it, Face ID is off and the PIN works exactly as before.
// - Only the PUBLIC half of each passkey is kept, in LOOKUP_KV under "lo-passkeys" (up to maxPasskeys).
//   The secret half never leaves Chris's Apple devices.
// - LENDER_PIN becomes the long backup code (Chris swaps the value himself). Wrong codes: pinTriesPerHour per
//   visitor (above) and backupTriesPerDay across the whole site; then the code is locked until midnight Eastern
//   and one alert email goes to alertEmail. Face ID keeps working while the code is locked, so nobody can
//   lock Chris out by guessing.
const LENDER_AUTH = {
  rpId: 'calc.christoclose.com',              // passkeys only work on this site (white-label: each LO's own address)
  origins: ['https://calc.christoclose.com'], // pages that may use Face ID
  sessionHours: 12,                           // Chris, Dec 13, 2026: "12 hours"
  challengeSeconds: 120,
  maxPasskeys: 5,
  freshMinutes: 5,                            // adding or removing a device needs a Face ID sign-in this recent (Dec 13, 2026)
  backupTriesPerDay: 10,                      // wrong PIN / backup codes a day, whole site
  alertEmail: 'sold@christoclose.com',        // Chris, Dec 13, 2026
};
const PASSKEYS_KEY = 'lo-passkeys';
const SIGN_IN_AGAIN_MSG = 'Please sign in again.';
// Lock design rules 4 and 5 (Chris, Dec 13, 2026): once one device has Face ID, only a fresh Face ID sign-in from a
// device already set up can add or remove one. The backup code can add only the very first device.
const NEEDS_FACEID_MSG = 'For your security, adding or removing a Face ID device needs a fresh Face ID sign-in from a device you already set up. Tap "Unlock with Face ID" (on a new device, choose your iPhone), then try again within 5 minutes.';
const LINK_FIELDS = ['pp', 'dp', 'lt', 'tm', 'inc', 'dbt', 'rt', 'rr', 'cn', 'mr', 'tax', 'ins', 'hoa', 'hs',
  'fld', 'fi', 'cdd', 'ca', 'ren', 'grn', 'pit', 'pmi', 'pqp', 'pqd', 'fco', 'nm', 'nm2', 'ts',   // nm2 = co-borrower first name (Nov 16, 2026)
  'ad',    // ad = the address of the specific house, when Chris loads one (Dec 1, 2026) — never the client's own home
  'pt',    // pt = property type for the insurance estimate: CONDO, TOWN or HOUSE (HOUSE travels as nothing) (Dec 21, 2026)
  'nt',    // nt = 1 when the lender left property tax out of the link on purpose (Dec 20, 2026); then no cn, mr or tax travels
  'txe', 'ine', 'fla', 'pme',   // MARK-EST (Dec 21, 2026): tax / insurance / PMI quote marked as an estimate; flood marked as actual
  'tqp',   // tqp = the price a tax amount belongs to, on a link with no county, once the client has moved the price (Dec 20, 2026)
  'dl', 'po'];   // Paid-off debts (Chris, Dec 13, 2026): dl = each debt "name~payment~payoff~1/0" joined by "|" (1 = the
                 // client may mark it paid off; payoff = about how much it takes to pay it off, entered by the lender);
                 // po = which ones the client marked ("0,2"). dbt stays the full total.
const LINK_FIELD_MAX = { ad: 120, nm: 40, nm2: 40, dl: 1100 };
const LINK_ID_RE = /^[A-Za-z0-9]{10}$/;

// ── D3 Option B (Chris, Nov 14, 2026): Save Scenario emails and client-made links
// (Share, the PDF's QR code) only work from a link Chris made with his PIN, or from
// a link that traces back to one. The page sends the link it was opened with as "from".
// A client-made link remembers Chris's link as its "root" and ends when that link ends.
// SWITCHED ON Nov 16, 2026, after page v8.45.0 (which sends "from") went live and Chris's
// real-phone Share test passed. A request WITHOUT "from" (an old page still open, or
// someone calling this Worker directly) is now refused with "please refresh".
// Emergency off-switch: set this back to false — requests without "from" are accepted
// again, and a "from" that IS sent is still checked.
const LINK_REQUIRED = true;
const LINK_REFRESH_MSG = 'Please refresh this page and try again.';
const LINK_NOT_TRUSTED_MSG = 'Saving and sharing aren\u2019t available from this link. Please ask Chris for a fresh link.';

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const originAllowed = ALLOWED_ORIGINS.includes(origin);
    const corsHeaders = originAllowed
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Vary': 'Origin',
        }
      : { 'Vary': 'Origin' };
    const json = (obj, status) =>
      new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: originAllowed ? 204 : 403, headers: corsHeaders });
    }

    // Only answer requests coming from the calculator's own website
    if (!originAllowed) {
      return json({ error: 'Not allowed.' }, 403);
    }

    // Per-visitor rate limit (see wrangler.jsonc for the limit)
    if (env.LOOKUP_LIMITER) {
      const visitor = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.LOOKUP_LIMITER.limit({ key: visitor });
      if (!success) {
        return json({ error: 'Too many lookups in a short time. Please wait a minute and try again.' }, 429);
      }
    } else {
      console.warn('LOOKUP_LIMITER binding missing — rate limiting is OFF. Check wrangler.jsonc.');
    }

    const url = new URL(request.url);

    // ── /address-suggest + /address-details — Google address autocomplete (ADDR1) ──
    if (url.pathname === '/address-suggest' && request.method === 'POST') {
      return handleAddressSuggest(request, env, json);
    }
    if (url.pathname === '/address-details' && request.method === 'POST') {
      return handleAddressDetails(request, env, json);
    }

    // ── Short client links (S5) ──
    if (url.pathname === '/link-create' && request.method === 'POST') {
      return handleLinkCreate(request, env, json);
    }
    if (url.pathname === '/link-get' && request.method === 'POST') {
      return handleLinkGet(request, env, json);
    }
    if (url.pathname === '/pin-check' && request.method === 'POST') {
      return handlePinCheck(request, env, json);
    }
    // ── Face ID for the lender screen (Dec 13, 2026) ──
    if (url.pathname === '/passkey-setup' && request.method === 'POST') {
      return handlePasskeySetup(request, env, json);
    }
    if (url.pathname === '/passkey-signin' && request.method === 'POST') {
      return handlePasskeySignin(request, env, json);
    }
    if (url.pathname === '/passkeys' && request.method === 'POST') {
      return handlePasskeys(request, env, json);
    }
    if (url.pathname === '/session-check' && request.method === 'POST') {
      return handleSessionCheck(request, env, json);
    }

    // ── Saved clients (Chris, Nov 16, 2026): his own short list, behind his PIN ──
    if (url.pathname === '/clients' && request.method === 'POST') {
      return handleClients(request, env, json);
    }

    // ── /send-scenario route — "Save Scenario" email ───────────────
    if (url.pathname === '/send-scenario' && request.method === 'POST') {
      return handleSendScenario(request, env, json);
    }

    // ── /realie-lookup route ───────────────────────────────────────
    // Accepts JSON: { address, city, state, county }
    // Routes to direct county PA APIs based on county field
    if (url.pathname === '/realie-lookup' && request.method === 'POST') {
      try {
        const body = await request.json();
        const { address, city, state, county, unit } = body;

        if (!address || !state) {
          return new Response(JSON.stringify({ error: 'Address and state are required.' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const countyNorm = (county || '').toLowerCase().trim();

        let result = null;
        if (countyNorm.includes('hillsborough')) {
          result = await lookupHillsborough(address, city);
        } else if (countyNorm.includes('pinellas')) {
          result = await lookupPinellasTwice(address, city, unit);
        } else if (countyNorm.includes('pasco')) {
          result = await lookupPasco(address, city, unit);
        } else if (countyNorm.includes('manatee')) {
          result = await lookupManatee(address, city, unit);
        } else {
          // Every other county: Realie public-record lookup, shown to the client as GUIDANCE only
          // (the current owner's bill — the buyer's will likely differ). Chris, Nov 9, 2026.
          result = await lookupRealie({ address, unit, county, state }, env);
        }
        if (result && result.source !== 'realie') {
          // Q5: the county record must match what was typed exactly, or the client is asked to confirm
          result = checkAddressMatch(result, address, unit);
        }

        return new Response(JSON.stringify(result), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

      } catch (err) {
        console.error('County PA lookup error:', err);
        return new Response(JSON.stringify({ error: err.message || 'Something went wrong. Please try again.', ...(err && err.needsUnit ? { needs_unit: true } : {}) }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response('Not found', { status: 404, headers: corsHeaders });
  },
};

// ─────────────────────────────────────────────────────────────────
// "Save Scenario" email. The browser sends only the scenario fields;
// this Worker adds the EmailJS service/template/keys and the lender CC.
// ─────────────────────────────────────────────────────────────────
async function handleSendScenario(request, env, json) {
  // Stricter per-visitor limit for email (see EMAIL_LIMITER in wrangler.jsonc)
  if (env.EMAIL_LIMITER) {
    const visitor = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.EMAIL_LIMITER.limit({ key: 'email:' + visitor });
    if (!success) {
      return json({ error: 'Too many emails in a short time. Please wait a minute and try again.' }, 429);
    }
  } else {
    console.warn('EMAIL_LIMITER binding missing — email rate limiting is OFF. Check wrangler.jsonc.');
  }

  if (!env.EMAILJS_PRIVATE_KEY) {
    console.error('EMAILJS_PRIVATE_KEY secret is not set.');
    return json({ error: 'Email is not available right now. Please contact Chris directly.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'Invalid request.' }, 400);
  }
  const incoming = (body && typeof body.params === 'object' && body.params) || {};

  // Keep only known fields, as plain text, with a length cap
  const params = {};
  for (const key of SCENARIO_FIELDS) {
    if (incoming[key] !== undefined && incoming[key] !== null) {
      params[key] = String(incoming[key]).slice(0, key === 'disclaimer' ? 600 : 200);
    }
  }

  for (const key of SCENARIO_NUMBER_FIELDS) {
    const v = Number(incoming[key]);
    if (incoming[key] !== undefined && incoming[key] !== null && incoming[key] !== '' && isFinite(v) && v >= 0 && v <= 100) {
      params[key] = String(Math.round(v * 10) / 10);
    }
  }
  params.status_color = STATUS_COLORS[params.dti_status] || '#2B7FA4';

  params.to_email = (params.to_email || '').trim();
  if (params.to_email.length > 254 || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(params.to_email)) {
    return json({ error: 'Please enter a valid email address.' }, 400);
  }
  if (!params.scenario_label || !params.property_address) {
    return json({ error: 'Please fill in all three fields before sending.' }, 400);
  }

  // ── Q7: "I'm human" check (Cloudflare Turnstile) ──
  const token = typeof body.turnstileToken === 'string' ? body.turnstileToken.slice(0, 2048) : '';
  if (token || TURNSTILE_REQUIRED) {
    if (!env.TURNSTILE_SECRET) {
      console.error('TURNSTILE_SECRET is not set — refusing to send.');
      return json({ error: 'Email is not available right now. Please contact Chris directly.' }, 503);
    }
    if (!token) {
      return json({ error: 'We couldn\u2019t confirm you\u2019re not a robot. Please refresh the page and try again.' }, 403);
    }
    const human = await verifyTurnstile(token, env.TURNSTILE_SECRET, request.headers.get('CF-Connecting-IP'));
    if (!human) {
      return json({ error: 'We couldn\u2019t confirm you\u2019re not a robot. Please refresh the page and try again.' }, 403);
    }
  }

  // ── D3 Option B: only from a link Chris made, or one that traces back to it ──
  const linkCheck = await checkFromLink(env, body);
  if (linkCheck.refuse) return json(linkCheck.refuse, 403);

  // S5: the PDF's QR code (and the email's "Reopen your scenario" button) point at a short link the page
  // picked. Stored HERE, before the email (Dec 6, 2026; it used to be stored only after a good send): the
  // PDF is already on the client's phone, so its link should work even if the email can't go out (a send
  // limit, EmailJS down). Never stops the email; if the link can't be stored, the email has no button.
  let savedLink = null;
  if (body.linkId !== undefined || body.linkParams !== undefined) {
    try {
      const stored = await storeClientLink(env, String(body.linkId || ''), body.linkParams, 'save', linkCheck.trust);
      if (stored.ok) savedLink = stored;
      else console.warn('Save Scenario link not stored:', stored.error);
    } catch (e) { console.error('Save Scenario link error:', e && e.message); }
  }

  // ── Q7: send limits (fail closed: no storage = no sending) ──
  const kv = env.EMAIL_LIMITS_KV;
  if (!kv) {
    console.error('EMAIL_LIMITS_KV binding missing — refusing to send. Check wrangler.jsonc.');
    return json({ error: 'Email is not available right now. Please contact Chris directly.' }, 503);
  }
  const now = Date.now();
  const rcptHash = (await sha256Hex(params.to_email.toLowerCase())).slice(0, 32);
  const rcptKey = 'rcpt:' + rcptHash;
  const dayKey = 'site:' + easternDate(now);
  const monthKey = 'month:' + easternDate(now).slice(0, 7);   // e.g. month:2026-12
  const dupKey = 'dup:' + (await sha256Hex(JSON.stringify(params))).slice(0, 32);
  // Per-link address cap: counted on the lender's link the send traces back to (its "root"), so links a
  // client makes from it share the same allowance. Only scrambled addresses are kept. No root (only while
  // LINK_REQUIRED is switched off) = no per-link count; the other limits still apply.
  const linkKey = linkCheck.trust
    ? 'linkto:' + (await sha256Hex('linkto:' + linkCheck.trust.rootId)).slice(0, 32) + ':' + easternDate(now)
    : null;
  const rcptTag = rcptHash.slice(0, 16);
  let sends, siteCount, dup, linkAddrs, monthCount;
  try {
    [sends, siteCount, dup, linkAddrs, monthCount] = await Promise.all([kv.get(rcptKey, 'json'), kv.get(dayKey), kv.get(dupKey),
      linkKey ? kv.get(linkKey, 'json') : null, kv.get(monthKey)]);
  } catch (e) {
    console.error('Limit storage read failed:', e && e.message);
    return json({ error: 'Email is not available right now. Please contact Chris directly.' }, 503);
  }
  if (dup) return json({ ok: true, duplicate: true }, 200);   // same email just sent — don't send twice
  sends = (Array.isArray(sends) ? sends : []).filter((t) => typeof t === 'number' && now - t < 86400000);
  siteCount = parseInt(siteCount, 10) || 0;
  monthCount = parseInt(monthCount, 10) || 0;
  if (sends.filter((t) => now - t < 3600000).length >= EMAIL_LIMITS.perRecipientPerHour) {
    return json({ error: 'This email address has received ' + EMAIL_LIMITS.perRecipientPerHour + ' saved scenarios in the last hour. Please try again a little later, or contact Chris directly.' }, 429);
  }
  if (sends.length >= EMAIL_LIMITS.perRecipientPerDay) {
    return json({ error: 'This email address has received ' + EMAIL_LIMITS.perRecipientPerDay + ' saved scenarios today. Please try again tomorrow, or contact Chris directly.' }, 429);
  }
  linkAddrs = (Array.isArray(linkAddrs) ? linkAddrs : []).filter((x) => typeof x === 'string');
  const newLinkAddress = !!linkKey && !linkAddrs.includes(rcptTag);
  if (newLinkAddress && linkAddrs.length >= EMAIL_LIMITS.addressesPerLinkPerDay) {
    console.warn('Per-link daily address cap reached');
    return json({ error: 'Saved scenarios from this link have already gone to ' + EMAIL_LIMITS.addressesPerLinkPerDay +
      ' different email addresses today. Please try again tomorrow, or contact ' + LENDER.name.split(' ')[0] + ' directly.' }, 429);
  }
  if (siteCount >= EMAIL_LIMITS.sitePerDay) {
    console.warn('Site-wide daily email cap reached:', siteCount);
    return json({ error: 'Save Scenario has reached its daily limit. Please try again tomorrow, or contact Chris directly.' }, 429);
  }
  if (monthCount >= EMAIL_LIMITS.sitePerMonth) {
    console.warn('Site-wide monthly email cap reached:', monthCount);
    return json({ error: 'Save Scenario has reached its limit for this month. Please contact ' + LENDER.name.split(' ')[0] + ' directly.' }, 429);
  }

  // Set by the Worker only — the browser can't change who gets copied
  params.cc_email = EMAILJS_SETTINGS.lenderEmail;
  params.lender_email = EMAILJS_SETTINGS.lenderEmail;
  // Fields for the B6-look email design (the current design ignores them)
  const page = typeof body.page === 'string' && Object.prototype.hasOwnProperty.call(EMAIL_PAGES, body.page) ? body.page : 'live';
  Object.assign(params, emailDetails(params, incoming, page, savedLink));

  let resp;
  try {
    resp = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SETTINGS.serviceId,
        template_id: EMAILJS_SETTINGS.templateId,
        user_id: EMAILJS_SETTINGS.publicKey,
        accessToken: env.EMAILJS_PRIVATE_KEY,
        template_params: params,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    console.error('EmailJS request failed:', err && err.name, err && err.message);
    return json({ error: 'The email service is not responding. Please try again in a minute.' }, 504);
  }

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '');
    console.error('EmailJS refused the send:', resp.status, detail.slice(0, 300));
    return json({ error: 'Send failed. Please try again or contact Chris directly.' }, 502);
  }

  // Count the send only after EmailJS accepted it
  try {
    await Promise.all([
      kv.put(rcptKey, JSON.stringify(sends.concat(now)), { expirationTtl: 90000 }),
      kv.put(dayKey, String(siteCount + 1), { expirationTtl: 172800 }),
      kv.put(monthKey, String(monthCount + 1), { expirationTtl: 3456000 }),   // 40 days: outlives the month
      kv.put(dupKey, '1', { expirationTtl: Math.max(60, EMAIL_LIMITS.duplicateWindowSec) }),
      newLinkAddress ? kv.put(linkKey, JSON.stringify(linkAddrs.concat(rcptTag)), { expirationTtl: 172800 }) : null,
    ]);
  } catch (e) {
    console.error('Limit storage write failed (email was sent):', e && e.message);
  }
  return json({ ok: true }, 200);
}

// Extra fields for the B6-look email (email/scenario-email-b6.html, Dec 6, 2026). The current design ignores them.
// Switches are '1' for on and '' for off (EmailJS shows an "only when" part for any non-empty value).
function emailDetails(params, incoming, page, savedLink) {
  const first = LENDER.name.split(' ')[0];
  const on = (x) => (x ? '1' : '');
  const none = (v) => !v || v === 'None' || v === 'N/A';
  const pick = (v, allowed) => (allowed.indexOf(v) >= 0 ? v : '');   // the small tags: only these words
  const tax = pick(incoming.tax_tag, ['EST', 'ACTUAL']);
  const ins = pick(incoming.ins_tag, ['EST', 'ACTUAL']);
  const mi = pick(incoming.mi_tag, ['EST', 'QUOTED']);
  const status = EMAIL_STATUS[params.dti_status];
  const barParts = ['bar_ok', 'bar_warn', 'bar_over', 'bar_pos', 'dti_warn', 'dti_max'];
  return {
    lender_name: LENDER.name, lender_first: first, lender_title: LENDER.title, lender_company: LENDER.company,
    lender_nmls: LENDER.nmls, lender_phone: LENDER.phone, lender_phone_display: LENDER.phoneDisplay,
    lender_site: LENDER.website.replace(/^https?:\/\//, '').replace(/\/$/, ''), lender_site_url: LENDER.website,
    lender_tagline: LENDER.tagline, brand_start: LENDER.brand[0], brand_mid: LENDER.brand[1], brand_end: LENDER.brand[2],
    photo_url: LENDER.photoUrl,
    // No known status (the page couldn't work out the DTI): the status the page sent, in plain colors, and no bar
    status_words: status ? status.words.replace('{first}', first) : (params.dti_status || ''),
    status_bg: status ? status.bg : '#EEF3F9',
    status_ink: status ? status.ink : '#13213F',
    hide_bar: on(!status || barParts.some((k) => params[k] === undefined)),
    hide_flood: on(none(params.flood)), hide_hoa: on(none(params.hoa)), hide_cdd: on(none(params.cdd)),
    hide_pmi: on(none(params.pmi)), hide_shortfall: on(none(params.rental_shortfall)),
    hide_rate: on(!params.rate || params.rate === 'Not disclosed'),
    show_rental: on(params.rental_active === 'Yes'),
    tax_est: on(tax === 'EST'), tax_actual: on(tax === 'ACTUAL'),
    ins_est: on(ins === 'EST'), ins_actual: on(ins === 'ACTUAL'),
    mi_est: on(mi === 'EST'), mi_quoted: on(mi === 'QUOTED'),
    reopen_url: savedLink ? LENDER.calcUrl + EMAIL_PAGES[page] + '?s=' + savedLink.id : '',
    link_until: savedLink ? new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(savedLink.expires)) : '',
  };
}

// ─────────────────────────────────────────────────────────────────
// SHORT CLIENT LINKS (S5)
// ─────────────────────────────────────────────────────────────────
function cleanLinkParams(incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return null;
  const out = {};
  for (const key of LINK_FIELDS) {
    const v = incoming[key];
    if (v === undefined || v === null || v === '') continue;
    out[key] = String(v).replace(/[<>\u0000-\u001f]/g, '').slice(0, LINK_FIELD_MAX[key] || 60);   // the page checks every value again
  }
  if (!out.pp || !out.inc || !out.rt) return null;   // the page reader checks every value again
  return out;
}

function newLinkId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let id = '';
  for (const b of bytes) id += abc[b % abc.length];
  return id;
}

// trust (client-made links only) = { rootId, ends } from checkFromLink: the link Chris made
// that this one traces back to, and when that link ends.
async function storeClientLink(env, id, incoming, by, trust) {
  const kv = env.LOOKUP_KV;
  if (!kv) return { ok: false, error: 'storage missing' };
  const p = cleanLinkParams(incoming);
  if (!p) return { ok: false, error: 'bad numbers' };
  if (!LINK_ID_RE.test(id)) return { ok: false, error: 'bad id' };
  if (by !== 'lender' && LINK_REQUIRED && !trust) return { ok: false, error: 'no root' };
  if (by !== 'lender') {
    const dayKey = 'linkday:' + easternDate(Date.now());
    const used = parseInt((await kv.get(dayKey)) || '0', 10);
    if (used >= LINK_LIMITS.clientPerDay) return { ok: false, error: 'daily limit' };
    await kv.put(dayKey, String(used + 1), { expirationTtl: 2 * 86400 });
  }
  if (await kv.get('link:' + id)) return { ok: false, error: 'id taken' };
  const now = Date.now();
  const rec = { p, by, created: now };
  let ends = now + LINK_LIMITS.ttlDays * 86400000;
  if (by !== 'lender' && trust) {
    // A client-made link ends when Chris's link ends (never gets a fresh 90 days of its own)
    rec.root = trust.rootId;
    ends = Math.min(ends, trust.ends);
    if (ends - now < 60000) return { ok: false, error: 'root ended' };
  }
  await kv.put('link:' + id, JSON.stringify(rec), { expirationTtl: Math.max(60, Math.floor((ends - now) / 1000)) });
  return { ok: true, id, expires: new Date(ends).toISOString() };
}

// D3 Option B. Reads one stored link (or null).
async function readLink(kv, id) {
  if (!kv || typeof id !== 'string' || !LINK_ID_RE.test(id)) return null;
  let raw;
  try { raw = await kv.get('link:' + id); } catch (e) { return null; }
  if (!raw) return null;
  try { const rec = JSON.parse(raw); return rec && typeof rec === 'object' ? rec : null; } catch (e) { return null; }
}

// D3 Option B. Does this link come from Chris? Yes if he made it (by: 'lender'), or if it is a
// client-made link whose "root" is a link he made that still exists. Returns { rootId, ends } or null.
async function trustedLink(env, id) {
  const kv = env.LOOKUP_KV;
  const rec = await readLink(kv, id);
  if (!rec) return null;
  let rootId = id, root = rec;
  if (rec.by !== 'lender') {
    if (typeof rec.root !== 'string' || !LINK_ID_RE.test(rec.root)) return null;   // made without one of Chris's links
    rootId = rec.root;
    root = await readLink(kv, rootId);
    if (!root || root.by !== 'lender') return null;                                // Chris's link ended, or isn't his
  }
  const ends = Number(root.created) + LINK_LIMITS.ttlDays * 86400000;
  if (!isFinite(ends) || ends - Date.now() < 60000) return null;
  return { rootId, ends };
}

// D3 Option B. Checks the "from" link a Save Scenario or Share request came from.
// Returns { trust } to go ahead (trust is null only while LINK_REQUIRED is false and no "from"
// was sent), or { refuse: { error, code } } to stop.
async function checkFromLink(env, body) {
  const from = body && typeof body.from === 'string' ? body.from.slice(0, 20) : '';
  if (!from) {
    return LINK_REQUIRED ? { refuse: { error: LINK_REFRESH_MSG, code: 'refresh' } } : { trust: null };
  }
  const trust = await trustedLink(env, from);
  return trust ? { trust } : { refuse: { error: LINK_NOT_TRUSTED_MSG, code: 'link' } };
}

// true / false, or 'locked' after too many wrong tries from this visitor this hour
async function checkLenderPin(env, pin, ip) {
  if (!env.LENDER_PIN || !env.LOOKUP_KV) return false;
  const triesKey = 'pinfail:' + (await sha256Hex(ip || 'unknown')).slice(0, 16) + ':' + new Date().toISOString().slice(0, 13);
  const siteKey = 'pinfail-site:' + easternDate(Date.now());   // Face ID plan (Dec 13, 2026): whole site, per day
  const [triesRaw, siteRaw] = await Promise.all([env.LOOKUP_KV.get(triesKey), env.LOOKUP_KV.get(siteKey)]);
  const tries = parseInt(triesRaw || '0', 10), siteTries = parseInt(siteRaw || '0', 10);
  if (tries >= LINK_LIMITS.pinTriesPerHour) return 'locked';
  if (siteTries >= LENDER_AUTH.backupTriesPerDay) return 'locked-site';
  const a = await sha256Hex('pin:' + String(pin || ''));
  const b = await sha256Hex('pin:' + env.LENDER_PIN);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  if (diff === 0 && String(pin || '').length > 0) return true;
  await Promise.all([
    env.LOOKUP_KV.put(triesKey, String(tries + 1), { expirationTtl: 7200 }),
    env.LOOKUP_KV.put(siteKey, String(siteTries + 1), { expirationTtl: 172800 }),
  ]);
  if (siteTries + 1 === LENDER_AUTH.backupTriesPerDay) {
    await sendSecurityAlert(env, 'Calculator: lender code locked for today',
      'Someone entered a wrong lender PIN / backup code ' + LENDER_AUTH.backupTriesPerDay + ' times today on ' + LENDER_AUTH.rpId + '. '
      + 'The code is locked until midnight Eastern. Face ID sign-in still works. '
      + 'If this wasn\u2019t you, change LENDER_PIN in Cloudflare (christoclose-tax > Settings > Variables and Secrets).');
  }
  return false;
}
// The answer to a refused PIN / backup code, the same on every lender route.
function pinRefusal(ok, json) {
  if (ok === 'locked') return json({ error: 'Too many wrong PINs. Try again in an hour.' }, 429);
  if (ok === 'locked-site') return json({ error: 'Too many wrong PINs today. Use Face ID, or try again tomorrow.', locked: true }, 429);
  if (ok === 'expired') return json({ error: SIGN_IN_AGAIN_MSG, session: false }, 401);
  return json({ error: 'That PIN isn\u2019t right.', pin: false }, 401);
}

// Chris's lender actions accept EITHER a Face ID sign-in ("session") OR the PIN / backup code ("pin").
async function checkLender(env, body, ip) {
  if (body && body.session !== undefined) return (await readSession(env, body.session)) ? true : 'expired';
  return checkLenderPin(env, body && body.pin, ip);
}

// One plain alert email to Chris (EmailJS, alert design). Never throws; without the design it only logs.
async function sendSecurityAlert(env, subject, message) {
  console.warn('SECURITY ALERT:', subject);
  if (!EMAILJS_SETTINGS.alertTemplateId || !env.EMAILJS_PRIVATE_KEY) return false;
  try {
    const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SETTINGS.serviceId, template_id: EMAILJS_SETTINGS.alertTemplateId,
        user_id: EMAILJS_SETTINGS.publicKey, accessToken: env.EMAILJS_PRIVATE_KEY,
        template_params: { to_email: LENDER_AUTH.alertEmail, subject, message },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok && env.EMAIL_LIMITS_KV) {   // it counts toward EmailJS's monthly allowance like any email
      const monthKey = 'month:' + easternDate(Date.now()).slice(0, 7);
      const used = parseInt((await env.EMAIL_LIMITS_KV.get(monthKey)) || '0', 10);
      await env.EMAIL_LIMITS_KV.put(monthKey, String(used + 1), { expirationTtl: 3456000 });
    }
    return r.ok;
  } catch (e) { console.error('Security alert email failed:', e && e.message); return false; }
}

// ── Face ID (passkeys / WebAuthn), Dec 13, 2026 ───────────────────
const b64u = {
  enc(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(str) {
    if (typeof str !== 'string' || str.length > 4096 || !/^[A-Za-z0-9_-]*$/.test(str)) return null;
    try { return Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)), (c) => c.charCodeAt(0)); }
    catch (e) { return null; }
  },
};
const utf8 = (t) => new TextEncoder().encode(t);
const sameBytes = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
const sessionKeyOk = (env) => typeof env.SESSION_KEY === 'string' && env.SESSION_KEY.length >= 32;

async function hmacKey(env) {
  return crypto.subtle.importKey('raw', utf8(env.SESSION_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
// A small signed note: "payload.signature". Only this Worker (with SESSION_KEY) can make one.
async function signNote(env, obj) {
  const payload = b64u.enc(utf8(JSON.stringify(obj)));
  return payload + '.' + b64u.enc(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(env), utf8(payload))));
}
async function readNote(env, note, kind) {
  if (!sessionKeyOk(env) || typeof note !== 'string' || note.length > 1500) return null;
  const parts = note.split('.');
  if (parts.length !== 2) return null;
  const sig = b64u.dec(parts[1]), raw = b64u.dec(parts[0]);
  if (!sig || !raw || !(await crypto.subtle.verify('HMAC', await hmacKey(env), sig, utf8(parts[0])))) return null;
  let obj; try { obj = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { return null; }
  return obj && obj.k === kind && typeof obj.exp === 'number' && obj.exp > Date.now() / 1000 ? obj : null;
}
const pinStamp = async (env) => (await sha256Hex('stamp:' + String(env.LENDER_PIN || ''))).slice(0, 12);

// A sign-in lasts LENDER_AUTH.sessionHours. One made with Face ID ends early if that passkey is removed;
// one made with the PIN / backup code ends early if that code is changed in Cloudflare.
async function makeSession(env, via) {
  const exp = Math.floor(Date.now() / 1000) + LENDER_AUTH.sessionHours * 3600;
  const note = { k: 'session', via, exp, iat: Math.floor(Date.now() / 1000) };   // iat: when it was made
  if (via === 'code') note.h = await pinStamp(env);
  return { session: await signNote(env, note), expires: exp };
}
async function readSession(env, token) {
  const s = await readNote(env, token, 'session');
  if (!s || typeof s.via !== 'string') return null;
  if (s.via === 'code') return s.h === (await pinStamp(env)) ? s : null;
  return (await readPasskeys(env)).some((p) => p.id === s.via) ? s : null;
}

// A Face ID sign-in (not the code) from a device that's still set up, made in the last few minutes
async function freshFaceId(env, token) {
  const s = await readSession(env, token);
  return !!s && s.via !== 'code' && typeof s.iat === 'number' && Math.floor(Date.now() / 1000) - s.iat <= LENDER_AUTH.freshMinutes * 60;
}
function whenEastern(t) { return new Date(t).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' }) + ' Eastern'; }

async function readPasskeys(env) {
  if (!env.LOOKUP_KV) return [];
  try { const list = JSON.parse((await env.LOOKUP_KV.get(PASSKEYS_KEY)) || '[]'); return Array.isArray(list) ? list : []; }
  catch (e) { return []; }
}

async function newChallenge(env, use) {
  const n = b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
  const note = await signNote(env, { k: 'challenge', use, n, exp: Math.floor(Date.now() / 1000) + LENDER_AUTH.challengeSeconds });
  return b64u.enc(utf8(note));   // the bytes the browser signs, in the same text form the browser sends back
}

// Checks what every Face ID answer shares: the browser's note (clientDataJSON) and the authenticator's
// data. Returns the parsed parts, or a refusal reason. The challenge can be used once.
async function checkCeremony(env, body, type, use) {
  const cdBytes = b64u.dec(body.clientDataJSON), ad = b64u.dec(body.authenticatorData);
  if (!cdBytes || !ad || ad.length < 37) return { bad: 'parts' };
  let cd; try { cd = JSON.parse(new TextDecoder().decode(cdBytes)); } catch (e) { return { bad: 'parts' }; }
  if (!cd || cd.type !== type) return { bad: 'type' };
  if (!LENDER_AUTH.origins.includes(cd.origin)) return { bad: 'origin' };
  const chBytes = b64u.dec(cd.challenge);
  const ch = chBytes && (await readNote(env, new TextDecoder().decode(chBytes), 'challenge'));
  if (!ch || ch.use !== use) return { bad: 'challenge' };
  if (!sameBytes(ad.slice(0, 32), new Uint8Array(await crypto.subtle.digest('SHA-256', utf8(LENDER_AUTH.rpId))))) return { bad: 'site' };
  if ((ad[32] & 0x01) === 0 || (ad[32] & 0x04) === 0) return { bad: 'face' };   // user present + verified (Face ID / Touch ID)
  const usedKey = 'pkused:' + ch.n;
  if (await env.LOOKUP_KV.get(usedKey)) return { bad: 'reused' };
  await env.LOOKUP_KV.put(usedKey, '1', { expirationTtl: 300 });
  return { cdBytes, ad };
}

// The authenticator signs in DER form; Cloudflare's crypto wants the two 32-byte numbers side by side.
function derToRaw(der) {
  if (!der || der.length < 8 || der[0] !== 0x30) return null;
  let i = (der[1] & 0x80) ? 2 + (der[1] & 0x7f) : 2;
  const out = new Uint8Array(64);
  for (let k = 0; k < 2; k++) {
    if (der[i] !== 0x02) return null;
    const len = der[i + 1];
    let v = der.slice(i + 2, i + 2 + len);
    i += 2 + len;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    if (v.length > 32 || v.length === 0) return null;
    out.set(v, k * 32 + (32 - v.length));
  }
  return out;
}
const importPasskey = (spki) => crypto.subtle.importKey('spki', spki, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
const passkeyOff = (json) => json({ error: 'Face ID isn\u2019t switched on yet.', off: true }, 503);

// body: { step: 'options' | 'finish', session | pin, ...answer }. Setting up Face ID needs Chris already signed
// in (Face ID) or his PIN / backup code.
async function handlePasskeySetup(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  if (!sessionKeyOk(env) || !env.LOOKUP_KV) return passkeyOff(json);
  const ok = await checkLender(env, body, request.headers.get('CF-Connecting-IP'));
  if (ok !== true) return pinRefusal(ok, json);
  const list = await readPasskeys(env);
  if (list.length && !(await freshFaceId(env, body.session))) return json({ error: NEEDS_FACEID_MSG, needsFaceId: true }, 403);
  if (body.step === 'options') {
    if (list.length >= LENDER_AUTH.maxPasskeys) return json({ error: 'Face ID is already set up on ' + LENDER_AUTH.maxPasskeys + ' devices. Remove one first.', full: true }, 409);
    return json({
      challenge: await newChallenge(env, 'setup'),
      rp: { id: LENDER_AUTH.rpId, name: LENDER.name.split(' ')[0] + '\u2019s calculator' },
      user: { id: b64u.enc(utf8('lender:main')), name: LENDER.name, displayName: LENDER.name },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
      attestation: 'none', timeout: LENDER_AUTH.challengeSeconds * 1000,
      excludeCredentials: list.map((p) => ({ type: 'public-key', id: p.id })),
    }, 200);
  }
  if (body.step !== 'finish') return json({ error: 'Invalid request.' }, 400);
  if (list.length >= LENDER_AUTH.maxPasskeys) return json({ error: 'Face ID is already set up on ' + LENDER_AUTH.maxPasskeys + ' devices. Remove one first.', full: true }, 409);
  const credId = b64u.dec(body.credentialId), spki = b64u.dec(body.publicKey);
  if (!credId || credId.length < 16 || credId.length > 1023 || !spki || spki.length !== 91 || body.publicKeyAlgorithm !== -7) return json({ error: 'Face ID setup didn\u2019t work. Please try again.' }, 400);
  const c = await checkCeremony(env, body, 'webauthn.create', 'setup');
  if (c.bad) { console.warn('Face ID setup refused:', c.bad); return json({ error: 'Face ID setup didn\u2019t work. Please try again.', reason: c.bad }, 400); }
  // The passkey in the authenticator's data must be the one the browser handed over
  const ad = c.ad;
  if ((ad[32] & 0x40) === 0 || ad.length < 55) return json({ error: 'Face ID setup didn\u2019t work. Please try again.', reason: 'parts' }, 400);
  const idLen = (ad[53] << 8) | ad[54];
  const cose = ad.slice(55 + idLen);
  const at = (tag) => { for (let i = 0; i + 35 <= cose.length; i++) if (cose[i] === tag && cose[i + 1] === 0x58 && cose[i + 2] === 0x20) return cose.slice(i + 3, i + 35); return null; };
  const x = at(0x21), y = at(0x22);   // COSE keys -2 (x) and -3 (y), 32 bytes each
  if (!sameBytes(ad.slice(55, 55 + idLen), credId) || !x || !y || spki[26] !== 0x04 || !sameBytes(spki.slice(27, 59), x) || !sameBytes(spki.slice(59, 91), y)) {
    return json({ error: 'Face ID setup didn\u2019t work. Please try again.', reason: 'key' }, 400);
  }
  try { await importPasskey(spki); } catch (e) { return json({ error: 'Face ID setup didn\u2019t work. Please try again.', reason: 'key' }, 400); }
  const id = b64u.enc(credId);
  if (list.some((p) => p.id === id)) return json({ error: 'Face ID is already set up on this device.' }, 409);
  const name = String(body.name || 'Device').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30) || 'Device';
  list.push({ id, pk: b64u.enc(spki), name, added: Date.now() });
  await env.LOOKUP_KV.put(PASSKEYS_KEY, JSON.stringify(list));
  await sendSecurityAlert(env, 'New Face ID device added',   // rule 6: plain words, no client data; never blocks
    'A new Face ID device was added to your calculator\'s lender screen: "' + name + '", ' + whenEastern(Date.now()) + '. You now have ' + list.length + ' device' + (list.length === 1 ? '' : 's') + '.\n\nIf this wasn\'t you: sign in with Face ID, remove it under "Your devices", and change your backup code in Cloudflare.');
  return json(Object.assign({ ok: true, devices: list.length }, await makeSession(env, id)), 200);
}

// body: { step: 'options' } or { step: 'finish', credentialId, clientDataJSON, authenticatorData, signature }
async function handlePasskeySignin(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  if (!sessionKeyOk(env) || !env.LOOKUP_KV) return passkeyOff(json);
  const list = await readPasskeys(env);
  if (body.step === 'options') {
    if (!list.length) return json({ none: true }, 200);
    return json({ challenge: await newChallenge(env, 'signin'), rpId: LENDER_AUTH.rpId, userVerification: 'required',
      timeout: LENDER_AUTH.challengeSeconds * 1000, allowCredentials: list.map((p) => ({ type: 'public-key', id: p.id })) }, 200);
  }
  if (body.step !== 'finish') return json({ error: 'Invalid request.' }, 400);
  const refuse = (why) => { console.warn('Face ID sign-in refused:', why); return json({ error: 'Face ID didn\u2019t work. Try again, or use your backup code.', reason: why }, 401); };
  const key = list.find((p) => p.id === body.credentialId);
  if (!key) return refuse('unknown');
  const sig = derToRaw(b64u.dec(body.signature));
  if (!sig) return refuse('signature');
  const c = await checkCeremony(env, body, 'webauthn.get', 'signin');
  if (c.bad) return refuse(c.bad);
  const cdHash = new Uint8Array(await crypto.subtle.digest('SHA-256', c.cdBytes));
  const signed = new Uint8Array(c.ad.length + 32); signed.set(c.ad, 0); signed.set(cdHash, c.ad.length);
  let good = false;
  try { good = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await importPasskey(b64u.dec(key.pk)), sig, signed); } catch (e) { good = false; }
  if (!good) return refuse('signature');
  key.used = Date.now();   // "last used" for the device list
  await env.LOOKUP_KV.put(PASSKEYS_KEY, JSON.stringify(list));
  return json(Object.assign({ ok: true }, await makeSession(env, key.id)), 200);
}

// body: { session | pin, action: 'list' | 'remove', id? } — which devices have Face ID (names and dates only).
// Listing needs any sign-in; removing needs a fresh Face ID sign-in (rule 5).
async function handlePasskeys(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  if (!env.LOOKUP_KV) return passkeyOff(json);
  const ok = await checkLender(env, body, request.headers.get('CF-Connecting-IP'));
  if (ok !== true) return pinRefusal(ok, json);
  let list = await readPasskeys(env);
  if (body.action === 'remove') {
    if (!(await freshFaceId(env, body.session))) return json({ error: NEEDS_FACEID_MSG, needsFaceId: true }, 403);
    const gone = list.find((p) => p.id === body.id);
    if (gone) {
      list = list.filter((p) => p.id !== body.id);
      await env.LOOKUP_KV.put(PASSKEYS_KEY, JSON.stringify(list));   // its sign-ins end with it (readSession)
      await sendSecurityAlert(env, 'Face ID device removed',
        'A Face ID device was removed from your calculator\'s lender screen: "' + gone.name + '", ' + whenEastern(Date.now()) + '. You now have ' + list.length + ' device' + (list.length === 1 ? '' : 's') + '.\n\nIf this wasn\'t you: sign in with Face ID and change your backup code in Cloudflare.');
    }
  } else if (body.action !== 'list') return json({ error: 'Invalid request.' }, 400);
  const me = await readSession(env, body.session);   // marks the device this sign-in came from ("this device")
  return json({ devices: list.map((p) => ({ id: p.id, name: p.name, added: p.added, used: p.used || null, here: !!me && me.via === p.id })) }, 200);
}

async function handleSessionCheck(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  const s = await readSession(env, body.session);
  return s ? json({ ok: true, expires: s.exp }, 200) : json({ error: SIGN_IN_AGAIN_MSG, session: false }, 401);
}

async function readJson(request) {
  const text = await request.text();
  if (text.length > 8000) return null;               // links are tiny; refuse anything big
  try { return JSON.parse(text); } catch (e) { return null; }
}

// ─────────────────────────────────────────────────────────────────
// SAVED CLIENTS (Chris, Nov 16, 2026: "prepopulate up to 5 current clients ... behind PIN")
// One list in LOOKUP_KV under "lo-clients". Every call needs Chris's PIN (same lock-out as links).
// Only the client's own profile is kept: names, income, each debt, loan type, down payment, term, rate, credit
// score band, departing-home rent — never an address, email or tax bill.
// ─────────────────────────────────────────────────────────────────
const CLIENT_SLOTS = 5;
const CLIENTS_KEY = 'lo-clients';
const CLIENT_ID_RE = /^[A-Za-z0-9]{8}$/;

function cleanClient(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const text = (v) => String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const money = (v, max) => { const n = Number(v); return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : 0; };
  const out = {
    nm: text(c.nm), nm2: text(c.nm2),
    inc: money(c.inc, 10000000),
    debts: [], dn: [], dk: [], db: [],   // each debt's payment, name, "client can mark it paid off" and payoff amount (Dec 13, 2026), kept in step
    lt: ['CONV', 'FHA', 'VA', 'USDA'].includes(c.lt) ? c.lt : 'CONV',
    tm: [15, 20, 25, 30].includes(Number(c.tm)) ? Number(c.tm) : 30,
    dp: (() => { if (c.dp == null || c.dp === '') return null; const n = Number(c.dp); return isFinite(n) && n >= 0 && n <= 50 ? Math.round(n * 2) / 2 : null; })(),   // down payment % (Nov 18, 2026)
    rt: (() => { const n = Number(c.rt); return isFinite(n) && n > 0 && n < 25 ? Math.round(n * 1000) / 1000 : null; })(),
    fco: [620, 640, 660, 680, 700, 720, 740, 760].includes(Number(c.fco)) ? Number(c.fco) : 760,
    ren: c.ren === true || c.ren === '1' || c.ren === 1,
    grn: money(c.grn, 1000000), pit: money(c.pit, 1000000),
  };
  if (Array.isArray(c.debts)) {
    c.debts.slice(0, 20).forEach((d, i) => {
      const amt = money(d, 1000000);
      if (!(amt > 0)) return;
      out.debts.push(amt);
      out.dn.push(Array.isArray(c.dn) ? String(c.dn[i] == null ? '' : c.dn[i]).replace(/[<>~|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '');
      out.dk.push(Array.isArray(c.dk) ? c.dk[i] !== false && c.dk[i] !== 0 && c.dk[i] !== '0' : true);   // switch starts ON (Chris)
      out.db.push(Array.isArray(c.db) ? money(c.db[i], 100000000) : 0);
    });
  }
  if (!out.nm && !out.nm2) return null;      // a saved client needs a name to pick it by
  return out;
}

async function readClients(kv) {
  try {
    const raw = await kv.get(CLIENTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((r) => r && CLIENT_ID_RE.test(r.id)) : [];
  } catch (e) { return []; }
}

function newClientId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let id = '';
  for (const b of crypto.getRandomValues(new Uint8Array(8))) id += abc[b % abc.length];
  return id;
}

// body: { pin, action: 'list' | 'save' | 'delete', client?, id? }
async function handleClients(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  if (!env.LOOKUP_KV) return json({ error: 'Saved clients aren\u2019t available right now.' }, 503);
  const ok = await checkLender(env, body, request.headers.get('CF-Connecting-IP'));
  if (ok !== true) return pinRefusal(ok, json);
  const kv = env.LOOKUP_KV;
  let list = await readClients(kv);
  const action = body.action;
  if (action === 'list') return json({ clients: list, slots: CLIENT_SLOTS }, 200);
  if (action === 'save') {
    const c = cleanClient(body.client);
    if (!c) return json({ error: 'Add the client\u2019s first name before saving.' }, 400);
    const id = typeof body.id === 'string' && CLIENT_ID_RE.test(body.id) ? body.id : null;
    const i = id ? list.findIndex((r) => r.id === id) : -1;
    const rec = Object.assign({ id: i >= 0 ? id : newClientId(), saved: Date.now() }, c);
    if (i >= 0) list[i] = rec;
    else {
      if (list.length >= CLIENT_SLOTS) return json({ error: 'All ' + CLIENT_SLOTS + ' client spots are full. Remove one first.', full: true }, 409);
      list.push(rec);
    }
    await kv.put(CLIENTS_KEY, JSON.stringify(list));
    return json({ clients: list, slots: CLIENT_SLOTS, id: rec.id }, 200);
  }
  if (action === 'delete') {
    const id = typeof body.id === 'string' ? body.id : '';
    list = list.filter((r) => r.id !== id);
    await kv.put(CLIENTS_KEY, JSON.stringify(list));
    return json({ clients: list, slots: CLIENT_SLOTS }, 200);
  }
  return json({ error: 'Invalid request.' }, 400);
}

async function handlePinCheck(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  const ok = await checkLenderPin(env, body.pin, request.headers.get('CF-Connecting-IP'));
  if (ok !== true) return pinRefusal(ok, json);
  // Face ID plan: a right PIN / backup code also gives a 12-hour sign-in (when Face ID is switched on),
  // so the page doesn't have to keep the code
  return json(Object.assign({ ok: true }, sessionKeyOk(env) ? await makeSession(env, 'code') : {}), 200);
}

async function handleLinkCreate(request, env, json) {
  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  let by, trust = null;
  if (body.pin !== undefined || body.session !== undefined) {
    const ok = await checkLender(env, body, request.headers.get('CF-Connecting-IP'));
    if (ok !== true) return pinRefusal(ok, json);
    by = 'lender';
  } else {
    const token = typeof body.turnstileToken === 'string' ? body.turnstileToken.slice(0, 2048) : '';
    if (!token || !env.TURNSTILE_SECRET || !(await verifyTurnstile(token, env.TURNSTILE_SECRET, request.headers.get('CF-Connecting-IP')))) {
      return json({ error: 'We couldn\u2019t confirm you\u2019re not a robot. Please refresh the page and try again.' }, 403);
    }
    by = 'client';
    // D3 Option B: a client can only make a link from one Chris made (or one that traces back to it)
    const linkCheck = await checkFromLink(env, body);
    if (linkCheck.refuse) return json(linkCheck.refuse, 403);
    trust = linkCheck.trust;
  }
  let stored = { ok: false, error: 'id taken' };
  for (let i = 0; i < 3 && !stored.ok && stored.error === 'id taken'; i++) {
    stored = await storeClientLink(env, newLinkId(), body.params, by, trust);
  }
  if (!stored.ok) {
    if (stored.error === 'no root' || stored.error === 'root ended') return json({ error: LINK_NOT_TRUSTED_MSG, code: 'link' }, 403);
    if (stored.error === 'bad numbers') return json({ error: 'Those numbers don\u2019t look right.' }, 400);
    if (stored.error === 'daily limit') return json({ error: 'Too many links today. Please contact Chris directly.' }, 429);
    return json({ error: 'Couldn\u2019t make a link right now. Please try again.' }, 503);
  }
  return json({ ok: true, id: stored.id, expires: stored.expires }, 200);
}

async function handleLinkGet(request, env, json) {
  const body = await readJson(request);
  const id = body && typeof body.id === 'string' ? body.id : '';
  if (!LINK_ID_RE.test(id)) return json({ error: 'expired' }, 404);
  if (!env.LOOKUP_KV) return json({ error: 'Not available right now.' }, 503);
  const raw = await env.LOOKUP_KV.get('link:' + id);
  if (!raw) return json({ error: 'expired' }, 404);
  let rec; try { rec = JSON.parse(raw); } catch (e) { return json({ error: 'expired' }, 404); }
  return json({ ok: true, params: rec.p, created: rec.created }, 200);
}

// Asks Cloudflare whether the Turnstile token is real, unused, and from our site.
async function verifyTurnstile(token, secret, ip) {
  try {
    const form = new FormData();
    form.append('secret', secret);
    form.append('response', token);
    if (ip) form.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: form, signal: AbortSignal.timeout(8000),
    });
    const d = await r.json();
    if (!d.success) { console.warn('Turnstile refused:', JSON.stringify(d['error-codes'] || [])); return false; }
    if (d.hostname && !TURNSTILE_HOSTNAMES.includes(d.hostname)) { console.warn('Turnstile hostname mismatch:', d.hostname); return false; }
    return true;
  } catch (e) {
    console.error('Turnstile check failed:', e && e.message);
    return false;
  }
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Calendar date in Eastern time, e.g. 2026-11-09 (site-wide daily cap resets at midnight ET)
function easternDate(ms) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}

// ─────────────────────────────────────────────────────────────────
// GOOGLE ADDRESS AUTOCOMPLETE (ADDR1, Chris Nov 9, 2026)
// Key: GOOGLE_PLACES_KEY Worker secret (restricted to Places API (New)).
// At most GOOGLE_LIMITS.perMonth calls a month (Google's free allowance is 5,000);
// past that, suggestions quietly stop and the box works as plain typing.
// ─────────────────────────────────────────────────────────────────
const GOOGLE_LIMITS = { perMonth: 4000 };
// Rough box around Florida, used to favour Florida addresses (not a hard limit)
const FLORIDA_BIAS = { rectangle: { low: { latitude: 24.3, longitude: -87.7 }, high: { latitude: 31.1, longitude: -79.8 } } };

async function googleBudgetOk(env) {
  const kv = env.LOOKUP_KV;
  if (!env.GOOGLE_PLACES_KEY || !kv) return { ok: false };
  const key = 'gplaces-month:' + easternDate(Date.now()).slice(0, 7);
  const used = parseInt(await kv.get(key), 10) || 0;
  if (used >= GOOGLE_LIMITS.perMonth) return { ok: false, capped: true };
  await kv.put(key, String(used + 1), { expirationTtl: 40 * 86400 });
  return { ok: true };
}
const cleanToken = (t) => (typeof t === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(t) ? t : undefined);

async function handleAddressSuggest(request, env, json) {
  let body;
  try { body = await request.json(); } catch (e) { return json({ suggestions: [] }, 200); }
  const input = String((body && body.input) || '').trim().slice(0, 100);
  if (input.length < 4) return json({ suggestions: [] }, 200);
  const budget = await googleBudgetOk(env);
  if (!budget.ok) return json({ suggestions: [], unavailable: true }, 200);
  try {
    const r = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env.GOOGLE_PLACES_KEY },
      body: JSON.stringify({
        input,
        sessionToken: cleanToken(body.sessionToken),
        includedRegionCodes: ['us'],
        includedPrimaryTypes: ['street_address', 'premise', 'subpremise'],
        locationBias: FLORIDA_BIAS,
      }),
      signal: AbortSignal.timeout(5000),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('Google autocomplete error:', r.status, d && d.error && d.error.status); return json({ suggestions: [] }, 200); }
    const suggestions = (d.suggestions || []).map((x) => x.placePrediction).filter(Boolean).slice(0, 5).map((p) => ({
      placeId: p.placeId,
      main: (p.structuredFormat && p.structuredFormat.mainText && p.structuredFormat.mainText.text) || (p.text && p.text.text) || '',
      secondary: (p.structuredFormat && p.structuredFormat.secondaryText && p.structuredFormat.secondaryText.text) || '',
    })).filter((x) => x.placeId && x.main);
    return json({ suggestions }, 200);
  } catch (e) {
    console.error('Google autocomplete failed:', e && e.message);
    return json({ suggestions: [] }, 200);
  }
}

async function handleAddressDetails(request, env, json) {
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'Invalid request.' }, 400); }
  const placeId = String((body && body.placeId) || '');
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) return json({ error: 'Invalid request.' }, 400);
  const budget = await googleBudgetOk(env);
  if (!budget.ok) return json({ error: 'unavailable' }, 503);
  try {
    const tok = cleanToken(body.sessionToken);
    const r = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(placeId) + (tok ? '?sessionToken=' + tok : ''), {
      headers: { 'X-Goog-Api-Key': env.GOOGLE_PLACES_KEY, 'X-Goog-FieldMask': 'addressComponents,formattedAddress' },
      signal: AbortSignal.timeout(5000),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('Google details error:', r.status, d && d.error && d.error.status); return json({ error: 'unavailable' }, 502); }
    const comps = Array.isArray(d.addressComponents) ? d.addressComponents : [];
    const get = (type, short) => { const c = comps.find((x) => (x.types || []).includes(type)); return c ? (short ? c.shortText : c.longText) || '' : ''; };
    const street = [get('street_number', true), get('route', true)].filter(Boolean).join(' ');
    return json({
      street,
      unit: get('subpremise', true).replace(/^#/, ''),
      city: get('locality') || get('sublocality') || get('postal_town'),
      county: get('administrative_area_level_2').replace(/\s+County$/i, ''),
      state: get('administrative_area_level_1', true),
      zip: get('postal_code', true),
      formatted: d.formattedAddress || '',
    }, 200);
  } catch (e) {
    console.error('Google details failed:', e && e.message);
    return json({ error: 'unavailable' }, 502);
  }
}

// ─────────────────────────────────────────────────────────────────
// REALIE — public-record tax lookup for counties without a county lookup
// Only tax fields are passed on (no owner, mortgage or equity data).
// Answers are saved for 30 days; at most REALIE_LIMITS.perMonth paid lookups a month.
// Anything uncertain (several matches, other county, other unit) is refused, not guessed.
// ─────────────────────────────────────────────────────────────────
const REALIE_URL = 'https://app.realie.ai/api/public/property/address/';
const REALIE_LIMITS = { perMonth: 50, cacheDays: 30 };
const REALIE_SORRY = 'Public tax records aren\u2019t available for this property right now. If you have the tax bill, enter it with the pencil next to Property Tax.';

async function lookupRealie({ address, unit, county, state }, env) {
  const kv = env.LOOKUP_KV;
  if (!env.REALIE_API_KEY || !kv) {
    console.error('Realie lookup unavailable: ' + (!env.REALIE_API_KEY ? 'REALIE_API_KEY not set' : 'LOOKUP_KV binding missing'));
    throw new Error(REALIE_SORRY);
  }
  const st = String(state || 'FL').trim().toUpperCase().slice(0, 2);
  const addr = String(address || '').trim().replace(/\s+/g, ' ').slice(0, 120);
  const unitClean = String(unit || '').trim().replace(/^(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*/i, '').toUpperCase().slice(0, 20);
  const countyKey = (s) => String(s || '').toUpperCase().replace(/COUNTY/g, '').replace(/[^A-Z]/g, '');
  const wantCounty = countyKey(county);

  const cacheKey = 'realie:' + (await sha256Hex([st, addr.toUpperCase(), unitClean, wantCounty].join('|'))).slice(0, 40);
  const cached = await kv.get(cacheKey, 'json');
  if (cached) return { ...cached, cached: true };

  const monthKey = 'realie-month:' + easternDate(Date.now()).slice(0, 7);
  const used = parseInt(await kv.get(monthKey), 10) || 0;
  if (used >= REALIE_LIMITS.perMonth) {
    console.warn('Realie monthly cap reached:', used);
    throw new Error(REALIE_SORRY);
  }

  const q = new URLSearchParams({ state: st, address: addr });
  if (unitClean) q.set('unitNumberStripped', unitClean);
  let r, body;
  try {
    r = await fetch(REALIE_URL + '?' + q.toString(), { headers: { Authorization: env.REALIE_API_KEY }, signal: AbortSignal.timeout(COUNTY_TIMEOUT_MS) });
    body = await r.json().catch(() => ({}));
  } catch (e) {
    console.error('Realie did not respond:', e && e.message);
    throw new Error(REALIE_SORRY);
  }
  if (r.status === 404) throw new Error('We couldn\u2019t find that address in public records. Check the street address (and unit #), or enter the tax bill with the pencil next to Property Tax.');
  if (!r.ok) {
    console.error('Realie refused:', r.status, body && (body.code || body.error));
    throw new Error(REALIE_SORRY);
  }
  // A successful answer is billed — count it
  await kv.put(monthKey, String(used + 1), { expirationTtl: 40 * 86400 });

  const p = body.property || {};
  const pid = p.propertyIdentification || {};
  const loc = p.propertyLocation || {};
  const val = p.valuationInformation || {};
  const tax = p.taxInformation || {};
  if (Array.isArray(body.otherResults) && body.otherResults.length) {
    throw new Error('More than one property matches that address. Add the unit # or check the street name, or enter the tax bill with the pencil.');
  }
  const gotCounty = pid.county || loc.countyUSPS || '';
  if (wantCounty && gotCounty && countyKey(gotCounty) !== wantCounty) {
    throw new Error(`That address matched a property in ${titleCase(gotCounty)} County, not ${county}. Check the address and county.`);
  }
  if (unitClean && loc.unitNumberStripped && String(loc.unitNumberStripped).toUpperCase().replace(/^0+(?=.)/, '') !== unitClean.replace(/^0+(?=.)/, '')) {
    throw new Error(`Unit ${unitClean} wasn\u2019t found at that address. Please double-check the unit number.`);
  }
  if (!(Number(tax.taxAmount) > 0)) {
    throw new Error('Public records don\u2019t show a tax bill for this property. If you have the bill, enter it with the pencil next to Property Tax.');
  }
  const exemptions = Array.isArray(val.exemptions) ? val.exemptions : [];
  const result = {
    source: 'realie',
    guidance_only: true,
    annual_tax: Math.round(Number(tax.taxAmount) * 100) / 100,
    tax_year: tax.taxYear || null,
    assessed_value: Number(val.totalAssessedValue) || null,
    address_confirmed: loc.addressFull || addr,
    county: gotCounty ? titleCase(gotCounty) : (county || null),
    is_homesteaded: exemptions.some((e) => /homestead/i.test(String(e && e.exemptionType || ''))),
    is_new_construction: false,
    new_construction_reasons: [],
  };
  await kv.put(cacheKey, JSON.stringify(result), { expirationTtl: REALIE_LIMITS.cacheDays * 86400 });
  return result;
}

// ─────────────────────────────────────────────────────────────────
// Q5 — wrong-property guard for the 4 county lookups.
// The street the county record shows must match what was typed exactly
// (house number, street name, St/Ave/Dr type, N/S/E/W direction) and the unit
// must be confirmed. Anything less → needs_confirmation: the page asks
// "Is this the right property?" instead of filling in the tax bill.
// ─────────────────────────────────────────────────────────────────
function splitStreetAndUnit(text) {
  let street = String(text || '').split(',')[0].trim();
  let unit = '';
  const m = street.match(/\s+(?:UNIT|APT|STE|SUITE|#)\.?\s*#?\s*([A-Z0-9-]+)\s*$/i);
  if (m) { unit = m[1]; street = street.slice(0, m.index).trim(); }
  return { street: pinNormalizeTokens(street).join(' '), unit: unit.toUpperCase().replace(/^0+(?=.)/, '') };
}

function checkAddressMatch(result, typedAddress, typedUnit) {
  const typed = splitStreetAndUnit(typedAddress);
  const unitWanted = String(typedUnit || typed.unit || '').trim().toUpperCase()
    .replace(/^(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*/, '').replace(/^0+(?=.)/, '');
  const found = splitStreetAndUnit(result.address_confirmed);
  let reason = '';
  if (result.address_verified === false) {
    reason = 'The county record didn\u2019t show a street address we could check against yours.';
  } else if (!found.street || found.street !== typed.street) {
    reason = 'The street on the county record doesn\u2019t exactly match what you typed (check St/Ave/Dr and N/S/E/W).';
  } else if (unitWanted && (result.unit_verified === false || (found.unit && found.unit !== unitWanted))) {
    reason = `We couldn\u2019t confirm unit ${unitWanted} on the county record.`;
  }
  if (!reason) return { ...result, needs_confirmation: false };
  return { ...result, needs_confirmation: true, confirm_reason: reason };
}

function titleCase(s) {
  return String(s || '').toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

// ─────────────────────────────────────────────────────────────────
// fetch() for county websites, with a time limit so a slow or hung county
// site can't leave the client waiting.
// ─────────────────────────────────────────────────────────────────
async function countyFetch(url, options = {}) {
  try {
    return await fetch(url, { ...options, signal: AbortSignal.timeout(COUNTY_TIMEOUT_MS) });
  } catch (err) {
    if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new Error('The county records website is taking too long to respond. Please try again in a minute.');
    }
    throw err;
  }
}

// ─────────────────────────────────────────────────────────────────
// HILLSBOROUGH COUNTY — gis.hcpafl.org JSON REST API
// ─────────────────────────────────────────────────────────────────
async function lookupHillsborough(address, city) {
  const searchUrl = `https://gis.hcpafl.org/CommonServices/property/search/BasicSearch?address=${encodeURIComponent(address)}&pagesize=40&page=1`;
  const searchResp = await countyFetch(searchUrl, {
    headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' }
  });
  if (!searchResp.ok) throw new Error(`Hillsborough search failed: ${searchResp.status}`);
  const searchData = await searchResp.json();

  const items = searchData.items || searchData.results || (Array.isArray(searchData) ? searchData : null);
  if (!items || items.length === 0) throw new Error('Property not found in Hillsborough County.');

  const parcel = items[0];
  const pin = parcel.pin || parcel.parcelId || parcel.id;
  if (!pin) throw new Error('Could not extract parcel PIN from Hillsborough search.');

  const detailUrl = `https://gis.hcpafl.org/CommonServices/property/search/ParcelData?pin=${encodeURIComponent(pin)}`;
  const detailResp = await countyFetch(detailUrl, {
    headers: { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0' }
  });
  if (!detailResp.ok) throw new Error(`Hillsborough detail fetch failed: ${detailResp.status}`);
  const detail = await detailResp.json();

  const pc = detail.propertyCard || detail;
  const valueSummary = detail.valueSummary || pc.valueSummary || [];

  const countyVal = valueSummary.find(v => v.sequence === 1 || v.seq === 1) || valueSummary[0] || {};
  const taxableVal = countyVal.taxableVal || countyVal.taxable || 0;
  const assessedVal = countyVal.assessedVal || countyVal.assessed || 0;
  const marketVal = countyVal.marketVal || countyVal.market || pc.totalMarketValue || 0;
  const totalTaxRate = pc.totalTaxRate || 0;

  const annualTax = totalTaxRate > 0 && taxableVal > 0
    ? Math.round(totalTaxRate * taxableVal / 1000 * 100) / 100
    : null;

  const exemptions = Array.isArray(countyVal.exemptions) ? countyVal.exemptions : [];
  const homesteadEx = exemptions.find(e => (e.exemptionType || e.type || '').toLowerCase().includes('homestead'));
  const isHomesteaded = !!homesteadEx || !!(pc.homestead);
  const homesteadValue = homesteadEx ? (homesteadEx.exemptionValue || homesteadEx.value || 50000) : 0;

  const salesHistory = detail.salesHistory || pc.salesHistory || [];
  const lastSale = salesHistory[0] || null;
  const lastSalePrice = lastSale ? (lastSale.salePrice || lastSale.price || pc.topSalePrice || null) : (pc.topSalePrice || null);
  const lastSaleDate = lastSale ? (lastSale.saleDate || lastSale.date || pc.topSaleDate || null) : (pc.topSaleDate || null);

  const currentYear = new Date().getFullYear();
  const yearBuilt = detail.buildings?.[0]?.yearBuilt || pc.yearBuilt || detail.yearBuilt || null;
  const buildingValue = pc.buildingValue || countyVal.buildingVal || 0;
  let isNewConstruction = false, newConstructionReasons = [];
  if (yearBuilt && yearBuilt >= currentYear - 2) {
    isNewConstruction = true; newConstructionReasons.push(`Year built: ${yearBuilt}`);
  }
  if (lastSalePrice > 0 && buildingValue > 0 && buildingValue < lastSalePrice * 0.20) {
    isNewConstruction = true; newConstructionReasons.push(`Building assessed at only ${Math.round(buildingValue / lastSalePrice * 100)}% of sale price`);
  }
  if (lastSalePrice > 0 && (!buildingValue || buildingValue === 0)) {
    isNewConstruction = true; newConstructionReasons.push('No improvement value on record (land-only assessment)');
  }

  let year2Estimate = null, year2Basis = null, millageRate = null;
  if (totalTaxRate > 0) {
    millageRate = totalTaxRate / 1000;
    if (lastSalePrice > 0) {
      const newTaxableValue = Math.max(0, lastSalePrice - 50000);
      year2Estimate = Math.round(newTaxableValue * millageRate);
      year2Basis = `Reassessed at $${Math.round(lastSalePrice).toLocaleString()} purchase price, $50K homestead, mill rate ${totalTaxRate.toFixed(4)}`;
    }
  }

  const countySite = pc.siteAddress || parcel.siteAddress || detail.siteAddress || '';
  const siteAddress = countySite || address;
  const taxYear = pc.taxYear || detail.taxYear || currentYear - 1;

  return buildResponse({
    annualTax, taxYear, assessedVal, marketVal, taxableVal,
    addressConfirmed: siteAddress,
    addressVerified: !!countySite,
    county: 'Hillsborough',
    taxRecordLink: `https://www.hcpafl.org/property-search/parcel?pin=${pin}`,
    isNewConstruction, newConstructionReasons,
    isHomesteaded, homesteadValue, allExemptions: exemptions,
    year2Estimate, year2Basis, millageRate, millagePerThousand: totalTaxRate,
    lastSalePrice, lastSaleDate, buildingValue, yearBuilt,
    taxHistory: detail.taxHistory || [], assessmentHistory: detail.assessmentHistory || [],
  });
}

// ─────────────────────────────────────────────────────────────────
// PINELLAS COUNTY — Tax Collector site pinellas.floridatax.us (HTML scrape)
// The county's old parcel service (egis.pinellas.gov PublicWebGIS/Parcels) was retired
// (Dec 21, 2026: "Service ... not started") and no replacement answers; pcpao.gov 403s the
// Worker. The Tax Collector's public bill pages still work and carry the real bill:
//   1. GET  /AccountSearch?s=pt   → ASP.NET form fields + a session cookie
//   2. POST the same page with the address typed in the search box → result cards
//   3. GET  /PropertyDetail?p=..&y=..&b=..  (link on the card) → the bill
// The bill shows the amount AFTER the early-payment discount (Nov 4%, Dec 3% ...), so the
// real full-price annual tax is rebuilt as the sum of (taxable value x millage rate) for each
// taxing authority on the bill. Verified Dec 21, 2026 in Chrome on a house: 2025 bill's
// full-price tax matched Zillow's $7,087 and its 4%-discounted payment ($6,803.72) exactly.
// NOT available on this site (so null for Pinellas): last sale, just/market value, year built,
// new-construction flag, so no year-2 estimate.
// Condos: the county lists the unit at the end of the address ("4900 BRITTANY DR S 409") and a
// search without the unit on a big building returns nothing, so the unit # is required to find one.
// ─────────────────────────────────────────────────────────────────
const PINELLAS_TAX_SITE = 'https://pinellas.floridatax.us';
const PINELLAS_DOWN = "Pinellas County's online property records aren't answering right now, so the tax bill can't be pulled automatically. Type the monthly property tax yourself with the pencil, or try again later.";

// Which step failed, shown as a short code after the message so a screenshot tells us the cause:
// P0 no connection · P1 search page error · P2 search page changed · P3 search error ·
// P4 bill page error · P5 bill tables missing · P6 authority without a rate · P7 totals don't add up
function pinDown(code, ...detail) {
  console.error('Pinellas lookup failed', code, ...detail);
  const err = new Error(`${PINELLAS_DOWN} (Code ${code})`);
  err.countyDown = true;
  return err;
}

// An answer that means "this address needs a Unit / Apt #": the page uses the flag to highlight the Unit box.
function needsUnit(message) {
  const err = new Error(message);
  err.needsUnit = true;
  return err;
}

// A bad answer from the county is often a brief hiccup: try one more time before giving up.
// A slow site (timeout) is not retried, so nobody waits twice as long.
const PINELLAS_RETRY_MS = 800;
async function lookupPinellasTwice(address, city, unit) {
  try {
    return await lookupPinellas(address, city, unit);
  } catch (err) {
    if (err && err.name === 'TypeError' && /fetch|network|connect/i.test(err.message)) err = pinDown('P0', err.message);
    if (!err || !err.countyDown) throw err;
    await new Promise((r) => setTimeout(r, PINELLAS_RETRY_MS));
    try {
      return await lookupPinellas(address, city, unit);
    } catch (again) {
      if (again && again.name === 'TypeError' && /fetch|network|connect/i.test(again.message)) throw pinDown('P0', again.message);
      throw again;
    }
  }
}

const PIN_DIRECTIONS = { NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W', NORTHEAST: 'NE', NORTHWEST: 'NW', SOUTHEAST: 'SE', SOUTHWEST: 'SW' };
const PIN_DIR_SET = new Set(['N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW']);
const PIN_STREET_TYPES = {
  STREET: 'ST', AVENUE: 'AVE', AV: 'AVE', DRIVE: 'DR', ROAD: 'RD', BOULEVARD: 'BLVD', LANE: 'LN',
  COURT: 'CT', CIRCLE: 'CIR', PLACE: 'PL', TERRACE: 'TER', CROSSING: 'XING', PARKWAY: 'PKWY',
  HIGHWAY: 'HWY', TRAIL: 'TRL', POINT: 'PT', COVE: 'CV', SQUARE: 'SQ', LOOP: 'LOOP', WAY: 'WAY',
  ISLE: 'IS', ISLAND: 'IS', HARBOR: 'HBR', RUN: 'RUN', PASS: 'PASS', PATH: 'PATH', ALLEY: 'ALY',
};

function pinNormalizeTokens(str) {
  return String(str || '')
    .toUpperCase()
    .replace(/[.,]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(t => PIN_DIRECTIONS[t] || PIN_STREET_TYPES[t] || t);
}

function pinDecode(s) {
  return String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
}
function pinText(html) {
  return pinDecode(String(html || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}
function pinMoney(s) {
  const m = String(s || '').replace(/[$,\s]/g, '').match(/^-?\d+(?:\.\d+)?$/);
  return m ? Number(m[0]) : null;
}
// Rows of one table on the bill page (found by its id) as arrays of cell text.
function pinGridRows(html, id) {
  const start = html.indexOf(`id="${id}"`);
  if (start < 0) return null;
  const end = html.indexOf('</table>', start);
  const table = html.slice(start, end < 0 ? undefined : end);
  return (table.match(/<tr[\s\S]*?<\/tr>/gi) || [])
    .map(tr => (tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) || []).map(pinText))
    .filter(cells => cells.length > 0);
}
// The session cookie the county hands out on the first request has to come back on the next ones.
function pinCookies(resp) {
  const raw = typeof resp.headers.getSetCookie === 'function' ? resp.headers.getSetCookie() : [resp.headers.get('set-cookie')].filter(Boolean);
  return raw.map(c => String(c).split(';')[0]).filter(Boolean).join('; ');
}

async function pinSearch(keywords, headers) {
  const searchUrl = `${PINELLAS_TAX_SITE}/AccountSearch?s=pt`;
  const getResp = await countyFetch(searchUrl, { headers });
  if (!getResp.ok) throw pinDown(`P1-${getResp.status}`);
  const page = await getResp.text();
  const cookie = pinCookies(getResp);
  const form = new URLSearchParams();
  for (const tag of page.match(/<input\b[^>]*>/gi) || []) {
    if (!/type=["']hidden["']/i.test(tag)) continue;
    const name = (tag.match(/name=["']([^"']*)["']/i) || [])[1];
    const value = (tag.match(/value=["']([^"']*)["']/i) || [])[1];
    if (name) form.set(name, pinDecode(value || ''));
  }
  if (!form.has('__VIEWSTATE')) throw pinDown('P2');
  form.set('__EVENTTARGET', 'ctl00$MainContent$btnSearch');
  form.set('ctl00$MainContent$txtSearchCriteria', keywords);
  const postResp = await countyFetch(searchUrl, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded', ...(cookie ? { Cookie: cookie } : {}) },
    body: form.toString(),
  });
  if (!postResp.ok) throw pinDown(`P3-${postResp.status}`);
  const html = await postResp.text();
  const cards = [];
  for (const chunk of html.split(/class="card mb-3 result-table"/i).slice(1)) {
    const link = chunk.match(/<a[^>]*href="([^"]*PropertyDetail[^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
    const addrBlock = chunk.match(/Property Address<\/b><\/i>([\s\S]*?)<\/div>/i);
    if (!link || !addrBlock) continue;
    // the county writes a stray </br> between the street and the city, so split on <br>, <br /> and </br>
    const lines = addrBlock[1].split(/<\/?br\s*\/?>/i).map(pinText).filter(Boolean);
    cards.push({
      account: (pinText(link[2]).match(/^R\d+/) || [''])[0],
      href: new URL(pinDecode(link[1]), searchUrl).href,
      street: lines[0] || '',
      city: lines[1] || '',
    });
  }
  const total = (html.match(/of\s+([\d,]+)\s+records found/i) || [])[1];
  // The county answers a search it can't narrow down (a big building, a very common street) with a BLANK page:
  // no cards, no "No Records Found", no "Showing records". That is different from an address that truly isn't there.
  const blank = cards.length === 0 && !/No Records Found/i.test(html) && !/Showing records/i.test(html);
  return { cards, total: total ? Number(total.replace(/,/g, '')) : cards.length, cookie, blank };
}

async function lookupPinellas(address, city, unit) {
  // ── Parse the street address, pulling out any unit typed into it ──
  let rawAddr = String(address || '').trim();
  let unitNum = String(unit || '').trim();
  const inlineUnit = rawAddr.match(/\s+(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*([A-Z0-9-]+)\s*$/i);
  if (inlineUnit) {
    if (!unitNum) unitNum = inlineUnit[1];
    rawAddr = rawAddr.slice(0, inlineUnit.index).trim();
  }
  unitNum = unitNum.replace(/^(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*/i, '').trim().toUpperCase();

  const tokens = pinNormalizeTokens(rawAddr);
  if (tokens.length < 2 || !/^\d+[A-Z]?$/.test(tokens[0])) {
    throw new Error('Could not read that Pinellas address — please enter it like "123 Main St".');
  }
  const streetNum = tokens[0];
  const streetTokens = tokens.slice(1);
  const coreWord = streetTokens.find(t => !PIN_DIR_SET.has(t)) || streetTokens[0];
  const targetAddr = [streetNum, ...streetTokens].join(' ');
  const unitKey = unitNum.replace(/^0+(?=.)/, '');
  const wantedLine = unitKey ? `${targetAddr} ${unitKey}` : targetAddr;
  const lineKey = c => pinNormalizeTokens(c.street).map(t => (/^\d+$/.test(t) ? t.replace(/^0+(?=.)/, '') : t)).join(' ');

  const headers = { 'Accept': 'text/html', 'User-Agent': 'Mozilla/5.0 (ChrisToClose tax lookup)' };

  // ── Search the county site: the full street first, then number + street name only ──
  const attempts = [unitKey ? `${targetAddr} ${unitNum}` : targetAddr];
  if (!unitKey && coreWord && `${streetNum} ${coreWord}` !== attempts[0]) attempts.push(`${streetNum} ${coreWord}`);
  let found = null, sawBlank = false;
  for (const keywords of attempts) {
    const res = await pinSearch(keywords, headers);
    if (res.cards.length > 0) { found = res; break; }
    if (res.blank) sawBlank = true;
  }
  if (!found) {
    if (!unitKey && sawBlank) {
      // The county couldn't pick one property for this address: almost always a building with many units.
      throw needsUnit('This address matches several properties at the county. If it is a condo or apartment, enter the Unit / Apt # so we pull the right tax bill. Otherwise add the full street name with direction and type, like 4900 Brittany Dr S.');
    }
    throw new Error(unitKey
      ? `Property not found in Pinellas County records. Check the street number, street name and unit ${unitNum}.`
      : 'Property not found in Pinellas County records. Check the street number and street name.');
  }

  // ── Narrow to the right property (handles N/S/E/W and St vs Street) ──
  let candidates = found.cards;
  const exact = candidates.filter(c => lineKey(c) === wantedLine);
  if (exact.length > 0) {
    candidates = exact;
  } else {
    const startsWith = candidates.filter(c => (lineKey(c) + ' ').startsWith(wantedLine + ' ') || lineKey(c).startsWith(wantedLine + ' '));
    if (startsWith.length > 0) candidates = startsWith;
  }
  const distinctLines = [...new Set(candidates.map(c => c.street))];
  if (distinctLines.length > 1 && city) {
    const cityNorm = pinNormalizeTokens(city).join(' ').replace(/^SAINT /, 'ST ');
    const byCity = candidates.filter(c => pinNormalizeTokens(c.city).join(' ').replace(/^SAINT /, 'ST ') === cityNorm);
    if (byCity.length > 0) candidates = byCity;
  }
  const remainingLines = [...new Set(candidates.map(c => c.street))];
  if (remainingLines.length > 1) {
    // Same building, different last word (the unit) → ask for the unit rather than blaming the street.
    const stripLast = l => pinNormalizeTokens(l).slice(0, -1).join(' ');
    if (remainingLines.every(l => stripLast(l) === wantedLine)) {
      throw needsUnit(`${stripLast(remainingLines[0])} has ${remainingLines.length} units on record. Please enter the Unit / Apt # to get the right tax bill.`);
    }
    throw new Error(`More than one Pinellas street matches: ${remainingLines.slice(0, 4).join('; ')}. Please enter the full street name including direction (N/S/E/W).`);
  }
  if (candidates.length > 1) {
    throw needsUnit(`${remainingLines[0]} has ${candidates.length} accounts on record. Please enter the Unit / Apt # to get the right tax bill.`);
  }
  if (found.total > found.cards.length && exact.length === 0) {
    // A common street name filled the first page and our property wasn't on it.
    throw new Error('Pinellas County returned too many matches for that street. Please enter the full street name including direction (N/S/E/W) and type (St, Ave, Dr).');
  }
  const card = candidates[0];

  // ── Open the bill ──
  const detailResp = await countyFetch(card.href, { headers: { ...headers, ...(found.cookie ? { Cookie: found.cookie } : {}) } });
  if (!detailResp.ok) throw pinDown(`P4-${detailResp.status}`);
  const html = await detailResp.text();

  const taxRows = pinGridRows(html, 'MainContent_PropertyContainer_tpTaxes_TaxesGrid');
  const valueRows = pinGridRows(html, 'MainContent_PropertyContainer_tpAssessments_TaxableValuesGrid');
  const exemptRows = pinGridRows(html, 'MainContent_PropertyContainer_tpAssessments_ExemptionsGrid');
  if (!taxRows || !valueRows) throw pinDown('P5');

  const rateByAuthority = new Map();
  let chargedTotal = null;
  for (const [name, rate, charged] of taxRows.slice(1)) {
    if (/^TOTAL$/i.test(name)) { chargedTotal = pinMoney(charged); continue; }
    if (name && pinMoney(rate) !== null) rateByAuthority.set(name.toUpperCase(), pinMoney(rate));
  }
  let fullPriceTax = 0, totalMillage = 0, assessedVal = null, countyTaxable = null;
  let authorities = 0;
  for (const [name, assessed, , taxable] of valueRows.slice(1)) {
    const rate = rateByAuthority.get(String(name).toUpperCase());
    const taxableNum = pinMoney(taxable);
    if (rate === undefined || taxableNum === null) throw pinDown('P6', name);
    fullPriceTax += Math.round(taxableNum * rate) / 1000;   // county rounds each authority to the cent
    totalMillage += rate;
    authorities++;
    if (assessedVal === null) assessedVal = pinMoney(assessed);
    if (/^GENERAL FUND/i.test(name) || countyTaxable === null) countyTaxable = taxableNum;
  }
  fullPriceTax = Math.round(fullPriceTax * 100) / 100;
  totalMillage = Math.round(totalMillage * 10000) / 10000;
  // The bill's own charged total is the full price minus the early-payment discount (0-4%) or plus
  // interest if late. Far below the rebuilt number means we misread the page — don't guess.
  if (authorities === 0 || !(fullPriceTax > 0) || (chargedTotal !== null && chargedTotal < fullPriceTax * 0.94)) {
    throw pinDown('P7', fullPriceTax, chargedTotal);
  }

  const allExemptions = [];
  for (const [name, amount] of (exemptRows || []).slice(1)) {
    const amt = pinMoney(amount);
    if (name && amt > 0) allExemptions.push({ exemptionType: titleCase(name), exemptionValue: amt });
  }
  const homesteadValue = allExemptions.filter(e => /homestead/i.test(e.exemptionType)).reduce((s, e) => s + e.exemptionValue, 0);
  const isHomesteaded = homesteadValue > 0;

  const billYear = Number((html.match(/Year:\s*<\/b>\s*(\d{4})/i) || [])[1]) || Number((card.href.match(/[?&]y=(\d{4})/i) || [])[1]) || new Date().getFullYear();
  const millageRate = totalMillage / 1000;

  // Address shown back: the county's street line, with the unit written the way the Q5 guard reads it.
  let street = card.street;
  let unitVerified = !unitKey;
  if (unitKey) {
    const parts = pinNormalizeTokens(street);
    if (parts[parts.length - 1] && parts[parts.length - 1].replace(/^0+(?=.)/, '') === unitKey) {
      street = `${street.replace(/\s+\S+\s*$/, '')} UNIT ${unitKey}`;
      unitVerified = true;
    }
  }
  const addressConfirmed = `${street}, ${card.city}, FL`.replace(/\s+,/g, ',').trim();

  return buildResponse({
    annualTax: fullPriceTax,
    taxYear: billYear,
    assessedVal,
    marketVal: null,
    taxableVal: countyTaxable,
    addressConfirmed,
    unitVerified,
    county: 'Pinellas',
    taxRecordLink: card.href,
    isNewConstruction: false,
    newConstructionReasons: [],
    isHomesteaded,
    homesteadValue,
    allExemptions,
    year2Estimate: null,
    year2Basis: null,
    millageRate,
    millagePerThousand: totalMillage,
    lastSalePrice: null,
    lastSaleDate: null,
    buildingValue: null,
    yearBuilt: null,
    taxHistory: [],
    assessmentHistory: [],
  });
}

// ─────────────────────────────────────────────────────────────────
// PASCO COUNTY — search.pascopa.com (GET search → HTML scrape)
// ─────────────────────────────────────────────────────────────────
async function lookupPasco(address, city, unit) {
  // Pasco's own bill lives on a JavaScript site a Worker cannot read, so the tax comes from the Property
  // Appraiser's "Estimate Taxes" page (ad valorem + the non-ad valorem items such as CDD, when it lists them).
  // Checked Dec 21, 2026 against 3 real paid bills: -10%, +0.5% and +4.3% (the bill is the county's estimate before
  // the 4% pay-early discount), so the answer is labeled an ESTIMATE. The search form's hidden "key" changes
  // (it was K\I, now MWI), so it is read from the page every time instead of being hardcoded.
  const PA = 'https://search.pascopa.com';
  const hdrs = { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html' };
  let rawAddr = String(address || '').trim();
  let unitNum = String(unit || '').trim();
  const inlineUnit = rawAddr.match(/\s+(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*([A-Z0-9-]+)\s*$/i);
  if (inlineUnit) { if (!unitNum) unitNum = inlineUnit[1]; rawAddr = rawAddr.slice(0, inlineUnit.index).trim(); }
  unitNum = unitNum.replace(/^(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*/i, '').replace(/^0+(?=.)/, '').trim().toUpperCase();
  const addressParts = rawAddr.match(/^(\d+)\s+(.+)$/);
  if (!addressParts) throw new Error('Could not read that Pasco address — please enter it like "123 Main St".');
  const wanted = pinNormalizeTokens(rawAddr).join(' ');

  let key = 'MWI';
  try {
    const home = await countyFetch(`${PA}/`, { headers: hdrs });
    if (home.ok) {
      const km = (await home.text()).match(/<input\b[^>]*name="key"[^>]*value="([^"]*)"/i) || [];
      if (km[1]) key = km[1];
    }
  } catch (e) { if (/taking too long/.test(String(e && e.message))) throw e; }

  // The county matches the street NAME only ("Main" finds MAIN STREET, "Main St" finds nothing), so search the name
  // without its trailing type/direction first (Dr, Blvd, N...), then the full text; the exact match is picked below.
  const nameTokens = addressParts[2].trim().split(/\s+/);
  const suffixWords = new Set([...Object.keys(PIN_STREET_TYPES), ...Object.values(PIN_STREET_TYPES), ...Object.keys(PIN_DIRECTIONS), ...Object.values(PIN_DIRECTIONS)]);
  while (nameTokens.length > 1 && suffixWords.has(nameTokens[nameTokens.length - 1].toUpperCase().replace(/\./g, ''))) nameTokens.pop();
  const searchTerms = [...new Set([nameTokens.join(' '), addressParts[2].trim()])];
  let searchHtml = '';
  for (const term of searchTerms) {
    const searchResp = await countyFetch(`${PA}/default.aspx?pid=add&key=${encodeURIComponent(key)}&add1=${encodeURIComponent(addressParts[1])}&add2=${encodeURIComponent(term)}`, { headers: hdrs });
    if (!searchResp.ok) throw new Error(`Pasco search failed: ${searchResp.status}`);
    searchHtml = await searchResp.text();
    if (/View Parcel Card For/i.test(pinText(searchHtml))) break;
  }

  // Each result row: map link | "View Parcel Card For <parcel>" | owner | situs address (last cell). Owners are never read.
  const hits = [];
  // The real page nests tables and hides "View Parcel Card For" in a visually-hidden span, so split on each <tr and read its text.
  for (const part of searchHtml.split(/<tr\b/i).slice(1)) {
    const tr = part.split(/<\/tr>/i)[0];
    const pm = pinText(tr).match(/View Parcel Card For\s*([0-9]{2}-[0-9]{2}-[0-9]{2}-[0-9]{4}-[0-9]{5}-[0-9]{4})/i);
    if (!pm) continue;
    const cells = (tr.match(/<td[^>]*>[\s\S]*?<\/td>/gi) || []).map(pinText);
    // A parcel can match on a second address: "5304 MAIN STREET Matched Alternate: 5310 MAIN (STREET)"
    const cell = cells[cells.length - 1] || '';
    const parts = cell.split(/Matched Alternate:/i).map(x => x.replace(/[()]/g, ' ').trim());
    hits.push({ parcel: pm[1], situs: parts[0], alts: parts.slice(1) });
  }
  if (hits.length === 0) throw new Error('Property not found in Pasco County records. Check the street number and street name.');
  const norm = (x) => pinNormalizeTokens(x).join(' ');
  const lines = (h) => [h.situs, ...(h.alts || [])];
  let pool = hits.filter(h => lines(h).some(x => norm(x) === wanted));
  if (pool.length === 0) pool = hits.filter(h => lines(h).some(x => (norm(x) + ' ').startsWith(wanted + ' ')));
  if (pool.length > 1 && unitNum) {
    const withUnit = pool.filter(h => lines(h).some(x => pinNormalizeTokens(x).map(w => w.replace(/^0+(?=.)/, '')).includes(unitNum)));
    if (withUnit.length > 0) pool = withUnit;
  }
  if (pool.length === 0) throw new Error('Property not found in Pasco County records. Check the street number and street name.');
  if (pool.length > 1) throw needsUnit(`${pool.length} properties at that address are on record. Please enter the Unit / Apt # to get the right tax bill.`);
  const { parcel } = pool[0];
  const situs = lines(pool[0]).find(x => norm(x) === wanted || (norm(x) + ' ').startsWith(wanted + ' ')) || pool[0].situs;
  const rawParcel = parcel.replace(/-/g, '');
  const reordered = rawParcel.slice(4, 6) + rawParcel.slice(2, 4) + rawParcel.slice(0, 2) + rawParcel.slice(6);

  const detailUrl = `${PA}/parcel.aspx?parcel=${encodeURIComponent(reordered)}`;
  const estResp = await countyFetch(`${PA}/estimate-taxes.aspx?parcel=${encodeURIComponent(parcel)}`, { headers: hdrs });
  if (!estResp.ok) throw new Error(`Pasco estimate fetch failed: ${estResp.status}`);
  const estHtml = await estResp.text();
  const millRows = pinGridRows(estHtml, 'tblMillage') || [];
  const adv = millRows.find(r => /^Total Ad Valorem/i.test(r[0] || ''));
  const advTotal = adv ? pinMoney(adv[adv.length - 1]) : null;
  const estText = pinText(estHtml);
  const tm = estText.match(/Total Taxes and Assessments\s*\$?\s*([0-9,]+(?:\.[0-9]{2})?)/i);
  const totalAll = tm ? pinMoney(tm[1]) : null;
  const annualTax = totalAll || advTotal;
  if (!annualTax) throw new Error('Pasco County changed its estimate page, so the tax bill cannot be read right now. Type the monthly property tax yourself with the pencil.');
  const firstMill = millRows.find(r => /^\$[0-9]/.test(r[2] || ''));
  const taxableValue = firstMill ? pinMoney(firstMill[2]) : null;
  const taxYear = (estText.match(/\b(20[0-9]{2})\b[^.]{0,40}(?:tax|estimate)/i) || [])[1];

  // Value details from the parcel card (optional: the tax number above does not depend on them)
  let justValue = null, assessedValue = null, homesteadAmt = 0, buildingValue = null, yearBuilt = null, lastSalePrice = null, lastSaleDate = null;
  try {
    const dResp = await countyFetch(detailUrl, { headers: hdrs });
    if (dResp.ok) {
      const html = await dResp.text();
      const vb = pinGridRows(html, 'tblValueBreakdown') || [];
      const vrow = (re) => { const r = vb.find(x => re.test(x[0] || '')); return r ? pinMoney(r[1]) : null; };
      justValue = vrow(/^Just Value/i); buildingValue = vrow(/^Building/i);
      const tv = pinGridRows(html, 'tblTaxableValues') || [];
      const trow = (re) => { const r = tv.find(x => re.test(x[0] || '')); return r ? pinMoney(r[1]) : null; };
      assessedValue = trow(/^Assessed/i);
      homesteadAmt = Math.abs(trow(/^Homestead/i) || 0);
      const ym = pinText(html).match(/Year Built\s*:?\s*((?:19|20)[0-9]{2})/i);
      if (ym) yearBuilt = parseInt(ym[1], 10);
      const sl = pinGridRows(html, 'tblSaleLines') || [];
      const real = sl.slice(1).find(r => (pinMoney(r[r.length - 1]) || 0) >= 1000);
      if (real) { lastSalePrice = pinMoney(real[real.length - 1]); lastSaleDate = real[0]; }
    }
  } catch (e) { if (/taking too long/.test(String(e && e.message))) throw e; }

  const isHomesteaded = homesteadAmt > 0;
  const homesteadValue = homesteadAmt;
  const currentYear = new Date().getFullYear();
  let isNewConstruction = false; const newConstructionReasons = [];
  if (yearBuilt && yearBuilt >= currentYear - 2) { isNewConstruction = true; newConstructionReasons.push(`Year built: ${yearBuilt}`); }

  let millageRate = null, millagePerThousand = null;
  if (advTotal && taxableValue > 0) { millageRate = advTotal / taxableValue; millagePerThousand = parseFloat((millageRate * 1000).toFixed(4)); }
  let year2Estimate = null, year2Basis = null;
  if (millageRate && lastSalePrice > 0) {
    year2Estimate = Math.round(Math.max(0, lastSalePrice - 50000) * millageRate);
    year2Basis = `Reassessed at $${Math.round(lastSalePrice).toLocaleString()} purchase price, $50K homestead, mill rate ${millagePerThousand.toFixed(4)}`;
  }

  const result = buildResponse({
    annualTax, taxYear: taxYear ? parseInt(taxYear, 10) : currentYear, assessedVal: assessedValue, marketVal: justValue, taxableVal: taxableValue,
    addressConfirmed: [situs, city].filter(Boolean).join(', '),
    addressVerified: !!situs,
    county: 'Pasco',
    taxRecordLink: detailUrl,
    isNewConstruction, newConstructionReasons,
    isHomesteaded, homesteadValue,
    allExemptions: isHomesteaded ? [{ exemptionType: 'Homestead', exemptionValue: homesteadValue }] : [],
    year2Estimate, year2Basis, millageRate, millagePerThousand,
    lastSalePrice, lastSaleDate, buildingValue, yearBuilt,
    taxHistory: [], assessmentHistory: [],
  });
  result.is_estimate = true;
  result._note = 'county estimate; the real bill can differ a few percent (before the 4% pay-early discount)';
  return result;
}

// ─────────────────────────────────────────────────────────────────
// MANATEE COUNTY — manateepao.gov JSON PHP endpoints
// ─────────────────────────────────────────────────────────────────
async function lookupManatee(address, city, unit) {
  // The county answers every search with {cols, rows}: each row is [parcel id, type, owners, situs addresses
  // (";addr;addr;"), postal city]. It ignores the page size and sends up to 1,000 rows, so the RIGHT row is picked
  // here by street address, never "the first one". (Found broken Dec 21, 2026: the Worker still read `data`.)
  const MAN_BASE = 'https://www.manateepao.gov/wp-content/themes/frontier-child/models';
  let rawAddr = String(address || '').trim();
  let unitNum = String(unit || '').trim();
  const inlineUnit = rawAddr.match(/\s+(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*([A-Z0-9-]+)\s*$/i);
  if (inlineUnit) { if (!unitNum) unitNum = inlineUnit[1]; rawAddr = rawAddr.slice(0, inlineUnit.index).trim(); }
  unitNum = unitNum.replace(/^(?:APT|UNIT|STE|SUITE|#)\.?\s*#?\s*/i, '').replace(/^0+(?=.)/, '').trim().toUpperCase();
  const tokens = pinNormalizeTokens(rawAddr);
  if (tokens.length < 2 || !/^\d+[A-Z]?$/.test(tokens[0])) {
    throw new Error('Could not read that Manatee address — please enter it like "123 Main St".');
  }
  const wanted = tokens.join(' ');

  const searchBody = new URLSearchParams();
  searchBody.set('Address_include_field', 'on');
  searchBody.set('Address', rawAddr);
  if (city) {
    searchBody.set('City_include_field', 'on');
    searchBody.set('City', city);
  }
  searchBody.set('draw', '1');
  searchBody.set('start', '0');
  searchBody.set('length', '10');
  const searchResp = await countyFetch(`${MAN_BASE}/pao-model-parcel-search-results.php`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
      'User-Agent': 'Mozilla/5.0',
      'Referer': 'https://www.manateepao.gov/search/',
    },
    body: searchBody.toString(),
  });
  if (!searchResp.ok) throw new Error(`Manatee search failed: ${searchResp.status}`);
  const searchData = await searchResp.json();
  const rows = (searchData && (searchData.rows || searchData.data)) || (Array.isArray(searchData) ? searchData : null);
  if (!rows || rows.length === 0) throw new Error('Property not found in Manatee County records. Check the street number and street name.');

  // Each parcel can list several situs addresses; compare each one, with the unit (if the county shows one) at the end.
  const situsOf = (row) => String(row[3] || '').split(';').map(x => x.trim()).filter(Boolean);
  const norm = (x) => pinNormalizeTokens(x).join(' ');
  const exactRows = rows.filter(r => situsOf(r).some(x => norm(x) === wanted));
  let pool = exactRows;
  if (pool.length === 0) pool = rows.filter(r => situsOf(r).some(x => (norm(x) + ' ').startsWith(wanted + ' ')));
  if (pool.length > 1 && unitNum) {
    const withUnit = pool.filter(r => situsOf(r).some(x => {
      const t = pinNormalizeTokens(x).map(w => w.replace(/^0+(?=.)/, ''));
      return t.includes(unitNum);
    }));
    if (withUnit.length > 0) pool = withUnit;
  }
  if (pool.length === 0) {
    // Nothing on that exact street line: do not guess. Offer the closest record for the client to confirm only when there is exactly one.
    const sameNumber = rows.filter(r => situsOf(r).some(x => pinNormalizeTokens(x)[0] === tokens[0]));
    if (sameNumber.length === 1) pool = sameNumber;
    else throw new Error('Property not found in Manatee County records. Check the street number and street name.');
  }
  if (pool.length > 1) {
    throw needsUnit(`${pool.length} properties at that address are on record. Please enter the Unit / Apt # to get the right tax bill.`);
  }
  const row = pool[0];
  const parid = String(row[0] || '').trim();
  if (!/^[0-9]{6,14}$/.test(parid)) throw new Error('Could not read the Manatee parcel ID from the search results.');
  const matchedLine = situsOf(row).find(x => norm(x) === wanted || (norm(x) + ' ').startsWith(wanted + ' ')) || situsOf(row)[0] || '';

  const headers = { 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0', 'Referer': `https://www.manateepao.gov/parcel/?parid=${parid}` };
  const valueResp = await countyFetch(`${MAN_BASE}/pao-model-value-history.php?parid=${parid}`, { headers });
  if (!valueResp.ok) throw new Error(`Manatee value history fetch failed: ${valueResp.status}`);
  const valueData = await valueResp.json();
  const salesResp = await countyFetch(`${MAN_BASE}/pao-model-sales.php?parid=${parid}`, { headers });
  let salesData = { cols: [], rows: [] };
  if (salesResp.ok) { try { salesData = await salesResp.json(); } catch (e) { /* a missing sales list is fine */ } }

  // Read every table by its column TITLES, not by position.
  const colIndex = (data) => {
    const titles = ((data && data.cols) || []).map(c => String((c && c.title) || '').replace(/&nbsp;/g, ' ').toLowerCase());
    return (re) => titles.findIndex(t => re.test(t));
  };
  const num = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return Number.isFinite(n) ? n : null; };
  const vRows = (valueData && (valueData.rows || valueData.data)) || [];
  const vi = colIndex(valueData);
  const iYear = vi(/tax year/), iHome = vi(/homestead/), iJust = vi(/just|market/), iNonSchool = vi(/non-school assessed/), iAdv = vi(/^ad valorem/), iNonAdv = vi(/non-ad valorem/), iCounty = vi(/county taxable/);
  if (iYear < 0 || iAdv < 0 || iNonAdv < 0) throw new Error('Manatee County changed its records page, so the tax bill cannot be read right now. Type the monthly property tax yourself with the pencil.');
  // Newest year that already has a bill (the newest row can be $0 before bills are mailed)
  const billed = vRows.find(r => (num(r[iAdv]) || 0) > 0);
  if (!billed) throw new Error('Manatee County has no tax bill on record for that property yet (new construction or a tax-exempt owner). Type the monthly property tax yourself with the pencil.');
  const taxYear = parseInt(billed[iYear], 10) || null;
  const annualTax = Math.round(((num(billed[iAdv]) || 0) + (num(billed[iNonAdv]) || 0)) * 100) / 100;
  const justValue = iJust >= 0 ? num(billed[iJust]) : null;
  const assessedValue = iNonSchool >= 0 ? num(billed[iNonSchool]) : null;
  const taxableValue = iCounty >= 0 ? num(billed[iCounty]) : null;
  const isHomesteaded = iHome >= 0 && /^yes/i.test(String(billed[iHome] || ''));
  const homesteadValue = isHomesteaded ? (assessedValue && taxableValue && assessedValue > taxableValue ? assessedValue - taxableValue : 50000) : 0;
  const taxHistory = vRows.slice(0, 5).map(r => r.map(c => String(c == null ? '' : c).replace(/<[^>]+>/g, '')).join(' | '));

  let lastSalePrice = null, lastSaleDate = null;
  const sRows = (salesData && (salesData.rows || salesData.data)) || [];
  const si = colIndex(salesData);
  const iPrice = si(/sale price/), iDate = si(/sale date/);
  if (iPrice >= 0) {
    const real = sRows.find(r => (num(r[iPrice]) || 0) >= 1000);   // "$1" rows are transfers, not sales
    if (real) {
      lastSalePrice = num(real[iPrice]);
      lastSaleDate = iDate >= 0 ? String(real[iDate] || '').slice(0, 10) : null;
    }
  }

  let millagePerThousand = null, millageRate = null;
  if (annualTax && taxableValue && taxableValue > 0) {
    millageRate = annualTax / taxableValue;
    millagePerThousand = parseFloat((millageRate * 1000).toFixed(4));
  }
  let year2Estimate = null, year2Basis = null;
  if (millageRate && lastSalePrice > 0) {
    year2Estimate = Math.round(Math.max(0, lastSalePrice - 50000) * millageRate);
    year2Basis = `Reassessed at $${Math.round(lastSalePrice).toLocaleString()} purchase price, $50K homestead, mill rate ${(millageRate * 1000).toFixed(4)}`;
  }

  const cityLine = String(row[4] || '').trim();
  const addressConfirmed = [matchedLine, cityLine].filter(Boolean).join(', ') || address;

  return buildResponse({
    annualTax, taxYear, assessedVal: assessedValue, marketVal: justValue, taxableVal: taxableValue,
    addressConfirmed,
    addressVerified: !!matchedLine,
    county: 'Manatee',
    taxRecordLink: `https://www.manateepao.gov/parcel/?parid=${parid}`,
    isNewConstruction: false, newConstructionReasons: [],
    isHomesteaded, homesteadValue,
    allExemptions: isHomesteaded ? [{ exemptionType: 'Homestead', exemptionValue: homesteadValue }] : [],
    year2Estimate, year2Basis, millageRate, millagePerThousand,
    lastSalePrice, lastSaleDate,
    buildingValue: null, yearBuilt: null,
    taxHistory, assessmentHistory: [],
  });
}

// ─────────────────────────────────────────────────────────────────
// Shared response builder — produces the shape index.html expects
// ─────────────────────────────────────────────────────────────────
function buildResponse({
  annualTax, taxYear, assessedVal, marketVal, taxableVal,
  addressConfirmed, addressVerified = true, unitVerified = true, county, taxRecordLink,
  isNewConstruction, newConstructionReasons,
  isHomesteaded, homesteadValue, allExemptions,
  year2Estimate, year2Basis, millageRate, millagePerThousand,
  lastSalePrice, lastSaleDate, buildingValue, yearBuilt,
  taxHistory, assessmentHistory,
}) {
  return {
    annual_tax: annualTax,
    tax_year: taxYear,
    assessed_value: assessedVal,
    just_value: marketVal,
    taxable_value: taxableVal,
    address_confirmed: addressConfirmed,
    address_verified: addressVerified,
    unit_verified: unitVerified,
    county: county,
    tax_record_link: taxRecordLink,
    is_new_construction: isNewConstruction,
    new_construction_reasons: newConstructionReasons || [],
    is_homesteaded: isHomesteaded,
    homestead_value: homesteadValue || 0,
    all_exemptions: allExemptions || [],
    _internal: {
      year2_estimate: year2Estimate,
      year2_basis: year2Basis,
      millage_rate: millageRate,
      millage_per_thousand: millagePerThousand,
      last_sale_price: lastSalePrice,
      last_sale_date: lastSaleDate,
      building_value: buildingValue,
      year_built: yearBuilt,
      realie_parcel_id: null,
      tax_history: taxHistory || [],
      assessment_history: assessmentHistory || [],
    },
  };
}
