# Vellum

> **Local-First Personal Expense Ledger & Debt Tracker with Mandatory Excel (`.xlsx`) Workbook Sync.**
> Start from `₹0.00`, set your initial Bank & Cash balances, attach or create your personal `.xlsx` workbook, and track every UPI, Card, Bank Transfer, and Cash expense with exact integer paise math.

[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Excel Sync](https://img.shields.io/badge/Excel-.xlsx_Workbook_Sync-107C41?logo=microsoft-excel)](https://www.microsoft.com/excel)
[![Vitest](https://img.shields.io/badge/Vitest-35_Tests_Passing-green?logo=vitest)](https://vitest.dev/)

---

## Key Features

- **Zero-Balance Start & Mandatory Setup:** Every new user begins at `₹0.00`. On first visit, Vellum prompts you to enter your starting **Bank & Digital Balance** and **Cash in Hand**, and **attach an existing `.xlsx` or create a new `Vellum_Ledger.xlsx`** workbook before logging your first entry.
- **Unified Bank Pool + Separate Cash Wallet:**
  - **UPI**, **Card**, and **Bank-to-Bank Transfers** automatically deduct from your **Bank & Digital Balance**, while **Received Payments / Income** top it back up.
  - **Cash Expenses** stay isolated in a dedicated **Cash Wallet & Cash Expenses** section on the dashboard.
- **Direct Excel (`.xlsx`) Sync & Full Restore:** Uses the browser File System Access API (Chrome / Edge / Brave) to keep a 4-tab workbook updated on disk (`Summary & Totals`, `Transactions`, `People Ledger`, `Accounts` including Opening & Current Balances). Even if browser data is cleared, re-attaching your `.xlsx` file restores transactions, dates, payment modes, custom categories, and opening balances.
- **Visual Reports (`/reports`):** Interactive **Daily Cash Flow (Bar Graph)** and **Category Share (Pie Chart)** built with Recharts, plus CSV export and Print / PDF statements.
- **People Debt Ledger (Who Owes Whom):** Track `Lent`, `Borrowed`, `Repaid In`, and `Repaid Out` balances per person with 1-click settlement pre-fill.
- **100% Integer Paise Math:** Pure BigInt currency arithmetic (`src/lib/finance.ts`) with Indian rupee formatting (`₹1,23,456.00`)—no floating-point rounding drift.
- **Dual Vellum Theme:**
  - **Light Mode:** Editorial Claymorphism on warm alabaster (`#EFECE6`) with `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono`.
  - **Dark Mode:** Black (`#09090B`), smoked glass (`backdrop-blur`), and burnt orange (`#F97316`).

---

## Quick Start (Run Locally in 60 Seconds)

### 1. Prerequisites
- **Node.js:** v18.x, v20.x, or v22.x LTS
- **Browser:** Chrome, Microsoft Edge, or Brave (recommended for direct `.xlsx` disk sync via File System Access API)

### 2. Clone & Install
```bash
git clone https://github.com/rjargade/Vellum.git
cd Vellum
npm install
```

### 3. Run in Development or Production Mode

**Development:**
```bash
npm run dev
```

**Production (Recommended for daily local use):**
```bash
npm run build
npx next start -H 127.0.0.1 -p 3000
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)** (or `http://localhost:3000` consistently—note that browser `localStorage` is scoped per origin, so always use the same URL).

> No `.env.local`, PostgreSQL database, or cloud account is required to run Vellum in Local-First + Excel mode.

---

## User Guide

### 1. First-Time Setup (Mandatory)
1. Click **Launch Vellum Ledger** to open `/dashboard`.
2. Enter your current **Bank & Digital Balance** (covers UPI, Card & Bank Transfer) and optional **Cash in Hand**.
3. Click **Create New Excel** (`Vellum_Ledger.xlsx`) or **Attach Existing Excel** to link your workbook on disk.

### 2. Logging Expenses, Received Money & Cash
- **Add Expense / Transfer:** Click **Log Entry** $\rightarrow$ enter amount $\rightarrow$ pick **UPI**, **Bank Transfer**, or **Card** (deducts from Bank Balance).
- **Add Money / Payment Received:** Click **+ Add Money / Received** on the dashboard hero (or choose **Received** in the drawer) to top up your Bank or Cash balance.
- **Cash Expenses:** Use the dedicated **Cash Wallet & Cash Expenses** card (**+ Cash Expense** / **+ Add Cash**) so pocket cash never mixes with bank transactions.

### 3. Restoring After Clearing Browser Data
1. Open the **Excel Hub** (or First-Time Setup modal).
2. Click **Attach Existing Excel** and select your `.xlsx` file.
3. Vellum restores your transactions, exact dates, payment modes, custom categories, and opening balances into the UI.

### 4. Reports & Settings
- **Reports (`/reports`):** Inspect monthly **Daily Cash Flow (Bar Graph)**, **Category Share (Pie Chart)**, category table, **Export CSV**, or **Print / PDF**.
- **Settings (`/settings`):** Edit opening balances, add custom accounts/categories, export JSON/Excel backups, wipe local browser storage, or optionally save a local Anthropic API key (`localStorage` only) for receipt/UPI screenshot scanning.

---

## Deploying to Vercel (Single URL, Multi-User Private Mode)

1. Push this repository to GitHub (can remain **Private**).
2. Import the repo in [vercel.com](https://vercel.com) (**Framework Preset:** `Next.js`).
3. Leave database/OAuth variables unset for Local-First + Excel mode and click **Deploy**.
4. Every visitor opens the same HTTPS URL, but all balances, transactions, and `.xlsx` file handles remain strictly inside each user's own browser and local machine.

### Optional Cloud Backend Mode (PostgreSQL + Google OAuth)
If you want to enable the optional `/api/*` backend routes (Supabase/PostgreSQL + Drizzle ORM + Google Sheets sync + server-side `/api/scan`), copy [.env.example](file:///d:/Projects/Spendwise/.env.example) to `.env.local` (or configure in Vercel) and set `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `TOKEN_ENCRYPTION_KEY`, `CRON_SECRET`, and `NEXT_PUBLIC_APP_URL`, then run:
```bash
npm run db:migrate
```

---

## Verification & Tests

```bash
npm test              # Runs Vitest suite (6 test files, 35 tests)
npx tsc --noEmit      # Strict TypeScript check
npm run build         # Production build verification
```

---

## Tech Stack

- **Framework:** Next.js 15 App Router, React 19, TypeScript (strict)
- **Styling & Motion:** Tailwind CSS, Framer Motion, Lenis Smooth Scroll, `next-themes`
- **Charts & Spreadsheets:** Recharts, SheetJS (`xlsx`), File System Access API + IndexedDB
- **Optional Cloud Layer:** Auth.js v5 (`next-auth`), Drizzle ORM, PostgreSQL, `googleapis`, `@anthropic-ai/sdk`, Zod
- **Testing:** Vitest

---

## License

MIT License.
