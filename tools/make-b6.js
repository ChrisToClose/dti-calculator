/* ============================================================
   Builds the B6 test page (Chris, Dec 1, 2026).

     node tools/make-b6.js

   Takes preview/index.html exactly as it is, adds the B6 look (tools/b6-skin.css)
   and switches night mode off, and writes b6/index.html. That page is served at
   calc.christoclose.com/b6/ — a place to try the new look with real links.
   It never changes preview/index.html or index.html, and nothing links to it.
   Run it again whenever the preview page changes, so the test page stays current.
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

// 1. The look goes last in <head>, so it wins over the page's own styles
once(out, '</head>');
out = out.replace('</head>', () => `<meta name="robots" content="noindex, nofollow">
<link rel="preload" href="/dti-calculator/fonts/bricolage-grotesque-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/dti-calculator/fonts/dm-sans-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/dti-calculator/fonts/dm-sans-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<style id="b6-skin">
${skin}</style>
</head>`);

// 2. A banner like the preview one, so this page is never mistaken for the real calculator
const previewBanner = '<div id="preview-banner"';
once(out, previewBanner);
out = out.replace(previewBanner, () => `<div id="b6-banner" style="background:#13213F;color:#fff;font:700 13px/1.4 'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;text-align:center;padding:8px 12px;">
  B6 TEST LOOK &mdash; not the live calculator. Don't send this link to clients.
</div>
` + previewBanner);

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
/* B6 test look: one light theme for everyone. It is always "day" here, and the night/day button is hidden. */
isDayTime = function(){ return true; };
applyMode(false);
/* The DTI bar is drawn as three zones. Copy the two limit positions the page already works out
   (its "heads up" mark and its "limit" mark) so the zones change color at exactly those spots. */
(function(){
  var track = document.getElementById('client-thermo-track');
  var warn = document.getElementById('client-warn-tick'), max = document.getElementById('client-max-tick');
  if (!track || !warn || !max || !window.MutationObserver) return;
  function sync(){
    if (warn.style.left) track.style.setProperty('--b6-warn', warn.style.left);
    if (max.style.left)  track.style.setProperty('--b6-max',  max.style.left);
  }
  var mo = new MutationObserver(sync);
  mo.observe(warn, { attributes: true, attributeFilter: ['style'] });
  mo.observe(max,  { attributes: true, attributeFilter: ['style'] });
  sync();
})();
/* Wide screens show two columns, and the numbers column stays in view by itself.
   So the page's own "pin the DTI section to the top" step is undone there the moment it happens.
   Going back to a narrow window puts the pin back if the page still thinks it is pinned. */
(function(){
  var sec = document.getElementById('client-thermo-section'), spacer = document.getElementById('client-thermo-spacer');
  if (!sec || !spacer || !window.matchMedia || !window.MutationObserver) return;
  var wide = window.matchMedia('(min-width: 1000px)');
  function fix(){
    var pinnedInside = parseFloat(spacer.style.height) > 0;
    if (wide.matches) { if (sec.classList.contains('is-sticky')) sec.classList.remove('is-sticky'); }
    else if (pinnedInside && !sec.classList.contains('is-sticky')) sec.classList.add('is-sticky');
  }
  new MutationObserver(fix).observe(sec, { attributes: true, attributeFilter: ['class'] });
  if (wide.addEventListener) wide.addEventListener('change', fix); else if (wide.addListener) wide.addListener(fix);
  fix();
})();
/* The income-and-debts strip. It gets a name the B6 styles can find, and on wide screens it moves into
   the DTI card (left column, always in view). On narrow screens it goes back to its usual spot. */
(function(){
  var spacer = document.getElementById('client-thermo-spacer'), sec = document.getElementById('client-thermo-section');
  var grid = document.getElementById('client-compact-grid'), chips = document.getElementById('client-chips');
  if (!spacer || !sec || !grid || !chips) return;
  var basis = chips.parentNode, inner = grid.parentNode, home = spacer.parentNode;
  if (basis.parentNode !== home) return;
  basis.classList.add('b6-basis');
  if (!window.matchMedia) return;
  var wide = window.matchMedia('(min-width: 1000px)');
  function place(){
    if (wide.matches) { if (basis.parentNode !== inner) inner.insertBefore(basis, grid); }
    else if (basis.parentNode !== home) home.insertBefore(basis, spacer.nextSibling);
  }
  if (wide.addEventListener) wide.addEventListener('change', place); else if (wide.addListener) wide.addListener(place);
  place();
})();
/* Lender screen: the same three-zone DTI bar. Copy its two limit positions from the page's own marks. */
(function(){
  var track = document.getElementById('lender-thermo-bar-wrap');
  var warn = document.getElementById('lender-warn-tick'), max = document.getElementById('lender-max-tick');
  if (!track || !warn || !max || !window.MutationObserver) return;
  function sync(){
    if (warn.style.left) track.style.setProperty('--b6-warn', warn.style.left);
    if (max.style.left)  track.style.setProperty('--b6-max',  max.style.left);
  }
  var mo = new MutationObserver(sync);
  mo.observe(warn, { attributes: true, attributeFilter: ['style'] });
  mo.observe(max,  { attributes: true, attributeFilter: ['style'] });
  sync();
})();
/* Lender screen, wide and tall enough: the "Generate Client Link" card moves under the numbers on the left,
   so the link button is always within reach. On any smaller screen it goes back to its place as step 8. */
(function(){
  var wrap = document.getElementById('lender-thermo-wrap'), btn = document.getElementById('btn-copy-link');
  if (!wrap || !btn || !window.matchMedia) return;
  var card = btn.closest ? btn.closest('.card') : null; if (!card) return;
  var home = card.parentNode, after = card.nextSibling;
  var roomy = window.matchMedia('(min-width: 1000px) and (min-height: 760px)');
  function place(){
    if (roomy.matches) { if (card.parentNode !== wrap) wrap.appendChild(card); }
    else if (card.parentNode !== home) home.insertBefore(card, after);
  }
  if (roomy.addEventListener) roomy.addEventListener('change', place); else if (roomy.addListener) roomy.addListener(place);
  place();
})();
</script>
</body>`);

fs.mkdirSync(path.join(ROOT, 'b6'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'b6', 'index.html'), out);
const v = (src.match(/version:\s*'([0-9.]+)'/) || [])[1];
console.log(`b6/index.html written from preview v${v} (${out.length - src.length} characters added)`);
