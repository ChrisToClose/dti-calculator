/* ============================================================
   Checks on the B6 test page (Chris, Dec 1, 2026). Runs by itself on GitHub whenever
   preview/index.html, tools/ or b6/ change (see .github/workflows/b6-check.yml), and by hand:

     node tools/check-b6.js

   1. b6/index.html is exactly what tools/make-b6.js would build right now.
      (It is a built copy of the preview page. If preview changes and nobody rebuilds, the test
      page quietly falls behind. This catches that.)
   2. The startup steps are independent: with the first one broken on purpose, the later ones still run.

   This never blocks a publish to live. It only protects the test page.
   When the B6 look moves into the preview page for real, this file and b6/ go away.
   ============================================================ */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
function report(ok, what, detail) { console.log((ok ? '  ok    ' : '  FAIL  ') + what + (detail ? '\n          ' + detail : '')); if (!ok) failed++; }

(async () => {
  // 1. Is the saved test page current?
  const r = spawnSync(process.execPath, [path.join(__dirname, 'make-b6.js'), '--check'], { encoding: 'utf8' });
  report(r.status === 0, 'b6/index.html matches a fresh build', r.status === 0 ? '' : (r.stderr || r.stdout || '').trim().split('\n').join('\n          '));

  // 2. Break the first startup step on purpose; the later steps must still run.
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
    const html = fs.readFileSync(path.join(ROOT, 'b6', 'index.html'), 'utf8');
    const marker = '<script id="b6-boot">';
    if (!html.includes(marker)) throw new Error('the B6 startup script is missing from b6/index.html');
    const broken = html.replace(marker, '<script>applyMode = function(){ throw new Error("broken on purpose by check-b6"); };</script>\n' + marker);
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      return u.host === 'localhost' && u.pathname === '/b6/' ? route.fulfill({ status: 200, contentType: 'text/html', body: broken }) : route.abort();
    });
    await page.goto('http://localhost/b6/');
    await page.waitForTimeout(1200);
    const linkCardOnLeft = await page.evaluate(() => {
      const btn = document.getElementById('btn-copy-link'); const card = btn && btn.closest('.card');
      return !!card && card.parentNode.id === 'lender-thermo-wrap';
    });
    report(linkCardOnLeft, 'a broken startup step does not stop the later ones', linkCardOnLeft ? '' : 'the lender link card never moved to the left column');
  } finally { await browser.close(); }

  console.log(failed ? `\n${failed} B6 check(s) failed` : '\nB6 checks passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('B6 checks could not run:', e.message); process.exit(1); });
