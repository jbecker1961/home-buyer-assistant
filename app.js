import { LOANS, DEFAULT_SETTINGS, VERDICTS, analyze, maxPrice, condoProceeds, buyersOf } from './calc.js';
import { openStore, shared, watchSignIn, signIn, signOutShared } from './store.js';
import { LEARN } from './learn.js';

// The workspace the plain address opens once shared saving is set up (see README). A ?w=<key> link
// opens another workspace instead.
const DEFAULT_WORKSPACE = 'kt7y4ct9redi94vw2natr4dxnf8e';

// ─── Helpers ─────────────────────────────────────────────────────────
const $app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (x) => (x < 0 ? '−' : '') + '$' + Math.round(Math.abs(x)).toLocaleString('en-US');
const pct = (x, d = 1) => (isFinite(x) ? x.toFixed(d) : '—') + '%';
const uid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setPath = (o, p, v) => {
  const ks = p.split('.');
  let a = o;
  ks.slice(0, -1).forEach((k, i) => { if (a[k] == null) a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; });
  a[ks[ks.length - 1]] = v;
};
const parseNum = (s) => {
  const t = String(s).replace(/[$,%\s]/g, '');
  if (t === '') return null;
  const n = parseFloat(t);
  return isFinite(n) ? n : null;
};

// ─── State ───────────────────────────────────────────────────────────
let D = { people: [], houses: [], plans: [], settings: null };
let store = null;
const ui = {
  tab: localStorage.getItem('hba-tab') || 'results',
  plan: localStorage.getItem('hba-plan') || null,
  planned: localStorage.getItem('hba-planned') !== 'no',
  openHouse: null,
  open: {},          // which edit cards are expanded, by id
  confirm: null,     // id of the item whose delete button was tapped once
  loaded: false,
};
const settings = () => ({ ...DEFAULT_SETTINGS, ...(D.settings || {}) });

// ─── Saving ──────────────────────────────────────────────────────────
const pending = new Map();
let saveTimer = null;
function objOf(coll, id) {
  if (coll === 'settings') {
    if (!D.settings) D.settings = { ...DEFAULT_SETTINGS };
    D.settings.id = 'settings';
    return D.settings;
  }
  return D[coll].find((x) => x.id === id);
}
function save(coll, id, now = false) {
  const obj = objOf(coll, id);
  if (!obj) return;
  pending.set(coll + '|' + id, { coll, obj });
  clearTimeout(saveTimer);
  if (now) flush(); else saveTimer = setTimeout(flush, 600);
}
function flush() {
  clearTimeout(saveTimer);
  pending.forEach(({ coll, obj }) => store && store.put(coll, obj));
  pending.clear();
}
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());

function add(coll, obj) { D[coll].push(obj); save(coll, obj.id, true); }
function remove(coll, id) {
  D[coll] = D[coll].filter((x) => x.id !== id);
  pending.delete(coll + '|' + id);
  store.remove(coll, id);
  if (coll === 'people') D.plans.forEach((pl) => {
    if ((pl.buyers || []).includes(id)) { pl.buyers = pl.buyers.filter((b) => b !== id); save('plans', pl.id, true); }
  });
}

// Data arrived (first load, or someone else changed something).
function onData(data, { fromServer }) {
  pending.forEach(({ coll, obj }) => {
    if (coll === 'settings') data.settings = obj;
    else {
      const i = data[coll].findIndex((x) => x.id === obj.id);
      if (i >= 0) data[coll][i] = obj;
    }
  });
  D = data;
  if (fromServer && !D.settings && !D.people.length && !D.houses.length && !D.plans.length) seed();
  ui.loaded = true;
  renderSoon();
}

// Starter data, so the page explains itself on first open. Fixed ids keep two phones from seeding twice.
function seed() {
  const sis = {
    id: 'seed-sister', name: 'Sister', income: 95000, takeHome: null, credit: 740, savings: 40000, living: 1800,
    debts: [{ name: 'Car loan', amount: 420 }, { name: 'Student loans', amount: 250 }],
    planned: [{ name: 'Daycare', amount: 1600, lender: false }],
    condo: { own: true, value: 320000, balance: 210000, payment: 2300, sellPct: 6, plan: 'sell', rent: 0 },
  };
  const par = {
    id: 'seed-parents', name: 'Mom & Dad', income: 140000, takeHome: null, credit: 780, savings: 120000, living: 2500,
    debts: [{ name: 'Car loan', amount: 380 }],
    planned: [{ name: 'New car', amount: 650, lender: true }],
    condo: { own: true, value: 450000, balance: 150000, payment: 2600, sellPct: 6, plan: 'sell', rent: 0 },
  };
  D.people = [sis, par];
  D.houses = [
    { id: 'seed-house-1', name: 'Sample: 4-bed colonial', price: 725000, tax: 14500, insurance: 2400, hoa: 0, url: '', notes: 'Room for everyone. Replace with a real listing.' },
    { id: 'seed-house-2', name: 'Sample: 2-bed townhouse', price: 425000, tax: 8500, insurance: 1500, hoa: 275, url: '', notes: '' },
  ];
  D.plans = [
    { id: 'seed-plan-1', name: 'Buy together', buyers: ['seed-sister', 'seed-parents'], loan: 'conv30', rate: 6.5, downMode: 'pct', downPct: 20, downAmt: 0, points: 0, sellerCredit: 0 },
    { id: 'seed-plan-2', name: 'Sister on her own', buyers: ['seed-sister'], loan: 'conv30', rate: 6.5, downMode: 'pct', downPct: 10, downAmt: 0, points: 0, sellerCredit: 0 },
    { id: 'seed-plan-3', name: 'Mom & Dad on their own', buyers: ['seed-parents'], loan: 'conv30', rate: 6.5, downMode: 'pct', downPct: 20, downAmt: 0, points: 0, sellerCredit: 0 },
  ];
  D.settings = { ...DEFAULT_SETTINGS, id: 'settings' };
  ['people', 'houses', 'plans'].forEach((c) => D[c].forEach((o) => store.put(c, o)));
  store.put('settings', D.settings);
}

// ─── Rendering ───────────────────────────────────────────────────────
// Re-drawing while someone is typing would drop their cursor, so wait until they leave the field.
let renderWaiting = false;
function renderSoon() {
  const a = document.activeElement;
  if (a && $app.contains(a) && /INPUT|TEXTAREA/.test(a.tagName)) { renderWaiting = true; return; }
  render();
}
$app.addEventListener('focusout', () => setTimeout(() => {
  if (renderWaiting) { renderWaiting = false; renderSoon(); }
}, 0));

const TABS = [
  ['results', 'Results', '◎'],
  ['houses', 'Houses', '⌂'],
  ['plans', 'Plans', '☰'],
  ['people', 'People', '☺'],
  ['learn', 'Learn', '?'],
];

function render() {
  if (!ui.loaded) return;
  const scroll = window.scrollY;
  const body = { results: viewResults, houses: viewHouses, plans: viewPlans, people: viewPeople, learn: viewLearn }[ui.tab] || viewResults;
  $app.innerHTML = `
    <header class="top">
      <div><b>Home Buyer Assistant</b></div>
      <span class="mode ${shared ? 'on' : ''}">${shared ? 'Shared' : 'Saved on this device'}</span>
    </header>
    <main>${body()}</main>
    <nav class="tabs">${TABS.map(([k, l, i]) => `<button data-act="tab" data-v="${k}" class="${ui.tab === k ? 'on' : ''}"><span>${i}</span>${l}</button>`).join('')}</nav>`;
  window.scrollTo(0, scroll);
}

// One input field bound to coll/id/path.
function field(coll, obj, path, label, o = {}) {
  const v = getPath(obj, path);
  const t = o.text ? 'text' : 'num';
  return `<label class="f${o.wide ? ' wide' : ''}"><span>${label}</span>
    <div class="inp">${o.pre ? `<i>${o.pre}</i>` : ''}<input data-bind="${coll}|${obj.id}|${path}" data-type="${t}"
      ${t === 'num' ? 'inputmode="decimal"' : ''} type="text" value="${esc(v ?? '')}" placeholder="${esc(o.ph ?? '')}" autocomplete="off">${o.suf ? `<i>${o.suf}</i>` : ''}</div>
    ${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
}
function seg(coll, obj, path, options) {
  const v = getPath(obj, path);
  return `<div class="seg">${options.map(([val, l]) => `<button data-act="set" data-bind="${coll}|${obj.id}|${path}" data-v="${esc(JSON.stringify(val))}" class="${v === val ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
function delBtn(coll, id, label = 'Delete') {
  const armed = ui.confirm === id;
  return `<button class="del${armed ? ' armed' : ''}" data-act="del" data-coll="${coll}" data-id="${id}">${armed ? 'Tap again to delete' : label}</button>`;
}
const badge = (v, short) => `<span class="badge ${v}">${short ? VERDICTS[v].short : VERDICTS[v].label}</span>`;

// ─── Results ─────────────────────────────────────────────────────────
function currentPlan() {
  return D.plans.find((p) => p.id === ui.plan) || D.plans[0];
}

function viewResults() {
  if (!D.plans.length) return `<div class="empty">Make a plan on the <a data-act="tab" data-v="plans">Plans</a> tab to see results.</div>`;
  const plan = currentPlan();
  const S = settings();
  const ctx = { plan, people: D.people, settings: D.settings, planned: ui.planned };
  const buyers = buyersOf(plan, D.people);
  const comfy = maxPrice({ ...ctx, target: 'green' });
  const approve = maxPrice({ ...ctx, target: 'yellow' });
  const cash = buyers.reduce((s, p) => s + (+p.savings || 0) + condoProceeds(p), 0);
  const loan = LOANS[plan.loan] || LOANS.conv30;
  const anyPlanned = buyers.some((p) => (p.planned || []).length);

  return `
    <div class="chips">${D.plans.map((p) => `<button data-act="plan" data-v="${p.id}" class="${p.id === plan.id ? 'on' : ''}">${esc(p.name || 'Untitled plan')}</button>`).join('')}</div>

    <section class="card plan-sum">
      <div class="row between"><h2>${esc(plan.name || 'Untitled plan')}</h2><a class="link" data-act="edit-plan" data-v="${plan.id}">Edit</a></div>
      <p class="muted">${buyers.length ? buyers.map((b) => esc(b.name || 'Someone')).join(' + ') : 'Nobody picked yet'} · ${loan.short} · ${pct(+plan.rate || S.rate, 2)} ·
        ${plan.downMode === 'amt' ? money(+plan.downAmt || 0) : pct(+plan.downPct || 0, 0)} down</p>
      <div class="seg wide">
        <button data-act="planned" data-v="no" class="${!ui.planned ? 'on' : ''}">As things are today</button>
        <button data-act="planned" data-v="yes" class="${ui.planned ? 'on' : ''}">With planned changes</button>
      </div>
      ${ui.planned && anyPlanned ? `<p class="small muted">Counting: ${buyers.flatMap((b) => (b.planned || []).map((f) => `${esc(f.name || 'item')} ${money(+f.amount || 0)}/mo`)).join(', ')}</p>` : ''}
      <div class="kpis">
        <div class="kpi green"><span>Comfortable up to</span><b>${comfy ? money(comfy) : '—'}</b></div>
        <div class="kpi yellow"><span>Lender limit about</span><b>${approve ? money(approve) : '—'}</b></div>
        <div class="kpi"><span>Cash available</span><b>${money(cash)}</b></div>
      </div>
      <p class="small muted">Price limits assume ${pct(S.taxRate, 2)} property tax, ${pct(S.insRate, 2)} insurance and no HOA. A house with HOA fees or higher taxes lowers them.</p>
    </section>

    <h3 class="sec">Houses</h3>
    ${D.houses.length ? D.houses.map((h) => houseResult(plan, h)).join('') : `<div class="empty">Add houses on the <a data-act="tab" data-v="houses">Houses</a> tab.</div>`}

    ${D.plans.length > 1 && D.houses.length ? compareGrid() : ''}
    <p class="small muted center pad">Estimates to help you learn and compare. A lender's pre-approval is the real answer.</p>`;
}

function houseResult(plan, h) {
  const r = analyze({ plan, house: h, people: D.people, settings: D.settings, planned: ui.planned });
  const open = ui.openHouse === h.id;
  return `<section class="card result ${r.verdict}">
    <button class="res-head" data-act="open-house" data-v="${h.id}">
      <div><b>${esc(h.name || 'Untitled house')}</b><span class="muted">${money(r.price)}</span></div>
      <div class="right">${badge(r.verdict)}<span><b>${money(r.housing)}</b>/mo · ${money(r.cashToClose)} to close</span></div>
    </button>
    ${open ? houseDetail(plan, h, r) : ''}
  </section>`;
}

function row(label, amount, cls = '') {
  return `<div class="line ${cls}"><span>${label}</span><span>${typeof amount === 'number' ? money(amount) : amount}</span></div>`;
}

function meter(label, value, comfy, max) {
  const scale = Math.max(60, max + 10);
  const w = Math.min(100, (Math.max(0, isFinite(value) ? value : scale) / scale) * 100);
  const cls = value > max ? 'red' : value > comfy ? 'yellow' : 'green';
  return `<div class="meter"><div class="row between"><span>${label}</span><b class="t-${cls}">${pct(value)}</b></div>
    <div class="bar"><div class="fill ${cls}" style="width:${w}%"></div>
      <div class="mark" style="left:${(comfy / scale) * 100}%" title="comfortable"></div>
      ${max < scale ? `<div class="mark max" style="left:${(max / scale) * 100}%" title="lender limit"></div>` : ''}</div>
    <div class="row between small muted"><span>comfortable ≤ ${comfy}%</span>${max < 100 ? `<span>lender limit ~${max}%</span>` : ''}</div></div>`;
}

function houseDetail(plan, h, r) {
  const S = settings();
  const ctx = { plan, house: h, people: D.people, settings: D.settings, planned: ui.planned };
  const reasons = r.reasons.length ? r.reasons : [{ level: 'green', text: 'Passes every check: affordable payment, room in the budget and money left in the bank.' }];
  const rates = [-1, -0.5, 0, 0.5, 1].map((d) => r.rate + d).filter((x) => x > 0);
  const downs = [3.5, 5, 10, 15, 20, 25].filter((d) => d >= (LOANS[plan.loan] || LOANS.conv30).minDown);
  const buyers = r.buyers;

  return `<div class="detail">
    <ul class="reasons">${reasons.map((x) => `<li class="${x.level}">${esc(x.text)}</li>`).join('')}</ul>
    ${h.url ? `<p><a class="link" href="${esc(h.url)}" target="_blank" rel="noopener">Open the listing ↗</a></p>` : ''}

    <h4>Monthly house payment</h4>
    ${row(`Principal & interest (${money(r.loan)} at ${pct(r.rate, 2)}, ${r.loanType.years} yr)`, r.pi)}
    ${row(`Property tax${h.tax ? '' : ' (estimated)'}`, r.taxYear / 12)}
    ${row(`Homeowners insurance${h.insurance ? '' : ' (estimated)'}`, r.insYear / 12)}
    ${r.hoa ? row('HOA', r.hoa) : ''}
    ${r.mi ? row(r.loanType.kind === 'fha' ? `FHA mortgage insurance (${pct(r.miRate, 2)}/yr)` : (r.pmiQuoted ? "PMI (lender's quote)" : `PMI (est. ${pct(r.miRate, 2)}/yr of the loan)`), r.mi) : ''}
    ${row('Total', r.housing, 'total')}
    ${r.todayHousing ? `<p class="small muted">Today the buyers' condos cost ${money(r.todayHousing)}/mo together, so this is ${money(Math.abs(r.housing - r.todayHousing))} ${r.housing >= r.todayHousing ? 'more' : 'less'}.</p>` : ''}

    <h4>Monthly budget</h4>
    ${row('Take-home pay', r.takeHomeMo)}
    ${r.rentIn ? row('Rent from kept condo', r.rentIn) : ''}
    ${row('House payment', -r.housing)}
    ${r.debts ? row('Current debts (car, loans, cards)', -r.debts) : ''}
    ${r.keptPayment ? row('Kept condo payment', -r.keptPayment) : ''}
    ${r.living ? row('Everyday living costs', -r.living) : ''}
    ${r.future.map((f) => row(`${esc(f.name || 'Planned')} (${esc(f.who)}, planned)`, -(+f.amount || 0))).join('')}
    ${row('Left over each month', r.leftover, 'total ' + (r.leftover < 0 ? 't-red' : ''))}

    <h4>What a lender looks at</h4>
    ${meter('House payment ÷ gross income', r.frontDTI, S.comfyHousing, 100)}
    ${meter('House + debts ÷ gross income (DTI)', r.backDTI, S.comfyTotal, r.maxDTI)}
    <p class="small muted">Gross income ${money(r.grossMo)}/mo${r.rentIn ? ` plus 75% of rent` : ''}. Lenders count debts on the credit report${r.future.some((f) => f.lender) ? ' (including planned loans)' : ''}, not daycare or groceries.${r.credit ? ` Lowest credit score: ${r.credit}.` : ''}</p>

    <h4>Cash needed at closing</h4>
    ${row(`Down payment (${pct(r.downPct)})`, r.down)}
    ${r.closingItems.map((i) => row(i.label, i.amount, 'sub')).join('')}
    ${r.sellerCredit ? row('Seller credit', -r.sellerCredit, 'sub') : ''}
    ${row(`Closing costs (${pct(r.price ? (r.closing / r.price) * 100 : 0)} of price)`, r.closing)}
    ${r.ufmip ? `<p class="small muted">FHA's upfront premium of ${money(r.ufmip)} is added to the loan, not paid in cash.</p>` : ''}
    ${row('Cash to close', r.cashToClose, 'total')}
    ${buyers.map((b) => row(`${esc(b.name || 'Someone')}: savings${condoProceeds(b) ? ' + condo sale' : ''}`, (+b.savings || 0) + condoProceeds(b), 'sub')).join('')}
    ${row('Left in the bank after closing', r.cashAfter, 'total ' + (r.cashAfter < 0 ? 't-red' : ''))}

    <h4>If the rate changes</h4>
    <table class="what"><tr><th>Rate</th><th>Payment</th><th>Result</th></tr>
      ${rates.map((x) => { const a = analyze({ ...ctx, rateOverride: x }); return `<tr class="${x === r.rate ? 'cur' : ''}"><td>${pct(x, 2)}</td><td>${money(a.housing)}</td><td>${badge(a.verdict, true)}</td></tr>`; }).join('')}
    </table>

    <h4>With a different down payment</h4>
    <table class="what"><tr><th>Down</th><th>Payment</th><th>Cash to close</th><th>Result</th></tr>
      ${downs.map((d) => { const a = analyze({ ...ctx, plan: { ...plan, downMode: 'pct', downPct: d, pmiQuote: Math.abs(d - r.downPct) < 0.05 ? plan.pmiQuote : null } }); return `<tr class="${Math.abs(d - r.downPct) < 0.05 ? 'cur' : ''}"><td>${d}%</td><td>${money(a.housing)}${a.mi ? ' *' : ''}</td><td>${money(a.cashToClose)}</td><td>${badge(a.verdict, true)}</td></tr>`; }).join('')}
    </table>
    <p class="small muted">* includes mortgage insurance.</p>
  </div>`;
}

function compareGrid() {
  return `<h3 class="sec">Every plan × every house</h3>
  <div class="grid-wrap"><table class="grid">
    <tr><th></th>${D.houses.map((h) => `<th>${esc(h.name || 'House')}<small>${money(+h.price || 0)}</small></th>`).join('')}</tr>
    ${D.plans.map((p) => `<tr><th>${esc(p.name || 'Plan')}</th>${D.houses.map((h) => {
      const r = analyze({ plan: p, house: h, people: D.people, settings: D.settings, planned: ui.planned });
      return `<td class="${r.verdict}" data-act="cell" data-plan="${p.id}" data-house="${h.id}"><b>${money(r.housing)}</b><small>${VERDICTS[r.verdict].short}</small></td>`;
    }).join('')}</tr>`).join('')}
  </table></div>
  <p class="small muted">Buying separately means two plans, one house each: read the sister's row and the parents' row together.</p>`;
}

// ─── Houses ──────────────────────────────────────────────────────────
function viewHouses() {
  const S = settings();
  return `<h3 class="sec">Houses you're looking at</h3>
    ${D.houses.map((h) => {
      const open = ui.open[h.id];
      return `<section class="card">
        <button class="card-head" data-act="toggle" data-v="${h.id}"><b data-show="houses|${h.id}|name">${esc(h.name || 'Untitled house')}</b><span class="muted">${money(+h.price || 0)} ${open ? '▲' : '▼'}</span></button>
        ${open ? `<div class="form">
          ${field('houses', h, 'name', 'Name or address', { text: true, wide: true })}
          ${field('houses', h, 'price', 'Price', { pre: '$' })}
          ${field('houses', h, 'hoa', 'HOA', { pre: '$', suf: '/mo' })}
          ${field('houses', h, 'tax', 'Property tax', { pre: '$', suf: '/yr', ph: 'estimate', hint: `Blank = ${pct(S.taxRate, 2)} of price. Listings show the real tax bill.` })}
          ${field('houses', h, 'insurance', 'Insurance', { pre: '$', suf: '/yr', ph: 'estimate', hint: `Blank = ${pct(S.insRate, 2)} of price. Get a quote for accuracy.` })}
          ${field('houses', h, 'url', 'Listing link', { text: true, wide: true, ph: 'https://…' })}
          ${field('houses', h, 'notes', 'Notes', { text: true, wide: true })}
          <div class="actions">${delBtn('houses', h.id, 'Delete house')}</div>
        </div>` : ''}
      </section>`;
    }).join('')}
    <button class="add" data-act="add-house">+ Add a house</button>`;
}

// ─── Plans ───────────────────────────────────────────────────────────
function viewPlans() {
  const S = settings();
  return `<h3 class="sec">Plans: who buys, and how</h3>
    <p class="muted small pad-x">Make one plan per way of buying: together, each on their own, FHA vs conventional, 10% vs 20% down…</p>
    ${D.plans.map((p) => {
      const open = ui.open[p.id];
      return `<section class="card">
        <button class="card-head" data-act="toggle" data-v="${p.id}"><b data-show="plans|${p.id}|name">${esc(p.name || 'Untitled plan')}</b><span class="muted">${(p.buyers || []).length} buyer${(p.buyers || []).length === 1 ? '' : 's'} ${open ? '▲' : '▼'}</span></button>
        ${open ? `<div class="form">
          ${field('plans', p, 'name', 'Plan name', { text: true, wide: true })}
          <div class="f wide"><span>Who's buying</span><div class="checks">${D.people.map((pp) => `<button data-act="buyer" data-plan="${p.id}" data-v="${pp.id}" class="${(p.buyers || []).includes(pp.id) ? 'on' : ''}">${esc(pp.name || 'Someone')}</button>`).join('') || '<small>Add people on the People tab first.</small>'}</div>
            <small>Everyone picked is on the loan: all their incomes, debts and savings count, and the lowest credit score is used.</small></div>
          <div class="f wide"><span>Loan</span>${seg('plans', p, 'loan', Object.entries(LOANS).map(([k, l]) => [k, l.short]))}</div>
          ${field('plans', p, 'rate', 'Interest rate', { suf: '%', ph: String(S.rate) })}
          ${field('plans', p, 'points', 'Points paid', { hint: '1 point = 1% of the loan, usually buys ~0.25% off the rate.' })}
          <div class="f wide"><span>Down payment</span>${seg('plans', p, 'downMode', [['pct', '% of price'], ['amt', 'Fixed $']])}</div>
          ${p.downMode === 'amt' ? field('plans', p, 'downAmt', 'Down payment', { pre: '$' }) : field('plans', p, 'downPct', 'Down payment', { suf: '%' })}
          ${(LOANS[p.loan] || LOANS.conv30).kind === 'conv' ? field('plans', p, 'pmiQuote', 'PMI quote', { pre: '$', suf: '/mo', ph: 'estimate', hint: 'If a lender quoted PMI, enter it to replace our estimate (only used under 20% down).' }) : ''}
          ${field('plans', p, 'sellerCredit', 'Seller credit', { pre: '$', hint: 'Money the seller agrees to put toward your closing costs.' })}
          <div class="actions"><button class="ghost" data-act="dup-plan" data-v="${p.id}">Duplicate</button>${delBtn('plans', p.id, 'Delete plan')}</div>
        </div>` : ''}
      </section>`;
    }).join('')}
    <button class="add" data-act="add-plan">+ Add a plan</button>

    <h3 class="sec">Assumptions</h3>
    <section class="card">
      <button class="card-head" data-act="toggle" data-v="settings"><b>Rules of thumb and closing costs</b><span class="muted">${ui.open.settings ? '▲' : '▼'}</span></button>
      ${ui.open.settings ? `<div class="form">
        <p class="small muted wide">These apply to every plan. Change them if your lender or area is different.</p>
        ${field('settings', S, 'rate', 'Default interest rate', { suf: '%', hint: 'Check today\'s rates; they change daily.' })}
        ${field('settings', S, 'taxRate', 'Property tax rate', { suf: '% /yr', hint: 'Used when a house has no tax bill.' })}
        ${field('settings', S, 'insRate', 'Insurance rate', { suf: '% /yr' })}
        ${field('settings', S, 'takeHomePct', 'Take-home pay', { suf: '% of gross', hint: 'Used when a person leaves take-home blank.' })}
        <h4 class="wide">Comfortable means</h4>
        ${field('settings', S, 'comfyHousing', 'House payment at most', { suf: '% of gross' })}
        ${field('settings', S, 'comfyTotal', 'House + debts at most', { suf: '% of gross' })}
        ${field('settings', S, 'comfyLeftover', 'Left over at least', { suf: '% of take-home' })}
        ${field('settings', S, 'comfyReserves', 'Savings after closing', { suf: 'months' })}
        <h4 class="wide">Lender limits</h4>
        ${field('settings', S, 'maxDTIconv', 'Conventional max DTI', { suf: '%' })}
        ${field('settings', S, 'maxDTIfha', 'FHA max DTI', { suf: '%' })}
        ${field('settings', S, 'conformingLimit', 'Jumbo starts above', { pre: '$', hint: 'Conforming loan limit for your county (FHFA).' })}
        <h4 class="wide">Closing costs</h4>
        ${field('settings', S, 'lenderFees', 'Lender fees', { pre: '$' })}
        ${field('settings', S, 'appraisal', 'Appraisal', { pre: '$' })}
        ${field('settings', S, 'inspection', 'Inspection', { pre: '$' })}
        ${field('settings', S, 'titlePct', 'Title & settlement', { suf: '% of price' })}
        ${field('settings', S, 'transferPct', 'Transfer/recording taxes', { suf: '% of price', hint: 'Varies a lot by state. NJ adds a 1% "mansion tax" on homes over $1M.' })}
        <div class="actions wide"><button class="ghost" data-act="reset-settings">Reset to defaults</button></div>
      </div>` : ''}
    </section>`;
}

// ─── People ──────────────────────────────────────────────────────────
function listRows(p, list, withLender) {
  const items = p[list] || [];
  return `<div class="list wide">${items.map((it, i) => `<div class="li">
      <input data-bind="people|${p.id}|${list}.${i}.name" data-type="text" value="${esc(it.name ?? '')}" placeholder="What" type="text">
      <div class="inp small"><i>$</i><input data-bind="people|${p.id}|${list}.${i}.amount" data-type="num" inputmode="decimal" type="text" value="${esc(it.amount ?? '')}"><i>/mo</i></div>
      ${withLender ? `<button class="tick ${it.lender ? 'on' : ''}" data-act="lender" data-id="${p.id}" data-i="${i}" title="A loan or lease shows on the credit report, so lenders count it">${it.lender ? '✓ ' : ''}loan</button>` : ''}
      <button class="x" data-act="rm-item" data-id="${p.id}" data-list="${list}" data-i="${i}" aria-label="Remove">×</button>
    </div>`).join('')}
    <button class="add small" data-act="add-item" data-id="${p.id}" data-list="${list}">+ Add</button></div>`;
}

function viewPeople() {
  const S = settings();
  return `<h3 class="sec">People who might buy</h3>
    <p class="muted small pad-x">A "person" can be one buyer or a couple (like Mom & Dad). Everything is monthly unless it says otherwise.</p>
    ${D.people.map((p) => {
      const open = ui.open[p.id];
      const c = p.condo || {};
      return `<section class="card">
        <button class="card-head" data-act="toggle" data-v="${p.id}"><b data-show="people|${p.id}|name">${esc(p.name || 'Someone')}</b><span class="muted">${money(+p.income || 0)}/yr ${open ? '▲' : '▼'}</span></button>
        ${open ? `<div class="form">
          ${field('people', p, 'name', 'Name', { text: true, wide: true })}
          <h4 class="wide">Income</h4>
          ${field('people', p, 'income', 'Gross income', { pre: '$', suf: '/yr', hint: 'Before taxes, all jobs. Lenders use this.' })}
          ${field('people', p, 'takeHome', 'Take-home pay', { pre: '$', suf: '/mo', ph: String(Math.round((+p.income || 0) / 12 * S.takeHomePct / 100)), hint: 'What hits the bank account. Blank = estimate.' })}
          ${field('people', p, 'credit', 'Credit score', { ph: '740' })}
          ${field('people', p, 'savings', 'Savings for this', { pre: '$', hint: 'Cash you\'d put toward buying (not counting a condo sale).' })}
          <h4 class="wide">Monthly debts</h4>
          <small class="wide muted">Minimum payments that show on a credit report: car loans, student loans, credit cards, personal loans.</small>
          ${listRows(p, 'debts', false)}
          ${field('people', p, 'living', 'Everyday living costs', { pre: '$', suf: '/mo', wide: true, hint: 'Food, utilities, phone, gas, kids, fun… everything except housing and the debts above.' })}
          <h4 class="wide">Planned changes</h4>
          <small class="wide muted">Things coming soon: a new car, daycare, a wedding fund. Tap "loan" for car loans and leases; lenders count those.</small>
          ${listRows(p, 'planned', true)}
          <h4 class="wide">Current condo</h4>
          <div class="f wide">${seg('people', p, 'condo.own', [[true, 'Owns a condo'], [false, 'Doesn\'t own']])}</div>
          ${c.own ? `
            <div class="f wide"><span>Plan for it</span>${seg('people', p, 'condo.plan', [['sell', 'Sell it'], ['keep', 'Keep it']])}</div>
            ${field('people', p, 'condo.value', 'Worth about', { pre: '$' })}
            ${field('people', p, 'condo.balance', 'Mortgage left', { pre: '$' })}
            ${field('people', p, 'condo.payment', 'Costs now (all-in)', { pre: '$', suf: '/mo', hint: 'Mortgage + HOA + tax + insurance.' })}
            ${c.plan === 'keep'
              ? field('people', p, 'condo.rent', 'Rent it out for', { pre: '$', suf: '/mo', hint: 'Lenders count about 75% of rent.' })
              : field('people', p, 'condo.sellPct', 'Cost to sell', { suf: '%', hint: `Agent fees, transfer tax, repairs. Brings in about ${money(condoProceeds(p))}.` })}
          ` : ''}
          <div class="actions">${delBtn('people', p.id, 'Remove person')}</div>
        </div>` : ''}
      </section>`;
    }).join('')}
    <button class="add" data-act="add-person">+ Add a person</button>`;
}

// ─── Learn ───────────────────────────────────────────────────────────
function viewLearn() {
  return `<h3 class="sec">How buying a house works</h3>
    ${LEARN.map(([q, a]) => `<details class="card learn"><summary>${q}</summary><div>${a}</div></details>`).join('')}
    ${shared ? `<div class="actions center pad"><button class="ghost" data-act="signout">Sign out on this device</button></div>` : `<p class="small muted center pad">Everything you enter is saved in this browser only.</p>`}`;
}

// ─── Events ──────────────────────────────────────────────────────────
$app.addEventListener('input', (e) => {
  const el = e.target.closest('[data-bind]');
  if (!el || el.tagName !== 'INPUT') return;
  const [coll, id, path] = el.dataset.bind.split('|');
  const obj = objOf(coll, id);
  if (!obj) return;
  setPath(obj, path, el.dataset.type === 'num' ? parseNum(el.value) : el.value);
  save(coll, id);
  document.querySelectorAll(`[data-show="${coll}|${id}|${path}"]`).forEach((n) => { n.textContent = el.value || 'Untitled'; });
});

$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, v = el.dataset.v;
  if (act !== 'del') ui.confirm = null;
  switch (act) {
    case 'tab': ui.tab = v; localStorage.setItem('hba-tab', v); window.scrollTo(0, 0); break;
    case 'plan': ui.plan = v; ui.openHouse = null; localStorage.setItem('hba-plan', v); break;
    case 'planned': ui.planned = v === 'yes'; localStorage.setItem('hba-planned', v); break;
    case 'open-house': ui.openHouse = ui.openHouse === v ? null : v; break;
    case 'cell': ui.plan = el.dataset.plan; ui.openHouse = el.dataset.house; localStorage.setItem('hba-plan', ui.plan); render(); document.querySelector('.result .detail')?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); return;
    case 'edit-plan': ui.tab = 'plans'; ui.open[v] = true; localStorage.setItem('hba-tab', 'plans'); break;
    case 'toggle': ui.open[v] = !ui.open[v]; break;
    case 'set': {
      const [coll, id, path] = el.dataset.bind.split('|');
      setPath(objOf(coll, id), path, JSON.parse(v));
      save(coll, id, true);
      break;
    }
    case 'buyer': {
      const p = objOf('plans', el.dataset.plan);
      const b = new Set(p.buyers || []);
      b.has(v) ? b.delete(v) : b.add(v);
      p.buyers = D.people.map((x) => x.id).filter((x) => b.has(x));
      save('plans', p.id, true);
      break;
    }
    case 'lender': {
      const p = objOf('people', el.dataset.id);
      const it = p.planned[+el.dataset.i];
      it.lender = !it.lender;
      save('people', p.id, true);
      break;
    }
    case 'add-item': {
      const p = objOf('people', el.dataset.id);
      (p[el.dataset.list] = p[el.dataset.list] || []).push({ name: '', amount: null, ...(el.dataset.list === 'planned' ? { lender: false } : {}) });
      save('people', p.id, true);
      render();
      const inputs = $app.querySelectorAll(`[data-bind^="people|${p.id}|${el.dataset.list}."]`);
      inputs[inputs.length - 2]?.focus();
      return;
    }
    case 'rm-item': {
      const p = objOf('people', el.dataset.id);
      p[el.dataset.list].splice(+el.dataset.i, 1);
      save('people', p.id, true);
      break;
    }
    case 'del':
      if (ui.confirm !== el.dataset.id) { ui.confirm = el.dataset.id; break; }
      ui.confirm = null;
      remove(el.dataset.coll, el.dataset.id);
      break;
    case 'add-house': { const id = uid(); add('houses', { id, name: '', price: null, tax: null, insurance: null, hoa: null, url: '', notes: '' }); ui.open[id] = true; break; }
    case 'add-person': { const id = uid(); add('people', { id, name: '', income: null, takeHome: null, credit: null, savings: null, living: null, debts: [], planned: [], condo: { own: false, plan: 'sell', sellPct: 6 } }); ui.open[id] = true; break; }
    case 'add-plan': { const id = uid(); add('plans', { id, name: '', buyers: [], loan: 'conv30', rate: settings().rate, downMode: 'pct', downPct: 20, downAmt: null, points: 0, sellerCredit: 0 }); ui.open[id] = true; break; }
    case 'dup-plan': { const src = objOf('plans', v); const id = uid(); add('plans', { ...JSON.parse(JSON.stringify(src)), id, name: (src.name || 'Plan') + ' (copy)' }); ui.open[id] = true; break; }
    case 'reset-settings': D.settings = { ...DEFAULT_SETTINGS, id: 'settings' }; save('settings', 'settings', true); break;
    case 'signout': flush(); signOutShared(); return;
    default: return;
  }
  render();
});

// ─── Start ───────────────────────────────────────────────────────────
function showError(err) {
  console.error(err);
  const box = document.createElement('div');
  box.className = 'toast';
  box.textContent = err?.code === 'permission-denied' ? 'This device is no longer signed in. Reload and enter the password.' : 'Couldn\'t save: ' + (err?.message || err);
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 6000);
}

function gate(key, message = '') {
  $app.innerHTML = `<div class="gate card">
    <h1>Home Buyer Assistant</h1>
    ${key ? `<p class="muted">Enter the family password.</p>
      <form id="pw"><input type="password" autocomplete="current-password" placeholder="Password" required>
      <button type="submit">Open</button></form><p class="t-red small">${esc(message)}</p>`
      : `<p class="muted">Open the link you were sent to get to your family's workspace.</p>`}
  </div>`;
  document.getElementById('pw')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = e.target.querySelector('input').value;
    try { await signIn(key, pw); }
    catch (err) { gate(key, err.code === 'auth/too-many-requests' ? 'Too many tries. Wait a few minutes.' : 'That password didn\'t work.'); }
  });
}

async function start() {
  if (!shared) { store = await openStore({ onChange: onData, onError: showError }); return; }
  const fromLink = new URLSearchParams(location.search).get('w');
  if (fromLink) localStorage.setItem('hba-ws', fromLink);
  const key = fromLink || localStorage.getItem('hba-ws') || DEFAULT_WORKSPACE;
  if (!key) return gate(null);
  let opened = false;
  watchSignIn(key, async (signedIn) => {
    if (!signedIn) { if (opened) location.reload(); else gate(key); return; }
    if (opened) return;
    opened = true;
    $app.innerHTML = '<p class="center pad muted">Loading…</p>';
    store = await openStore({ key, onChange: onData, onError: showError });
  });
}
start();
