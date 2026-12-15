/* ============================================================
   Builds the "Save Scenario" email in the B6 look: email/scenario-email-b6.html  (Chris, Dec 6, 2026)

     node tools/make-email.js           writes the file
     node tools/make-email.js --check   changes nothing; says whether the saved file is current

   WHERE IT IS USED: only Saves from the preview page (the EmailJS template "Calculator email TEST (B6)";
   tax-worker.js picks it for page 'preview'). Live Saves still use email/scenario-email-template.html until
   publish day. tools/check-email.js checks the design on every change.

   THE LOOK (Chris, Dec 15, 2026: "Dark blue, white text", then "can this part on sides be guaranteed white?",
   then "lets build it"): a dark navy panel down the middle of a white page. Inside it, dark blue cards with
   white words: the header with the round photo, the scenario name, the DTI card with its green / yellow / red
   bar and the status, the bright blue total payment, the "Reopen your scenario" button, the payment breakdown,
   the loan details, a "Questions?" button and the small print. One column on every screen.

   WHY DARK CARDS: the Gmail app on iPhone recolors every email in dark mode (light colors turn dark, dark
   words turn light). Chris saw the white-card version turn "a strange dark mud grey" (Dec 14). White words
   on dark colors are the one combination that can be held still in Gmail, so the whole email is built that way:
   - Every color behind words comes from a Gmail-only class in the style block that repaints it as a one-color
     "gradient", which Gmail leaves alone. The white sides (class gm-white) are held the same way.
   - Every word sits inside two blend layers (gmail-screen and gmail-difference) that undo Gmail's recoloring of
     the words. Words are white or plain gray (no tint), because tinted words come out the wrong color
     (Chris's phone, Dec 12: the sky-blue brand letters turned peach).
   - Both come from the one style block on purpose: if a mail app or EmailJS drops it, Gmail recolors the
     colors AND the words together, so everything stays readable (just not navy).
   - The DTI bar's three colors and the status pill's color are written as one-color gradients right on the
     piece (no class), because their colors carry meaning.
   - Gmail and Apple Mail turn addresses and phone numbers into blue links; a style rule keeps those the
     same color as the words around them.
   - Apple Mail and Outlook are told the email is "light only" (they may still darken the empty white sides;
     nothing is lost if they do).

   Why it is written this way:
   - Tables and a style on every piece, because mail apps ignore most modern page code.
   - Every background color is written as "background-color" plus the old bgcolor attribute. Every mail
     app keeps those; some sending tools drop the short "background" form.
   - Standard fonts only (Arial). Mail apps block custom fonts.
   - Nothing about one lender is typed in. Name, phone, photo, brand and company tagline are blanks
     the email service fills from its own lender settings (see docs/WHITE-LABEL.md). "Equal Housing
     Opportunity" is typed in because every lender needs it.
   - The photo is its own file with the sky ring drawn OUTSIDE the photo and see-through corners:
     email/headshot-b6.png, made by tools/make-email-photo.py (another lender runs it on their own photo).
     It sits outside the blend layers (they would recolor it).

   A blank is a name inside double curly braces. Three kinds are used, all understood by EmailJS:
     plain blank            the value, made safe for a web page
     "only when" block      shown only when the value is not empty
     "unless" block         shown only when the value is empty
   A switch (for example hide_flood) is "1" for on and empty for off.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const OUT = path.resolve(__dirname, '..', 'email', 'scenario-email-b6.html');

// Blanks the page already sends today (tax-worker.js passes them through).
const PAGE_BLANKS = [
  'scenario_label', 'property_address', 'client_names', 'prepared_date',
  'loan_type', 'purchase_price', 'down_payment', 'rate', 'term', 'county', 'mill_rate', 'homestead',
  'monthly_pi', 'monthly_tax', 'monthly_ins', 'flood', 'hoa', 'cdd', 'pmi',
  'gross_rent', 'rental_shortfall', 'housing_payment', 'other_debts', 'total_obligations',
  'front_dti', 'back_dti', 'bar_ok', 'bar_warn', 'bar_over', 'bar_pos', 'dti_warn', 'dti_max',
  'pdf_note',   // the lender flag line: "Assumes Car paid off before closing ... Without that, back-end DTI is ..." (Dec 13, 2026)
];
// Blanks the email service adds (tax-worker.js, emailDetails). lender_email is filled in for every design.
const SERVICE_BLANKS = [
  // the lender, from the service's own settings (never from the browser)
  'lender_name', 'lender_first', 'lender_title', 'lender_company', 'lender_nmls',
  'lender_phone', 'lender_phone_display', 'lender_email', 'lender_site', 'lender_site_url',
  'lender_tagline', 'brand_start', 'brand_mid', 'brand_end', 'photo_url',
  // the status, chosen by the service from the status the page sent (this look uses status_ink as the pill's color)
  'status_words', 'status_bg', 'status_ink',
  // switch: "1" hides the DTI bar (no DTI could be worked out, so there is nothing to mark)
  'hide_bar',
  // switches: "1" hides a row that has nothing in it
  'hide_flood', 'hide_hoa', 'hide_cdd', 'hide_pmi', 'hide_shortfall', 'hide_rate',
  // switch: "1" shows the "Current home (becoming a rental)" part
  'show_rental',
  // switches for the small tags beside tax, insurance and mortgage insurance (at most one per row)
  'tax_est', 'tax_actual', 'ins_est', 'ins_actual', 'mi_est', 'mi_quoted',
  // the saved link and the day it stops working (both empty when the link could not be saved)
  'reopen_url', 'link_until',
];

// The look's colors. Blues for the cards (the same family as the calculator page's navy), plain grays for words.
// BRIGHT (the Reopen button) is a touch darker than the Dec 15 mockup's #2F7DE1 so its white words pass 4.5:1.
const NAVY = '#13213F', CARD = '#1E3A5F', ROW = '#264A73', TOTAL = '#2F6FB5', BRIGHT = '#2A73D6', PANEL = '#0D1830';
const WHITE = '#FFFFFF', SOFT = '#DADADA', DIM = '#C4C4C4', FAINT = '#ADADAD', SKY = '#9CD3FF';
// The DTI colors are the same for every lender. FLAG: the rental shortfall row. NOTE: the paid-off flag box.
const ZONE_OK = '#27AE60', ZONE_WARN = '#F5B041', ZONE_OVER = '#E74C3C', FLAG = '#C0392B', NOTE = '#8C5200';
const FONT = 'Arial,Helvetica,sans-serif';
const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

const blank = (name) => '{{' + name + '}}';
const only = (name, html) => '{{#' + name + '}}' + html + '{{/' + name + '}}';
const unless = (name, html) => '{{^' + name + '}}' + html + '{{/' + name + '}}';

// Words, held white (or gray) in Gmail's dark mode by the two blend layers.
const hold = (inner) => `<div class="gmail-screen"><div class="gmail-difference">${inner}</div></div>`;
function words(text, size, o) {
  o = o || {};
  return `<div style="font-family:${FONT};font-size:${size}px;line-height:${o.lh || 1.35};font-weight:${o.normal ? 'normal' : 'bold'};`
    + `color:${o.ink || WHITE};text-align:${o.align || 'left'};${o.extra || ''}">${text}</div>`;
}
// A colored block. "cls" is the Gmail-only class that holds its color (see the style block).
const card = (cls, color, inner, pad, radius) => `<table ${TABLE} class="${cls}" bgcolor="${color}" style="background-color:${color};`
  + `border-radius:${radius || 16}px;"><tr><td style="padding:${pad || '18px'};">${inner}</td></tr></table>`;
// A one-color "gradient" written on the piece itself: Gmail leaves it alone whatever happens to the style block.
const lock = (c) => `background-color:${c};background-image:linear-gradient(${c},${c});`;

// The small tags after a label: "EST" in gray for an estimate, a white word for a firm number.
const EST = `<span style="font-size:10px;letter-spacing:0.6px;color:${FAINT};">&nbsp;&middot;&nbsp;EST</span>`;
const firm = (word) => `<span style="font-size:10px;letter-spacing:0.6px;color:${WHITE};font-weight:bold;">&nbsp;&middot;&nbsp;${word}</span>`;

// One row: a label on the left, its value on the right. "total" is the navy row, "flag" the red one.
// Values may wrap: with a paid-off debt the page sends "$1,100 (assumes paid off: Car)", too long for one line on a phone.
function row(label, value, kind) {
  let cls = 'gm-row', bg = ROW, ink = SOFT, normal = true, size = 13, pad = '9px 12px';
  if (kind === 'total') { cls = 'gm-navy'; bg = NAVY; ink = WHITE; normal = false; size = 14; pad = '11px 12px'; }
  if (kind === 'flag') { cls = 'gm-flag'; bg = FLAG; ink = WHITE; }
  return `<div style="padding-top:5px;"><table ${TABLE} class="${cls}" bgcolor="${bg}" style="background-color:${bg};border-radius:8px;"><tr>`
    + `<td style="padding:${pad};">${hold(words(label, size, { ink, normal, lh: 1.3 }))}</td>`
    + `<td align="right" style="padding:${pad};">${hold(words(value, size, { align: 'right', lh: 1.3 }))}</td>`
    + '</tr></table></div>';
}
const heading = (text, top) => `<div style="padding-top:${top || 0}px;">${hold(words(text, 15))}</div>`;

// Chris's wording (the same as the PDF). An actual tax figure is not called an estimate.
const TAX_NOTE = '<div style="padding-top:8px;">' + hold(words(
  unless('tax_actual', 'Property tax is an estimate. Depending on when the home last sold, a new owner&rsquo;s second-year bill can be quite different.')
  + only('tax_actual', 'Depending on when the home last sold, a new owner&rsquo;s second-year property tax bill can be quite different.')
  + ` Ask ${blank('lender_first')} about it.`, 11, { ink: DIM, normal: true, lh: 1.5 })) + '</div>';

const breakdown = heading('Monthly payment breakdown')
  + row('Principal &amp; Interest', blank('monthly_pi'))
  + row('Property Tax' + only('tax_est', EST) + only('tax_actual', firm('ACTUAL')), blank('monthly_tax'))
  + row('Home Insurance' + only('ins_est', EST) + only('ins_actual', firm('ACTUAL')), blank('monthly_ins'))
  + unless('hide_flood', row('Flood Insurance', blank('flood')))
  + unless('hide_hoa', row('HOA', blank('hoa')))
  + unless('hide_cdd', row('Community Fee (CDD)', blank('cdd')))
  + unless('hide_pmi', row('Mortgage Insurance' + only('mi_est', EST) + only('mi_quoted', firm('QUOTED')), blank('pmi')))
  + row('Total Housing Payment', blank('housing_payment'), 'total')
  + row('Other Monthly Debts', blank('other_debts'))
  + unless('hide_shortfall', row('Rental Property Shortfall', blank('rental_shortfall'), 'flag'))
  + row('Total Monthly Obligations', blank('total_obligations'), 'total')
  + TAX_NOTE;

const details = heading('Loan details')
  + row('Loan Type', blank('loan_type'))
  + row('Purchase Price', blank('purchase_price'))
  + row('Down Payment', blank('down_payment'))
  + row('Loan Term', blank('term'))
  + unless('hide_rate', row('Interest Rate', blank('rate')))
  + heading('Location &amp; tax', 16)
  + row('County', blank('county'))
  + row('Mill Rate', blank('mill_rate'))
  + row('Homestead Exemption', blank('homestead'))
  + only('show_rental', heading('Current home (becoming a rental)', 16)
    + row('Gross Monthly Rent', blank('gross_rent'))
    + row('Rental Shortfall', blank('rental_shortfall')));

// A button: the whole colored pill is the link.
const button = (cls, color, href, text) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" class="${cls}" bgcolor="${color}" `
  + `style="background-color:${color};border-radius:999px;"><tr><td style="border-radius:999px;">`
  + `<a href="${href}" style="display:block;padding:13px 30px;color:${WHITE};text-decoration:none;">${hold(words(text, 15, { align: 'center', lh: 1.2 }))}</a>`
  + '</td></tr></table>';

// The DTI card: the big back-end number, front-end beside it, the bar, the status, the paid-off flag.
const dtiCard = card('gm-card', CARD,
  `<table ${TABLE}><tr>
        <td valign="bottom">${hold(words('BACK-END DTI', 10, { ink: DIM, lh: 1.4, extra: 'letter-spacing:1.4px;' }) + words(blank('back_dti'), 40, { lh: 1.1 }))}</td>
        <td valign="bottom" align="right">${hold(words('FRONT-END DTI', 10, { ink: DIM, lh: 1.4, align: 'right', extra: 'letter-spacing:1.4px;' }) + words(blank('front_dti'), 20, { lh: 1.5, align: 'right' }))}</td>
      </tr></table>
      ${unless('hide_bar', `<table ${TABLE} style="margin-top:12px;"><tr>
        <td width="${blank('bar_pos')}%" style="font-size:1px;line-height:1px;">&nbsp;</td>
        <td style="white-space:nowrap;">${hold(words('&#9660; You: ' + blank('back_dti'), 11, { lh: 1.3, extra: 'white-space:nowrap;' }))}</td>
      </tr></table>
      <table ${TABLE} style="margin-top:3px;"><tr>
        <td width="${blank('bar_ok')}%" height="10" bgcolor="${ZONE_OK}" style="${lock(ZONE_OK)}border-radius:5px 0 0 5px;font-size:1px;line-height:1px;">&nbsp;</td>
        <td width="${blank('bar_warn')}%" height="10" bgcolor="${ZONE_WARN}" style="${lock(ZONE_WARN)}font-size:1px;line-height:1px;">&nbsp;</td>
        <td width="${blank('bar_over')}%" height="10" bgcolor="${ZONE_OVER}" style="${lock(ZONE_OVER)}border-radius:0 5px 5px 0;font-size:1px;line-height:1px;">&nbsp;</td>
      </tr></table>
      <div style="padding-top:8px;">${hold(words(blank('loan_type') + ' back-end DTI limits: approaching at ' + blank('dti_warn') + '%, maximum ' + blank('dti_max') + '%', 11, { ink: DIM, normal: true, lh: 1.5 }))}</div>`)}
      <div style="padding-top:12px;"><table ${TABLE} class="gm-status" bgcolor="${blank('status_ink')}" style="${lock(blank('status_ink'))}border-radius:999px;"><tr><td style="padding:10px 12px;">${hold(words(blank('status_words'), 14, { align: 'center', lh: 1.3 }))}</td></tr></table></div>
      ${only('pdf_note', `<div style="padding-top:10px;">${card('gm-note', NOTE, hold(words(blank('pdf_note'), 12, { lh: 1.45 })), '9px 12px', 10)}</div>`)}`);

function build() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<!-- ============================================================
  "Save Scenario" email in the B6 look. Built by tools/make-email.js: change that file, not this one.
  To use it: paste this whole file into EmailJS, Email Templates, (the template), Content, "Edit Content" (code view).
  The blanks in double curly braces are filled in by the email service (tax-worker.js).
  The round photo is its own file, email/headshot-b6.png; the service gives its web address.
  ============================================================ -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Your saved scenario</title>
<style>
:root { color-scheme: light only; supported-color-schemes: light only; }
/* Gmail only ("u + .body" matches only inside Gmail): each color as a one-color gradient, which Gmail's dark mode leaves alone. */
u + .body .gm-white { background-image: linear-gradient(${WHITE}, ${WHITE}); }
u + .body .gm-panel { background-image: linear-gradient(${PANEL}, ${PANEL}); }
u + .body .gmail-navy { background-image: linear-gradient(${NAVY}, ${NAVY}); }
u + .body .gm-navy { background-image: linear-gradient(${NAVY}, ${NAVY}); }
u + .body .gm-card { background-image: linear-gradient(${CARD}, ${CARD}); }
u + .body .gm-row { background-image: linear-gradient(${ROW}, ${ROW}); }
u + .body .gm-total { background-image: linear-gradient(${TOTAL}, ${TOTAL}); }
u + .body .gm-button { background-image: linear-gradient(${BRIGHT}, ${BRIGHT}); }
u + .body .gm-flag { background-image: linear-gradient(${FLAG}, ${FLAG}); }
u + .body .gm-note { background-image: linear-gradient(${NOTE}, ${NOTE}); }
/* Gmail only: the two blend layers that undo Gmail's recoloring of white and gray words. */
u + .body .gmail-screen { background: #000000; mix-blend-mode: screen; }
u + .body .gmail-difference { background: #000000; mix-blend-mode: difference; }
/* Gmail only: the brand line all white (Gmail turns colored words a wrong tint in dark mode). */
u + .body .gmail-white { color: #FFFFFF !important; }
/* Addresses and phone numbers that Gmail or Apple Mail turn into links keep the color of the words around them. */
u + .body a { color: inherit !important; text-decoration: none !important; }
a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font-size: inherit !important; font-family: inherit !important; font-weight: inherit !important; line-height: inherit !important; }
</style>
</head>
<body class="body" style="margin:0;padding:0;background-color:${WHITE};">
<table ${TABLE} class="gm-white" bgcolor="${WHITE}" style="background-color:${WHITE};">
<tr><td align="center" style="padding:16px 6px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="gm-panel" bgcolor="${PANEL}" style="width:100%;max-width:600px;background-color:${PANEL};border-radius:22px;">
<tr><td style="padding:10px;">
<table ${TABLE}>

  <!-- HEADER: the photo, the brand, the lender -->
  <tr><td class="gmail-navy" bgcolor="${NAVY}" style="background-color:${NAVY};border-radius:18px;padding:20px 18px;">
    <table ${TABLE}><tr>
      <td width="80" valign="middle">
        <img src="${blank('photo_url')}" width="66" height="66" alt="${blank('lender_name')}" style="display:block;width:66px;height:66px;border:0;border-radius:50%;">
      </td>
      <td valign="middle">${hold(
        `<div class="gmail-white" style="font-family:${FONT};font-size:13px;line-height:1.3;font-weight:bold;color:${SKY};">${blank('brand_start')}<span style="color:${WHITE};">${blank('brand_mid')}</span>${blank('brand_end')}</div>`
        + words('Housing Payment Calculator', 22, { lh: 1.25 })
        + words(`<span style="white-space:nowrap;">${blank('lender_name')} &bull;</span> <span style="white-space:nowrap;">${blank('lender_title')}</span>`, 12, { lh: 1.5, extra: 'padding-top:4px;' })
        + words(`<span style="white-space:nowrap;">${blank('lender_company')} &bull;</span> <span style="white-space:nowrap;">NMLS# ${blank('lender_nmls')}</span>`, 11, { ink: SOFT, normal: true, lh: 1.5 })
        + words(`<a href="tel:${blank('lender_phone')}" style="color:${SOFT};text-decoration:none;white-space:nowrap;">${blank('lender_phone_display')}</a> &bull; <a href="${blank('lender_site_url')}" style="color:${SOFT};text-decoration:none;white-space:nowrap;">${blank('lender_site')}</a>`, 11, { ink: SOFT, normal: true, lh: 1.5 })
        + words(`<a href="mailto:${blank('lender_email')}" style="color:${SOFT};text-decoration:none;white-space:nowrap;">${blank('lender_email')}</a>`, 11, { ink: SOFT, normal: true, lh: 1.5 }))}
      </td>
    </tr></table>
  </td></tr>

  <!-- SCENARIO NAME, ADDRESS, DATE, WHO IT IS FOR -->
  <tr><td style="padding-top:12px;">${card('gm-card', CARD, hold(
    words(blank('scenario_label'), 22, { lh: 1.25 })
    + words(blank('property_address'), 12, { ink: SOFT, normal: true, lh: 1.5, extra: 'padding-top:4px;' })
    + words(`<span style="white-space:nowrap;">Prepared by ${blank('lender_name')} &bull;</span> <span style="white-space:nowrap;">${blank('prepared_date')}</span>`, 12, { ink: SOFT, normal: true, lh: 1.5 })
    + only('client_names', words('For: ' + blank('client_names'), 12, { ink: SOFT, normal: true, lh: 1.5 }))))}</td></tr>

  <!-- DTI CARD -->
  <tr><td style="padding-top:12px;">${dtiCard}</td></tr>

  <!-- TOTAL MONTHLY HOUSING PAYMENT -->
  <tr><td style="padding-top:12px;">${card('gm-total', TOTAL, `<table ${TABLE}><tr>
      <td valign="middle">${hold(words('TOTAL MONTHLY HOUSING PAYMENT', 11, { lh: 1.4, extra: 'letter-spacing:1.2px;' }))}</td>
      <td valign="middle" align="right" style="white-space:nowrap;padding-left:10px;">${hold(words(blank('housing_payment'), 26, { lh: 1.1, align: 'right', extra: 'white-space:nowrap;' }))}</td>
    </tr></table>`, '16px 18px')}</td></tr>

  <!-- REOPEN YOUR SCENARIO (only when the link was saved). The "only when" blocks sit INSIDE the cell: between table
       rows, a browser moves them out of the table (EmailJS's own preview showed them above the header). -->
  <tr><td align="center">${only('reopen_url', `<div style="padding-top:18px;">${button('gm-button', BRIGHT, blank('reopen_url'), 'Reopen your scenario')}</div>`
    + only('link_until', `<div style="padding-top:7px;">${hold(words('Link works until ' + blank('link_until'), 11, { ink: FAINT, normal: true, align: 'center', lh: 1.5 }))}</div>`))}</td></tr>

  <!-- MONTHLY PAYMENT BREAKDOWN -->
  <tr><td style="padding-top:18px;">${card('gm-card', CARD, breakdown)}</td></tr>

  <!-- LOAN DETAILS, LOCATION AND TAX, CURRENT HOME -->
  <tr><td style="padding-top:12px;">${card('gm-card', CARD, details)}</td></tr>

  <!-- QUESTIONS? -->
  <tr><td align="center" style="padding-top:18px;">${button('gm-card', CARD, 'tel:' + blank('lender_phone'), `Questions? Call ${blank('lender_first')}: ${blank('lender_phone_display')}`)}</td></tr>

  <!-- SMALL PRINT -->
  <tr><td style="padding:18px 8px 8px;">${hold(words(`Rate, payment estimates, and qualification figures are subject to change and do not constitute a loan commitment. Contact ${blank('lender_first')} for current pricing and a formal pre-approval. &bull; Equal Housing Opportunity${only('lender_tagline', ` &bull; ${blank('lender_tagline')}`)}`, 11, { ink: FAINT, normal: true, lh: 1.6 }))}</td></tr>

</table>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

module.exports = { build, PAGE_BLANKS, SERVICE_BLANKS, OUT };

if (require.main === module) {
  const fresh = build();
  if (process.argv.includes('--check')) {
    const saved = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
    if (saved === fresh) { console.log('email/scenario-email-b6.html is current.'); process.exit(0); }
    console.error(saved === null
      ? 'email/scenario-email-b6.html is missing. Run: node tools/make-email.js'
      : 'email/scenario-email-b6.html is out of date. Run: node tools/make-email.js');
    process.exit(1);
  }
  fs.writeFileSync(OUT, fresh);
  console.log('Wrote email/scenario-email-b6.html (' + fresh.length + ' characters).');
}
