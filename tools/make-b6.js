/* ============================================================
   Builds the B6 test page (Chris, Dec 1, 2026).

     node tools/make-b6.js

   Takes preview/index.html exactly as it is, adds the B6 look (tools/b6-skin.css)
   and switches night mode off, and writes b6/index.html. That page is served at
   calc.christoclose.com/b6/ — a place to try the new look with real links.
   It never changes preview/index.html or index.html, and nothing links to it.
   Run it again whenever the preview page changes, so the test page stays current.

     node tools/make-b6.js --check     writes nothing; says whether b6/index.html is current
     node tools/check-b6.js            that check, plus a test that the startup steps are independent
   ============================================================ */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'preview', 'index.html'), 'utf8');
const skin = fs.readFileSync(path.join(__dirname, 'b6-skin.css'), 'utf8');

function once(s, anchor) {
  const n = s.split(anchor).length - 1;
  if (n !== 1) throw new Error(`make-b6: expected "${anchor}" once in preview/index.html, found ${n}`);
}

let out = src;

// Give a piece of the page a name the B6 styles can use, so no style has to find it by its position.
// before + target + after must appear exactly once in the page, or the build stops here (loudly) instead of
// quietly styling the wrong thing. Only the target's opening tag gets the name.
function name(before, target, after, cls) {
  once(out, before + target + after);
  const named = /^<\w+ class="/.test(target) ? target.replace('class="', `class="${cls} `) : target.replace(/^<(\w+) /, `<$1 class="${cls}" `);
  if (named === target) throw new Error(`make-b6: could not name "${target}" as ${cls}`);
  out = out.replace(before + target + after, () => before + named + after);
}

// 1. The look goes last in <head>, so it wins over the page's own styles
once(out, '</head>');
out = out.replace('</head>', () => `<meta name="robots" content="noindex, nofollow">
<link rel="preload" href="/dti-calculator/fonts/bricolage-grotesque-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/dti-calculator/fonts/dm-sans-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/dti-calculator/fonts/dm-sans-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<style id="b6-skin">
${skin}</style>
</head>`);

// 1b. The old look's three title fonts are not used anywhere in the B6 look (every title that used them is
//     restyled). The page told the browser to download them up front on every visit; on this page that is
//     wasted, so those three lines are taken out. Their @font-face rules stay: an unused one costs nothing.
for (const oldFont of ['bebas-neue-latin-400-normal', 'raleway-latin-800-normal', 'montserrat-latin-800-normal']) {
  const line = `<link rel="preload" href="/dti-calculator/fonts/${oldFont}.woff2" as="font" type="font/woff2" crossorigin>\n`;
  once(out, line);
  out = out.replace(line, '');
}

// 2. A banner like the preview one, so this page is never mistaken for the real calculator
const previewBanner = '<div id="preview-banner"';
once(out, previewBanner);
out = out.replace(previewBanner, () => `<div id="b6-banner" style="background:#13213F;color:#fff;font:700 13px/1.4 'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;text-align:center;padding:8px 12px;">
  B6 TEST LOOK &mdash; not the live calculator. Don't send this link to clients.
</div>
` + previewBanner);

// 2a. Names for the pieces the B6 styles need.
// Client screen
name('<div id="client-main" style="padding:0 0 120px;">\n    ', '<div style="max-width:600px;margin:0 auto;">', '', 'b6-page');
name('', `<div style="font-family:'Raleway',sans-serif;font-size:16px;font-weight:800;color:var(--yellow);letter-spacing:0.08em;text-transform:uppercase;margin-bottom:2px;text-shadow:0 1px 3px rgba(0,0,0,0.45);">`, '', 'b6-brand');
name('', `<div style="font-family:'Montserrat',sans-serif;font-weight:800;font-size:38px;color:#fff;line-height:1.1;letter-spacing:-0.01em;margin-bottom:10px;">`, '', 'b6-title');
name('', '<div style="font-size:13px;color:rgba(255,255,255,0.72);margin-top:2px;">', 'Chris Greenidge', 'b6-who');
name('', '<div style="font-size:11px;color:rgba(255,255,255,0.45);margin-top:2px;">', 'American Pacific', 'b6-co');
name('', '<div style="display:flex;gap:8px;margin-top:16px;justify-content:center;flex-wrap:wrap;">', '', 'b6-cta');
name('', '<div style="font-size:10px;color:rgba(255,255,255,0.35);margin-top:10px;">', 'Equal Housing', 'b6-eho');
name('transition:box-shadow 0.3s;">\n      ', '<div style="max-width:600px;margin:0 auto;padding:6px 16px;">', '', 'b6-dti');
name('<!-- DTI row -->\n        ', '<div style="display:flex;justify-content:center;align-items:center;gap:16px;margin-bottom:5px;">', '', 'b6-dti-row');
const dtiLabel = '<div class="dti-label-text" style="font-size:8px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:0.06em;">';
name('', '<div style="display:flex;align-items:baseline;gap:4px;">', '\n            ' + dtiLabel + 'Front</div>', 'b6-dti-front');
name('', '<div style="display:flex;align-items:baseline;gap:4px;">', '\n            ' + dtiLabel + 'Back-End DTI</div>', 'b6-dti-back');
name('', '<div style="width:1px;height:20px;background:rgba(255,255,255,0.2);">', '</div>', 'b6-dti-divider');
name('<!-- SCENARIO BASIS + CHIPS -->\n    ', '<div style="padding:36px 16px 28px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);">', '', 'b6-basis');
name('', '<div style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;text-align:center;">', 'Your scenario is based on:', 'b6-basis-head');
name('', '<div style="font-size:12px;color:var(--text-muted);text-align:center;margin-top:10px;line-height:1.5;">', 'These numbers were calculated by', 'b6-basis-note');
name('<!-- SAVE SCENARIO -->\n    ', '<div style="padding:20px 16px;background:var(--surface);border-top:2px solid var(--border);">', '', 'b6-save');
// Lender screen
name('', `<div style="font-family:'Raleway',sans-serif;font-size:13px;font-weight:800;color:var(--yellow);letter-spacing:0.08em;text-transform:uppercase;">`, '', 'b6-lbrand');
name('', `<div style="font-family:'Bebas Neue',sans-serif;font-size:22px;color:#fff;line-height:1;letter-spacing:0.04em;">`, '', 'b6-ltitle');
name('', '<div class="lender-thermo-dti-box">', '\n        <div class="lender-thermo-dti-label">Front</div>', 'b6-dti-front');
name('', '<div class="lender-thermo-dti-box">', '\n        <div class="lender-thermo-dti-label">Back-End DTI</div>', 'b6-dti-back');

// Welcome (first visit each day): the three cards become one, which leads into the tour. Wording picked by
// Chris line by line, Dec 3, 2026. The page's own code still runs the card (show once a day, close, Back
// button); it simply has one step now. The startup script adds the photo and the lender's first name, and
// makes "Show me around" start the tour.
const obStart = '      <!-- Step 1 -->\n      <div class="ob-step" data-step="0">';
const obEnd = '      <!-- Button -->\n      <button id="client-onboard-next"';
once(out, obStart); once(out, obEnd);
const obA = out.indexOf(obStart), obB = out.indexOf(obEnd);
if (obB < obA) throw new Error('make-b6: the welcome card is not laid out as expected');
out = out.slice(0, obA) + `      <!-- Welcome (B6): one card, then the tour -->
      <div class="ob-step" data-step="0">
        <img class="b6-ob-photo" alt="">
        <h2 class="ob-headline"><span class="b6-lo-first">Chris</span> built this <em>just</em> for <strong>YOU!</strong></h2>
        <p class="b6-ob-text">Based on the information you submitted, <span class="b6-lo-first">Chris</span> worked out <b><em>your</em></b> usable monthly income and debts. <span class="b6-ob-next">Next, explore how different purchase price and down payment combinations change your <span class="b6-nowrap">debt-to-income ratio (DTI).</span></span></p>
        <ul class="b6-ob-key">
          <li><span class="b6-ob-dot is-good"></span><span><b class="b6-word-good">Green:</b> Ratios look good!</span></li>
          <li><span class="b6-ob-dot is-heads-up"></span><span><b class="b6-word-heads-up">Yellow:</b> DTI is approaching the limit</span></li>
          <li><span class="b6-ob-dot is-over"></span><span><b class="b6-word-over">Red:</b> Give <span class="b6-lo-first">Chris</span> a call</span></li>
        </ul>
      </div>
` + out.slice(obB);
// the main button: "Show me around" (the page writes its label when the card opens), then a second button and a note
const obLabel = "n === obSteps.length - 1 ? 'Got it \u2014 let\u2019s explore \u2192' : 'Next \u2192'";
once(out, obLabel);
out = out.replace(obLabel, () => "n === obSteps.length - 1 ? 'Show me around' : 'Next \u2192'");
const obBtnAt = out.indexOf(obEnd), obBtnEnd = out.indexOf('</button>', obBtnAt) + '</button>'.length;
const obBtn = out.slice(obBtnAt, obBtnEnd);
if (!obBtn.endsWith('>Next &#8594;</button>')) throw new Error('make-b6: the welcome button is not as expected');
out = out.slice(0, obBtnAt) + obBtn.replace('>Next &#8594;</button>', '>Show me around</button>') + `
      <button id="b6-ob-explore" type="button">I\u2019ll explore on my own</button>
      <div class="b6-ob-note">Tap <b>?</b> anytime to see the tour again.</div>` + out.slice(obBtnEnd);

// Client "i" tips (Chris, Dec 5, 2026): all 11 rewritten in plain words, picked one by one. No words about
// where things sit, no "try", "Edit" instead of the old pencil, and tax timing that matches the tour (the
// change shows up in the buyer's second year). Each tip's words sit between its close button and its own
// closing </div>; nested example boxes inside a tip are counted, so the whole inside is replaced.
function replaceTip(id, html) {
  const open = once(out, ' id="' + id + '"');
  const start = out.indexOf(' id="' + id + '"');
  const btnEnd = out.indexOf('</button>', start) + '</button>'.length;
  let depth = 1, i = btnEnd;
  while (depth > 0) {
    const nextOpen = out.indexOf('<div', i), nextClose = out.indexOf('</div>', i);
    if (nextClose < 0) throw new Error('make-b6: tip ' + id + ' never closes');
    if (nextOpen >= 0 && nextOpen < nextClose) { depth++; i = nextOpen + 4; }
    else { depth--; i = nextClose + (depth ? 6 : 0); }
  }
  out = out.slice(0, btnEnd) + html + out.slice(i);
}
const EX = (t) => '<div class="tooltip-example">' + t + '</div>';
const CLIENT_TIPS = {
  'ctip-price': 'The price you’d offer on the home. Slide it down to see your monthly payment drop and your DTI move toward green. Tap <strong>Edit</strong> to type an exact price.',
  'ctip-down': 'The money you put down upfront. The rest becomes your loan, so more down means a smaller payment. On a conventional loan, 20% or more down also removes mortgage insurance (PMI), an extra monthly cost.',
  'ctip-term': 'How many years you’ll take to pay off the loan. 30 years gives the lowest monthly payment. 15 years costs more each month, but you build equity faster and pay much less interest overall. Tap each one to compare.',
  'ctip-hoa': 'A monthly fee some communities charge for shared things like a pool, landscaping or building upkeep. It counts toward your DTI just like your mortgage. Get the exact amount from the listing or your agent.' +
    EX('Example: a $550k condo with a $900/mo HOA can cost more each month than a $600k house with none.'),
  'ctip-ins': 'A starting estimate of 0.5% of the price per year. Real Florida quotes vary a lot with the home’s age, roof and location. Once you have a quote from an insurance agent, tap <strong>Edit</strong> and enter it. It will show as <strong>ACTUAL</strong>.',
  // the homestead words show only when the lender left "Primary Residence" on (see the page hook below)
  'ctip-tax': 'An estimate from your county’s tax rate at this price<span class="b6-hs-only">, including Florida’s homestead exemption for a home you’ll live in</span>. Your real bill can be different, especially starting in your second year. Have the actual amount? Tap <strong>Edit</strong> and enter it.',
  'ctip-new-const': '<strong>Why this matters</strong><br><br>On a newly built home, the county often has only taxed the land so far. Once the house itself is added, the tax bill can jump.<br><br>' +
    EX('Example: a $450k new build might show $1,200 a year today and $6,000 or more once the home is counted.'),
  'ctip-homestead-api': '<strong>What this means for you</strong><br><br>The current owner gets Florida’s homestead exemption, and their taxable value has been capped for years. That cap ends when the home sells. The county resets the value the January after you buy, so your bill from your second year on is often much higher than what the owner pays today.<br><br>' +
    EX('Example: an owner paying $3,800 a year could mean $6,200 or more for the next buyer.'),
  'ctip-flood': 'If the home is in a FEMA flood zone, your lender will require flood insurance. It’s a separate policy from homeowners insurance, and it isn’t optional. Your agent can tell you whether the home is in a flood zone.',
  'ctip-cdd': 'A yearly fee in some Florida communities, mostly newer ones, that pays for things like the roads, water and sewer that were built for the neighborhood. It’s billed with your property taxes. Enter the yearly amount and we’ll work out the monthly cost.',
  'ctip-rent': 'This is about your <strong>current home</strong>, the one you’re keeping and renting out, not the one you’re buying. Lenders count 75% of the rent toward that home’s mortgage payment. If that doesn’t cover the whole payment, the difference counts as a monthly debt and raises your DTI.',
};
for (const [id, html] of Object.entries(CLIENT_TIPS)) replaceTip(id, html);
// White label (Chris, Dec 5, 2026): the welcome title names the lender from the lender settings, not a typed
// "Chris". The page writes the title again with the client's name when the link has one.
{
  const oldTitle = "onboardH2.innerHTML = 'Chris built this <em>just</em> for you, <strong>' + safeName + '!</strong>';";
  once(out, oldTitle);
  out = out.replace(oldTitle, () => "onboardH2.innerHTML = '<span class=\"b6-lo-first\">' + escapeHtml(CONFIG.lender.name.split(' ')[0]) + '</span> built this <em>just</em> for you, <strong>' + safeName + '!</strong>';");
}
// Lender "i" tips (Chris, Dec 5, 2026): an LO-to-LO cheat sheet, picked one by one. What each field does in
// the calculator plus the guideline behind it; "Edit" instead of the pencil; no "try"; PMI wording true for
// FHA and VA; no stale dollar examples. The Front-end and Back-end limits are filled in from the calculator's
// own DTI settings by the startup script, so they always match the bar (and a white-label lender's limits).
function replaceInner(id, html) {
  const at = out.indexOf(' id="' + id + '"');
  once(out, ' id="' + id + '"');
  const startTag = out.indexOf('>', at) + 1;
  let depth = 1, i = startTag;
  while (depth > 0) {
    const o = out.indexOf('<div', i), c = out.indexOf('</div>', i);
    if (c < 0) throw new Error('make-b6: ' + id + ' never closes');
    if (o >= 0 && o < c) { depth++; i = o + 4; } else { depth--; i = c + (depth ? 6 : 0); }
  }
  out = out.slice(0, startTag) + html + out.slice(i);
}
const LENDER_TIPS = {
  'tip-price': 'Drives everything: loan amount, P&amp;I, the tax and insurance estimates, and PMI/MIP. Required before you can make a client link. Tap <strong>Edit</strong> to type an exact price.',
  'tip-down': 'Sets LTV and the loan amount. Conventional: PMI drops off at 20% down. FHA keeps MIP at any down payment; VA has none. Required before you can make a client link.',
  'tip-term': 'Changes P&amp;I only. A shorter term raises the payment and the DTI. The client can switch terms on their screen too.',
  'tip-hoa': 'Counted in the housing payment, so it raises front-end and back-end DTI. Confirm the actual dues; condos can run $1,000+/mo.',
  'tip-pmi': 'Conventional only, under 20% down. Priced off LTV and credit score, and score moves it a lot. Enter your quoted figure when you have one. Borrower-paid PMI ends automatically at 78% of the original value and can be requested at 80%.',
  'tip-fm0132': 'For a client keeping their current home as a rental. 75% of gross rent offsets that home’s payment (the 25% covers vacancy and upkeep). Any shortfall is added to back-end DTI as a monthly debt. No signed lease yet? Enter $0 rent, and the full payment counts.',
  'tip-location': 'The county sets the mill rate for the tax estimate. Enter a ZIP to find it, or search the county. Price and down payment stay locked until a county is set.',
  'tip-ins': 'Starts at 0.5% of the price per year. Florida quotes swing a lot with roof age, wind mitigation, location and carrier. Tap <strong>Edit</strong> to enter the actual quote; the client sees it marked <strong>ACTUAL</strong>. Changing the price resets it to the estimate.',
  'tip-flood': 'Required when the home is in a FEMA flood zone (SFHA); a separate policy from homeowners. Cost depends on zone, elevation and coverage. Doesn’t reset when the price changes, since flood risk goes with the location.',
  'tip-cdd': 'Community Development District assessment, common in Florida new construction and master-planned communities. Billed on the tax bill, separate from the millage. Enter the yearly amount; it’s divided by 12 and counted in the housing payment.',
  'tip-front': 'Housing payment ÷ gross monthly income: P&amp;I, taxes, insurance, HOA, flood, CDD and PMI/MIP. Warns at: <span class="b6-limits-front">CONV 28%, FHA 31%, USDA 29%; VA none</span>.',
  'tip-back': '(Housing + all monthly debts + any rental shortfall) ÷ gross monthly income. The number underwriting watches most. Warns / max: <span class="b6-limits-back">CONV 43/50, FHA 43/57, VA 41/50, USDA 41/46</span>.',
};
for (const [id, html] of Object.entries(LENDER_TIPS)) replaceTip(id, html);
// The tax tip was four pages; it is one short page now. Its pages and arrows stay in the page (the page's
// own paging code looks for them) and the look file hides pages 2 to 4 and the arrows.
replaceInner('tip-tax-p1', 'Price × county mill rate ÷ 1,000 ÷ 12. With Homestead checked, the first $50,000 of value is exempt (about $1,000/yr at 20 mills). Buyers don’t inherit the seller’s Save Our Homes cap: the value resets the January after closing, so the bill from year two is usually higher. Tap <strong>Edit</strong> to enter an actual figure.');

// Lender step order (Chris, Dec 6, 2026): "Part 1: The Borrower" (about the person, saved by My Clients) and
// "Part 2: The House" (about the home). The down payment moves down into The House next to the price, the
// old step 6 splits into Property Location (6) and Tax & Insurance (8), and the link becomes step 9:
//   1 Loan type · 2 Client profile · 3 Term & Rate · 4 Departing property · 5 PMI
//   6 Property location · 7 Price, Down Payment & HOA · 8 Tax & Insurance · 9 Generate client link
// Only the markup moves; the page's script finds everything by its id, so it works the same. The down
// payment now unlocks with the price, once a ZIP or county is entered.
function divEnd(at) {   // the index just past the </div> that closes the <div ...> starting at "at"
  let depth = 0, i = at;
  for (;;) {
    const o = out.indexOf('<div', i), c = out.indexOf('</div>', i);
    if (c < 0) throw new Error('make-b6: a moved block never closes');
    if (o >= 0 && o < c) { depth++; i = o + 4; } else { depth--; i = c + 6; if (depth === 0) return i; }
  }
}
function cut(startAnchor, label) {
  once(out, startAnchor);
  const a = out.indexOf(startAnchor), divAt = out.indexOf('<div', a), b = divEnd(divAt);
  const piece = out.slice(a, b);
  out = out.slice(0, a) + out.slice(b);
  return piece;
}
function swap(from, to) { once(out, from); out = out.replace(from, () => to); }
{
  // the down payment block leaves step 3
  const down = cut('        <!-- Down Payment -->\n        <div class="slider-block">', 'down payment');
  swap('<div class="card-step">3</div> Loan Terms</div>', '<div class="card-step">3</div> Term &amp; Rate</div>');
  // the tax and insurance half of old step 6 becomes its own card
  const cardEnd = '      </div><!-- /card 3 -->';
  once(out, cardEnd);
  const hs = out.indexOf('        <!-- Homestead -->'), ce = out.indexOf(cardEnd);
  if (hs < 0 || hs > ce) throw new Error('make-b6: the homestead part is not where expected');
  const taxIns = out.slice(hs, ce);
  out = out.slice(0, hs) + out.slice(ce);
  swap('          Property Location, Tax &amp; Insurance\n', '          Property Location\n');
  // step 7: price, then the down payment, then HOA
  swap('<div class="card-step">7</div> Price &amp; HOA</div>', '<div class="card-step">7</div> Price, Down Payment &amp; HOA</div>');
  const priceAt = out.indexOf('        <!-- Purchase Price -->\n        <div class="slider-block">');
  if (priceAt < 0) throw new Error('make-b6: the price block is missing');
  const priceEnd = divEnd(out.indexOf('<div', priceAt));
  out = out.slice(0, priceEnd) + '\n\n' + down + out.slice(priceEnd);
  // step 8: tax and insurance, right after step 7
  const c7 = out.indexOf('<div class="card" id="card-loan-params">');
  const c7End = divEnd(c7);
  out = out.slice(0, c7End) + '\n\n      <!-- CARD 8: TAX & INSURANCE (B6, Dec 6, 2026) -->\n      <div class="card" id="b6-card-tax-ins">\n        <div class="card-title"><div class="card-step">8</div> Tax &amp; Insurance</div>\n\n' + taxIns + '      </div>' + out.slice(c7End);
  swap('<div class="card-step">8</div> Generate Client Link</div>', '<div class="card-step">9</div> Generate Client Link</div>');
  // the two section headers, spelled out
  swap('<div class="lender-part-title">The Borrower</div>\n        <div class="lender-part-sub">Stays the same from house to house. This is what My Clients saves.</div>',
       '<div class="lender-part-title">Part 1: The Borrower</div>\n        <div class="lender-part-sub">About the person, the same for every house they look at. My Clients saves this part.</div>');
  swap('<div class="lender-part-title">The House</div>\n        <div class="lender-part-sub">Changes with every house. A price is required, even if it is your best guess of what they are shopping for.</div>',
       '<div class="lender-part-title">Part 2: The House</div>\n        <div class="lender-part-sub">About the home they’re looking at; change it for each house. Price is required, even if it’s a best guess.</div>');
}

// Front-end and Back-end "i" on the lender DTI bar (Chris, Dec 6, 2026). Their tips lived in the old gauge
// panel, which the lender screen hides, so they never showed. The two tips move next to the labels on the
// bar, each with its own "i" (written into the page, so the page's own tip code opens them like any other).
{
  const frontTip = cut('<div class="tooltip-popup" id="tip-front">');
  const backTip = cut('<div class="tooltip-popup" id="tip-back">');
  const btn = (id, what) => '<span class="tip-anchor b6-dti-tip"><button class="info-btn" data-tip="' + id + '" aria-label="What is ' + what + '?">i</button>';
  swap('<div class="lender-thermo-dti-label">Front</div>',
       '<div class="lender-thermo-dti-label">Front ' + btn('tip-front', 'front-end DTI') + frontTip + '</span></div>');
  swap('<div class="lender-thermo-dti-label">Back-End DTI</div>',
       '<div class="lender-thermo-dti-label">Back-End DTI ' + btn('tip-back', 'back-end DTI') + backTip + '</span></div>');
}

// The line under the homestead box, in the same plain words as the homestead tip (Chris, Dec 5, 2026).
{
  const oldHs = 'The Save Our Homes cap <strong>resets at sale</strong> — your taxes will reflect full market value, likely higher than the current bill.';
  once(out, oldHs);
  out = out.replace(oldHs, () => 'The owner’s tax savings end when the home sells, so expect a higher bill starting in your second year.');
}
// Tip 6 says "homestead" only when it applies: the client screen marks the page when the lender turned
// "Primary Residence" off (the link carries it), and the look file hides those words then.
{
  const hsAnchor = '  // client-homestead element removed; CS.homestead stays true by default\n';
  once(out, hsAnchor);
  out = out.replace(hsAnchor, () => hsAnchor + "  document.documentElement.classList.toggle('b6-no-homestead', !CS.homestead);   /* B6: tax tip mentions homestead only when it applies */\n");
}

// The old 10-page help guide is switched off on this page (its styles hide it) and the "?" button starts
// the tour instead (see "client tour" in the startup script below). Chris, Dec 3, 2026: "completely reset
// what makes most sense". The guide's code stays in the page untouched, because the page's own startup
// code expects to find it; nothing opens it any more.

// The Edit buttons (Chris, Dec 5, 2026): each small gray pencil character becomes a pencil icon plus the word
// "Edit" (styled as a pale blue pill in the look file). The page's script only adds or removes a class on these
// buttons, never their words, so swapping what is inside them is safe.
{
  const before = (out.match(/<button class="pencil-btn"[^>]*>&#9998;<\/button>/g) || []).length;
  if (before !== 6) throw new Error('make-b6: expected 6 pencil buttons, found ' + before);
  out = out.replace(/(<button class="pencil-btn"[^>]*>)&#9998;(<\/button>)/g,
    (m, a, b) => a + '<span class="b6-pen" aria-hidden="true"></span><span class="b6-edit">Edit</span>' + b);
}

// 2b. The header: Chris's new headshot (tools/b6-headshot.jpg), and the "To" in ChrisToClose's wrapped so it can be navy.
//     The saved-scenario PDF draws this same photo (tools/b6-pdf.js finds it in the header).
const headshot = fs.readFileSync(path.join(__dirname, 'b6-headshot.jpg')).toString('base64');
const photoRe = /<img src="data:image\/jpeg;base64,[A-Za-z0-9+\/=]+"(\s+style="[^"]*" alt="Chris Greenidge">)/g;
const photoHits = (out.match(photoRe) || []).length;
if (photoHits !== 1) throw new Error(`make-b6: expected Chris's headshot once in preview/index.html, found ${photoHits}`);
out = out.replace(photoRe, (m, rest) => `<img src="data:image/jpeg;base64,${headshot}"${rest}`);
const brandLine = `">ChrisToClose's</div>`;
once(out, brandLine);
out = out.replace(brandLine, () => `">Chris<span class="b6-to">To</span>Close's</div>`);

const lenderBrand = `">ChrisToClose</div>`;
once(out, lenderBrand);
out = out.replace(lenderBrand, () => `">Chris<span class="b6-to">To</span>Close</div>`);

// 2c. The saved-scenario PDF in the B6 look (Chris, Dec 6, 2026): tools/b6-pdf.js takes the place of the page's
//     own PDF drawing: a navy header, the DTI card and payment box like the screen, then two columns, always on
//     one page. Its fonts are the look's own, kept as .ttf files in fonts/ (see "saved PDF: fonts" below).
//     If the preview page's PDF drawing ever changes, the build stops here, so the change is carried over to
//     tools/b6-pdf.js by hand instead of being quietly lost on the test page.
{
  const PDF_PREVIEW = 'faee451e9ddc054a';   // fingerprint of the preview page's PDF drawing that tools/b6-pdf.js was written from
  const a = '  /* ============================================================\n     CLIENT: GENERATE PDF (jsPDF \u2014 clean downloadable file)\n     ============================================================ */\n  function triggerClientPrint(result, params){';
  const b = '    doc.save(filename);\n  }\n';
  once(src, a);
  const from = src.indexOf(a), to = src.indexOf(b, from);
  if (to < 0) throw new Error('make-b6: the end of the page\'s PDF drawing was not found');
  const print = require('crypto').createHash('sha256').update(src.slice(from, to + b.length)).digest('hex').slice(0, 16);
  if (print !== PDF_PREVIEW) throw new Error(`make-b6: the preview page's PDF drawing has changed (fingerprint ${print}, expected ${PDF_PREVIEW}).\nCarry the change over to tools/b6-pdf.js, then put the new fingerprint in tools/make-b6.js.`);
  once(out, a);
  const i = out.indexOf(a), j = out.indexOf(b, i);
  if (j < 0) throw new Error('make-b6: the end of the page\'s PDF drawing was not found');
  out = out.slice(0, i) + fs.readFileSync(path.join(__dirname, 'b6-pdf.js'), 'utf8') + out.slice(j + b.length);
}

// 2d. What Save Scenario sends the email service (Dec 6, 2026): the screen's EST / ACTUAL / QUOTED tags (read at the tap,
//     like the PDF's) and page: 'b6', so the "Reopen your scenario" button in the email opens this test page and the
//     service can use the test email design. Today's service ignores both, so this is safe before it changes.
{
  const tap = '    triggerClientPrint(result, templateParams);\n';
  once(out, tap);
  out = out.replace(tap, () => '    var b6Email = b6EmailParams(templateParams);\n' + tap);
  const send = "body: JSON.stringify({ params: templateParams, turnstileToken: token, from: window.CLIENT_LINK_ID || '', linkId: saveLinkId, linkParams: saveLinkParams })";
  once(out, send);
  out = out.replace(send, () => "body: JSON.stringify({ params: b6Email, turnstileToken: token, from: window.CLIENT_LINK_ID || '', linkId: saveLinkId, linkParams: saveLinkParams, page: 'b6' })");
}

// 2e. The human check's own error code, added to its "didn't work" message (Dec 6, 2026, Chris OK'd it). Chris's
//     iPhone got "The security check didn't work" twice on the test page; the code from the check says why, so the
//     cause is found, not guessed. Test page only. The message text itself is kept exactly as the page has it.
{
  const cb = /'error-callback': function \(\) \{ if \(tsPending\) \{ var p = tsPending; tsPending = null; p\.reject\(new Error\(('[^']*')\)\); \} \},/g;
  const n1 = (out.match(cb) || []).length;
  if (n1 !== 1) throw new Error(`make-b6: expected the human check's error callback once in preview/index.html, found ${n1}`);
  out = out.replace(cb, (m, msg) => `'error-callback': function (code) { window.b6CheckCode = String(code); if (tsPending) { var p = tsPending; tsPending = null; p.reject(new Error(${msg} + ' (check code ' + code + ')')); } },`);
  const ex = /catch \(e\) \{ tsPending = null; reject\(new Error\(('[^']*')\)\); return; \}/g;
  const n2 = (out.match(ex) || []).length;
  if (n2 !== 1) throw new Error(`make-b6: expected the human check's start-up catch once in preview/index.html, found ${n2}`);
  out = out.replace(ex, (m, msg) => `catch (e) { tsPending = null; reject(new Error(${msg} + ' (start: ' + String((e && e.message) || e).slice(0, 80) + ')')); return; }`);
}

// 2f. Save sends the email FIRST, the instant it is tapped, with no human check (Chris, Dec 7, 2026, punch #1).
//     Since Nov 9 Save waited 1–3 seconds for the human check before sending, and on iPhones the automatic PDF
//     used that time to take over the page (Safari reloads it) or to interrupt the check (Chrome, code 300030), so
//     the email never went out. The email service stopped requiring the check for Save on Dec 7 (Share keeps it).
//     The send is started before the PDF and marked keepalive, so it finishes even if the PDF replaces the page.
//     It goes as plain text so the browser sends it straight away, with no extra "may I?" request first (that
//     extra step is what a page being replaced can cut off); the service reads it the same way.
//     Then the PDF opens on its own, as before Nov 9. Share and its human check are not touched.
{
  const before = `    var b6Email = b6EmailParams(templateParams);
    triggerClientPrint(result, templateParams);

    /* Email goes through the tax Worker, which holds the EmailJS private key,
       only accepts this site, checks the Turnstile "I'm human" token and the
       send limits (Q7). Success is shown only after the Worker confirms
       EmailJS accepted the email. */
    getHumanToken()
      .then(function(token){
        return fetch(CONFIG.workerUrl + '/send-scenario', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ params: b6Email, turnstileToken: token, from: window.CLIENT_LINK_ID || '', linkId: saveLinkId, linkParams: saveLinkParams, page: 'b6' })
        });
      })
      .then(function(r){`;
  const after = `    var b6Email = b6EmailParams(templateParams);

    /* B6 (Chris, Dec 7, 2026): the email starts FIRST, the instant Save is tapped, with no human check. keepalive:
       it finishes even if the PDF then takes over the page (iPhone Safari). Plain text: sent straight away, with no
       extra "may I?" request first. The email service still checks the link, the limits and the duplicate block.
       Success is shown only after the service confirms EmailJS accepted the email (when the page is still there). */
    var b6Send = fetch(CONFIG.workerUrl + '/send-scenario', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ params: b6Email, from: window.CLIENT_LINK_ID || '', linkId: saveLinkId, linkParams: saveLinkParams, page: 'b6' })
    });
    triggerClientPrint(result, templateParams);
    b6Send
      .then(function(r){`;
  swap(before, after);
}

// 2g. Phones: the DTI section pins to the top without a jerk, a blank gap or flip-flopping (Chris, Dec 7, 2026, punch #2).
//     Measured on a phone-size screen: (1) the place-holder that keeps the card's spot grew in with a 0.1 s animation,
//     so the spot was empty for a moment when the card pinned and the page jerked (Chrome jumped ~350 px); (2) here the
//     full card is ~437 px tall but the pinned bar only ~161 px, and it pinned as soon as the card's TOP reached the
//     top of the screen, leaving up to ~276 px of blank space under the bar. Now: the place-holder appears at once,
//     the card pins only when it has scrolled up into the pinned bar's own space (no gap), and it pins a little later
//     than it unpins, so stopping right at that point can't make it flip back and forth. Test page only.
{
  swap('<div id="client-thermo-spacer" style="height:0;transition:height 0.1s;"></div>', '<div id="client-thermo-spacer" style="height:0;"></div>');
  swap(`    var isSticky = false;

    function update() {
      if (!isSticky) {
        /* Read the live element (not yet fixed) */
        var rect = thermoSection.getBoundingClientRect();
        if (rect.top <= 0) {
          var h = thermoSection.offsetHeight;
          thermoSection.classList.add('is-sticky');
          thermoSpacer.style.height = h + 'px';
          isSticky = true;
        }
      } else {
        /* When sticky, read the SPACER's position — the spacer is still in flow
           and its top tells us when to unfreeze without a feedback loop */
        var spacerRect = thermoSpacer.getBoundingClientRect();
        if (spacerRect.top > 0) {
          thermoSection.classList.remove('is-sticky');
          thermoSpacer.style.height = '0';
          isSticky = false;
        }
      }
    }
`, `    var isSticky = false;
    /* B6 (Chris, Dec 7, 2026, punch #2): the big DTI card is much taller than the pinned bar, so the card pins only
       once it has scrolled up into the bar's own space: no blank gap under the bar. barH is the pinned bar's height
       (a close guess until it has pinned once). CUSHION: it pins a little later than it unpins (the bar briefly
       covers the top of what comes next, never a gap), so stopping right at the switch point can't flip it. */
    var barH = 160, CUSHION = 24;

    function update() {
      if (!isSticky) {
        /* Read the live element (not yet fixed) */
        var rect = thermoSection.getBoundingClientRect();
        if (rect.bottom <= barH - CUSHION) {
          var h = thermoSection.offsetHeight;
          thermoSpacer.style.height = h + 'px';   /* at once (no animation): nothing below moves */
          thermoSection.classList.add('is-sticky');
          isSticky = true;
          barH = thermoSection.offsetHeight || barH;
        }
      } else {
        /* When sticky, read the SPACER: it keeps the card's spot in the page */
        var spacerRect = thermoSpacer.getBoundingClientRect();
        if (spacerRect.bottom > barH) {
          thermoSection.classList.remove('is-sticky');
          thermoSpacer.style.height = '0';
          isSticky = false;
        }
      }
    }
`);
}

// 2h. Tiny EST tags beside estimated figures, in the pinned bar and on the tiles (Chris, Dec 7, 2026; his mock OK'd).
//     Property tax, homeowner's insurance and conventional mortgage insurance get "EST" while they are estimates; a
//     real figure (actual tax bill, insurance quote, his exact PMI quote) shows nothing. Decided by the same rule as the
//     PDF's and the email's tags (b6ScreenTags), after every redraw of the client numbers. The look is in b6-skin.css.
swap(`    updateClientTaxDisplay(result);
    renderThermometer(result);
    paintSliders();
  }
`, `    updateClientTaxDisplay(result);
    renderThermometer(result);
    paintSliders();
    b6BarTags(result);
  }

  /* B6 (Chris, Dec 7, 2026): tiny EST tags in the DTI section's payment rows. Same rule as the PDF and email. */
  function b6BarTags(result){
    try {
      var t = b6ScreenTags({ pmi: result && !result.error && result.monthlyMI > 0 ? 'yes' : 'None' });
      [['tax', 'cbr-tax'], ['ins', 'cbr-ins'], ['mi', 'cbr-mi']].forEach(function(pair){
        var val = document.getElementById(pair[1]), row = val && val.parentElement;
        if (!row) return;
        var tag = row.querySelector('.b6-est');
        if (!tag) {
          tag = document.createElement('span');
          tag.className = 'b6-est'; tag.textContent = 'EST'; tag.title = 'Estimate';
          row.insertBefore(tag, row.children[1]);   /* right after the name */
        }
        var on = t[pair[0]] === 'EST';
        tag.classList.toggle('on', on);
        row.classList.toggle('b6-has-est', on);
      });
    } catch (e) { if (window.console && console.warn) console.warn('B6 look: the EST tags did not update.', e); }
  }
`);

// 3. The pinned DTI section used to turn the status message white (for the navy bar). On a white panel it must keep its own color.
const stickyBadge = `#client-thermo-section.is-sticky #client-status-badge {
  background: rgba(255,255,255,0.12) !important;
  color: #fff !important;
}
`;
once(out, stickyBadge);
out = out.replace(stickyBadge, '');

// 4. One light look: night mode is switched off on this page
once(out, '</body>');
out = out.replace('</body>', () => `<script id="b6-boot">
/* B6 test look: the few things the look needs the page to do. Nothing here touches a number. */
(function(){
  function byId(id){ return document.getElementById(id); }
  /* Each thing this script does is a "step", boxed off on its own: if one fails, it says so in the
     browser's console and the others still run. */
  function step(what, fn){
    try { fn(); } catch (e) { if (window.console && console.warn) console.warn('B6 look: "' + what + '" did not run.', e); }
  }
  /* Run fn(matches) now, and again whenever the screen crosses the given size. */
  function onScreen(query, fn){
    if (!window.matchMedia) return;
    var m = window.matchMedia(query);
    function run(){ fn(m.matches); }
    if (m.addEventListener) m.addEventListener('change', run); else if (m.addListener) m.addListener(run);
    run();
  }
  /* The DTI bar is drawn as three zones. Copy the two limit positions the page already works out
     (its "heads up" mark and its "limit" mark) so the zones change color at exactly those spots. */
  function mirrorMarks(trackId, warnId, maxId){
    var track = byId(trackId), warn = byId(warnId), max = byId(maxId);
    if (!track || !warn || !max || !window.MutationObserver) return;
    function sync(){
      if (warn.style.left) track.style.setProperty('--b6-warn', warn.style.left);
      if (max.style.left)  track.style.setProperty('--b6-max',  max.style.left);
    }
    var mo = new MutationObserver(sync);
    mo.observe(warn, { attributes: true, attributeFilter: ['style'] });
    mo.observe(max,  { attributes: true, attributeFilter: ['style'] });
    sync();
  }
  /* Keep el inside "there" while the screen matches query, and back in its usual place otherwise. */
  function moveOnScreen(query, el, there, beforeThere){
    var home = el.parentNode, next = el.nextSibling;
    onScreen(query, function(matches){
      if (matches) { if (el.parentNode !== there) there.insertBefore(el, beforeThere || null); }
      else if (el.parentNode !== home) home.insertBefore(el, next);
    });
  }

  /* One light theme for everyone: it is always "day" here, and the night/day button is hidden. */
  step('light look only', function(){
    isDayTime = function(){ return true; };
    applyMode(false);
  });

  step('client DTI bar zones', function(){ mirrorMarks('client-thermo-track', 'client-warn-tick', 'client-max-tick'); });
  step('lender DTI bar zones', function(){ mirrorMarks('lender-thermo-bar-wrap', 'lender-warn-tick', 'lender-max-tick'); });

  /* Client, wide screens: two columns, and the numbers column stays in view by itself. So the page's own
     "pin the DTI section to the top" step is undone there the moment it happens. Going back to a narrow
     window puts the pin back if the page still thinks it is pinned. */
  step('client wide layout: no pinning', function(){
    var sec = byId('client-thermo-section'), spacer = byId('client-thermo-spacer');
    if (!sec || !spacer || !window.MutationObserver) return;
    var isWide = false;
    function fixPin(){
      var pinned = sec.classList.contains('is-sticky');
      if (isWide) { if (pinned) sec.classList.remove('is-sticky'); }
      else if (!pinned && parseFloat(spacer.style.height) > 0) sec.classList.add('is-sticky');
    }
    new MutationObserver(fixPin).observe(sec, { attributes: true, attributeFilter: ['class'] });
    onScreen('(min-width: 1000px)', function(matches){ isWide = matches; fixPin(); });
  });

  /* Client, wide screens: the income-and-debts strip moves into the DTI card (left column, always in view). */
  step('client wide layout: income and debts on the left', function(){
    var basis = document.querySelector('.b6-basis'), grid = byId('client-compact-grid');
    if (basis && grid) moveOnScreen('(min-width: 1000px)', basis, grid.parentNode, grid);
  });

  /* Lender, wide and tall enough: the "Generate Client Link" card moves under the numbers on the left,
     so the link button is always within reach. On any smaller screen it stays as step 8. */
  step('lender wide layout: link card on the left', function(){
    var wrap = byId('lender-thermo-wrap'), copyBtn = byId('btn-copy-link');
    var linkCard = copyBtn && copyBtn.closest ? copyBtn.closest('.card') : null;
    if (wrap && linkCard) moveOnScreen('(min-width: 1000px) and (min-height: 760px)', linkCard, wrap, null);
  });

  /* Client tour (Chris, Dec 3, 2026). The "?" button starts a short tour of the real page: each stop dims
     the page, lights up one part, and says a few words about it. It replaces the old 10-page guide, so there
     are no screenshots to keep current, and it always matches the screen it is on and the lender's colors.
     Words never say where a part is ("at the top", "above"), because that differs between phone and computer.
     The lender's first name comes from the page's lender settings, never typed in here. */
  step('client and lender tours', function(){
    if (!byId('client-page')) return;
    var first = 'your loan officer';
    try { first = CONFIG.lender.name.split(' ')[0] || first; } catch (e) {}
    function q(sel){ return document.querySelector(sel); }
    /* the card around one of the client's settings (price, down payment, HOA ...) */
    function cardOf(id){
      var el = byId(id);
      while (el && el.parentNode && el.parentNode.id !== 'client-sliders-section') el = el.parentNode;
      return el && el.parentNode ? el : null;
    }
    var STOPS = [
      { title: 'Your result',
        parts: function(){ return [q('.b6-dti-row'), byId('client-status-badge')]; },
        text: 'The big number is your <b>debt-to-income ratio (DTI)</b>: your new house payment plus your other monthly debts, as a percentage of your monthly income before taxes. The small one counts only the house payment. The loan you’re applying for has DTI limits. <b class="b6-good">Green:</b> Ratios look good! <b class="b6-heads-up">Yellow:</b> DTI is approaching the limit. <b class="b6-over">Red:</b> Give ' + first + ' a call.' },
      { title: 'Your monthly payment',
        parts: function(){ return [byId('client-compact-grid')]; },
        text: 'Your total monthly payment: the loan, taxes, insurance, and any HOA or mortgage insurance. It updates as you go and stays in view while you scroll.' },
      { title: 'What ' + first + ' loaded for you',
        parts: function(){ return [q('.b6-basis')]; },
        text: 'The income and monthly debts shown were calculated for you by ' + first + ' after reviewing the information you submitted. They stay the same no matter which home you look at. Curious how ' + first + ' got these numbers, or something looks off? ' + first + ' is happy to walk you through it.' },
      { title: 'Run the numbers on a home',
        parts: function(){ return [cardOf('client-price'), cardOf('client-down')]; },
        text: 'Set the price and down payment for any home you’re considering, and see what its monthly payment and DTI would look like. Tap <span class="b6-tour-edit"><span class="b6-pen" aria-hidden="true"></span><span class="b6-edit">Edit</span></span> to type an exact number, or a blue <span class="b6-tour-i">i</span> to learn what something means.' },
      { title: 'Use real numbers when you have them',
        parts: function(){ return [cardOf('client-hoa'), cardOf('client-ins-slider')]; },
        text: 'If ' + first + ' already got you an insurance quote, it will show as <b>ACTUAL</b>. Otherwise it’s an estimate (<b>EST</b>). Have the real HOA fee or your own quote? Put it in.' },
      { title: 'Have a specific house in mind?', pad: 10,
        parts: function(){ return [byId('tax-lookup-toggle')]; },
        text: 'Tap here and pick the address from the list to pull that home’s actual tax bill. Full disclosure: in Florida, taxes reset after a home sells, so depending on when it last sold, your bill starting in your second year could be quite different from today’s. Questions? ' + first + ' is happy to walk you through it.' },
      { title: 'Save it or share it',
        parts: function(){ return [byId('btn-save-scenario'), byId('btn-share-scenario')]; },
        text: 'Add your email and a name, then tap <b>Save</b> for a PDF and an emailed summary. <b>Share</b> makes a link to this exact scenario for a spouse, partner or agent.' },
      { title: 'Questions?', pad: 10,
        parts: function(){ return [q('.client-banner-wrap > .b6-cta')]; },
        text: first + ' is one tap away. Call, or start your application when you’re ready.' }
    ];

    /* The lender tour (Chris, Dec 6, 2026): the same tour on the lender screen, LO to LO, following the steps
       in Part 1 (The Borrower) and Part 2 (The House). Each stop lights up a numbered step card. */
    var EDIT = '<span class="b6-tour-edit"><span class="b6-pen" aria-hidden="true"></span><span class="b6-edit">Edit</span></span>';
    function stepCard(n){
      var steps = document.querySelectorAll('#setup-page .card-step');
      for (var i = 0; i < steps.length; i++) if (steps[i].textContent.trim() === String(n)) return steps[i].closest('.card');
      return null;
    }
    var LENDER_STOPS = [
      { title: 'Your DTI, live',
        parts: function(){ return [q('#lender-thermo-wrap .lender-thermo-dti-row'), byId('lender-thermo-bar-wrap')]; },
        text: 'Front-end and back-end DTI with this loan type’s warn and max lines. It stays in view while you work down the steps.' },
      { title: 'My Clients',
        parts: function(){ return [byId('my-clients-card')]; },
        text: 'Save up to 5 borrower profiles and reload them later. Only the borrower is saved, never the house.' },
      { title: 'Loan type',
        parts: function(){ return [stepCard(1)]; },
        text: 'Sets the DTI limits and the mortgage insurance rules.' },
      { title: 'Client financial profile',
        parts: function(){ return [stepCard(2)]; },
        text: 'First names are optional; the link greets them (“Sarah &amp; Mike”). Enter gross monthly income for everyone on the loan combined, and each monthly debt (they add up). The client sees the totals but can’t change them.' },
      { title: 'Term & rate',
        parts: function(){ return [stepCard(3)]; },
        text: 'Term and your quoted rate. The client can switch the term; the rate stays yours. Turn on “Show rate to client” if you want them to see it.' },
      { title: 'Departing property',
        parts: function(){ return [stepCard(4)]; },
        text: 'For a client keeping their current home as a rental. Switch it on to enter the rent and expenses.' },
      /* Mortgage insurance (Dec 6, 2026): its own stop, so the tall FICO grid isn't lit with step 4. Conventional
         lights the step name and the FICO tiers; the other loan types are short, so the whole step. The calculator
         hides this step for conventional with 20%+ down, and then the tour skips it. The words follow the loan type. */
      { title: 'Mortgage insurance',
        parts: function(){
          var c = stepCard(5), conv = byId('conv-pmi');
          if (!c) return [];
          return shown(conv) ? [c.querySelector('.card-title'), conv.querySelector('.field')] : [c];
        },
        text: function(){
          return ({
            FHA: 'FHA’s monthly MIP, worked out from the loan amount. The upfront MIP isn’t in the monthly payment.',
            VA: 'No monthly mortgage insurance on VA. The funding fee isn’t in the monthly payment.',
            USDA: 'USDA’s annual guarantee fee, worked out monthly from the loan amount.'
          })[S.loanType] || 'Conventional under 20% down. Pick the client’s FICO tier, or enter your quote when you have one.';
        } },
      { title: 'Property location',
        parts: function(){ return [stepCard(6)]; },
        text: 'Know the house? Load its address to pull its tax record, and the client’s link opens with it. Otherwise enter the ZIP or county, which unlocks price and down payment.' },
      { title: 'Price, down payment & HOA',
        parts: function(){ return [stepCard(7)]; },
        text: 'Price and down payment are required before you can make a link. The client can change both on their screen.' },
      { title: 'Tax & insurance',
        parts: function(){ return [stepCard(8)]; },
        text: 'Homestead, the tax and insurance estimates, flood and CDD. Tap ' + EDIT + ' when you have real numbers.' },
      { title: 'Generate client link',
        parts: function(){ return [stepCard(9)]; },
        text: 'Copies a private link with everything above. Add the intro message to send it with your client’s numbers.' }
    ];

    var ui = null, list = [], at = 0, opener = null, moving = 0, pinH = 160;   /* pinH: the pinned DTI bar's height, as last seen */
    var wideQ = window.matchMedia ? window.matchMedia('(min-width: 1000px)') : null;
    var sec = byId('client-thermo-section'), spacer = byId('client-thermo-spacer');
    function wide(){ return !!(wideQ && wideQ.matches); }
    function shown(el){ if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
    function partsOf(s){ var p = []; try { p = s.parts(); } catch (e) {} return p.filter(shown); }
    function box(parts){
      var b = { L: Infinity, T: Infinity, R: -Infinity, B: -Infinity };
      parts.forEach(function(el){ var r = el.getBoundingClientRect(); b.L = Math.min(b.L, r.left); b.T = Math.min(b.T, r.top); b.R = Math.max(b.R, r.right); b.B = Math.max(b.B, r.bottom); });
      return b;
    }
    var lbar = byId('lender-thermo-wrap'), lenderTour = false;
    /* the lender screen is the one showing (the client screen is hidden there) */
    function onLenderScreen(){ return shown(byId('setup-page')) && !shown(byId('client-page')); }
    function inDti(el){ return lenderTour ? !!(lbar && lbar.contains(el) && !el.closest('.card')) : !!(sec && sec.contains(el)); }
    function pinned(){ return !lenderTour && !!(sec && sec.classList.contains('is-sticky')); }
    /* on phones the lender DTI bar sticks to the top of the screen as you scroll: its height covers that space
       (during the lender tour the look file lets it scroll away, so this is 0 then; kept as a safety net) */
    function lenderCover(){
      if (!lenderTour || !lbar || wide()) return 0;
      return getComputedStyle(lbar).position === 'sticky' ? lbar.offsetHeight : 0;
    }
    /* where the DTI section starts on the page, pinned or not */
    function dtiTop(){ var ref = pinned() && spacer ? spacer : sec; return ref ? ref.getBoundingClientRect().top + window.scrollY : 0; }
    function el(cls){ return ui.querySelector('.' + cls); }

    function build(){
      ui = document.createElement('div');
      ui.id = 'b6-tour';
      ui.hidden = true;
      ui.innerHTML = '<div class="b6-tour-block"></div><div class="b6-tour-hole"></div>' +
        '<div class="b6-tour-card" role="dialog" aria-modal="true" aria-labelledby="b6-tour-title" tabindex="-1">' +
          '<div class="b6-tour-count"></div><h2 class="b6-tour-title" id="b6-tour-title"></h2><p class="b6-tour-text"></p>' +
          '<div class="b6-tour-row"><button type="button" class="b6-tour-skip">Skip tour</button>' +
          '<span class="b6-tour-go"><button type="button" class="b6-tour-back">Back</button><button type="button" class="b6-tour-next">Next</button></span></div>' +
        '</div>';
      document.body.appendChild(ui);
      el('b6-tour-skip').addEventListener('click', function(){ close(); });
      el('b6-tour-back').addEventListener('click', function(){ go(at - 1); });
      el('b6-tour-next').addEventListener('click', function(){ if (at >= list.length - 1) close(); else go(at + 1); });
    }

    /* Light up the current stop and put the words next to it. Runs again on every scroll and resize. */
    function place(){
      if (!ui || ui.hidden || !list[at]) return;
      if (pinned()) pinH = sec.offsetHeight;
      var s = list[at], parts = partsOf(s), hole = el('b6-tour-hole'), card = el('b6-tour-card');
      var w = window.innerWidth, h = window.innerHeight, pad = s.pad || 8, isWide = wide();
      ui.classList.toggle('is-wide', isWide);
      el('b6-tour-block').classList.toggle('is-dim', !parts.length);
      if (!parts.length) { hole.style.display = 'none'; card.style.left = card.style.top = ''; return; }
      var b = box(parts), H = { L: Math.max(4, b.L - pad), T: b.T - pad, R: Math.min(w - 4, b.R + pad), B: Math.min(h - 4, b.B + pad) };
      hole.style.display = '';
      hole.style.left = H.L + 'px'; hole.style.top = H.T + 'px';
      hole.style.width = (H.R - H.L) + 'px'; hole.style.height = (H.B - H.T) + 'px';
      if (!isWide) { card.style.left = card.style.top = ''; return; }   /* phones: the card sits along the bottom */
      var cw = card.offsetWidth, ch = card.offsetHeight, gap = 20, m = 16;
      function clampY(y){ return Math.max(m, Math.min(y, h - m - ch)); }
      function clampX(x){ return Math.max(m, Math.min(x, w - m - cw)); }
      var spots = [
        { ok: H.R + gap + cw <= w - m, x: H.R + gap, y: clampY(H.T) },
        { ok: H.L - gap - cw >= m, x: H.L - gap - cw, y: clampY(H.T) },
        { ok: H.B + gap + ch <= h - m, x: clampX(H.R - cw), y: H.B + gap },
        { ok: H.T - gap - ch >= m, x: clampX(H.R - cw), y: H.T - gap - ch }
      ];
      /* a small part near the top of the screen (the Call / Apply buttons): words go under it */
      if (H.B - H.T < 150 && H.T < 200) spots.unshift(spots[2]);
      var spot = spots.filter(function(p){ return p.ok; })[0] || { x: w - m - cw, y: h - m - ch };
      card.style.left = spot.x + 'px'; card.style.top = spot.y + 'px';
    }

    /* Scroll so the current stop is in full view and clear of the words. On phones the words sit along the
       bottom for the DTI card, the payment and the Call buttons, which are shown unpinned and in full; for
       everything further down they move to the top, over the small pinned DTI bar (dimmed during the tour
       anyway), which leaves the most room for the part being shown. */
    function bring(tries){
      var s = list[at], parts = partsOf(s);
      if (!parts.length) { place(); return; }
      var allDti = parts.every(inDti);
      if (!wide() && allDti && pinned() && !tries) {   /* back from a later stop: unpin the DTI section first */
        window.scrollTo(0, Math.max(0, dtiTop() - 1));
        setTimeout(function(){ if (ui && !ui.hidden && list[at] === s) bring(1); }, 80);
        return;
      }
      var h = window.innerHeight, card = el('b6-tour-card'), b = box(parts), tall = b.B - b.T, top = b.T + window.scrollY, want;
      if (wide()) {
        ui.classList.remove('is-top');
        if (allDti) { place(); return; }   /* the left column stays in view by itself */
        want = top - Math.max(24, (h - tall) / 2);
      } else if (lenderTour && allDti) {
        ui.classList.remove('is-top');
        want = 0;   /* the lender DTI bar: from the top of the page, with the words along the bottom */
      } else {
        var dtiEnd = lenderTour ? 0 : dtiTop() + (pinned() && spacer ? parseFloat(spacer.style.height) || 0 : (sec ? sec.offsetHeight : 0));
        var ch = card.offsetHeight, pad = s.pad || 8, dtiMax = lenderTour ? Infinity : dtiTop() - 1;
        var lower = !allDti && top >= dtiEnd - 2;   /* further down the page than the DTI section */
        if (lenderTour) pinH = lenderCover();
        /* where the page would scroll with the words at the top or at the bottom, and whether the part then fits */
        function plan(atTop){
          var aTop = atTop ? ch + 24 : 12, aBottom = atTop ? h - 12 : h - ch - 24;
          if (lower) aTop = Math.max(aTop, pinH + 12);   /* the small pinned DTI bar shows there too */
          var y = top - (aTop + Math.max(pad, (aBottom - aTop - tall) / 2));
          if (allDti) y = Math.min(y, dtiMax);
          y = Math.max(0, y);
          return { atTop: atTop, y: y, fits: top - y - pad >= aTop - 12 && top - y + tall + pad <= aBottom + 12 };
        }
        var plans = lower ? [plan(true), plan(false)] : [plan(false), plan(true)];
        var pick = plans[0].fits ? plans[0] : (plans[1].fits ? plans[1] : plans[0]);
        ui.classList.toggle('is-top', pick.atTop);
        want = pick.y;
      }
      window.scrollTo(0, Math.max(0, want));
      /* on phones, once the page has pinned (or unpinned) its DTI bar, nudge the stop into the open space */
      setTimeout(function(){
        if (!ui || ui.hidden || list[at] !== s || wide() || allDti) { place(); return; }
        var c = el('b6-tour-card').getBoundingClientRect(), bb = box(partsOf(s)), hh = window.innerHeight;
        var top2 = ui.classList.contains('is-top');
        var pb = pinned() ? sec.getBoundingClientRect().bottom : (lenderTour ? lenderCover() : 0);
        var aTop = Math.max(pb, top2 ? c.bottom : 0) + 12, aBottom = (top2 ? hh : c.top) - 12;
        var aim = aTop + Math.max(0, (aBottom - aTop - (bb.B - bb.T)) / 2);
        if (Math.abs(bb.T - aim) > 4) window.scrollBy(0, bb.T - aim);
        place();
      }, 80);
      place();
    }

    function go(n){
      at = Math.max(0, Math.min(n, list.length - 1));
      var s = list[at], last = at === list.length - 1;
      el('b6-tour-count').textContent = (at + 1) + ' of ' + list.length;
      el('b6-tour-title').textContent = s.title;
      el('b6-tour-text').innerHTML = typeof s.text === 'function' ? s.text() : s.text;
      el('b6-tour-back').hidden = at === 0;
      el('b6-tour-skip').hidden = last;
      el('b6-tour-next').textContent = last ? (lenderTour ? 'Done' : 'Start exploring') : 'Next';
      ui.classList.toggle('is-wide', wide());
      bring();
      try { el('b6-tour-card').focus({ preventScroll: true }); } catch (e) {}
    }

    function onMove(){
      if (moving) return;
      moving = requestAnimationFrame(function(){ moving = 0; place(); });
    }
    function onKey(e){
      if (!ui || ui.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); el('b6-tour-next').click(); return; }
      if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); go(at - 1); return; }
      if (e.key === 'Tab') {   /* keep the keyboard inside the tour's buttons */
        var btns = Array.prototype.filter.call(ui.querySelectorAll('button'), function(x){ return !x.hidden; });
        var i = btns.indexOf(document.activeElement);
        e.preventDefault();
        btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
      }
    }

    function open(){
      lenderTour = onLenderScreen();
      document.documentElement.classList.toggle('b6-touring-lender', lenderTour);
      list = (lenderTour ? LENDER_STOPS : STOPS).filter(function(s){ return partsOf(s).length; });
      if (!list.length) return false;
      if (!ui) build();
      ui.hidden = false;
      document.documentElement.classList.add('b6-touring');
      window.addEventListener('scroll', onMove, { passive: true });
      window.addEventListener('resize', onMove);
      document.addEventListener('keydown', onKey, true);
      go(0);
      return true;
    }
    /* fromBack: the phone's Back button closed it (the page's own back-button handling calls this) */
    function close(fromBack){
      if (!ui || ui.hidden) return;
      ui.hidden = true;
      document.documentElement.classList.remove('b6-touring');
      document.documentElement.classList.remove('b6-touring-lender');
      window.removeEventListener('scroll', onMove);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('keydown', onKey, true);
      if (fromBack !== true) panelClosedByHand('b6-tour');
      if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
      opener = null;
    }

    /* Start the tour, so the phone's Back button closes it like the page's other panels. If the welcome
       card is still showing, the tour takes its place (no extra Back step). */
    function start(from){
      opener = from || null;
      var ob = byId('client-onboard');
      if (ob && ob.style.display !== 'none') {
        ob.style.display = 'none';
        try { localStorage.setItem('ctc_onboard_seen', new Date().toDateString()); } catch (e) {}
      }
      if (!open()) return;
      if (window.ctcOpenPanel && ctcOpenPanel.name === 'welcome') {
        ctcOpenPanel = { name: 'b6-tour', close: close };
        try { history.replaceState({ ctcPanel: 'b6-tour' }, ''); } catch (e) {}
      } else if (!window.ctcOpenPanel) {
        pushPanel('b6-tour', close);
      }
    }
    window.b6StartTour = start;

    /* The "?" buttons start the tour. Caught on the way down, before the page's own "open the old guide". */
    document.addEventListener('click', function(e){
      var btn = e.target && e.target.closest ? e.target.closest('#help-btn, #help-btn-top') : null;
      if (!btn) return;
      e.stopPropagation();
      e.preventDefault();
      start(btn);
    }, true);
  });

  /* Lender Front-end / Back-end tips: the limits come from the calculator's own DTI settings (Dec 5, 2026). */
  step('lender tips: DTI limits from the settings', function(){
    var th = CONFIG.dtiThresholds, front = [], back = [], none = [];
    Object.keys(th).forEach(function(t){
      var x = th[t];
      if (x.frontWarn == null) none.push(t); else front.push(t + ' ' + x.frontWarn + '%');
      back.push(t + ' ' + x.backWarn + '/' + x.backMax);
    });
    var f = front.join(', ') + (none.length ? '; ' + none.join(', ') + ' none' : '');
    Array.prototype.forEach.call(document.querySelectorAll('.b6-limits-front'), function(e){ e.textContent = f; });
    Array.prototype.forEach.call(document.querySelectorAll('.b6-limits-back'), function(e){ e.textContent = back.join(', '); });
  });

  /* Tip boxes stay on screen (Dec 5, 2026). Every tip box opens centered under its "i"; near a screen edge
     that pushed some off the side (Down payment, Loan term, CDD on phones). When one opens, measure it and
     slide it just enough to keep 12px from both edges; the look file moves its pointer back to the "i". */
  step('tips stay on screen', function(){
    var GAP = 12;
    function fit(tip){
      tip.style.setProperty('--b6-shift', '0px');
      var r = tip.getBoundingClientRect(), w = window.innerWidth, shift = 0;
      if (!r.width) return;
      if (r.left < GAP) shift = GAP - r.left;
      else if (r.right > w - GAP) shift = (w - GAP) - r.right;
      /* keep the pointer inside the box */
      var room = Math.max(0, r.width / 2 - 18);
      shift = Math.max(-room, Math.min(room, shift));
      if (shift) tip.style.setProperty('--b6-shift', Math.round(shift) + 'px');
    }
    var tips = document.querySelectorAll('.tooltip-popup');
    var watch = new MutationObserver(function(list){
      list.forEach(function(m){ if (m.target.classList.contains('visible')) fit(m.target); });
    });
    Array.prototype.forEach.call(tips, function(t){ watch.observe(t, { attributes: true, attributeFilter: ['class'] }); });
    window.addEventListener('resize', function(){
      Array.prototype.forEach.call(document.querySelectorAll('.tooltip-popup.visible'), fit);
    });
  });

  /* Welcome card: the lender's photo and first name, and "Show me around" starts the tour in its place.
     "I'll explore on my own" closes it the page's usual way. If the tour could not start, both just close it. */
  /* Saved-scenario PDF (Dec 6, 2026): the PDF is drawn in the look's fonts (tools/b6-pdf.js). The PDF library
     cannot read the page's web fonts, so the same three fonts are also kept as .ttf files. They are fetched
     quietly when the Save card comes near the screen (the lender screen never shows it), or when someone
     starts filling it in. Until they arrive, or if they never do, the PDF uses its built-in font. */
  step('saved PDF: fonts', function(){
    var save = byId('btn-save-scenario');
    if (!save || !window.fetch || !window.btoa || !window.Promise || !window.Uint8Array) return;
    var files = { regular: 'dm-sans-latin-400-normal', bold: 'dm-sans-latin-700-normal', display: 'bricolage-grotesque-latin-800-normal' };
    var asked = false;
    function load(){
      if (asked) return;
      asked = true;
      var got = {};
      Promise.all(Object.keys(files).map(function(k){
        return fetch('/dti-calculator/fonts/' + files[k] + '.ttf').then(function(r){
          if (!r.ok) throw new Error('font file ' + r.status);
          return r.arrayBuffer();
        }).then(function(buf){
          var a = new Uint8Array(buf), s = '';
          for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
          got[k] = btoa(s);
        });
      })).then(function(){ window.b6PdfFonts = got; }).catch(function(){ asked = false; });
    }
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function(entries){
        for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) { io.disconnect(); load(); return; }
      }, { rootMargin: '800px 0px' });
      io.observe(save);
    }
    ['save-email', 'save-label', 'save-address'].forEach(function(id){ var f = byId(id); if (f) f.addEventListener('focus', load); });
  });

  step('client welcome', function(){
    var ob = byId('client-onboard'), go = byId('client-onboard-next'), solo = byId('b6-ob-explore');
    if (!ob || !go) return;
    var photo = ob.querySelector('.b6-ob-photo'), head = document.querySelector('.client-banner-wrap img');
    if (photo && head && head.src) photo.src = head.src;
    try {
      var loFirst = CONFIG.lender.name.split(' ')[0];
      if (loFirst) Array.prototype.forEach.call(ob.querySelectorAll('.b6-lo-first'), function(x){ x.textContent = loFirst; });
    } catch (e) {}
    var letThrough = false;
    document.addEventListener('click', function(e){
      if (!go.contains(e.target)) return;
      if (letThrough || !window.b6StartTour) { letThrough = false; return; }
      e.stopPropagation();
      e.preventDefault();
      window.b6StartTour(null);
    }, true);
    if (solo) solo.addEventListener('click', function(){ letThrough = true; go.click(); });
  });
})();
</script>
</body>`);

const target = path.join(ROOT, 'b6', 'index.html');
const v = (src.match(/version:\s*'([0-9.]+)'/) || [])[1];
if (process.argv.includes('--check')) {
  // Check only, write nothing: is the saved test page exactly what this script would build right now?
  const saved = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
  if (saved === out) { console.log(`b6/index.html is current (built from preview v${v})`); process.exit(0); }
  console.error('b6/index.html is OUT OF DATE: preview/index.html or the B6 files changed since it was built.\nFix: run  node tools/make-b6.js  and commit b6/index.html.');
  process.exit(1);
}
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, out);
console.log(`b6/index.html written from preview v${v} (${out.length - src.length} characters added)`);
