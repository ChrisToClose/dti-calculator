# Builds privacy/index.html and terms/index.html from the pieces in this folder (Dec 12, 2026).
# Run from anywhere: python3 tools/legal/build_legal.py
import base64, html, os
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
head = base64.b64encode(open(REPO + '/tools/b6-headshot.jpg', 'rb').read()).decode()
E = html.escape
CSS = open(HERE + '/legal.css').read()
TEMPLATE = open(HERE + '/legal-template.html').read()
def page(title, desc, body):
    return (TEMPLATE.replace('__TITLE__', E(title)).replace('__DESC__', E(desc)).replace('__CSS__', CSS)
            .replace('__HEAD__', head).replace('__BODY__', body))
def rows(items):
    out = ['  <div class="rows">']
    for what, who, how in items:
        out.append('    <div class="row"><h3>%s</h3><p><b>Who handles it</b>%s</p><p><b>How long it is kept</b>%s</p></div>' % (E(what), E(who), E(how)))
    out.append('  </div>')
    return '\n'.join(out)
privacy = open(HERE + '/privacy-body.html').read().replace('__ROWS__', rows([
 ("Your estimate's numbers, behind your private link", "Cloudflare, the calculator's hosting provider.", "Up to 90 days. Then the link stops working and the numbers are deleted. A link you share ends when your original link ends."),
 ("Up to 5 client files your loan officer saves", "Cloudflare, locked behind the loan officer's PIN.", "Until the loan officer removes them."),
 ("Your Save Scenario email", "EmailJS, the email sending service, and Microsoft, which runs the sold@christoclose.com mailbox it is sent from. A copy goes to Chris at American Pacific Mortgage.", "Copies stay in the inboxes they were sent to."),
 ("Your email address, for sending limits", "Cloudflare, stored only as a scrambled one-way code that cannot be turned back into your address.", "About 1 to 2 days."),
 ("Addresses typed into the property tax lookup", "County property appraiser websites; Realie, a property data service, for counties without a direct county lookup; and Google, for address suggestions. The calculator's server makes these requests, so these services see the server, not your device.", "Lookup answers are kept up to 30 days so the same address loads faster."),
 ("The PDF summary", "Made on your own device and never sent to us.", "On your device, until you delete it."),
 ("The human check when you tap Share", "Cloudflare Turnstile, which reads signals from your browser to tell people from automated programs.", "Under Cloudflare's privacy policy."),
 ("Visit counts and page speed", "Cloudflare Web Analytics, which uses no cookies.", "Under Cloudflare's privacy policy."),
 ("A note that you have seen the welcome card", "Your own browser.", "Until you clear your browser data."),
]))
terms = open(HERE + '/terms-body.html').read()
open(REPO + '/privacy/index.html', 'w').write(page('Privacy Policy', 'How the ChrisToClose Housing Payment Calculator uses, shares and keeps your information.', privacy))
open(REPO + '/terms/index.html', 'w').write(page('Terms of Use', 'Terms for using the ChrisToClose Housing Payment Calculator: estimates only, not a loan offer.', terms))
print('ok')
