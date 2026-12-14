  /* ============================================================
     CLIENT: GENERATE PDF, in the B6 look (Chris, Dec 6, 2026)
     This whole block comes from tools/b6-pdf.js. tools/make-b6.js puts it in place of the page's
     own PDF drawing. It only changes how the saved PDF looks: every figure on it is the same
     "params" the email gets, and no number is worked out here.

     The page, top to bottom: a navy header (photo, brand, lender), the scenario name, the DTI
     card and the sky-blue payment box like the screen, then two columns: the monthly payment
     breakdown beside the loan details and the location. A QR code and the disclaimer sit along
     the bottom. It is always one page: a long scenario (flood, HOA, CDD, a rental) gets smaller rows.
     Under the breakdown: a short note that property tax can change in a new owner's second year.
     Property tax, insurance and conventional mortgage insurance carry the screen's EST / ACTUAL tags.

     Tappable: the QR code and the words beside it open the scenario; the header's phone number,
     email and website call, write and visit. Under those words: how long the link works.

     White label: the lender's name, title, company, NMLS, phone, email and website are read from
     CONFIG.lender; the brand line and the photo come from the page's own header.
     ============================================================ */
  /* The EST / ACTUAL tags (Dec 6, 2026) are read from the screen's own tags, so the PDF and the email can never
     disagree with the screen. Mortgage insurance is tagged for conventional PMI only: QUOTED when it is the lender's
     quote (the screen's word), EST otherwise. FHA, VA and USDA carry no tag, as on the screen. */
  function b6ScreenTags(params){
    function screenTag(id, allowed){
      var el = document.getElementById(id), t = el && el.style.display !== 'none' ? el.textContent.trim() : '';
      return allowed.indexOf(t) >= 0 ? t : '';
    }
    return {
      tax: screenTag('client-tax-badge', ['EST', 'ACTUAL']),
      ins: screenTag('client-ins-badge', ['EST', 'ACTUAL']),
      mi: CS.loanType === 'CONV' && params.pmi !== 'None' ? (screenTag('cbr-pmi-badge', ['EST', 'QUOTED']) || 'EST') : '',
    };
  }
  /* What the email service gets (Dec 6, 2026): the page's fields plus the tags, read at the tap like the PDF's.
     The service turns them into the new email's tags; the current email design ignores them. */
  function b6EmailParams(params){
    var out = {}, k, t = b6ScreenTags(params);
    for (k in params) if (Object.prototype.hasOwnProperty.call(params, k)) out[k] = params[k];
    out.tax_tag = t.tax; out.ins_tag = t.ins; out.mi_tag = t.mi;
    return out;
  }
  function triggerClientPrint(result, params){
    if(typeof window.jspdf === 'undefined' && typeof jsPDF === 'undefined'){
      /* jsPDF not loaded — fallback to print */
      var w = window.open('','_blank');
      if(w){ var pre = w.document.createElement('pre'); pre.textContent = JSON.stringify(params,null,2); w.document.body.appendChild(pre); w.print(); }
      return;
    }
    /* The look's fonts arrive a moment after the page (see "saved PDF: fonts" in the startup script).
       Not here yet, or not usable? The PDF is drawn with its built-in font instead, so Save never fails for that. */
    var fonts = window.b6PdfFonts;
    if (!(fonts && fonts.regular && fonts.bold && fonts.display)) fonts = null;
    try { drawScenarioPdf(result, params, fonts); }
    catch (e) {
      if (!fonts) throw e;
      if (window.console && console.warn) console.warn('Saved PDF: the look\'s fonts could not be used; drawn with the built-in font.', e);
      drawScenarioPdf(result, params, null);
    }
  }

  function drawScenarioPdf(result, params, F){
    var jsPDFLib = (typeof window.jspdf !== 'undefined') ? window.jspdf.jsPDF : jsPDF;
    /* compress: the file's insides are packed, which makes it several times smaller to text or email */
    var doc = new jsPDFLib({ orientation:'portrait', unit:'mm', format:'letter', compress: true });
    var ok = !!(result && !result.error);
    var isOver = ok && result.overallStatus === 'over';
    var isWarn = ok && result.overallStatus === 'warn';

    /* The look's colors (tools/b6-skin.css) */
    var ink = [19,33,63], blue = [31,95,191], sky = [156,211,255], pale = [220,233,247];
    var panel2 = [238,243,249], line = [195,206,221], muted = [79,90,115], faint = [91,103,128], white = [255,255,255];
    var good = [39,174,96], headsUp = [245,176,65], over = [231,76,60], overText = [192,57,43], overBg = [253,240,240];
    var zoneText = !ok ? muted : isOver ? overText : isWarn ? [154,98,0] : [23,128,63];
    var zoneBg   = !ok ? panel2 : isOver ? overBg : isWarn ? [254,246,226] : [232,247,238];
    function fill(c){ doc.setFillColor(c[0],c[1],c[2]); }
    function stroke(c){ doc.setDrawColor(c[0],c[1],c[2]); }
    function color(c){ doc.setTextColor(c[0],c[1],c[2]); }

    /* The look's fonts (DM Sans, and Bricolage Grotesque for titles and big numbers) */
    var hasF = false;
    if (F) {
      doc.addFileToVFS('DMSans-Regular.ttf', F.regular);      doc.addFont('DMSans-Regular.ttf', 'DMSans', 'normal');
      doc.addFileToVFS('DMSans-Bold.ttf', F.bold);            doc.addFont('DMSans-Bold.ttf', 'DMSans', 'bold');
      doc.addFileToVFS('Bricolage-ExtraBold.ttf', F.display); doc.addFont('Bricolage-ExtraBold.ttf', 'Bricolage', 'normal');
      hasF = true;
    }
    /* Those font files hold the everyday Latin letters. Words with a letter outside that set (a name with
       an "š", say) are drawn in the built-in font, the way the PDF always drew them. */
    var IN_FONT = /^[\u0020-\u007E\u00A0-\u00A3\u00A5-\u00AC\u00AE-\u00FF\u0131\u0152\u0153\u2013\u2014\u2018-\u201A\u201C-\u201E\u2022\u2026\u20AC\u2122]*$/;
    function look(text){ return hasF && (text == null || IN_FONT.test(String(text))); }
    function bodyFont(bold, text){ doc.setFont(look(text) ? 'DMSans' : 'helvetica', bold ? 'bold' : 'normal'); }
    function displayFont(text){ if (look(text)) doc.setFont('Bricolage', 'normal'); else doc.setFont('helvetica', 'bold'); }
    /* One line of text that must stay inside maxW: smaller type first (down to minSize), then cut short with "…" */
    function fitText(text, x, y, maxW, size, minSize){
      text = String(text);
      doc.setFontSize(size);
      var wd = doc.getTextWidth(text);
      if (wd > maxW) {
        doc.setFontSize(Math.max(minSize, size * maxW / wd));
        while (text.length > 1 && doc.getTextWidth(text) > maxW) text = text.slice(0, -2).replace(/\s+$/, '') + '…';
      }
      doc.text(text, x, y);
      return text;
    }
    /* A tappable area over one line of words (y is the line the words sit on). It is a little taller than
       the words, for fingers. Tapping opens the address: a web page, "tel:" to call, "mailto:" to email. */
    function tap(x, y, w, url){ if (url) doc.link(x - 0.5, y - 3.3, w + 1, 4.5, { url: String(url) }); }   /* 4.5 mm: lines are 4.5 mm apart, so areas never overlap */

    var L = CONFIG.lender, first = String(L.name).split(' ')[0];
    var site = String(L.website || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
    var pageW = 215.9, pageH = 279.4, margin = 16, contentW = pageW - margin * 2;
    var pad = 6, right = margin + contentW - pad;

    /* ---- The two columns under the payment box ----
       They are laid out twice: first "dry", only to measure them, so their size can be picked to fill the
       page down to the footer and never run past it; then for real. */
    var y = 0, dry = true, sc = 1;
    var colW = (contentW - 8) / 2, col2 = margin + colW + 8;
    function fz(pt){ return pt * (0.4 + 0.6 * sc); }   /* type shrinks more slowly than the rows do */
    function heading(title, x, w){
      if (!dry) {
        displayFont(); doc.setFontSize(fz(12)); color(ink);
        doc.text(title, x, y + 4.2 * sc);
        stroke(line); doc.setLineWidth(0.3); doc.line(x, y + 6.6 * sc, x + w, y + 6.6 * sc);
      }
      y += 9.4 * sc;
    }
    function row(label, value, x, w, opt){
      opt = opt || {};
      label = String(label); value = String(value);
      var h = (opt.total ? 9.6 : 7.8) * sc, f = fz(opt.total ? 11 : 9.6);
      if (!dry) {
        fill(opt.total ? ink : opt.flag ? overBg : panel2);
        doc.roundedRect(x, y, w, h - 1, 1.8, 1.8, 'F');
        /* the EST / ACTUAL tag, if this row has one: a small pill after the label */
        var tag = opt.tag || '', tagF = Math.max(7, fz(7)), tagW = 0;
        if (tag) { bodyFont(true, tag); doc.setFontSize(tagF); tagW = doc.getTextWidth(tag) + 0.25 * (tag.length - 1) + 2.6; }
        /* a long label and value: smaller type for this row, so they never run into each other */
        doc.setFontSize(f);
        bodyFont(!!opt.total, label); var lw = doc.getTextWidth(label);
        bodyFont(true, value);        var vw = doc.getTextWidth(value);
        var room = w - 7 - 3 - (tag ? tagW + 2 : 0);
        if (lw + vw > room) { f = f * room / (lw + vw); doc.setFontSize(f); }
        var mid = y + (h - 1) / 2, base = mid + f * 0.123;
        bodyFont(!!opt.total, label); color(opt.total ? white : opt.flag ? overText : muted);
        doc.text(label, x + 3.5, base);
        if (tag) {
          /* No green or orange here: those are the DTI bar's colors. A firm figure is a solid navy pill, an estimate an outlined one. */
          var tagX = x + 3.5 + doc.getTextWidth(label) + 2, tagH = 3.7, firm = tag !== 'EST';
          if (firm) { fill(ink); doc.roundedRect(tagX, mid - tagH / 2, tagW, tagH, 1, 1, 'F'); }
          else { fill(white); stroke(line); doc.setLineWidth(0.25); doc.roundedRect(tagX, mid - tagH / 2, tagW, tagH, 1, 1, 'FD'); }
          bodyFont(true, tag); doc.setFontSize(tagF); color(firm ? white : muted);
          doc.text(tag, tagX + 1.3, mid + tagF * 0.123, { charSpace: 0.25 });
          doc.setFontSize(f);
        }
        bodyFont(true, value); color(opt.total ? white : opt.flag ? overText : ink);
        doc.text(value, x + w - 3.5, base, { align: 'right' });
      }
      y += h;
    }
    /* a few lines of small print, the width of a column */
    function note(text, x, w, ink){
      var size = Math.max(7, fz(7.8));
      bodyFont(!!ink, text); doc.setFontSize(size);
      var lines = doc.splitTextToSize(text, w - 1);
      if (!dry) { color(ink || faint); doc.text(lines, x + 0.5, y + size * 0.3528, { lineHeightFactor: 1.4 }); }
      y += lines.length * size * 0.3528 * 1.4;
    }
    /* The property tax note under the breakdown, in the words Chris picked (Dec 6, 2026). A tax figure that
       was entered as the actual one (the screen's ACTUAL tag) is not called an estimate. */
    var taxNote = (CS.taxOverride != null
      ? 'Depending on when the home last sold, a new owner’s second-year property tax bill can be quite different.'
      : 'Property tax is an estimate. Depending on when the home last sold, a new owner’s second-year bill can be quite different.')
      + ' Ask ' + first + ' about it.';
    var screenTags = b6ScreenTags(params), taxTag = screenTags.tax, insTag = screenTags.ins, miTag = screenTags.mi;
    function columns(){
      y += 8 * sc;
      var top = y;
      heading('Monthly payment breakdown', margin, colW);
      row('Principal & Interest', params.monthly_pi, margin, colW);
      row('Property Tax', params.monthly_tax, margin, colW, { tag: taxTag });
      row('Home Insurance', params.monthly_ins, margin, colW, { tag: insTag });
      if (CS.floodActive) row('Flood Insurance', params.flood, margin, colW);
      if (CS.hoa > 0) row('HOA', params.hoa, margin, colW);
      if (CS.cddActive) row('Community Fee (CDD)', params.cdd, margin, colW);
      if (params.pmi !== 'None') row('Mortgage Insurance', params.pmi, margin, colW, { tag: miTag });
      row('Total Housing Payment', params.housing_payment, margin, colW, { total: true });
      row('Other Monthly Debts', fmt(CS.otherDebts), margin, colW);
      if (CS.paidOff && CS.paidOff.length) note('Assumes paid off before closing: ' + paidOffText() + '. ' + payoffWarning().replace(/^.*?\)\.\s*/, ''), margin, colW, overText);   /* paid-off debts + lender flag (Dec 13, 2026) */
      if (params.rental_shortfall !== 'None') row('Rental Property Shortfall', params.rental_shortfall, margin, colW, { flag: true });
      row('Total Monthly Obligations', params.total_obligations, margin, colW, { total: true });
      y += 2.2 * sc;
      note(taxNote, margin, colW);
      var leftEnd = y; y = top;
      heading('Loan details', col2, colW);
      row('Loan Type', params.loan_type, col2, colW);
      row('Purchase Price', params.purchase_price, col2, colW);
      row('Down Payment', params.down_payment, col2, colW);
      row('Loan Term', params.term, col2, colW);
      if (params.rate !== 'Not disclosed') row('Interest Rate', params.rate, col2, colW);
      y += 3.5 * sc;
      heading('Location & tax', col2, colW);
      row('County', params.county, col2, colW);
      row('Mill Rate', params.mill_rate, col2, colW);
      row('Homestead Exemption', params.homestead, col2, colW);
      if (CP.rentalActive) {
        y += 3.5 * sc;
        heading('Current home (becoming a rental)', col2, colW);
        row('Gross Monthly Rent', params.gross_rent, col2, colW);
        row('Rental Shortfall', params.rental_shortfall, col2, colW);
      }
      y = Math.max(leftEnd, y);
    }
    /* The footer (QR code and disclaimer) keeps the last 36 mm of the page; the columns stop 5 mm above it. */
    var footTop = pageH - 36, limit = footTop - 5, namesH = params.client_names ? 4.8 : 0;
    function columnsTop(cardH){ return 65 + namesH + cardH + 4 + 14; }
    function measure(s, top){ sc = s; dry = true; y = top; columns(); return y; }
    function bestScale(top){
      var lo = 0.5, hi = 1.12;
      if (measure(hi, top) <= limit) return hi;
      for (var i = 0; i < 20; i++) { var m = (lo + hi) / 2; if (measure(m, top) <= limit) lo = m; else hi = m; }
      return lo;
    }
    /* a long scenario also gets a shorter DTI card, to leave the rows more room */
    var cardH = 53, scale = bestScale(columnsTop(53)), compact = scale < 0.8;
    if (compact) { cardH = 47; scale = bestScale(columnsTop(47)); }

    /* ---- Header: navy band, the photo in a sky-blue ring, the brand, the lender ---- */
    fill(ink); doc.rect(0, 0, pageW, 42, 'F');
    var cx = margin + 12, cy = 21, r = 12.5, tx = margin;
    var hsEl = document.querySelector('.client-banner-wrap img');
    if (hsEl && hsEl.complete && hsEl.naturalWidth) {
      try {
        var hc = document.createElement('canvas'); hc.width = hc.height = 300;
        var hx = hc.getContext('2d');
        hx.fillStyle = 'rgb(' + ink.join(',') + ')'; hx.fillRect(0, 0, 300, 300);    /* the corners, outside the circle */
        hx.beginPath(); hx.arc(150, 150, 150, 0, Math.PI * 2); hx.closePath(); hx.clip();
        hx.fillStyle = 'rgb(' + pale.join(',') + ')'; hx.fillRect(0, 0, 300, 300);   /* behind a cut-out photo */
        var iw = hsEl.naturalWidth, ih = hsEl.naturalHeight, side = Math.min(iw, ih);
        hx.drawImage(hsEl, (iw - side) / 2, 0, side, side, 0, 0, 300, 300);
        doc.addImage(hc.toDataURL('image/jpeg', 0.92), 'JPEG', cx - r, cy - r, r * 2, r * 2);
        stroke(sky); doc.setLineWidth(0.9); doc.circle(cx, cy, r, 'S');
        tx = margin + 31;
      } catch (e) {}
    }
    var headW = pageW - margin - tx;
    /* the brand line, written like the page's own header: sky blue with a white middle ("To") */
    var brandEl = document.querySelector('.client-banner-wrap > .b6-brand'), toEl = brandEl && brandEl.querySelector('.b6-to');
    var brand = brandEl ? brandEl.textContent.trim() : '';
    if (brand) {
      var mid = toEl ? toEl.textContent : '', at = mid ? brand.indexOf(mid) : -1, bx = tx;
      var bits = at > 0 ? [[brand.slice(0, at), sky], [mid, white], [brand.slice(at + mid.length), sky]] : [[brand, sky]];
      displayFont(brand); doc.setFontSize(11);
      bits.forEach(function(b){ color(b[1]); doc.text(b[0], bx, 11.5); bx += doc.getTextWidth(b[0]); });
    }
    displayFont(); color(white); doc.setFontSize(19);
    doc.text('Housing Payment Calculator', tx, 20.5);
    var who = L.name + '  •  ' + L.title, co = L.company + '  •  NMLS# ' + L.nmls;
    var dot = '  •  ', mail = L.emailParts.join('@'), reach = L.phoneDisplay + dot + mail + dot + site;
    bodyFont(true, who); color(white); fitText(who, tx, 27.5, headW, 9, 7);
    bodyFont(false, co); color(pale); fitText(co, tx, 32.5, headW, 8, 6.5);
    bodyFont(false, reach);
    if (fitText(reach, tx, 37, headW, 8, 6.5) === reach) {
      /* tap the phone number to call, the email to write, the website to visit */
      tap(tx, 37, doc.getTextWidth(L.phoneDisplay), 'tel:' + L.phone);
      tap(tx + doc.getTextWidth(L.phoneDisplay + dot), 37, doc.getTextWidth(mail), 'mailto:' + mail);
      tap(tx + doc.getTextWidth(L.phoneDisplay + dot + mail + dot), 37, doc.getTextWidth(site), L.website);
    }

    /* ---- Scenario name, address, date, who it's for ---- */
    y = 53;
    var title = params.scenario_label || 'Your scenario';
    displayFont(title); color(ink); fitText(title, margin, y, contentW, 16, 10);
    y += 6;
    /* the address gives way first, so "Prepared by" and the date always show */
    var addr = String(params.property_address || ''), tail = '  •  Prepared by ' + L.name + '  •  ' + params.prepared_date;
    bodyFont(false, addr + tail); color(muted); doc.setFontSize(9);
    var subW = doc.getTextWidth(addr + tail);
    if (subW > contentW) {
      doc.setFontSize(Math.max(7, 9 * contentW / subW));
      while (addr.length > 1 && doc.getTextWidth(addr + tail) > contentW) addr = addr.slice(0, -2).replace(/\s+$/, '') + '…';
    }
    doc.text(addr + tail, margin, y);
    if (params.client_names) {   /* EMAIL-NAMES */
      y += 4.8;
      var forLine = 'For: ' + params.client_names;
      bodyFont(false, forLine); fitText(forLine, margin, y, contentW, 9, 7);
    }
    y += 6;

    /* ---- DTI card: the big back-end number, front-end beside it, the bar, the status ---- */
    var thPdf = CONFIG.dtiThresholds[CS.loanType];
    var cardY = y;
    fill(white); stroke(line); doc.setLineWidth(0.35);
    doc.roundedRect(margin, cardY, contentW, cardH, 4, 4, 'FD');
    bodyFont(true); doc.setFontSize(7.5); color(muted);
    doc.text('BACK-END DTI', margin + pad, cardY + 8, { charSpace: 0.35 });
    displayFont(); doc.setFontSize(30); color(ink);
    doc.text(params.back_dti, margin + pad, cardY + 20);
    bodyFont(true); doc.setFontSize(7.5); color(muted);
    var frontLabel = 'FRONT-END DTI';   /* spaced-out letters are placed by hand: right-aligning ignores the spacing */
    doc.text(frontLabel, right - doc.getTextWidth(frontLabel) - 0.35 * (frontLabel.length - 1), cardY + 10, { charSpace: 0.35 });
    displayFont(); doc.setFontSize(15); color(ink);
    doc.text(params.front_dti, right, cardY + 18, { align: 'right' });

    /* the same back-end bar and scale as the screen and the email, with a marker at the client's DTI */
    if (thPdf && ok) {
      var bL = margin + pad, bW = contentW - pad * 2, bMax = dtiBarMax(thPdf);
      var xAt = function(v){ return bL + bW * Math.min(Math.max(v, 0), bMax) / bMax; };
      var barY = cardY + (compact ? 26 : 28.5), barH = 3.2, xWarn = xAt(thPdf.backWarn), xMax = xAt(thPdf.backMax), xEnd = bL + bW;
      fill(good);    doc.roundedRect(bL, barY, xWarn - bL - 0.6, barH, 1.4, 1.4, 'F');
      fill(headsUp); doc.roundedRect(xWarn, barY, xMax - xWarn - 0.6, barH, 1.4, 1.4, 'F');
      fill(over);    doc.roundedRect(xMax, barY, xEnd - xMax, barH, 1.4, 1.4, 'F');
      var xYou = xAt(result.backDTI);
      fill(ink); stroke(white); doc.setLineWidth(0.5);
      doc.roundedRect(xYou - 1.1, barY - 1.6, 2.2, barH + 3.2, 1, 1, 'FD');
      bodyFont(true); doc.setFontSize(7.5); color(ink);
      var youAlign = xYou > xEnd - 20 ? 'right' : xYou < bL + 20 ? 'left' : 'center';
      doc.text('You: ' + params.back_dti, xYou, barY - 3, { align: youAlign });
      bodyFont(false); doc.setFontSize(7.5); color(faint);
      doc.text(CS.loanType + ' back-end DTI limits: approaching at ' + thPdf.backWarn + '%, maximum ' + thPdf.backMax + '%', bL, barY + barH + 5);
    }
    /* the status, in the words of the welcome card's color key */
    var statusWords = !ok ? String(params.dti_status || '') : isOver ? 'DTI is over the limit. Give ' + first + ' a call.' : isWarn ? 'DTI is approaching the limit' : 'Ratios look good!';
    fill(zoneBg); doc.roundedRect(margin + pad, cardY + cardH - (compact ? 11 : 12.5), contentW - pad * 2, 8, 4, 4, 'F');
    bodyFont(true, statusWords); doc.setFontSize(9.5); color(zoneText);
    doc.text(statusWords, pageW / 2, cardY + cardH - (compact ? 5.8 : 7.3), { align: 'center' });
    y = cardY + cardH + 4;

    /* ---- Total monthly housing payment, in the sky-blue box like the screen ---- */
    fill(sky); doc.roundedRect(margin, y, contentW, 14, 4, 4, 'F');
    bodyFont(true); doc.setFontSize(8); color(ink);
    doc.text('TOTAL MONTHLY HOUSING PAYMENT', margin + pad, y + 8.6, { charSpace: 0.35 });
    displayFont(); doc.setFontSize(19); color(ink);
    doc.text(params.housing_payment, right, y + 9.8, { align: 'right' });
    y += 14;

    /* ---- The two columns, for real this time ---- */
    sc = scale; dry = false;
    columns();

    /* Over the limit: a faint watermark across the lower half, so a printed copy can't pass for an approval */
    if (isOver) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.06 }));
      displayFont(); doc.setFontSize(52); color(over);
      doc.text('DTI OVER LIMIT', pageW / 2, 190, { align: 'center', angle: 30 });
      doc.text('DTI OVER LIMIT', pageW / 2, 245, { align: 'center', angle: 30 });
      doc.restoreGraphicsState();
    }

    /* ---- Footer: the QR code that reopens the scenario, then the disclaimer ----
       The QR code is built in the browser with the qrcode-generator library, so the client's link is never
       sent to an outside service. */
    y = footTop;
    stroke(line); doc.setLineWidth(0.3); doc.line(margin, y, margin + contentW, y); y += 4;
    var filename = (params.scenario_label || 'DTI-Scenario').replace(/[^a-z0-9]/gi,'-') + '-ChrisToClose.pdf';
    var textX = margin;
    try {
      if (typeof qrcode === 'function') {
        var qr = qrcode(0, 'M');               /* 0 = pick size automatically, M = medium error correction */
        var reopenUrl = saveQrUrl || shortLinkUrl(newLinkId());   /* Q3 + S5: short link to the numbers they saved */
        qr.addData(reopenUrl);
        qr.make();
        /* Drawn as shapes, not as a picture: sharp at any zoom, and the picture was three quarters of the
           file's size. Every dark square is covered twice, once by its row's run of dark squares and once
           by its column's run. So the line where two dark squares meet always lies inside one shape and can
           never show as a pale seam, and no square is drawn any bigger than it is (a scanner needs the dark
           and light squares the same size). The white box behind is the quiet border. */
        var n = qr.getModuleCount(), quiet = 2, qrSize = 19, cell = qrSize / (n + quiet * 2);
        var qx = margin + quiet * cell, qy = y + quiet * cell, run, qr_r, qr_c;
        fill(white); doc.rect(margin, y, qrSize, qrSize, 'F');
        fill(ink);
        for (qr_r = 0; qr_r < n; qr_r++) {
          for (qr_c = 0; qr_c < n; qr_c += run) {
            run = 1;
            if (!qr.isDark(qr_r, qr_c)) continue;
            while (qr_c + run < n && qr.isDark(qr_r, qr_c + run)) run++;
            doc.rect(qx + qr_c * cell, qy + qr_r * cell, run * cell, cell, 'F');
          }
        }
        for (qr_c = 0; qr_c < n; qr_c++) {
          for (qr_r = 0; qr_r < n; qr_r += run) {
            run = 1;
            if (!qr.isDark(qr_r, qr_c)) continue;
            while (qr_r + run < n && qr.isDark(qr_r + run, qr_c)) run++;
            if (run > 1) doc.rect(qx + qr_c * cell, qy + qr_r * cell, cell, run * cell, 'F');
          }
        }
        /* A QR code can't be scanned on the phone that is showing it, so the code and the words beside it
           also open the scenario when tapped. */
        var scanWords = 'Scan or tap to reopen your scenario';
        bodyFont(true); doc.setFontSize(8.5); color(ink);
        doc.text(scanWords, margin + 22, y + 6.5);
        var scanW = doc.getTextWidth(scanWords);
        doc.link(margin, y, qrSize, qrSize, { url: String(reopenUrl) });
        tap(margin + 22, y + 6.5, scanW, reopenUrl);
        /* How long the link lasts. LINK_DAYS mirrors the link service's own setting (ttlDays in tax-worker.js);
           a link made from the lender's link ends when that one does, so "up to". */
        var LINK_DAYS = 90;
        bodyFont(false); doc.setFontSize(7); color(faint);
        doc.text('Link works for up to ' + LINK_DAYS + ' days', margin + 22, y + 10.6);
        bodyFont(false, site); doc.setFontSize(8); color(blue);
        doc.text(site, margin + 22, y + 15.4);
        tap(margin + 22, y + 15.4, doc.getTextWidth(site), L.website);
        textX = Math.max(margin + 75, margin + 22 + scanW + 7);
      }
    } catch(e) {
      console.error('QR code could not be added to PDF:', e);
    }
    var disclaimer = 'Rate, payment estimates, and qualification figures are subject to change and do not constitute a loan commitment. Contact ' + first + ' for current pricing and a formal pre-approval. • Equal Housing Opportunity • Proud to be Employee Owned';
    bodyFont(false, disclaimer); doc.setFontSize(7); color(faint);
    doc.text(doc.splitTextToSize(disclaimer, margin + contentW - textX), textX, y + 3.5, { lineHeightFactor: 1.45 });
    doc.save(filename);
  }
