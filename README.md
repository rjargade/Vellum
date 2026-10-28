# SpendWise 💸

> **Privacy-First Personal Expense Tracker & People Debt Ledger for India.**  
> Track daily expenses, split balances, scan bills & UPI screenshots, and automatically mirror your financial records to your personal Google Sheet in Google Drive.

[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-PostgreSQL-C5F74F?logo=drizzle)](https://orm.drizzle.team/)
[![Auth.js v5](https://img.shields.io/badge/Auth.js-v5_Beta-purple)](https://authjs.dev/)
[![Anthropic Claude](https://img.shields.io/badge/Anthropic-Claude_3.5_Sonnet-D97706?logo=anthropic)](https://www.anthropic.com/)
[![Vitest](https://img.shields.io/badge/Vitest-Tests_Passing-green?logo=vitest)](https://vitest.dev/)

---

## 🌟 Key Highlights & Philosophy

- **True Data Sovereignty:** PostgreSQL (Supabase) is the source of truth, and your data is continuously mirrored one-way to your own Google Sheet in your personal Google Drive.
- **Drive File Scope Only:** SpendWise requests **strictly** `https://www.googleapis.com/auth/drive.file`. We can only access spreadsheets created by SpendWise; we have zero access to your photos, personal documents, or other Drive files.
- **Cryptographic Protection:** Google OAuth refresh tokens are encrypted at rest using **AES-256-GCM** with a random 12-byte initialization vector (IV) per encryption.
- **100% Integer Paise Arithmetic:** Built on a pure mathematical module (`src/lib/finance.ts`). Floating-point arithmetic on currency is strictly forbidden.
- **Indian Financial Nuance:** Native INR formatting (`1,23,456.00`), UPI screenshot OCR support (Google Pay, PhonePe, Paytm, CRED), and a bidirectional **People Ledger** (who owes whom).
- **Dual Visual Identity:**
  - **Dark Mode (Claymorphism):** Soft puffy 3D clay elevation (`#1B1D2A` base), inset pressed inputs, pastel mint/lavender/peach accents, and active depress dynamics (`scale-97`).
  - **Light Mode (Glassmorphism):** Soft gradient backdrop with floating color blobs, `backdrop-blur-xl` glass panels, and diffuse elevation.
- **PWA & Offline-First:** Instant `<5-second` expense logging, client-side camera/screenshot downscaling, and IndexedDB offline queue with idempotency keys that flush automatically when reconnected.

---

## 🧱 Tech Stack

- **Framework:** Next.js 15 (App Router, React 19)
- **Language:** TypeScript (Strict mode enabled)
- **Styling:** Tailwind CSS, custom Claymorphism/Glassmorphism tokens, `next-themes`
- **Database:** PostgreSQL (Supabase / Neon) via Drizzle ORM & `drizzle-kit`
- **Authentication:** Auth.js v5 (`next-auth@beta`) with Google OAuth provider
- **Google Sheets Integration:** Official `googleapis` library
- **Bill & Receipt Scanning:** Anthropic Claude Vision Messages API (`@anthropic-ai/sdk`)
- **Testing:** Vitest with pure unit test coverage for math, encryption, magic bytes, and env validation
- **PWA:** Service Worker shell caching, offline fallback page, Web App Manifest, IndexedDB offline sync

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js:** v20.x or v22.x LTS
- **Package Manager:** `npm`
- **PostgreSQL Database:** A running Supabase instance or local PostgreSQL DB

### 2. Clone and Install
```bash
git clone https://github.com/rjargade/Spendwise.git
cd Spendwise
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Fill in the required keys:
```env
# PostgreSQL connection string
DATABASE_URL="postgresql://postgres:password@localhost:5432/spendwise"

# Auth.js Secret (generate with: openssl rand -base64 32)
AUTH_SECRET="your-generated-auth-secret"

# Google Cloud OAuth Credentials
AUTH_GOOGLE_ID="your-client-id.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="your-client-secret"

# AES-256-GCM Token Encryption Key (Exactly 32 bytes base64)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
TOKEN_ENCRYPTION_KEY="your-32-byte-base64-key"

# Anthropic Claude API Key for receipt scanning
ANTHROPIC_API_KEY="sk-ant-api03-..."
ANTHROPIC_MODEL="claude-3-5-sonnet-20241022"

# Cron Secret for background sync endpoint authorization
CRON_SECRET="your-cron-secret-token"

# Public App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Push Database Schema
Run Drizzle Kit to create all tables, enums, and indexes in your database:
```bash
npm run db:push
```
*(Or run `npm run db:migrate` if applying via SQL migrations).*

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ⚙️ Google Cloud & OAuth Setup Instructions

To enable Google Sign-In and automated Google Sheets sync:

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (e.g., `SpendWise-App`).
3. Navigate to **APIs & Services > Library** and enable:
   - **Google Drive API**
   - **Google Sheets API**
4. Configure the **OAuth Consent Screen**:
   - User Type: **External**
   - App Name: `SpendWise`
   - User Support Email: your email
   - Developer Contact Info: your email
   - Under **Scopes**, click **Add or Remove Scopes** and select:
     - `.../auth/userinfo.email`
     - `.../auth/userinfo.profile`
     - `openid`
     - `https://www.googleapis.com/auth/drive.file` *(Permits access only to files created by SpendWise)*
5. Navigate to **APIs & Services > Credentials**:
   - Click **Create Credentials > OAuth client ID**.
   - Application Type: **Web application**.
   - Name: `SpendWise Web Client`.
   - **Authorized JavaScript origins:**
     - `http://localhost:3000`
     - `https://your-production-domain.vercel.app`
   - **Authorized redirect URIs:**
     - `http://localhost:3000/api/auth/callback/google`
     - `https://your-production-domain.vercel.app/api/auth/callback/google`
6. Copy the **Client ID** and **Client Secret** into your `.env.local` (`AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`).

---

## 📊 Database Schema (PostgreSQL via Drizzle)

- **`users`**: Core user accounts (`id uuid pk`, `google_sub unique`, `email unique`, `name`, `image`, `created_at`).
- **`google_tokens`**: Encrypted refresh tokens (`user_id fk unique`, `refresh_token_enc`, `updated_at`).
- **`accounts`**: User financial accounts (`id uuid pk`, `user_id fk`, `name`, `type [cash|bank|upi|wallet]`, `opening_balance numeric(12,2)`).
- **`categories`**: User & default transaction categories (`id uuid pk`, `user_id fk nullable`, `name`, `icon`, `color`, `is_default`).
- **`transactions`**: Double-entry ledger rows (`id uuid pk`, `user_id fk`, `account_id fk`, `category_id fk`, `date`, `type`, `amount numeric(12,2)`, `person`, `note`, `source`, `deleted_at`).
- **`sheet_connections`**: User Google Drive links (`user_id fk unique`, `spreadsheet_id`, `created_at`, `last_synced_at`).
- **`sync_jobs`**: One-way async replication queue (`id uuid pk`, `user_id fk`, `transaction_id`, `op [upsert|delete]`, `status [pending|done|failed]`, `attempts`, `next_attempt_at`, `last_error`).

---

## 🧪 Testing & Code Quality

SpendWise maintains strict code quality and test coverage across money math, security, and parsing:

```bash
# Run ESLint (0 warnings, 0 errors)
npm run lint

# Run Vitest Unit Tests (29 tests across finance, crypto, magic bytes, env)
npm test

# Run Next.js Production Build
npm run build
```

---

## 🚢 Deploying to Vercel

1. Push this repository to GitHub (`https://github.com/rjargade/Spendwise`).
2. Log in to [Vercel](https://vercel.com/) and import the project.
3. In **Settings > Environment Variables**, add all environment variables from `.env.local`.
4. Ensure `NEXT_PUBLIC_APP_URL` points to your production Vercel domain (`https://spendwise.vercel.app`).
5. Update your Google Cloud OAuth Client with the production callback URI:
   `https://your-domain.vercel.app/api/auth/callback/google`
6. Deploy! The included `vercel.json` will automatically schedule `/api/cron/sync` every 10 minutes to process queued sync jobs.

---

## 🛡️ Privacy & Compliance (DPDP Act India)

- **Ephemeral Receipt Processing:** Images uploaded for bill scanning are downscaled locally and processed in memory. **Receipt images are never saved to disk or database.**
- **Right to Portability:** Users can export their full financial profile, accounts, and history as JSON or CSV from `/settings` anytime.
- **Right to Erasure:** A single-click hard deletion in `/settings` permanently purges the user profile, encrypted tokens, accounts, and all transaction history from the database.
- **Non-Advisory Disclaimer:** SpendWise is an informational bookkeeping software utility and is not an investment advisor or SEBI-registered intermediary.

---

## 📄 License

MIT &copy; SpendWise India
