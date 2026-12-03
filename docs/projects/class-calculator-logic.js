// Derivation logic for the Class Calculator. BBC Classic and neo-Marxian rules are
// ported line by line from the original Shiny source (GBCSF.R / app.R, WrightF.R).
// NS-SEC, RGSC and CAMSIS use lookup tables generated from NSSECF.R, RGSCF.R and
// CAMSISF.R. Free school meals and income/wealth measures were added for the web
// version and compare answers against published statistics in CC_STATS.
const CCLogic = (() => {
  // ---- BBC Classic (Great British Class Survey) ----
  const GBCS_CLASSES = ["Elite", "Established Middle Class", "Technical Middle Class",
    "New Affluent Workers", "Traditional Working Class", "Emergent Service Sector", "Precariat"];
  // a = { income, home, savings, social: [scores], high: n, emerging: n }
  function gbcs(a) {
    const inc = a.income, home = a.home, sav = a.savings;
    const n = a.social.length, high = a.high, em = a.emerging;
    const anyHi = a.social.some(v => v >= 58), anyLo = a.social.some(v => v < 58);
    if (inc == 1) return 1;
    if (inc == 0.6 && n >= 6 && anyHi) return 1;
    if (inc == 0.375 && home >= 0 && sav == 1) return 1;
    if (inc == 0.6 && n < 6) return 3;
    if (inc == 0.375 && home > 0 && sav > 0.05 && sav < 1 && n < 6) return 3;
    if (inc == 0.6 && n >= 6 && anyLo) return 2;
    if (inc == 0.375 && home > 0 && sav <= 0.05 && high >= 3) return 2;
    if (inc == 0.375 && home > 0 && sav >= 0.05 && sav < 1 && n >= 6) return 2;
    if (inc == 0.375 && home == 0) return 6;
    if (inc == 0.175 && home == 0 && em >= 4) return 6;
    if (inc == 0.08 && home == 0 && em > 4) return 6;
    if (inc == 0.08 && home == 0 && n >= 6 && em == 4) return 6;
    if (inc == 0.375 && home > 0 && sav <= 0.05 && high < 3) return 4;
    if (inc == 0.175 && home > 0 && em >= 3) return 4;
    if (inc == 0.175 && home == 0 && em < 4) return 7;
    if (inc == 0.08 && home == 0 && em < 4) return 7;
    if (inc == 0.08 && home == 0 && n < 6 && em == 4) return 7;
    if (inc == 0.175 && home > 0 && em < 3) return 5;
    if (inc == 0.08 && home > 0) return 5;
    return 8; // not enough information
  }

  // ---- Simplified neo-Marxian (Wright) ----
  // Unanswered (hidden) questions are null, so any test on them is false.
  function decisions(i) {
    if (i.D1s == 2) return 1;
    if (i.D1s == 1 && i.D2as == 1 && i.D2a1s == 4) return 2;
    if (i.D1s == 1 && i.D2as == 2 && i.D2a1s == 5) return 1;
    if (i.D1s == 1 && i.D2as == 1 && i.D2a1s != null && i.D2a1s < 4) return 3;
    return 1;
  }
  function authority(i) {
    if (i.C1s == 2) return 1;
    if (i.C1s == 1 && i.C2s == 1) return 1;
    if (i.C1s == 1 && i.C2s == 2 && (i.C3s == 1 || i.C3s == 2)) {
      if (i.C3as == 1 && i.C4as == 1) return 4;
      if (i.C3as == 1 && i.C4as == 2) return 3;
      if (i.C3as == 2 && i.C4as == 2) return 2;
      if (i.C3as == 2 && i.C4as == 1) return 4;
    }
    return 1;
  }
  function hierarchy(i) {
    if (i.H1s == 1) return 1;
    if (i.H1s == 2) return 2;
    if (i.H1s == 3) return 3;
    return 1;
  }
  // managerials(): decision x authority x hierarchy -> 1..15
  function managerial(i) {
    const d = decisions(i), a = authority(i), h = hierarchy(i);
    const top = h <= 2; // managerial or supervisory position
    if (d == 3) { if (a >= 3) return top ? 1 : 2; return top ? 3 : 4; }
    if (d == 2) { if (a >= 3) return top ? 5 : 6; return top ? 7 : 8; }
    // d == 1
    if (a == 4) return top ? 9 : 12;
    if (a == 3) return top ? 10 : 13;
    if (a == 2) return top ? 11 : 15;
    return top ? 14 : 15;
  }
  const ORG = { 1: 1, 2: 1, 3: 1, 4: 3, 5: 2, 6: 2, 7: 2, 8: 3, 9: 2, 10: 2, 11: 2, 12: 2, 13: 3, 14: 3, 15: 3 };
  const organisation = i => ORG[managerial(i)] || 3;
  function skills(i) {
    const o = i.O1s, e = i.E1s, b = i.B1s;
    if (o == 1 || o == 2) return 1;
    if (o == 3 && e == 1) return 1;
    if (o == 4 || o == 5) return 2;
    if (o == 3 && e == 2) return 2;
    if (o == 6) return 2;
    if ((o == 7 || o == 8) && e == 1 && b == 1) return 2;
    return 3;
  }
  function capital(i) {
    if (i.SelfEmployments == 2 && i.WNoEs == 3) return 1;
    if (i.SelfEmployments == 2 && i.WNoEs == 2) return 2;
    if (i.SelfEmployments == 2 && i.WNoEs == 1) return 3;
    if (i.SelfEmployments == 1) return 4;
    return 1;
  }
  const WRIGHT_GRID = { // [organisation][skills]
    1: { 1: "Expert Managers", 2: "Semi-Credentialled Managers", 3: "Uncredentialled Managers" },
    2: { 1: "Expert Supervisors", 2: "Semi-Credentialled Supervisors", 3: "Uncredentialled Supervisors" },
    3: { 1: "Expert Non-Managers", 2: "Semi-Credentialled Workers", 3: "Uncredentialled Workers" }
  };
  function wright(i) {
    const c = capital(i);
    if (c == 1) return "Bourgeoisie";
    if (c == 2) return "Small Employers";
    if (c == 3) return "Petty Bourgeoisie";
    return WRIGHT_GRID[organisation(i)][skills(i)];
  }


// ---- Reference statistics for the free school meals and income/wealth measures ----
// Update these when new figures are published. All are published aggregate
// statistics; no survey microdata is used.
const CC_STATS = {
  hbai: {
    label: "DWP Households Below Average Income, financial year ending 2025 (published 26 March 2026)",
    url: "https://www.gov.uk/government/statistics/households-below-average-income-for-financial-years-ending-1995-to-2025",
    medianBHC: 719, medianAHC: 623, // weekly, equivalised to a couple with no children
    // modified OECD scale rescaled to a couple without children
    scaleBHC: { first: 0.67, other14: 0.33, child: 0.20 },
    scaleAHC: { first: 0.58, other14: 0.42, child: 0.20 }
  },
  was: {
    label: "ONS Wealth and Assets Survey, April 2020 to March 2022 (published 24 January 2025)",
    url: "https://www.ons.gov.uk/peoplepopulationandcommunity/personalandhouseholdfinances/incomeandwealth/bulletins/totalwealthingreatbritain/april2020tomarch2022",
    median: 293700, medianExPension: 181700, medianFinancial: 10400, p90: 1200500, p99: 3121500
  },
  fsm: {
    label: "DfE, Implementing changes to free school meals (England, from September 2026)",
    url: "https://www.gov.uk/government/publications/free-school-meals-guidance-for-schools-and-local-authorities/implementing-changes-to-free-school-meals",
    earningsCap: 7400
  },
  sebStandard: {
    label: "GSS socio-economic background harmonised standard",
    url: "https://gss.civilservice.gov.uk/policy-store/socio-economic-background-harmonised-standard"
  }
};

// ---- Free school meals today (England, from September 2026) ----
// a = { child, uc, earn, other, year } (1 = yes, 2 = no; earn 3 = not sure; year 1 = Reception to Year 2)
function fsmNow(a) {
  if (a.child != 1) return null;
  if (a.uc == 1) {
    if (a.earn == 1) return "targeted";
    if (a.earn == 2) return "expanded";
    return "unsure";
  }
  if (a.other == 1) return "targeted";
  return a.year == 1 ? "uifsm" : "none";
}

// ---- Income: HBAI-style equivalised household income ----
// weekly net income and housing costs; n14 = people aged 14+ (including you), n13 = children 0-13
function equivFactor(scale, n14, n13) { return scale.first + scale.other14 * (n14 - 1) + scale.child * n13; }
function income(weeklyNet, weeklyHousing, n14, n13) {
  const H = CC_STATS.hbai;
  const bhc = weeklyNet / equivFactor(H.scaleBHC, n14, n13);
  const ahc = (weeklyNet - weeklyHousing) / equivFactor(H.scaleAHC, n14, n13);
  const band = pct => pct < 50 ? "below50" : pct < 60 ? "below60" : pct < 70 ? "below70" : pct < 100 ? "belowMedian" : "aboveMedian";
  const pB = 100 * bhc / H.medianBHC, pA = 100 * ahc / H.medianAHC;
  return { bhc, ahc, pctBHC: pB, pctAHC: pA, bandBHC: band(pB), bandAHC: band(pA) };
}

// ---- Wealth: ONS Wealth and Assets Survey components ----
function wealth(w) {
  const W = CC_STATS.was, v = x => x || 0;
  const property = v(w.propVal) - v(w.mortgage), financial = v(w.savings) - v(w.debts);
  const total = property + financial + v(w.pension) + v(w.physical);
  const exPension = total - v(w.pension);
  const band = total >= W.p99 ? "top1" : total >= W.p90 ? "top10" : total >= W.median ? "aboveMedian" : "belowMedian";
  return { property, financial, pension: v(w.pension), physical: v(w.physical), total, exPension, band };
}

  return { CC_STATS, fsmNow, income, wealth, gbcs, GBCS_CLASSES, wright, decisions, authority, hierarchy, managerial, organisation, skills, capital };
})();
if (typeof module !== "undefined") module.exports = CCLogic;
