import type { TransactionType } from "./finance";
import type { PaymentMethod, StoredTransaction } from "./local-store";

export const PAYMENT_MODE_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI",
  bank: "Bank",
  card: "Card",
  cash: "Cash",
};

export function isOutflowType(type: TransactionType): boolean {
  return type === "expense" || type === "lent" || type === "repayment_made";
}

export function isPeopleType(type: TransactionType): boolean {
  return (
    type === "lent" ||
    type === "borrowed" ||
    type === "repayment_received" ||
    type === "repayment_made"
  );
}

export function cleanRupeeInput(val: string): string {
  const cleaned = val.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join("").slice(0, 2)}`;
}

/**
 * Prevents open-redirect attacks by restricting post-login redirects to safe internal paths.
 */
export function sanitizeCallbackUrl(raw: string | null): string {
  if (!raw) return "/dashboard";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/dashboard";
  }
  return trimmed;
}

/**
 * Groups an already-sorted list of transactions into display-friendly date buckets.
 */
export function groupTransactionsByDateLabel(
  txs: StoredTransaction[]
): Array<{ label: string; items: StoredTransaction[] }> {
  const groups: Array<{ label: string; items: StoredTransaction[] }> = [];
  const map = new Map<string, StoredTransaction[]>();

  const now = new Date();
  const todayStr = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();

  for (const tx of txs) {
    const d = new Date(tx.date);
    const dStr = d.toDateString();
    let label: string;

    if (dStr === todayStr) {
      label = "Today";
    } else if (dStr === yesterdayStr) {
      label = "Yesterday";
    } else {
      label = d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }

    let bucket = map.get(label);
    if (!bucket) {
      bucket = [];
      map.set(label, bucket);
      groups.push({ label, items: bucket });
    }
    bucket.push(tx);
  }

  return groups;
}
