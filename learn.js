// Plain-English explainers for the Learn tab: [question, answer HTML].
export const LEARN = [
  ['What do the colors mean?', `
    <p><b class="t-green">Approved & comfortable</b>: a lender would very likely say yes, and the budget still has room to breathe. The house payment is no more than about 28% of gross income, house plus debts no more than 36%, at least 10% of take-home pay is left each month after every bill, and there are 3+ months of bills in the bank after closing.</p>
    <p><b class="t-yellow">Approved but house-poor</b>: a lender would probably approve it, but it would be tight. You'd own the house, and the house would own you: little left for savings, repairs, trips or surprises.</p>
    <p><b class="t-red">Likely rejected</b>: something a lender checks fails: debt-to-income too high, not enough cash to close, down payment below the minimum, or credit score too low.</p>
    <p>Each result lists the exact reasons. You can change what "comfortable" means under Plans → Assumptions.</p>`],
  ['Down payment', `
    <p>The part of the price you pay in cash. The rest is the loan.</p>
    <ul><li><b>20% down</b> avoids mortgage insurance and gets the best pricing.</li>
    <li><b>Conventional loans</b> need 5% down. 3% is allowed only for first-time buyers (no home owned in the last 3 years), so owning a condo today rules it out.</li>
    <li><b>FHA loans</b> need 3.5% down with a 580+ credit score.</li>
    <li>Putting everything down isn't always smart: keep enough cash for closing costs, moving, repairs and an emergency fund.</li>
    <li>Family can <b>gift</b> down payment money. Lenders need a signed gift letter and a paper trail, so plan it before applying.</li></ul>`],
  ['Closing costs', `
    <p>Fees and prepaid bills due at closing, on top of the down payment. Expect roughly <b>2–5% of the price</b>.</p>
    <ul><li><b>Lender fees</b>: origination, underwriting, processing, and any <b>points</b> you buy.</li>
    <li><b>Third parties</b>: appraisal, inspection, title insurance, attorney or settlement agent, recording fees.</li>
    <li><b>Taxes</b>: transfer and recording taxes vary a lot by state. In NJ the seller pays most of the transfer fee, but the buyer pays a 1% "mansion tax" on homes over $1M.</li>
    <li><b>Prepaids</b>: the first year of homeowners insurance, a few months of property tax and insurance to start the escrow account, and interest until the first payment.</li></ul>
    <p>Prepaids aren't really fees; they're bills paid early. A <b>seller credit</b> can cover part of closing costs if the seller agrees.</p>`],
  ['Interest rates and points', `
    <p>The rate decides most of the payment. On a $500,000 loan over 30 years, every 0.5% is about <b>$160 a month</b>.</p>
    <ul><li>Rates change every day and depend on credit score, down payment, loan type and property type. Get quotes from 2–3 lenders on the same day to compare.</li>
    <li><b>Points</b> are prepaid interest: 1 point costs 1% of the loan and usually lowers the rate about 0.25%. They pay off only if you keep the loan for many years.</li>
    <li>A <b>rate lock</b> holds a quoted rate for a set time (often 30–60 days) while you close.</li>
    <li>15-year loans have lower rates and far less total interest, but much higher payments.</li></ul>
    <p>Each plan has its own rate; each house's results show what happens if the rate ends up higher or lower.</p>`],
  ['PMI and FHA mortgage insurance', `
    <p>Mortgage insurance protects the <i>lender</i> if you stop paying. You pay for it.</p>
    <ul><li><b>Conventional (PMI)</b> applies with less than 20% down. It costs about 0.2% to 1.9% of the loan a year depending on how much you borrow and your credit score. Example: 10% down with a 760 score is about 0.38%/yr; 5% down with a 680 score is about 1.2%/yr. It ends on its own when the loan reaches 78% of the original price, and you can ask to remove it at 80%.</li>
    <li><b>FHA</b> charges 1.75% upfront (added to the loan) plus 0.50–0.75% a year. With under 10% down it never goes away unless you refinance.</li>
    <li>When both buyers are on the loan, PMI is priced on the <b>lower</b> credit score.</li></ul>
    <p>The app's PMI is an estimate from typical insurer rate cards. If a lender gives you a PMI quote, enter it on the plan.</p>`],
  ['Debt-to-income (DTI)', `
    <p>The number lenders care about most: monthly debts divided by monthly <b>gross</b> (before-tax) income.</p>
    <ul><li><b>Front-end</b>: just the new house payment (loan, tax, insurance, HOA, mortgage insurance).</li>
    <li><b>Back-end</b>: the house payment plus every debt on the credit report: car loans and leases, student loans, credit card minimums, personal loans, and the payment on any condo you keep.</li>
    <li>Most conventional loans top out around <b>45%</b> back-end, sometimes 50% with great credit and savings. FHA can go to about <b>50%</b>, sometimes higher.</li>
    <li>Lenders <b>don't</b> count daycare, groceries, utilities or phone bills. That's why a loan can be approved and still leave you house-poor; this app counts them in the monthly budget.</li></ul>`],
  ['A new car or daycare before buying', `
    <p><b>Don't take on new debt before closing.</b> A $650/mo car loan can lower what you qualify for by roughly $80,000, and lenders re-check credit right before closing.</p>
    <p>Daycare doesn't show up on a credit report, so it won't hurt approval, but it hits the monthly budget just as hard. Add both on the People tab under <b>Planned changes</b> and switch between "As things are today" and "With planned changes" to see the difference.</p>`],
  ['Gross vs take-home pay', `
    <p>Lenders qualify you on <b>gross</b> pay. You live on <b>take-home</b> pay, after taxes, retirement, health insurance and other deductions, often 65–80% of gross.</p>
    <p>Enter real take-home from a pay stub for the most honest "left over each month" number.</p>`],
  ['Savings left after closing (reserves)', `
    <p>Draining every dollar to buy is risky: new homes come with repairs, furniture and surprises. Aim to have <b>3–6 months</b> of bills left after closing. Some lenders require a couple of months of reserves, more for jumbo loans or when keeping a second property.</p>`],
  ['Buying together vs. separately', `
    <p><b>Together (one loan)</b>: all incomes and all debts count, the lowest credit score sets the price, and everyone on the loan is fully responsible for the whole payment.</p>
    <ul><li>Decide how the title is held: <b>joint tenants</b> (a share passes to the others automatically) or <b>tenants in common</b> (each owns a set share that can pass to heirs).</li>
    <li>Write a <b>co-ownership agreement</b>: who pays what, who gets what if the house is sold, and what happens if someone wants out, marries, or passes away. An attorney can draft it.</li>
    <li>It can affect estate plans and the parents' taxes. Worth a call with an accountant.</li></ul>
    <p><b>Separately (two loans)</b>: each household qualifies on its own income, debts and credit. Simpler to unwind, but each needs its own down payment and closing costs.</p>
    <p>The grid on the Results tab puts every plan next to every house so you can compare both ways.</p>`],
  ['Selling the condos (or keeping one)', `
    <ul><li><b>Selling</b>: proceeds are the sale price minus the mortgage left and selling costs (agent fees, transfer tax, repairs: often 6–10%). The timing is tricky: buying first means two payments for a while, and selling first may mean renting in between.</li>
    <li>A lender may require the condo to be sold (or under contract) before closing, or count both payments in your DTI until it is.</li>
    <li>A <b>bridge loan</b> or HELOC can unlock condo equity for the down payment before the sale. It costs extra, and its payment counts as debt.</li>
    <li><b>Keeping and renting it</b>: lenders usually count only 75% of the rent, and want a lease or rental history.</li></ul>`],
  ["What this app can't know", `
    <p>It doesn't see your credit report, your area's exact taxes, flood or HOA rules, lender-specific rules, or today's rates. Use it to learn and narrow down choices, then get a <b>pre-approval</b> from a lender (it's free) before making offers.</p>`],
];
