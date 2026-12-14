/* ============================================================
   Builds the "Save Scenario" email in the B6 look: email/scenario-email-b6.html  (Chris, Dec 6, 2026)

     node tools/make-email.js           writes the file
     node tools/make-email.js --check   changes nothing; says whether the saved file is current

   NOT IN USE YET. Today's emails still use email/scenario-email-template.html. This file only becomes
   an email once (1) the email service (tax-worker.js) fills in the new blanks listed below and
   (2) Chris pastes the built file into EmailJS. tools/check-email.js checks the design on every change.

   The look: navy header with the round photo, the DTI card and sky-blue payment box like the screen
   and the PDF, a "Reopen your scenario" button, then the payment breakdown beside the loan details
   (two columns on a computer, one on a phone), the tax note, a "Questions?" button and the small print.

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

   Dark mode (Chris's phone, Dec 6, 2026): the Gmail app on iPhone recolors every email in dark mode.
   - The DTI bar's three colors carry meaning, so each one is also painted as a one-color "gradient",
     which Gmail leaves alone. If a mail app drops that, the plain colors still show.
   - The navy header (Chris chose "try to keep it navy"): only in Gmail, a small style block paints the
     header navy the same way and wraps its words in two blend layers that undo Gmail's recoloring of
     white words. Both come from that one style block, so if a mail app or EmailJS drops it, the header
     simply gets the same recoloring as the rest of the email and stays readable. The photo sits outside
     the blend layers (they would recolor it). White words stay white; colored words can't be protected
     this way (Chris's phone showed the sky-blue brand letters turning peach, punch 5).
   - The brand line (Chris, Dec 12, 2026: "White in Gmail"): in Gmail only, light and dark, its words are
     all white. Other mail apps keep the sky-blue letters. Comes from the same style block.
   - The "Reopen your scenario" button (Chris, Dec 12, 2026: "keep it navy", punch 6): only in Gmail, the
     same style block paints it navy and wraps its words in the same two blend layers as the header. If the
     block is dropped, the button gets Gmail's usual recoloring (pale, dark words) and stays readable.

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
// Blanks the email service has to add (step 2). lender_email is already filled in today.
const SERVICE_BLANKS = [
  // the lender, from the service's own settings (never from the browser)
  'lender_name', 'lender_first', 'lender_title', 'lender_company', 'lender_nmls',
  'lender_phone', 'lender_phone_display', 'lender_email', 'lender_site', 'lender_site_url',
  'lender_tagline', 'brand_start', 'brand_mid', 'brand_end', 'photo_url',
  // the status, chosen by the service from the status the page sent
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

// The look's colors (the same values as the calculator page's b6-skin style block and its saved PDF).
const INK = '#13213F', SKY = '#9CD3FF', PALE = '#DCE9F7', PANEL = '#EEF3F9', LINE = '#C3CEDD';
const MUTED = '#4F5A73', FAINT = '#5B6780', GROUND = '#F4F7FB';
// The DTI colors are the same for every lender.
const ZONE_OK = '#27AE60', ZONE_WARN = '#F5B041', ZONE_OVER = '#E74C3C', OVER_BG = '#FDF0F0', OVER_INK = '#C0392B';
const FONT = 'Arial,Helvetica,sans-serif';
const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

const blank = (name) => '{{' + name + '}}';
const only = (name, html) => '{{#' + name + '}}' + html + '{{/' + name + '}}';
const unless = (name, html) => '{{^' + name + '}}' + html + '{{/' + name + '}}';

// The small tags: an outlined "EST" for an estimate, a solid navy tag for a firm number.
const TAG = 'display:inline-block;font-size:9px;line-height:13px;font-weight:bold;letter-spacing:0.6px;padding:0 5px;border-radius:4px;';
const TAG_END = 'vertical-align:middle;margin-left:5px;';
const EST = `<span style="${TAG}border:1px solid ${LINE};background-color:#FFFFFF;color:${MUTED};${TAG_END}">EST</span>`;
const firm = (word) => `<span style="${TAG}border:1px solid ${INK};background-color:${INK};color:#FFFFFF;${TAG_END}">${word}</span>`;

// One row: a label on the left, its value on the right. "total" is the navy row, "flag" the pale red one.
function row(label, value, kind) {
  let bg = PANEL, labelInk = MUTED, valueInk = INK, labelWeight = 'normal', size = '13px', pad = '9px 12px';
  if (kind === 'total') { bg = INK; labelInk = '#FFFFFF'; valueInk = '#FFFFFF'; labelWeight = 'bold'; size = '14px'; pad = '11px 12px'; }
  if (kind === 'flag') { bg = OVER_BG; labelInk = OVER_INK; valueInk = OVER_INK; }
  return `<div style="padding-bottom:4px;"><table ${TABLE} bgcolor="${bg}" style="background-color:${bg};border-radius:7px;"><tr>`
    + `<td style="padding:${pad};font-family:${FONT};font-size:${size};line-height:1.3;font-weight:${labelWeight};color:${labelInk};">${label}</td>`
    + `<td align="right" style="padding:${pad};font-family:${FONT};font-size:${size};line-height:1.3;font-weight:bold;color:${valueInk};white-space:nowrap;">${value}</td>`
    + '</tr></table></div>';
}
const heading = (text) => `<div style="font-family:${FONT};font-size:15px;line-height:1.3;font-weight:bold;color:${INK};padding-bottom:6px;border-bottom:1px solid ${LINE};margin-bottom:8px;">${text}</div>`;

// Chris's wording (the same as the PDF). An actual tax figure is not called an estimate.
const TAX_NOTE = `<div style="font-family:${FONT};font-size:11px;line-height:1.5;color:${FAINT};padding-top:4px;">`
  + unless('tax_actual', 'Property tax is an estimate. Depending on when the home last sold, a new owner&rsquo;s second-year bill can be quite different.')
  + only('tax_actual', 'Depending on when the home last sold, a new owner&rsquo;s second-year property tax bill can be quite different.')
  + ` Ask ${blank('lender_first')} about it.</div>`;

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

const loan = heading('Loan details')
  + row('Loan Type', blank('loan_type'))
  + row('Purchase Price', blank('purchase_price'))
  + row('Down Payment', blank('down_payment'))
  + row('Loan Term', blank('term'))
  + unless('hide_rate', row('Interest Rate', blank('rate')));

const location = heading('Location &amp; tax')
  + row('County', blank('county'))
  + row('Mill Rate', blank('mill_rate'))
  + row('Homestead Exemption', blank('homestead'));

const rental = only('show_rental', '<div style="padding-top:14px;">' + heading('Current home (becoming a rental)')
  + row('Gross Monthly Rent', blank('gross_rent'))
  + row('Rental Shortfall', blank('rental_shortfall')) + '</div>');

// Each column is half the width while there is room for two, and the full width when there is not.
// (No phone-only rules needed, which many mail apps would ignore.) Outlook on Windows gets a plain two-cell table.
// A one-color "gradient": Gmail's dark mode recolors plain background colors but leaves these alone.
const lock = (c) => `background-color:${c};background-image:linear-gradient(${c},${c});`;
const COLUMN = 'display:inline-block;vertical-align:top;min-width:50%;max-width:100%;width:calc((480px - 100%) * 480);';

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
<title>Your saved scenario</title>
<style>
/* Gmail only ("u + .body" matches only inside Gmail). Keeps the header navy in Gmail's dark mode. */
u + .body .gmail-navy { background-image: linear-gradient(${INK}, ${INK}); }
u + .body .gmail-screen { background: #000000; mix-blend-mode: screen; }
u + .body .gmail-difference { background: #000000; mix-blend-mode: difference; }
/* Gmail only: the brand line all white (Gmail turns colored words a wrong tint in dark mode). */
u + .body .gmail-white { color: #FFFFFF !important; }
</style>
</head>
<body class="body" style="margin:0;padding:0;background-color:${GROUND};">
<div style="margin:0;padding:0;background-color:${GROUND};">
<table ${TABLE} bgcolor="${GROUND}" style="background-color:${GROUND};">
<tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;border-radius:18px;font-family:${FONT};color:${INK};">

  <!-- HEADER -->
  <tr><td class="gmail-navy" bgcolor="${INK}" style="background-color:${INK};border-radius:18px 18px 0 0;padding:20px 18px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td width="80" valign="middle">
        <img src="${blank('photo_url')}" width="66" height="66" alt="${blank('lender_name')}" style="display:block;width:66px;height:66px;border:0;border-radius:50%;">
      </td>
      <td valign="middle" style="font-family:${FONT};">
        <div class="gmail-screen"><div class="gmail-difference">
        <div class="gmail-white" style="font-size:13px;line-height:1.3;font-weight:bold;color:${SKY};">${blank('brand_start')}<span style="color:#FFFFFF;">${blank('brand_mid')}</span>${blank('brand_end')}</div>
        <div style="font-size:22px;line-height:1.25;font-weight:bold;color:#FFFFFF;">Housing Payment Calculator</div>
        <div style="font-size:12px;line-height:1.5;font-weight:bold;color:#FFFFFF;padding-top:4px;"><span style="white-space:nowrap;">${blank('lender_name')} &bull;</span> <span style="white-space:nowrap;">${blank('lender_title')}</span></div>
        <div style="font-size:11px;line-height:1.5;color:${PALE};"><span style="white-space:nowrap;">${blank('lender_company')} &bull;</span> <span style="white-space:nowrap;">NMLS# ${blank('lender_nmls')}</span></div>
        <div style="font-size:11px;line-height:1.5;color:${PALE};"><a href="tel:${blank('lender_phone')}" style="color:${PALE};text-decoration:none;white-space:nowrap;">${blank('lender_phone_display')}</a> &bull; <a href="${blank('lender_site_url')}" style="color:${PALE};text-decoration:none;white-space:nowrap;">${blank('lender_site')}</a></div>
        <div style="font-size:11px;line-height:1.5;color:${PALE};"><a href="mailto:${blank('lender_email')}" style="color:${PALE};text-decoration:none;white-space:nowrap;">${blank('lender_email')}</a></div>
        </div></div>
      </td>
    </tr></table>
  </td></tr>

  <!-- SCENARIO NAME, ADDRESS, DATE, WHO IT IS FOR -->
  <tr><td style="padding:22px 22px 0;font-family:${FONT};">
    <div style="font-size:22px;line-height:1.25;font-weight:bold;color:${INK};">${blank('scenario_label')}</div>
    <div style="font-size:12px;line-height:1.5;color:${MUTED};padding-top:4px;">${blank('property_address')}</div>
    <div style="font-size:12px;line-height:1.5;color:${MUTED};"><span style="white-space:nowrap;">Prepared by ${blank('lender_name')} &bull;</span> <span style="white-space:nowrap;">${blank('prepared_date')}</span></div>
    ${only('client_names', `<div style="font-size:12px;line-height:1.5;color:${MUTED};">For: ${blank('client_names')}</div>`)}
  </td></tr>

  <!-- DTI CARD: the big back-end number, front-end beside it, the bar, the status -->
  <tr><td style="padding:16px 22px 0;">
    <table ${TABLE} style="border:1px solid ${LINE};border-radius:16px;"><tr><td style="padding:18px 18px 16px;font-family:${FONT};">
      <table ${TABLE}><tr>
        <td valign="bottom" style="font-family:${FONT};">
          <div style="font-size:10px;line-height:1.4;font-weight:bold;letter-spacing:1.4px;color:${MUTED};">BACK-END DTI</div>
          <div style="font-size:40px;line-height:1.1;font-weight:bold;color:${INK};">${blank('back_dti')}</div>
        </td>
        <td valign="bottom" align="right" style="font-family:${FONT};">
          <div style="font-size:10px;line-height:1.4;font-weight:bold;letter-spacing:1.4px;color:${MUTED};">FRONT-END DTI</div>
          <div style="font-size:20px;line-height:1.5;font-weight:bold;color:${INK};">${blank('front_dti')}</div>
        </td>
      </tr></table>
      ${unless('hide_bar', `<table ${TABLE} style="margin-top:12px;"><tr>
        <td width="${blank('bar_pos')}%" style="font-size:1px;line-height:1px;">&nbsp;</td>
        <td style="font-family:${FONT};font-size:11px;line-height:14px;font-weight:bold;color:${INK};white-space:nowrap;">&#9660; You: ${blank('back_dti')}</td>
      </tr></table>
      <table ${TABLE} style="margin-top:2px;"><tr>
        <td width="${blank('bar_ok')}%" height="10" bgcolor="${ZONE_OK}" style="${lock(ZONE_OK)}border-radius:5px 0 0 5px;font-size:1px;line-height:1px;">&nbsp;</td>
        <td width="${blank('bar_warn')}%" height="10" bgcolor="${ZONE_WARN}" style="${lock(ZONE_WARN)}font-size:1px;line-height:1px;">&nbsp;</td>
        <td width="${blank('bar_over')}%" height="10" bgcolor="${ZONE_OVER}" style="${lock(ZONE_OVER)}border-radius:0 5px 5px 0;font-size:1px;line-height:1px;">&nbsp;</td>
      </tr></table>
      <div style="font-size:11px;line-height:1.5;color:${FAINT};padding-top:7px;">${blank('loan_type')} back-end DTI limits: approaching at ${blank('dti_warn')}%, maximum ${blank('dti_max')}%</div>`)}
      <div style="margin-top:12px;background-color:${blank('status_bg')};color:${blank('status_ink')};font-size:14px;line-height:1.3;font-weight:bold;text-align:center;padding:10px 12px;border-radius:999px;">${blank('status_words')}</div>
      ${only('pdf_note', `<div style="margin-top:10px;padding:9px 12px;border-radius:10px;background-color:#FFF6E4;border:1px solid #E8A317;font-size:12px;line-height:1.45;font-weight:bold;color:#8C5200;">${blank('pdf_note')}</div>`)}
    </td></tr></table>
  </td></tr>

  <!-- TOTAL MONTHLY HOUSING PAYMENT, in the sky-blue box -->
  <tr><td style="padding:12px 22px 0;">
    <table ${TABLE} bgcolor="${SKY}" style="background-color:${SKY};border-radius:16px;"><tr>
      <td style="padding:16px 18px;font-family:${FONT};font-size:11px;line-height:1.4;font-weight:bold;letter-spacing:1.2px;color:${INK};">TOTAL MONTHLY HOUSING PAYMENT</td>
      <td align="right" style="padding:16px 18px;font-family:${FONT};font-size:26px;line-height:1.1;font-weight:bold;color:${INK};white-space:nowrap;">${blank('housing_payment')}</td>
    </tr></table>
  </td></tr>

  <!-- REOPEN YOUR SCENARIO (only when the link was saved) -->
  <tr><td align="center" style="padding:0 22px;font-family:${FONT};">${only('reopen_url', `
    <div style="padding-top:18px;"><a class="gmail-navy" href="${blank('reopen_url')}" style="display:inline-block;background-color:${INK};color:#FFFFFF;font-family:${FONT};font-size:15px;line-height:1.2;font-weight:bold;text-decoration:none;padding:13px 30px;border-radius:999px;"><span class="gmail-screen" style="display:inline-block;"><span class="gmail-difference" style="display:inline-block;">Reopen your scenario</span></span></a></div>
    ${only('link_until', `<div style="font-size:11px;line-height:1.5;color:${FAINT};padding-top:7px;">Link works until ${blank('link_until')}</div>`)}
  `)}</td></tr>

  <!-- PAYMENT BREAKDOWN beside LOAN DETAILS and LOCATION: two columns on a computer, one on a phone -->
  <tr><td style="padding:22px 14px 0;font-size:0;line-height:0;">
    <!--[if mso]><table ${TABLE}><tr><td width="50%" valign="top"><![endif]-->
    <div style="${COLUMN}"><div style="padding:0 8px 16px;">${breakdown}</div></div>
    <!--[if mso]></td><td width="50%" valign="top"><![endif]-->
    <div style="${COLUMN}"><div style="padding:0 8px;">${loan}<div style="padding-top:14px;">${location}</div>${rental}</div></div>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr>

  <!-- QUESTIONS? -->
  <tr><td align="center" style="padding:20px 22px 0;">
    <a href="tel:${blank('lender_phone')}" style="display:inline-block;background-color:#FFFFFF;color:${INK};font-family:${FONT};font-size:14px;line-height:1.2;font-weight:bold;text-decoration:none;padding:11px 24px;border-radius:999px;border:2px solid ${INK};">Questions? Call ${blank('lender_first')}: ${blank('lender_phone_display')}</a>
  </td></tr>

  <!-- SMALL PRINT -->
  <tr><td style="padding:20px 22px 22px;">
    <div style="border-top:1px solid ${LINE};padding-top:12px;font-family:${FONT};font-size:11px;line-height:1.6;color:${FAINT};">Rate, payment estimates, and qualification figures are subject to change and do not constitute a loan commitment. Contact ${blank('lender_first')} for current pricing and a formal pre-approval. &bull; Equal Housing Opportunity${only('lender_tagline', ` &bull; ${blank('lender_tagline')}`)}</div>
  </td></tr>

</table>
</td></tr>
</table>
</div>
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
