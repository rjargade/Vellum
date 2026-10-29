# SpendWise 💸

> **Zero-Server, Local-First Personal Expense Tracker & People Debt Ledger with Direct Excel Auto-Append.**  
> Track daily expenses, split debts with friends, scan bills & UPI screenshots, and automatically append every transaction directly into your personal Excel (`.xlsx`) workbook on your computer.

[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Excel Sync](https://img.shields.io/badge/Excel-Direct_.xlsx_Auto--Append-107C41?logo=microsoft-excel)](https://www.microsoft.com/excel)
[![Vitest](https://img.shields.io/badge/Vitest-30_Tests_Passing-green?logo=vitest)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## 🌟 Key Highlights & Philosophy

- **Zero-Server Simplicity:** No database server, no Supabase, no Docker, and no cloud signup required. Anyone can clone and run it with `npm run dev` out-of-the-box.
- **Direct Excel Auto-Append (`.xlsx`):** Link any Excel workbook on your computer using the browser's File System Access API. Every time you log or edit an expense in the UI, SpendWise **automatically appends and updates the rows in your local `.xlsx` file on disk**!
- **Multi-Tab Financial Workbook:** The generated Excel file includes:
  - **`Summary & Totals`**: Live totals (Total Income, Total Expense, Net Savings), Category Breakdown, and Monthly performance.
  - **`Transactions`**: Full passbook with Date, Type, Category, Account, Amount (₹), Notes, and Split Persons.
  - **`People Ledger`**: Who owes whom, total lent, total borrowed, and settlement status.
  - **`Accounts`**: Bank, UPI, Cash, and Credit Card opening & current balances.
- **Instant Export & Import:** Download your updated Excel file anytime with 1 click, or import an existing Excel workbook to restore all your records.
- **100% Integer Paise Arithmetic:** Built on a pure mathematical module (`src/lib/finance.ts`). Floating-point currency errors are mathematically impossible.
- **Indian Financial Nuance:** Native INR formatting (`1,23,456.00`), UPI screenshot OCR support (Google Pay, PhonePe, Paytm, CRED), and a bidirectional **People Debt Ledger** with 1-click settlement.
- **Dual Visual Identity:**
  - **Dark Mode (Claymorphism):** Soft puffy 3D clay elevation (`#1B1D2A` base), inset pressed inputs, pastel mint/lavender/peach accents, and active depress dynamics (`scale-97`).
  - **Light Mode (Glassmorphism):** Soft gradient backdrop with floating color blobs, `backdrop-blur-xl` glass panels, and diffuse elevation.
- **Offline-First PWA:** Installable as a native app on desktop or phone. Works completely offline with instant `<5-second` expense logging.

---

## 🚀 Quick Start (Zero Setup in 60 Seconds)

### 1. Prerequisites
- **Node.js:** v18.x, v20.x, or v22.x LTS ([Download Node.js](https://nodejs.org/))
- **Git** ([Download Git](https://git-scm.com/))

### 2. Clone & Install
```bash
git clone https://github.com/rjargade/Spendwise.git
cd Spendwise
npm install
```

### 3. Launch App
```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser!  
*No `.env` file, database configuration, or cloud signup is needed.*

---

## 📊 Comprehensive User Setup & Feature Guide

### 1. Setting Up Your Excel Auto-Append
1. Open the Dashboard at `http://localhost:3000/dashboard`.
2. Click the **"Excel Sync"** button in the left sidebar (or the green Excel button in the bottom navigation on mobile).
3. Click **"Link or Create Local Excel File"**.
4. Choose a folder on your computer (e.g., Desktop or Documents) and save it as `SpendWise_Expenses.xlsx`.
5. You'll see an active green indicator: `Active: SpendWise_Expenses.xlsx`.
6. **Now every transaction you log or edit in SpendWise will automatically append and update this Excel file on your disk in real time!**

> **Browser Compatibility Note:** Direct local disk auto-saving uses the modern Chromium File System Access API (supported in Google Chrome, Microsoft Edge, Brave, Opera, Arc). If you use Firefox or Safari, you can use the **Export .xlsx Now** button anytime for 1-click downloads.

---

### 2. Logging Daily Expenses & Income
1. Click **"Log Transaction"** or **"+ Quick Add"**.
2. Select **Expense** or **Income**.
3. Choose your Category (e.g. *Food & Dining*, *Groceries*, *Travel*, *Shopping*, *Bills*).
4. Select your Account (e.g. *UPI*, *Bank Account*, *Cash*, *Credit Card*).
5. Enter the amount (e.g. `₹450.00`) and optional note.
6. Click **Save Transaction** &rarr; Your total net balance, monthly spending, and category breakdown charts update instantly!

---

### 3. Using the People Debt Ledger (Who Owes Whom)
SpendWise includes a bidirectional Indian debt ledger designed for splitting with roommates, friends, and family:

- **Lending Money:**  
  Select **Lent** &rarr; Enter Amount (e.g. `₹2,000.00`) &rarr; Enter Person Name (e.g. `Rahul`).  
  *The dashboard immediately reflects: **Rahul &rarr; Owes You ₹2,000.00**.*

- **Recording Repayments with 1 Click:**  
  On the Dashboard under **Who Owes Whom**, hover or click **"Record Repayment →"** on Rahul's card.  
  *SpendWise automatically pre-fills the Quick Add form with Rahul and the exact remaining balance!*

- **Borrowing Money:**  
  Select **Borrowed** &rarr; Enter Amount & Person Name.  
  *The card displays: **You Owe ₹X.XX** in clear, prominent rose styling.*

---

### 4. Customizing Your Ledger & Accounts
In **Settings** (`/settings`):
- **Ledger Name:** Personalize your title (e.g., `Jayant's Ledger`).
- **Accounts & Wallets:** Add your bank accounts, credit cards, or cash envelopes with custom opening balances.
- **Categories:** Add custom spending or income categories with your favorite colors.
- **Data Sovereignty:**
  - **Export Full Excel (.xlsx):** Generates the formatted 4-tab workbook.
  - **Export Offline JSON:** Complete machine-readable data backup.
  - **Reset Local Data:** Safely wipes local cache if you ever want a fresh start.

---

### 5. Optional: AI Receipt & UPI Screenshot Scanning
If you would like to use Claude Vision to photograph physical paper bills or upload UPI payment screenshots:
1. Go to **Settings** (`/settings`).
2. Under **Receipt & UPI OCR Scanning Key**, paste your Anthropic API Key (`sk-ant-api03-...`).
3. Click **Save Key**.
4. Your API key is stored strictly inside your browser's private `localStorage` and is never sent to any external server or saved to disk.
5. In Quick Add, click the **Camera / Upload icon** to scan receipts with automatic amount and merchant extraction!

---

## 🧱 Tech Stack

- **Framework:** Next.js 15 (App Router, React 19)
- **Language:** TypeScript (Strict mode enabled)
- **Spreadsheet Engine:** SheetJS (`xlsx`) with custom multi-sheet workbook generation
- **Styling:** Tailwind CSS, custom Claymorphism/Glassmorphism tokens, `next-themes`
- **Charts:** Recharts (responsive category breakdown & daily timeline)
- **Testing:** Vitest with unit test coverage for math, Excel generation, and magic bytes verification
- **PWA:** Service Worker shell caching, Web App Manifest, offline support

---

## 🧪 Testing

Run the Vitest test suite:
```bash
npm test
```
All 30 unit tests covering financial integer math, Excel multi-tab generation, and image verification will run.

---

## 📄 License

MIT License. Free and open source for personal financial sovereignty.
