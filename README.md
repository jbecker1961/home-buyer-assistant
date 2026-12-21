# Home Buyer Assistant

A family home-buying calculator: plug in incomes, debts, savings, current condos, planned expenses (a new car, daycare) and the houses you're looking at, and see for each plan and each house whether it's:

- 🟢 **Approved & comfortable**
- 🟡 **Approved but house-poor**
- 🔴 **Likely rejected**

with the exact reasons, the monthly payment, cash needed at closing, what's left in the budget, and what changes if the rate or down payment changes. It's plain HTML, CSS and JavaScript with no build step, hosted free on GitHub Pages.

## Tabs

- **Results**: pick a plan; see the comfortable and lender-limit prices, then every house with its verdict. Tap a house for the full breakdown. The grid at the bottom shows every plan against every house. Switch between **As things are today** and **With planned changes**.
- **Houses**: price, tax bill, insurance, HOA, listing link, notes.
- **Plans**: who's buying (together or on their own), loan type (conventional 30/15, FHA 30), interest rate, points, down payment, a lender's PMI quote, seller credit. **Assumptions** holds the rules of thumb and closing-cost figures for every plan.
- **People**: gross income, take-home pay, credit score, savings, monthly debts, living costs, planned changes, and their current condo (sell or keep and rent).
- **Learn**: plain-English explainers: closing costs, down payments, rates and points, PMI, DTI, buying together, selling the condos.

## How the math works

All in [`calc.js`](calc.js).

- **Payment**: principal and interest on a fixed-rate loan, plus property tax, insurance, HOA and mortgage insurance. Blank tax or insurance uses the % of price in Assumptions.
- **PMI** (conventional, under 20% down): an annual % of the original loan from a table by loan-to-value band (80–85, 85–90, 90–95, 95–97%) and the lowest buyer's credit score, in line with typical borrower-paid monthly rate cards from the big mortgage insurers (about 0.19%–1.86% a year), 25% lower for 15-year loans. A lender's PMI quote on the plan replaces the estimate. The app also works out when PMI ends on its own (loan at 78% of the price).
- **FHA**: 1.75% upfront premium added to the loan, plus 0.50–0.75% a year depending on down payment and loan size.
- **Minimum down**: 5% conventional (3% is for first-time buyers only, and owning a condo rules that out), 3.5% FHA.
- **Closing costs**: lender fees, points, appraisal, inspection, title and settlement (% of price), transfer and recording taxes (% of price), first-year insurance, escrow start-up and prepaid interest, minus any seller credit.
- **Cash available**: savings plus condo sale proceeds (value − mortgage left − selling costs).
- **Rejected** if any lender check fails: back-end DTI over 45% (conventional) or 50% (FHA), cash to close more than cash available, down payment under the minimum, or credit score under 620 (conventional) or 580 (FHA). Lender DTI counts debts on a credit report, kept condo payments and planned loans, with 75% of rent from a kept condo as income.
- **House-poor** if it passes those but the house payment is over 28% of gross income, house plus debts over 36%, less than 10% of take-home is left after every bill (including living costs, daycare and other planned changes), or less than 3 months of bills are left in the bank after closing.
- **Comfortable** otherwise. Every threshold is editable under Plans → Assumptions.
- **Price limits** search for the highest price that stays comfortable or approvable using the plan's down payment and the default tax and insurance rates, with no HOA.

Everything is an estimate to help the family learn and compare. A lender's pre-approval is the real answer.

## Saving

Until [`firebase-config.js`](firebase-config.js) is filled in, everything is saved in the browser on each device ("Saved on this device" in the header). Once it is filled in, the family shares one workspace in Firebase (Firestore, free Spark plan) behind a password, the same way the Disney trip planner works:

- The data lives at `workspaces/<key>` in Firestore. The key is a long random string.
- The workspace has one Firebase sign-in account, `<key>@workspaces.example.com`, whose password is the family password. No email is ever sent there.
- [`firestore.rules`](firestore.rules) only lets a device signed in to that account read or write the workspace.
- Public sign-up is turned off, so nobody can create an account from the site.

### One-time Firebase setup

1. https://console.firebase.google.com → **Create a project** (no Google Analytics needed). Stay on the free **Spark** plan.
2. **Build → Authentication → Get started → Sign-in method**: enable **Email/Password**.
3. **Build → Firestore Database → Create database**: **production mode**, a US location.
4. **Firestore → Rules**: paste [`firestore.rules`](firestore.rules) and **Publish**.
5. **Project settings → General → Your apps**: add a **Web** app (skip Firebase Hosting). Copy its `firebaseConfig` into [`firebase-config.js`](firebase-config.js) in place of `null`.
6. Make a key: `python3 -c "import secrets;print(''.join(secrets.choice('abcdefghijkmnpqrstuvwxyz23456789') for _ in range(28)))"`. Put it in `DEFAULT_WORKSPACE` at the top of [`app.js`](app.js) so the plain address opens it.
7. **Authentication → Users → Add user**: `<key>@workspaces.example.com` and the family password.
8. **Authentication → Settings → User actions**: uncheck **Enable create (sign-up)** and **Enable delete**.
9. **Authentication → Settings → Authorized domains**: add `home-buyer-assistant.com`.

To change the password, delete that user and add it again with the same email and the new password; the data stays.

## Hosting

GitHub Pages from `main`, folder `/`. The repository is public (free Pages needs that); it holds only code and made-up sample numbers. Family data stays in Firebase behind the password.

### Custom domain: home-buyer-assistant.com

Registered at Cloudflare. In Cloudflare DNS, all records **DNS only** (grey cloud):

- Four `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- Four `AAAA` records for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
- `www` as a `CNAME` to `jbecker1961.github.io`

Then the `CNAME` file in this repo and **Settings → Pages → Enforce HTTPS**.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests

```bash
sh tests/run.sh
```

Runs on macOS with no Node or browser: it stubs the page, checks the math (payments, PMI table, FHA premiums, condo proceeds), and clicks through every tab.
