// All the home-buying math. Pure functions only: no page, no database.
// Every number here is an estimate meant to teach and compare, not a loan offer.

export const LOANS = {
  // 3% down is only for first-time buyers (no home owned in 3 years) or income-limited programs.
  // Anyone who owns a condo today is not a first-time buyer, so 5% is the usual minimum.
  conv30: { label: 'Conventional, 30-year fixed', short: 'Conv 30yr', years: 30, kind: 'conv', minDown: 5, minCredit: 620 },
  conv15: { label: 'Conventional, 15-year fixed', short: 'Conv 15yr', years: 15, kind: 'conv', minDown: 5, minCredit: 620 },
  fha30:  { label: 'FHA, 30-year fixed', short: 'FHA 30yr', years: 30, kind: 'fha', minDown: 3.5, minCredit: 580 },
};

export const DEFAULT_SETTINGS = {
  taxRate: 1.5,          // property tax, % of price per year, when a house has no tax bill entered
  insRate: 0.35,         // homeowners insurance, % of price per year, when a house has none entered
  rate: 6.5,             // default interest rate for new plans
  maxDTIconv: 45,        // highest total debt ratio a conventional lender usually accepts
  maxDTIfha: 50,         // same for FHA
  comfyHousing: 28,      // comfortable: housing payment at most this % of gross income
  comfyTotal: 36,        // comfortable: housing + debts at most this % of gross income
  comfyLeftover: 10,     // comfortable: at least this % of take-home left after every bill
  comfyReserves: 3,      // comfortable: months of spending left in the bank after closing
  lenderFees: 1500,      // origination, underwriting, processing
  appraisal: 650,
  inspection: 600,
  titlePct: 0.5,         // title insurance + settlement/attorney, % of price
  transferPct: 0.4,      // buyer's share of recording and transfer taxes, % of price
  conformingLimit: 832750, // above this a conventional loan is "jumbo" (2026 baseline; high-cost counties are higher)
  takeHomePct: 72,       // take-home pay as % of gross, when a person hasn't entered theirs
};

const num = (x) => (typeof x === 'number' && isFinite(x) ? x : parseFloat(x) || 0);
const sum = (arr, f) => arr.reduce((s, x) => s + num(f(x)), 0);

export function monthlyPI(loan, ratePct, years) {
  if (loan <= 0) return 0;
  const n = years * 12, r = ratePct / 100 / 12;
  if (r === 0) return loan / n;
  return (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

// Private mortgage insurance (conventional loans with under 20% down), as an annual % of the
// ORIGINAL loan amount. Borrower-paid monthly PMI with standard coverage, in line with the
// published rate cards of the big US mortgage insurers: price depends on how much is borrowed
// (loan-to-value) and the lowest credit score. Real quotes vary by insurer and by extras such as
// a debt ratio over 45%, so a lender's quote (plan.pmiQuote) always wins.
const PMI_CREDIT = [760, 740, 720, 700, 680, 660, 640, 620];
const PMI_TABLE = {
  //         760+  740   720   700   680   660   640   620
  97: [0.58, 0.70, 0.87, 0.99, 1.21, 1.54, 1.65, 1.86], // 95.01–97% LTV (3–5% down)
  95: [0.38, 0.53, 0.66, 0.78, 0.96, 1.28, 1.37, 1.50], // 90.01–95%    (5–10% down)
  90: [0.28, 0.38, 0.46, 0.55, 0.65, 0.89, 0.94, 1.03], // 85.01–90%    (10–15% down)
  85: [0.19, 0.20, 0.23, 0.25, 0.28, 0.38, 0.40, 0.44], // 80.01–85%    (15–20% down)
};
export function pmiRate(ltv, credit, years = 30) {
  if (ltv <= 80) return 0;
  const band = ltv > 95 ? 97 : ltv > 90 ? 95 : ltv > 85 ? 90 : 85;
  const c = num(credit) || 700; // no score entered: assume an average 700–719
  let col = PMI_CREDIT.findIndex((min) => c >= min);
  if (col < 0) col = PMI_CREDIT.length - 1;
  const r = PMI_TABLE[band][col] * (years <= 20 ? 0.75 : 1); // shorter loans pay less
  return Math.round(r * 100) / 100;
}

// Month (1-based) when the balance first reaches 78% of the original price: the date PMI must
// drop off on its own. Borrowers can ask to cancel at 80%. Ignores extra payments and price changes.
export function pmiEndMonth(loan, ratePct, years, price) {
  const r = ratePct / 100 / 12, pay = monthlyPI(loan, ratePct, years);
  let bal = loan;
  for (let m = 1; m <= years * 12; m++) {
    bal -= pay - bal * r;
    if (bal <= price * 0.78) return m;
  }
  return years * 12;
}

// FHA annual mortgage insurance premium (30-year loans), as an annual % of the loan.
export function fhaMipRate(baseLoan, ltv) {
  const big = baseLoan > 726200;
  if (ltv > 95) return big ? 0.75 : 0.55;
  return big ? 0.7 : 0.5;
}

// Money one buyer brings from their current condo if they sell it.
export function condoProceeds(p) {
  const c = p.condo || {};
  if (!c.own || c.plan !== 'sell') return 0;
  return Math.max(0, num(c.value) * (1 - num(c.sellPct) / 100) - num(c.balance));
}

export function buyersOf(plan, people) {
  const ids = plan.buyers || [];
  return people.filter((p) => ids.includes(p.id));
}

// Everything about one plan buying one house.
// planned = true counts each buyer's planned changes (new car, daycare, ...).
export function analyze({ plan, house, people, settings, planned = true, rateOverride }) {
  const S = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  const buyers = buyersOf(plan, people);
  const loanType = LOANS[plan.loan] || LOANS.conv30;
  const rate = rateOverride ?? (num(plan.rate) || S.rate);
  const price = num(house.price);

  // ── The house ──
  const taxYear = num(house.tax) || (price * S.taxRate) / 100;
  const insYear = num(house.insurance) || (price * S.insRate) / 100;
  const hoa = num(house.hoa);

  // ── Down payment and loan ──
  const down = plan.downMode === 'amt' ? Math.min(num(plan.downAmt), price) : (price * num(plan.downPct)) / 100;
  const downPct = price > 0 ? (down / price) * 100 : 0;
  const baseLoan = Math.max(0, price - down);
  const ltv = price > 0 ? (baseLoan / price) * 100 : 0;
  const ufmip = loanType.kind === 'fha' ? baseLoan * 0.0175 : 0; // FHA upfront premium, added to the loan
  const loan = baseLoan + ufmip;
  const pi = monthlyPI(loan, rate, loanType.years);
  const credits = buyers.map((p) => num(p.credit)).filter((c) => c > 0);
  const credit = credits.length ? Math.min(...credits) : 0;
  const quote = num(plan.pmiQuote);
  const pmiQuoted = loanType.kind === 'conv' && ltv > 80 && quote > 0;
  const miRate = loanType.kind === 'fha' ? fhaMipRate(baseLoan, ltv)
    : pmiQuoted ? (quote * 12 / baseLoan) * 100 : pmiRate(ltv, credit, loanType.years);
  const mi = pmiQuoted ? quote : (baseLoan * miRate) / 100 / 12;
  const pmiEnds = loanType.kind === 'conv' && mi > 0 ? pmiEndMonth(loan, rate, loanType.years, price) : 0;
  const housing = pi + taxYear / 12 + insYear / 12 + hoa + mi;

  // ── Closing costs ──
  const closingItems = [
    { label: 'Lender fees', amount: num(S.lenderFees) },
    { label: `Points (${num(plan.points)})`, amount: (baseLoan * num(plan.points)) / 100 },
    { label: 'Appraisal', amount: num(S.appraisal) },
    { label: 'Home inspection', amount: num(S.inspection) },
    { label: 'Title insurance & settlement', amount: (price * num(S.titlePct)) / 100 },
    { label: 'Recording & transfer taxes', amount: (price * num(S.transferPct)) / 100 },
    { label: 'First year of insurance (prepaid)', amount: insYear },
    { label: 'Escrow start-up (3 mo tax, 2 mo ins)', amount: (taxYear / 12) * 3 + (insYear / 12) * 2 },
    { label: 'Prepaid interest (~15 days)', amount: (loan * rate) / 100 / 365 * 15 },
  ].filter((i) => i.amount > 0);
  const closingGross = sum(closingItems, (i) => i.amount);
  const sellerCredit = Math.min(num(plan.sellerCredit), closingGross);
  const closing = closingGross - sellerCredit;
  const cashToClose = down + closing;

  // ── Cash on hand ──
  const savings = sum(buyers, (p) => p.savings);
  const proceeds = sum(buyers, condoProceeds);
  const cashAvail = savings + proceeds;
  const cashAfter = cashAvail - cashToClose;

  // ── Income ──
  const grossMo = sum(buyers, (p) => p.income) / 12;
  const takeHomeMo = sum(buyers, (p) => num(p.takeHome) || (num(p.income) / 12) * S.takeHomePct / 100);
  const kept = buyers.filter((p) => p.condo?.own && p.condo.plan === 'keep');
  const keptPayment = sum(kept, (p) => p.condo.payment);
  const rentIn = sum(kept, (p) => p.condo.rent);
  const lenderIncome = grossMo + rentIn * 0.75; // lenders usually count 75% of rent

  // ── Debts and spending ──
  const debts = sum(buyers, (p) => sum(p.debts || [], (d) => d.amount));
  const future = planned ? buyers.flatMap((p) => (p.planned || []).map((f) => ({ ...f, who: p.name }))) : [];
  const futureLoans = sum(future.filter((f) => f.lender), (f) => f.amount);
  const futureOther = sum(future.filter((f) => !f.lender), (f) => f.amount);
  const living = sum(buyers, (p) => p.living);
  const lenderDebts = debts + keptPayment + futureLoans;

  const frontDTI = lenderIncome > 0 ? (housing / lenderIncome) * 100 : Infinity;
  const backDTI = lenderIncome > 0 ? ((housing + lenderDebts) / lenderIncome) * 100 : Infinity;
  const spending = housing + debts + keptPayment + living + futureLoans + futureOther;
  const leftover = takeHomeMo + rentIn - spending;
  const leftoverPct = takeHomeMo + rentIn > 0 ? (leftover / (takeHomeMo + rentIn)) * 100 : -Infinity;
  const reserveMonths = spending > 0 ? cashAfter / spending : Infinity;
  const todayHousing = sum(buyers.filter((p) => p.condo?.own), (p) => p.condo.payment);

  // ── Verdict ──
  const maxDTI = loanType.kind === 'fha' ? S.maxDTIfha : S.maxDTIconv;
  const reasons = [];
  const add = (level, text) => reasons.push({ level, text });
  const m = (x) => '$' + Math.round(x).toLocaleString('en-US');
  const p1 = (x) => (isFinite(x) ? x.toFixed(1) : '—') + '%';

  if (!buyers.length) add('red', 'Nobody is on this plan yet. Pick who is buying on the Plans tab.');
  if (price <= 0) add('red', 'This house has no price.');
  if (buyers.length && grossMo <= 0) add('red', 'No income entered for the buyers.');
  if (price > 0 && downPct + 1e-9 < loanType.minDown)
    add('red', `Down payment is ${p1(downPct)}; ${loanType.short} loans need at least ${loanType.minDown}%${loanType.kind === 'conv' ? ' (3% is only for first-time buyers, and owning a condo now rules that out)' : ''}.`);
  if (credit > 0 && credit < loanType.minCredit)
    add('red', `Lowest credit score is ${credit}; ${loanType.short} loans usually need ${loanType.minCredit}+.`);
  if (loanType.kind === 'fha' && credit > 0 && credit < 580 && downPct < 10)
    add('red', 'FHA with a score under 580 needs 10% down.');
  if (isFinite(backDTI) && backDTI > maxDTI)
    add('red', `Debt-to-income would be ${p1(backDTI)}. Most ${loanType.kind === 'fha' ? 'FHA' : 'conventional'} lenders stop around ${maxDTI}%.`);
  if (cashToClose > cashAvail)
    add('red', `Cash needed at closing is ${m(cashToClose)} but only ${m(cashAvail)} is available (short ${m(cashToClose - cashAvail)}).`);

  if (isFinite(frontDTI) && frontDTI > S.comfyHousing)
    add('yellow', `The house payment is ${p1(frontDTI)} of gross income (comfortable is ${S.comfyHousing}% or less).`);
  if (isFinite(backDTI) && backDTI > S.comfyTotal && backDTI <= maxDTI)
    add('yellow', `House plus debts take ${p1(backDTI)} of gross income (comfortable is ${S.comfyTotal}% or less).`);
  if (leftover < 0) add('yellow', `Spending would be ${m(-leftover)}/mo more than take-home pay.`);
  else if (leftoverPct < S.comfyLeftover)
    add('yellow', `Only ${m(leftover)}/mo (${p1(leftoverPct)} of take-home) is left after every bill (comfortable is ${S.comfyLeftover}%+).`);
  if (cashToClose <= cashAvail && reserveMonths < S.comfyReserves)
    add('yellow', `Only ${m(cashAfter)} left in the bank after closing, about ${reserveMonths.toFixed(1)} months of bills (comfortable is ${S.comfyReserves}+).`);

  if (loanType.kind === 'conv' && baseLoan > S.conformingLimit)
    add('info', `The loan is over ${m(S.conformingLimit)}, so it's a "jumbo" loan: expect stricter rules and often 10–20% down.`);
  if (mi > 0 && loanType.kind === 'conv')
    add('info', `PMI of ${pmiQuoted ? '' : 'about '}${m(mi)}/mo (${pmiQuoted ? "lender's quote" : `estimate for ${credit ? 'a ' + credit + ' score' : 'a ~700 score'}`}) ends on its own after about ${(pmiEnds / 12).toFixed(1)} years, when the loan reaches 78% of the price. You can ask to drop it at 80%, or sooner if the home gains value.`);
  if (loanType.kind === 'fha')
    add('info', downPct < 10
      ? `FHA mortgage insurance (${m(mi)}/mo) lasts for the life of the loan with under 10% down; the only way out is refinancing.`
      : `FHA mortgage insurance (${m(mi)}/mo) lasts 11 years with 10%+ down.`);

  const verdict = reasons.some((r) => r.level === 'red') ? 'red' : reasons.some((r) => r.level === 'yellow') ? 'yellow' : 'green';

  return {
    buyers, loanType, rate, price, taxYear, insYear, hoa,
    down, downPct, baseLoan, ufmip, loan, ltv, pi, mi, miRate, pmiQuoted, pmiEnds, credit, housing,
    closingItems, closingGross, sellerCredit, closing, cashToClose,
    savings, proceeds, cashAvail, cashAfter,
    grossMo, takeHomeMo, rentIn, lenderIncome, keptPayment, debts, future, futureLoans, futureOther, living, lenderDebts,
    frontDTI, backDTI, maxDTI, spending, leftover, leftoverPct, reserveMonths, todayHousing,
    reasons, verdict,
  };
}

export const VERDICTS = {
  green: { label: 'Approved & comfortable', short: 'Comfortable' },
  yellow: { label: 'Approved but house-poor', short: 'House-poor' },
  red: { label: 'Likely rejected', short: 'Rejected' },
};

// Highest price that still gets the wanted verdict ("green", or "yellow" meaning "not rejected").
// Uses the plan's down payment settings and the default tax and insurance rates, with no HOA.
export function maxPrice({ plan, people, settings, planned = true, target = 'green', hoa = 0 }) {
  const ok = (price) => {
    const v = analyze({ plan, house: { price, hoa }, people, settings, planned }).verdict;
    return target === 'green' ? v === 'green' : v !== 'red';
  };
  if (!ok(10000)) return 0;
  let lo = 10000, hi = 10000;
  while (ok(hi) && hi < 20e6) { lo = hi; hi *= 2; }
  if (hi >= 20e6) return lo;
  for (let i = 0; i < 40 && hi - lo > 500; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid; else hi = mid;
  }
  return Math.floor(lo / 1000) * 1000;
}
