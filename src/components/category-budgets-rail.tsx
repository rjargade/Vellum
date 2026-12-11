"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  SlidersHorizontal,
  Check,
  HandCoins,
  FileSpreadsheet,
  ArrowUpRight,
} from "lucide-react";
import { formatINR } from "@/lib/finance";
import { cn } from "@/lib/utils";

const BUDGET_STORAGE_KEY = "vellum_category_budgets_v1";
const LEDGER_NOTE_KEY = "vellum_ledger_note_v1";

export interface CategoryBudgetRow {
  id: string;
  name: string;
  color: string;
  spentRupees: number;
}

interface CategoryBudgetsRailProps {
  categories: CategoryBudgetRow[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  peopleLedger: Array<{
    person: string;
    direction: string;
    status: string;
    formattedAmount: string;
  }>;
  onSettlePerson?: (item: any) => void;
  linkedExcelName?: string | null;
  onExportExcel?: () => void;
}

export function CategoryBudgetsRail({
  categories,
  selectedCategoryId,
  onSelectCategory,
  peopleLedger,
  onSettlePerson,
  linkedExcelName,
  onExportExcel,
}: CategoryBudgetsRailProps) {
  const [limits, setLimits] = React.useState<Record<string, number>>({});
  const [editingLimits, setEditingLimits] = React.useState(false);
  const [draftLimits, setDraftLimits] = React.useState<Record<string, string>>({});

  const [ledgerNote, setLedgerNote] = React.useState("");
  const [editingNote, setEditingNote] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (raw) {
        setLimits(JSON.parse(raw));
      }
      const savedNote = localStorage.getItem(LEDGER_NOTE_KEY);
      if (savedNote) {
        setLedgerNote(savedNote);
      }
    } catch {
      // ignore storage parse failures
    }
  }, []);

  const totalSpent = React.useMemo(
    () => categories.reduce((sum, c) => sum + c.spentRupees, 0),
    [categories]
  );

  const openEditLimits = () => {
    const drafts: Record<string, string> = {};
    for (const c of categories) {
      drafts[c.id] = limits[c.id] ? String(limits[c.id]) : "";
    }
    setDraftLimits(drafts);
    setEditingLimits(true);
  };

  const saveLimits = () => {
    const next: Record<string, number> = { ...limits };
    for (const [id, val] of Object.entries(draftLimits)) {
      const num = parseFloat(val);
      if (!isNaN(num) && num > 0) {
        next[id] = num;
      } else {
        delete next[id];
      }
    }
    setLimits(next);
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setEditingLimits(false);
  };

  const saveNote = (val: string) => {
    setLedgerNote(val);
    try {
      localStorage.setItem(LEDGER_NOTE_KEY, val);
    } catch {}
    setEditingNote(false);
  };

  return (
    <aside className="space-y-5 lg:sticky lg:top-24">
      {/* Category Budgets Card */}
      <div className="vellum-surface rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl text-foreground tracking-tight">
              Category Budgets
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {selectedCategoryId
                ? "Click active category again to clear filter"
                : "Click a category to filter ledger"}
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => (editingLimits ? saveLimits() : openEditLimits())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl vellum-pill text-[11px] font-medium text-foreground"
          >
            {editingLimits ? (
              <>
                <Check className="w-3 h-3 text-status-safe" />
                <span>Done</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3 h-3" />
                <span>Limits</span>
              </>
            )}
          </motion.button>
        </div>

        {categories.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4">
            No expense categories available yet.
          </p>
        ) : (
          <div className="space-y-3">
            {categories.map((cat) => {
              const limit = limits[cat.id];
              const isSelected = selectedCategoryId === cat.id;
              const ratio =
                limit && limit > 0
                  ? cat.spentRupees / limit
                  : totalSpent > 0
                  ? cat.spentRupees / totalSpent
                  : 0;
              const fillPct = Math.min(Math.max(ratio * 100, cat.spentRupees > 0 ? 4 : 0), 100);

              const statusColorClass =
                limit && limit > 0
                  ? ratio > 1
                    ? "bg-status-overspend"
                    : ratio >= 0.8
                    ? "bg-status-warning"
                    : "bg-status-safe"
                  : "bg-[#1C1B19] dark:bg-[#F97316]";

              const statusTextClass =
                limit && limit > 0
                  ? ratio > 1
                    ? "text-status-overspend"
                    : ratio >= 0.8
                    ? "text-status-warning"
                    : "text-status-safe"
                  : "text-muted-foreground";

              return (
                <div key={cat.id} className="space-y-1.5">
                  {editingLimits ? (
                    <div className="flex items-center justify-between gap-2 py-1">
                      <span className="text-xs font-medium text-foreground truncate">
                        {cat.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] tabular-mono text-muted-foreground">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          step="100"
                          placeholder="No limit"
                          value={draftLimits[cat.id] ?? ""}
                          onChange={(e) =>
                            setDraftLimits((prev) => ({
                              ...prev,
                              [cat.id]: e.target.value,
                            }))
                          }
                          className="w-24 h-8 px-2.5 rounded-xl vellum-pill text-xs tabular-mono text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCategory(isSelected ? null : cat.id)
                      }
                      className={cn(
                        "w-full text-left p-2.5 -mx-2.5 rounded-2xl transition-colors",
                        isSelected
                          ? "vellum-pill"
                          : "hover:bg-black/[0.03] dark:hover:bg-white/[0.03]"
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <span className="text-xs font-medium text-foreground truncate">
                          {cat.name}
                        </span>
                        <span className="text-[11px] tabular-mono shrink-0">
                          <span className="font-semibold text-foreground">
                            {formatINR(cat.spentRupees.toFixed(2))}
                          </span>
                          {limit && limit > 0 ? (
                            <span className={cn("ml-1", statusTextClass)}>
                              / {formatINR(limit.toFixed(0)).replace(".00", "")}
                            </span>
                          ) : (
                            <span className="text-muted-foreground ml-1">
                              ({Math.round(ratio * 100)}%)
                            </span>
                          )}
                        </span>
                      </div>

                      {/* Inset Progress Track */}
                      <div className="h-2.5 w-full rounded-full vellum-inset-track overflow-hidden p-[1px]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${fillPct}%` }}
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 30,
                          }}
                          className={cn("h-full rounded-full", statusColorClass)}
                        />
                      </div>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* People Ledger Compact Callout (shown when real people balances exist) */}
      {peopleLedger.length > 0 && (
        <div className="vellum-surface rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HandCoins className="w-4 h-4 text-status-warning" />
              <h3 className="font-serif text-lg text-foreground">
                Split Balances
              </h3>
            </div>
            <span className="text-[11px] text-muted-foreground tabular-mono">
              {peopleLedger.length} active
            </span>
          </div>

          <div className="space-y-2">
            {peopleLedger.slice(0, 4).map((item) => {
              const isTheyOwe =
                item.direction === "they_owe_me" ||
                item.status === "you_are_owed";
              const isIOwe =
                item.direction === "i_owe_them" || item.status === "you_owe";
              return (
                <div
                  key={item.person}
                  className="flex items-center justify-between gap-2 py-1.5 border-b border-black/[0.05] dark:border-white/[0.06] last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">
                      {item.person}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {isTheyOwe ? "Owes you" : isIOwe ? "You owe" : "Settled"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={cn(
                        "text-xs font-semibold tabular-mono",
                        isTheyOwe
                          ? "text-status-safe"
                          : isIOwe
                          ? "text-status-overspend"
                          : "text-muted-foreground"
                      )}
                    >
                      {item.formattedAmount}
                    </p>
                    {(isTheyOwe || isIOwe) && onSettlePerson && (
                      <button
                        type="button"
                        onClick={() => onSettlePerson(item)}
                        className="text-[10px] font-medium text-muted-foreground hover:text-foreground dark:hover:text-primary underline"
                      >
                        Settle
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Ledger Note Callout */}
      <div className="vellum-surface rounded-3xl p-5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
            Ledger Note
          </span>
          <button
            type="button"
            onClick={() => setEditingNote((v) => !v)}
            className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {editingNote ? "Cancel" : "Edit"}
          </button>
        </div>

        {editingNote ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveNote(ledgerNote);
            }}
            className="space-y-2"
          >
            <textarea
              rows={2}
              value={ledgerNote}
              onChange={(e) => setLedgerNote(e.target.value)}
              placeholder="Write a note for this month's ledger..."
              className="w-full rounded-2xl p-3 text-xs vellum-pill text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-3 py-1 rounded-xl vellum-cta text-[11px] font-medium"
              >
                Save Note
              </button>
            </div>
          </form>
        ) : (
          <p className="text-xs text-muted-foreground leading-relaxed">
            {ledgerNote
              ? ledgerNote
              : "All figures are stored locally in exact paise precision and ready for workbook export."}
          </p>
        )}

        <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] space-y-1.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("vellum-open-excel-hub"))}
            className="w-full flex items-center justify-between text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          >
            <span className="flex items-center gap-1.5 truncate">
              <FileSpreadsheet className="w-3.5 h-3.5 text-status-safe shrink-0" />
              <span className="truncate">
                {linkedExcelName
                  ? `Synced: ${linkedExcelName}`
                  : "Attach or create Excel (.xlsx)"}
              </span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </button>

          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="w-full text-left text-[11px] text-muted-foreground/80 hover:text-foreground transition-colors pl-5"
            >
              Download snapshot (.xlsx)
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
