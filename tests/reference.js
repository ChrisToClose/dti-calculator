/* ============================================================
   INDEPENDENT REFERENCE CALCULATOR (for tests only)
   Written separately from the calculator's own math (calcAll in
   index.html) so the two can check each other. If they disagree,
   one of them is wrong — investigate before changing either.

   The guideline numbers below are TODAY's (Oct 28, 2026) values.
   When a guideline changes on purpose (e.g. new loan limit),
   change it here AND in index.html in the same update.
   ============================================================ */

const RULES = {
  homesteadExemption: 50000,          // FL standard homestead exemption
  // default insurance estimate by property type (PROP-TYPE, Dec 21, 2026; provisional until real premiums replace them)
  insuranceAnnualPctOfPrice: { CONDO: 0.0045, TOWN: 0.007, HOUSE: 0.0075 },
  fhaUpfrontMip: 0.0175,              // financed into the loan
  fhaAnnualMip: 0.0055,               // on the total (financed) loan
  usdaUpfrontFee: 0.01,               // financed into the loan
  usdaAnnualFee: 0.0035,              // on the total (financed) loan
  rentalUsablePct: 0.75,              // 75% of gross rent counts
  conformingLimit: 855400,            // FHFA 2027 one-unit baseline (v9.2.2; was 832750 for 2026, fixed B3 v8.30.4)
  // PMI: the published rate card (PMI-1, Dec 19, 2026). Arch MI borrower-paid monthly, effective Feb. 9, 2026;
  // fixed rate, term over 20 years, standard coverage. Typed here one loan-to-value band per line (the page
  // types it one credit score per line), yearly % of the loan, score tiers 760+ down to 620-639.
  pmiTiers: [760, 740, 720, 700, 680, 660, 640, 620],
  pmiBands: [
    { topLtv: 85, pct: [0.19, 0.20, 0.23, 0.25, 0.28, 0.38, 0.40, 0.44] },   // 15% to under 20% down
    { topLtv: 90, pct: [0.28, 0.38, 0.46, 0.55, 0.65, 0.90, 0.91, 0.94] },   // 10% to under 15% down
    { topLtv: 95, pct: [0.38, 0.53, 0.66, 0.78, 0.96, 1.28, 1.33, 1.42] },   // 5% to under 10% down
    { topLtv: Infinity, pct: [0.58, 0.70, 0.87, 0.99, 1.21, 1.54, 1.65, 1.86] },   // under 5% down
  ],
  // DTI limits: front warning, back warning, back maximum
  dti: {
    CONV: { frontWarn: 28, backWarn: 43, backMax: 50 },
    FHA:  { frontWarn: 31, backWarn: 43, backMax: 57 },
    VA:   { frontWarn: null, backWarn: 41, backMax: 50 },
    USDA: { frontWarn: 29, backWarn: 41, backMax: 46 },
  },
};

function monthlyPI(loan, annualRatePct, years) {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return loan / n;
  const growth = Math.pow(1 + r, n);
  return loan * r * growth / (growth - 1);
}

function reference(s) {
  if (!(s.income > 0)) return { error: 'income_zero' };

  const down = s.purchasePrice * s.downPct / 100;
  const baseLoan = s.purchasePrice - down;
  const ltv = 100 - s.downPct;

  let upfront = 0;
  if (s.loanType === 'FHA') upfront = baseLoan * RULES.fhaUpfrontMip;
  if (s.loanType === 'USDA') upfront = baseLoan * RULES.usdaUpfrontFee;
  const loan = baseLoan + upfront;

  const pi = monthlyPI(loan, s.rate, s.termYears);

  let tax = null;
  if (s.taxOverride != null) tax = s.taxOverride;
  else if (s.countyMillRate != null) {
    const taxable = s.homestead ? Math.max(s.purchasePrice - RULES.homesteadExemption, 0) : s.purchasePrice;
    tax = taxable * s.countyMillRate / 1000 / 12;
  }

  const ins = s.insOverride != null ? s.insOverride : s.purchasePrice * RULES.insuranceAnnualPctOfPrice[s.propType || 'HOUSE'] / 12;

  let mi = 0;
  if (s.loanType === 'CONV' && s.downPct < 20) {
    if (s.pmiOverride != null && s.pmiOverride >= 0) mi = s.pmiOverride;
    else {
      const tier = Math.max(RULES.pmiTiers.indexOf(s.ficoVal), 0);          // unknown tier -> 760+, like the page
      const band = RULES.pmiBands.find((b) => ltv <= b.topLtv);
      mi = baseLoan * (band.pct[tier] / 100) / 12;
    }
  } else if (s.loanType === 'FHA') mi = loan * RULES.fhaAnnualMip / 12;
  else if (s.loanType === 'USDA') mi = loan * RULES.usdaAnnualFee / 12;

  const flood = s.floodActive ? (s.floodIns || 0) : 0;
  const cdd = s.cddActive ? (s.cddAnnual || 0) / 12 : 0;
  const hoa = s.hoa || 0;

  const housing = pi + (tax || 0) + ins + flood + hoa + mi + cdd;

  let shortfall = 0;
  if (s.rentalActive) {
    const net = (s.grossRent || 0) * RULES.rentalUsablePct - (s.departingPitia || 0);
    if (net < 0) shortfall = -net;
  }

  const front = housing / s.income * 100;
  const back = (housing + (s.otherDebts || 0) + shortfall) / s.income * 100;

  const t = RULES.dti[s.loanType];
  // Front-end status is still worked out for reference, but no longer affects the overall status.
  const frontStatus = t.frontWarn == null ? 'ok' : front < t.frontWarn ? 'ok' : front <= t.backMax ? 'warn' : 'over';
  const backStatus = back < t.backWarn ? 'ok' : back <= t.backMax ? 'warn' : 'over';
  // Nov 9, 2026 (Chris): overall status follows the back-end ratio only.
  void frontStatus;
  const overall = backStatus;

  return {
    loanAmt: loan, ufmip: upfront, pi, monthlyTax: tax, monthlyIns: ins, monthlyMI: mi,
    housingPayment: housing, rentalShortfall: shortfall,
    frontDTI: front, backDTI: back, overallStatus: overall,
    isJumbo: loan > RULES.conformingLimit,
  };
}

module.exports = { reference, RULES };
