# White label: everything that has to be swappable

Started Dec 5, 2026. The calculator will be offered to other loan officers, so anything that is
Chris's (his name, photo, NMLS #, contact details, brand, colors) has to be easy to swap for theirs.
This list names every swappable item and where it shows, and says which ones already swap.

## The rule for all new work

New words, buttons and pages never type Chris's details in directly. They read them from the
**lender settings** (`CONFIG.lender` in the page): the welcome card, the tour, the color key, the
client "i" tips and the saved-scenario PDF (test page) already work this way. `tools/check-b6.js`
enforces it: it renames the lender to "Pat Example" and fails if a new part still says "Chris", or
if the client screen shows more typed-in "Chris" than it does today (11).

The full rewiring of the older parts happens once, in **Stage 5**, when the new look moves into the
real calculator. Doing it on the test page first would mean doing it twice.

## The swappable items

| Item | Chris's value today | Swaps already? |
|---|---|---|
| Full name | Chris Greenidge | In the lender settings; most of the page doesn't read it yet |
| First name in sentences ("Call Chris") | Chris | New parts yes; older wording no |
| Title | Senior Loan Officer | In the lender settings |
| Company | American Pacific Mortgage | In the lender settings |
| NMLS # | 2073018 | In the lender settings |
| Phone | 727.642.1374 | In the lender settings |
| Email (Email button, copy of every saved scenario) | cgreenidge@apmortgage.com | In the lender settings and the email helper |
| Account that sends the scenario emails | sold@christoclose.com (EmailJS) | No: set in the email helper and EmailJS |
| Website | christoclose.com | In the lender settings |
| Apply Now link | christoclose.com | In the lender settings |
| Instagram | @ChrisToClose | In the lender settings |
| Brand name and logo wording | ChrisToClose (logo shows "To" in a second color) | No |
| Headshot | Built into the page; also `email/headshot.jpg`, `tools/b6-headshot.jpg` | No (the new email's round photo is made from any photo by `tools/make-email-photo.py`) |
| Colors | Blues and navy | Yes: one block at the top of the `b6-skin` style block in the calculator page (the green / yellow / red DTI colors stay the same for everyone) |
| Link preview (title, words, picture) | "ChrisToClose Home Calculator", `og-image-b6-1200x630.png` on the preview page since v9.1.1 (made from `tools/og-image/og-image-b6.html`: change the name, title, company, NMLS # and photo per LO); client short links get theirs from `calc-worker.js` DEFAULT_IMAGE (still the old `og-image-1200x630-3.png` until publish day) | No |
| Web address | calc.christoclose.com | No (each lender's own address, or a shared one) |
| Disclaimer, Equal Housing and copyright lines | "Contact Chris for current pricing…", "© ChrisToClose" | No |
| Lender PIN | Chris's own | Already per lender: a secret in Cloudflare |

## Where Chris's details show today (not yet swappable)

**Client screen**
- Header: headshot, "ChrisToClose's" logo, "Chris Greenidge • Senior Loan Officer", "American Pacific Mortgage • NMLS# 2073018"
- Buttons: Call Chris (phone), Email Chris, Apply Now (website)
- "These numbers were calculated by Chris…" under income and debts
- "You're all set — Chris loaded your numbers", "Chris put these numbers together on…"
- The disclaimer ("Contact Chris for current pricing…") and the footer (name, NMLS #, ChrisToClose)
- The over-the-limit badge ("contact Chris to explore options"), mortgage insurance notes ("Chris's quote")
- "Help Chris find your tax rate", "This rental estimate was provided by Chris"

**Lender screen**
- Footer: name, NMLS #, company, phone, ChrisToClose.com, copyright
- The lender tax tip ("ask Chris to run a Year 2 estimate")

**Saved-scenario PDF**
- Since the B6 look moved into the calculator (preview v9.0.0, Dec 14, 2026; on live once published) these come from the lender settings: name, title, company, NMLS #, phone, email, website, "Prepared by …", "Give … a call" and "Contact … for current pricing". The photo and the "ChrisToClose's" brand line are read from the page's own header, so they change when the header does.
- Still typed in: the file name ending "-ChrisToClose.pdf", and "Equal Housing Opportunity • Proud to be Employee Owned" (company wording)
- The PDF's fonts (`fonts/*.ttf`) and colors belong to the look, not to a lender

**Saved-scenario email** (`email/scenario-email-template.html`, `tax-worker.js`)
- Name, title, phone in the header and the Call button; "Prepared by Chris Greenidge"
- Error messages ("contact Chris directly")
- The new design in the B6 look (`email/scenario-email-b6.html`, built by `tools/make-email.js`, Dec 6, 2026;
  not in use yet) types in nothing of Chris's: name, title, company, NMLS #, phone, email, website, brand,
  photo address and the company tagline ("Proud to be Employee Owned") are blanks the email service fills
  from its lender settings. "Equal Housing Opportunity" is typed in because every lender needs it.
  `tools/check-email.js` renames the lender and fails if anything of Chris's still shows.
- Its round photo, `email/headshot-b6.png`, is a file per lender: `python3 tools/make-email-photo.py their-photo.jpg`
- The email service fills those blanks from one lender block, `LENDER` in `tax-worker.js` (Dec 6, 2026): name,
  title, company, NMLS #, phone, website, tagline, brand line, photo address and the calculator's address (where
  the email's "Reopen your scenario" button goes). The lender's email is `EMAILJS_SETTINGS.lenderEmail`.
  `tests/worker.test.mjs` fails if the block ever says something different from the page's `CONFIG.lender`.
  Still typed in the service: "Chris" in its error messages.

**Share message and link preview**
- "Chris set this up for us", "ChrisToClose's Housing Payment Calculator"
- The page's preview title and words, and `calc-worker.js` (the preview for short links)

**Built into the page (B6 look)**
- The headshot (from `tools/b6-headshot.jpg`) and the "Chris<span>To</span>Close" logo split
