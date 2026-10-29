# SpendWise 💸

> **Zero-Server, Local-First Personal Expense Tracker & People Debt Ledger with Direct Excel Auto-Append.**  
> Track daily expenses, split debts with friends, scan bills & UPI screenshots, and automatically append every transaction directly into your personal Excel (`.xlsx`) workbook on your computer.

[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Excel Sync](https://img.shields.io/badge/Excel-Direct_.xlsx_Auto--Append-107C41?logo=microsoft-excel)](https://www.microsoft.com/excel)
[![Vitest](https://img.shields.io/badge/Vitest-30_Tests_Passing-green?logo=vitest)](https://vitest.dev/)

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
- **Indian Financial Nuance:** Native INR formatting (`1,23,456.00`), UPI screenshot OCR support (Google Pay, PhonePe, Paytm, CRED), and a bidirectional **People Debt Ledger**.
- **Dual Visual Identity:**
  - **Dark Mode (Claymorphism):** Soft puffy 3D clay elevation (`#1B1D2A` base), inset pressed inputs, pastel mint/lavender/peach accents, and active depress dynamics (`scale-97`).
  - **Light Mode (Glassmorphism):** Soft gradient backdrop with floating color blobs, `backdrop-blur-xl` glass panels, and diffuse elevation.
- **Offline-First PWA:** Installable as a native app on desktop or phone. Works completely offline with instant `<5-second` expense logging.

---

## 🚀 Quick Start (Zero Setup)

### 1. Clone & Install
```bash
git clone https://github.com/rjargade/Spendwise.git
cd Spendwise
npm install
```

### 2. Start Application
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.  
No `.env` file or database configuration is required to start logging expenses!

---

## 📊 How the Excel Integration Works

1. **Open the Dashboard or Settings &rarr; Excel Hub.**
2. Click **"Link or Create Local Excel File"** and choose where you want your file saved (e.g. `SpendWise_Expenses.xlsx` on your Desktop).
3. **Log transactions in the UI:** Every time you add, edit, or delete an expense, SpendWise automatically appends the row to your linked file on disk in real-time.
4. **Open in Microsoft Excel, LibreOffice, or Google Sheets:** View pre-calculated summary KPIs, monthly breakdown tables, categorized expenses, and friend split balances.
5. **Switching Devices?** Click **"Import from Excel"** to restore all transactions from any SpendWise `.xlsx` file.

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
