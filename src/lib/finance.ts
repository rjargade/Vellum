export type TransactionType =
  | "expense"
  | "income"
  | "lent"
  | "borrowed"
  | "repayment_received"
  | "repayment_made";

export interface TransactionMoneyInput {
  type: TransactionType;
  amount: string | number | bigint;
  person?: string | null;
  deletedAt?: Date | string | null;
}

export interface PersonLedgerEntry {
  person: string;
  lentPaise: bigint;
  repaymentReceivedPaise: bigint;
  borrowedPaise: bigint;
  repaymentMadePaise: bigint;
  theyOweMePaise: bigint;
  iOweThemPaise: bigint;
  netPaise: bigint;
  direction: "they_owe_me" | "i_owe_them" | "settled";
  formattedAmount: string;
}

/**
 * Converts an INR amount string, number, or bigint to exact integer paise (BigInt).
 * Never uses floating-point arithmetic.
 */
export function toPaise(value: string | number | bigint): bigint {
  if (typeof value === "bigint") {
    return value;
  }

  const str = String(value).trim();
  if (!str) {
    throw new Error("Cannot convert empty value to paise");
  }

  // Handle negative sign
  const isNegative = str.startsWith("-");
  const cleanStr = isNegative ? str.slice(1) : str;

  // Split into integer and fractional parts
  const parts = cleanStr.split(".");
  if (parts.length > 2) {
    throw new Error(`Invalid currency amount format: ${value}`);
  }

  const intPartStr = parts[0] || "0";
  let fracPartStr = parts[1] || "";

  if (!/^\d+$/.test(intPartStr) || (fracPartStr && !/^\d+$/.test(fracPartStr))) {
    throw new Error(`Invalid non-numeric characters in amount: ${value}`);
  }

  // Round / pad fractional part to exactly 2 decimal places (paise)
  if (fracPartStr.length > 2) {
    // Round to nearest paise
    const firstTwo = fracPartStr.slice(0, 2);
    const thirdDigit = parseInt(fracPartStr[2], 10);
    let paiseFromFrac = BigInt(firstTwo);
    if (thirdDigit >= 5) {
      paiseFromFrac += 1n;
    }
    fracPartStr = paiseFromFrac.toString().padStart(2, "0");
  } else {
    fracPartStr = fracPartStr.padEnd(2, "0");
  }

  const totalPaise = BigInt(intPartStr) * 100n + BigInt(fracPartStr);
  return isNegative ? -totalPaise : totalPaise;
}

/**
 * Converts integer paise back to exact numeric(12,2) string representation.
 */
export function fromPaise(paise: bigint): string {
  const isNegative = paise < 0n;
  const absPaise = isNegative ? -paise : paise;
  const intPart = absPaise / 100n;
  const fracPart = (absPaise % 100n).toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${intPart.toString()}.${fracPart}`;
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an amount using Indian numbering system (1,23,456.00).
 */
export function formatINR(
  amount: string | number | bigint,
  isPaise = false
): string {
  const paiseVal = isPaise ? BigInt(amount) : toPaise(amount);
  const isNegative = paiseVal < 0n;
  const absPaise = isNegative ? -paiseVal : paiseVal;
  const intPart = absPaise / 100n;
  const fracPart = Number(absPaise % 100n) / 100;

  // We convert to standard number for Intl formatting of currency symbols and grouping
  const numVal = Number(intPart) + fracPart;
  const formatted = inrFormatter.format(numVal);
  return isNegative ? `-${formatted}` : formatted;
}

/**
 * Calculates Account Balance based on opening balance and transactions:
 * balance = opening_balance + income + borrowed + repayment_received - expense - lent - repayment_made
 */
export function calculateAccountBalance(
  openingBalance: string | number | bigint,
  transactionsList: TransactionMoneyInput[]
): {
  balancePaise: bigint;
  balanceFormatted: string;
  balanceNumeric: string;
} {
  let currentPaise = toPaise(openingBalance);

  for (const tx of transactionsList) {
    if (tx.deletedAt) continue; // ignore soft-deleted transactions

    const txPaise = toPaise(tx.amount);
    switch (tx.type) {
      case "income":
      case "borrowed":
      case "repayment_received":
        currentPaise += txPaise;
        break;
      case "expense":
      case "lent":
      case "repayment_made":
        currentPaise -= txPaise;
        break;
    }
  }

  return {
    balancePaise: currentPaise,
    balanceFormatted: formatINR(currentPaise, true),
    balanceNumeric: fromPaise(currentPaise),
  };
}

/**
 * Calculates People Ledger per person:
 * they_owe_me = lent - repayment_received
 * i_owe_them = borrowed - repayment_made
 * net = they_owe_me - i_owe_them
 */
export function calculatePeopleLedger(
  transactionsList: TransactionMoneyInput[]
): PersonLedgerEntry[] {
  const ledgerMap = new Map<
    string,
    {
      lent: bigint;
      repaymentReceived: bigint;
      borrowed: bigint;
      repaymentMade: bigint;
    }
  >();

  for (const tx of transactionsList) {
    if (tx.deletedAt) continue;
    const person = tx.person?.trim();
    if (!person) continue;

    if (!ledgerMap.has(person)) {
      ledgerMap.set(person, {
        lent: 0n,
        repaymentReceived: 0n,
        borrowed: 0n,
        repaymentMade: 0n,
      });
    }

    const entry = ledgerMap.get(person)!;
    const txPaise = toPaise(tx.amount);

    switch (tx.type) {
      case "lent":
        entry.lent += txPaise;
        break;
      case "repayment_received":
        entry.repaymentReceived += txPaise;
        break;
      case "borrowed":
        entry.borrowed += txPaise;
        break;
      case "repayment_made":
        entry.repaymentMade += txPaise;
        break;
    }
  }

  const results: PersonLedgerEntry[] = [];

  for (const [person, entry] of ledgerMap.entries()) {
    const theyOweMePaise = entry.lent - entry.repaymentReceived;
    const iOweThemPaise = entry.borrowed - entry.repaymentMade;
    const netPaise = theyOweMePaise - iOweThemPaise;

    let direction: "they_owe_me" | "i_owe_them" | "settled" = "settled";
    let absAmountPaise = 0n;

    if (netPaise > 0n) {
      direction = "they_owe_me";
      absAmountPaise = netPaise;
    } else if (netPaise < 0n) {
      direction = "i_owe_them";
      absAmountPaise = -netPaise;
    }

    results.push({
      person,
      lentPaise: entry.lent,
      repaymentReceivedPaise: entry.repaymentReceived,
      borrowedPaise: entry.borrowed,
      repaymentMadePaise: entry.repaymentMade,
      theyOweMePaise,
      iOweThemPaise,
      netPaise,
      direction,
      formattedAmount: formatINR(absAmountPaise, true),
    });
  }

  // Sort by highest balance owed first
  return results.sort((a, b) => {
    const aAbs = a.netPaise < 0n ? -a.netPaise : a.netPaise;
    const bAbs = b.netPaise < 0n ? -b.netPaise : b.netPaise;
    return Number(bAbs - aAbs);
  });
}

/**
 * Enforces money rules:
 * - Person field is required for lent, borrowed, repayment_*; forbidden for others.
 * - Category required only for expense and income.
 * - Amount must be strictly positive.
 */
/**
 * Helper alias: converts rupees to BigInt paise
 */
export const rupeesToPaise = toPaise;

/**
 * Helper alias: converts BigInt paise to number or string in rupees
 */
export function paiseToRupees(paise: bigint | number | string): number {
  const p = BigInt(paise);
  return Number(p) / 100;
}

/**
 * Checks if a transaction type is a people debt ledger transaction
 */
export function isPeopleTx(type: TransactionType): boolean {
  return ["lent", "borrowed", "repayment_received", "repayment_made"].includes(type);
}

export function validateTransactionRules(data: {
  type: TransactionType;
  person?: string | null;
  categoryId?: string | null;
  amount: string | number | bigint;
}): { valid: boolean; error?: string } {
  const paise = toPaise(data.amount);
  if (paise <= 0n) {
    return { valid: false, error: "Transaction amount must be greater than zero." };
  }

  const isPeople = isPeopleTx(data.type);

  if (isPeople) {
    if (!data.person || !data.person.trim()) {
      return {
        valid: false,
        error: `Person name is required for transaction type '${data.type}'.`,
      };
    }
    if (data.categoryId) {
      return {
        valid: false,
        error: `Category is forbidden for transaction type '${data.type}'.`,
      };
    }
  } else {
    // expense or income
    if (!data.categoryId) {
      return {
        valid: false,
        error: `Category is required for transaction type '${data.type}'.`,
      };
    }
    if (data.person && data.person.trim()) {
      return {
        valid: false,
        error: `Person name is forbidden for transaction type '${data.type}'.`,
      };
    }
  }

  return { valid: true };
}
