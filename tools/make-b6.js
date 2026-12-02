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

// Welcome cards (first visit): their words were colored for a navy card. Name each colored word so the
// B6 styles can give it a color that reads on a white card.
name('', '<strong style="color:var(--yellow);">', 'Housing Payment Calculator</strong>', 'b6-hl');
name('', '<strong style="color:var(--yellow);">', '?</strong> button anytime', 'b6-hl');
name('', '<strong style="color:#fff;">', 'LIVE</strong>', 'b6-strong');
name('', '<strong style="color:#27ae60;">', 'Green</strong>', 'b6-word-good');
name('', '<strong style="color:#f39c12;">', 'Yellow</strong>', 'b6-word-heads-up');
name('', '<strong style="color:#e74c3c;">', 'Red</strong>', 'b6-word-over');
// Help guide
name('', '<div style="background:var(--navy);padding:20px 20px 16px;display:flex;align-items:center;justify-content:space-between;">', '\n      <div>\n        <div style="font-size:13px;font-weight:800;color:var(--yellow);text-transform:uppercase;letter-spacing:0.07em;">Help Guide</div>', 'b6-help-head');
name('', '<div style="font-size:13px;font-weight:800;color:var(--yellow);text-transform:uppercase;letter-spacing:0.07em;">', 'Help Guide</div>', 'b6-help-title');
name('', '<div style="font-size:15px;font-weight:700;color:#fff;margin-top:2px;">', 'How to use your calculator', 'b6-help-sub');

name('', '<div style="border:3px solid #F5A623;border-radius:12px;overflow:hidden;margin:0 0 14px;background:#eef1f6;line-height:0;">', '', 'b6-help-shot');

// Welcome card 3 ("Never feel lost") showed a red question-mark emoji. It now shows the real help button:
// a navy circle with a white "?", so the card shows people exactly what to tap. (Chris, Dec 1, 2026)
const redQ = '<div style="font-size:42px;margin-bottom:12px;">&#10067;</div>';
once(out, redQ);
out = out.replace(redQ, () => '<div class="b6-qmark" aria-hidden="true">?</div>');

// Help guide wording. The words live in the page's script, so each change is an exact, once-only swap.
// (b) "pinned at the top" is only true on a phone. On a wide screen the numbers stay on the left, so the
//     words "at the top" are wrapped and the B6 styles hide them there. (Chris: "pinned" not "at top" on desktop)
const pinnedLine = 'It stays pinned at the top as you scroll, so you can watch it move.';
once(out, pinnedLine);
out = out.replace(pinnedLine, () => 'It stays pinned<span class="b6-narrow-only"> at the top</span> as you scroll, so you can watch it move.');

// (c) The "3. Loan term" page is taken out (Chris: it seems unneeded), and the pages after it move up a number.
const termPage = `    {
      title:'3. Loan term',
      img:'05-term.jpg',
      body:'Tap 30, 25, 20 or 15 years. Shorter terms pay the home off faster but raise the monthly payment.',
    },
`;
once(out, termPage);
out = out.replace(termPage, '');
for (const [from, to] of [["title:'4. HOA fee'", "title:'3. HOA fee'"], ["title:'5. Homeowners insurance'", "title:'4. Homeowners insurance'"], ["title:'6. Property tax'", "title:'5. Property tax'"]]) {
  once(out, from);
  out = out.replace(from, to);
}

// (d) "Share with someone": the heads-up about income and debts is taken out. Chris: it reads as scary, and
//     people only share this with someone close.
const shareWarning = ` <strong>Heads up:</strong> the link includes your income and debts — only share it with people you trust.',`;
once(out, shareWarning);
out = out.replace(shareWarning, () => `',`);

// (e) Last page, Call Chris button: the phone was an emoji, which draws dark on the navy button and is hard
//     to make out. It is now the same light blue phone as the Call Chris button at the top of the page.
const darkPhone = `font-weight:700;font-size:15px;">&#128222; Call Chris</a>'`;
once(out, darkPhone);
out = out.replace(darkPhone, () => `font-weight:700;font-size:15px;"><span class="b6-cta-icon" aria-hidden="true">\u260E</span> Call Chris</a>'`);

// Help guide pictures (checked after the wording changes above, so a removed page's picture is not asked for):
// the B6 page uses its own set, retaken in the new look (b6/help-img/, made by
// tools/make-b6-help-shots.js). The live and preview pages keep using help-img/.
const helpFolder = `var HELP_IMG = 'https://christoclose.github.io/dti-calculator/help-img/';`;
once(out, helpFolder);
out = out.replace(helpFolder, () => `var HELP_IMG = 'https://christoclose.github.io/dti-calculator/b6/help-img/';`);
const helpSizes = JSON.parse(fs.readFileSync(path.join(ROOT, 'b6', 'help-img', 'sizes.json'), 'utf8'));
const sizesRe = /var HELP_IMG_SIZE = \{[^}]*\};/g;
if ((out.match(sizesRe) || []).length !== 1) throw new Error('make-b6: expected the help picture sizes once in preview/index.html');
// every picture the guide asks for must exist in the new set
const asked = [...new Set((out.match(/img2?:'([^']+\.jpg)'/g) || []).map((m) => m.split("'")[1]))];
const missing = asked.filter((f) => !helpSizes[f] || !fs.existsSync(path.join(ROOT, 'b6', 'help-img', f)));
if (!asked.length || missing.length) throw new Error('make-b6: the help guide asks for pictures that are not in b6/help-img/: ' + (missing.join(', ') || '(none found in the guide)') + '. Run tools/make-b6-help-shots.js');
out = out.replace(sizesRe, () => 'var HELP_IMG_SIZE = ' + JSON.stringify(helpSizes) + ';');

// The little "i" pictured in the welcome card and the help guide: it now matches the real blue "i" buttons,
// and the words beside it say "blue" instead of "yellow". (The only wording change in the B6 look.)
const oldI = 'yellow <span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:var(--yellow);color:var(--navy);font-size:9px;font-weight:800;vertical-align:middle;">i</span>';
if (out.split(oldI).length - 1 !== 2) throw new Error(`make-b6: expected the "yellow i" wording twice (welcome card and help guide), found ${out.split(oldI).length - 1}`);
out = out.split(oldI).join(oldI.replace('yellow <span ', 'blue <span class="b6-i" '));

// 2b. The header: Chris's new headshot (tools/b6-headshot.jpg), and the "To" in ChrisToClose's wrapped so it can be navy.
//     The saved-scenario PDF draws this same photo, so it gets the new one too.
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
