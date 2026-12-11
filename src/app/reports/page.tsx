"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { toSafeCsvCell } from "@/lib/sanitize";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AppNav } from "@/components/app-nav";
import { Download, Printer } from "lucide-react";

const QuickAddSheet = dynamic(
  () => import("@/components/quick-add-sheet").then((m) => m.QuickAddSheet),
  { ssr: false }
);

const ReportsCharts = dynamic(
  () => import("@/components/reports-charts").then((m) => m.ReportsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-80 w-full rounded-3xl" />
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    ),
  }
);

export default function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = React.useState(
    new Date().toISOString().slice(0, 7)
  );
  const [reportData, setReportData] = React.useState<any>(null);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [quickAddOpen, setQuickAddOpen] = React.useState(false);

  const loadReport = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const { localStore } = await import("@/lib/local-store");
      const monthly = localStore.getMonthlyReport(selectedMonth);
      const allTxs = localStore.getTransactions();
      const monthTxs = allTxs.filter((t) => t.date.startsWith(selectedMonth));

      const categoriesWithCount = monthly.categoryBreakdown.map((c) => ({
        id: c.category,
        name: c.category,
        color: c.color,
        count: monthTxs.filter((t) => t.categoryName === c.category).length,
        amount: c.amount,
        amountFormatted: c.formattedAmount,
        percentage: c.percentage,
      }));

      // Build full day-by-day bar chart series for the selected month
      const [yStr, mStr] = selectedMonth.split("-");
      const year = parseInt(yStr, 10);
      const mon = parseInt(mStr, 10);
      const daysInMonth =
        !isNaN(year) && !isNaN(mon) ? new Date(year, mon, 0).getDate() : 30;
      const spendByDay = new Map<string, number>();
      const incomeByDay = new Map<string, number>();

      for (const tx of monthTxs) {
        const dayKey = tx.date.slice(0, 10);
        const amt = parseFloat(tx.amount) || 0;
        if (["expense", "lent", "repayment_made"].includes(tx.type)) {
          spendByDay.set(dayKey, (spendByDay.get(dayKey) || 0) + amt);
        } else if (["income", "repayment_received"].includes(tx.type)) {
          incomeByDay.set(dayKey, (incomeByDay.get(dayKey) || 0) + amt);
        }
      }

      const dailyBars = [];
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${selectedMonth}-${String(d).padStart(2, "0")}`;
        dailyBars.push({
          day: String(d),
          expense: spendByDay.get(iso) || 0,
          income: incomeByDay.get(iso) || 0,
        });
      }

      setReportData({
        totals: {
          expenseFormatted: monthly.totalExpenseFormatted,
          incomeFormatted: monthly.totalIncomeFormatted,
          netSavingsFormatted: monthly.netSavingsFormatted,
        },
        categories: categoriesWithCount,
        dailyBars,
        transactions: monthTxs,
      });

      setAccounts(localStore.getAccounts());
      setCategories(localStore.getCategories());
    } catch (err) {
      console.error("Error loading report:", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth]);

  React.useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCSV = () => {
    if (!reportData?.transactions || reportData.transactions.length === 0) {
      alert("No transactions available for this month to export.");
      return;
    }

    const headers = [
      "ID",
      "Date",
      "Type",
      "Category",
      "Account",
      "Amount (INR)",
      "Person",
      "Note",
      "Source",
    ];

    const rows = reportData.transactions.map((tx: any) => [
      toSafeCsvCell(tx.id),
      toSafeCsvCell(new Date(tx.date).toISOString().split("T")[0]),
      toSafeCsvCell(tx.type),
      toSafeCsvCell(tx.categoryName || ""),
      toSafeCsvCell(tx.accountName || ""),
      toSafeCsvCell(tx.amount),
      toSafeCsvCell(tx.person || ""),
      toSafeCsvCell(tx.note || ""),
      toSafeCsvCell(tx.source),
    ]);

    const csvString = [
      headers.join(","),
      ...rows.map((row: string[]) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Vellum_Report_${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pieData =
    reportData?.categories?.map((cat: any) => ({
      name: cat.name,
      value: cat.amount,
      percentage: cat.percentage,
      color: cat.color,
    })) || [];

  return (
    <AppNav
      selectedMonth={selectedMonth}
      onMonthChange={setSelectedMonth}
      onOpenQuickAdd={() => setQuickAddOpen(true)}
      onDataChanged={loadReport}
    >
      <div className="container max-w-6xl py-7 sm:py-10 space-y-8 print:p-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 print:hidden">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-muted-foreground">
              Monthly Statement
            </p>
            <h1 className="font-serif text-4xl text-foreground tracking-tight mt-1">
              Reports &amp; Breakdown
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Print / PDF
            </Button>
          </div>
        </div>

        {/* Printable Statement Header */}
        <div className="hidden print:block mb-6 border-b pb-4">
          <h1 className="font-serif text-3xl">Vellum Financial Statement</h1>
          <p className="text-xs text-gray-500 tabular-mono">
            Month: {selectedMonth} &bull; Generated{" "}
            {new Date().toLocaleDateString("en-IN")}
          </p>
        </div>

        {/* Unboxed Editorial Summary */}
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <div className="flex flex-wrap items-baseline justify-between gap-6 pb-6 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                Net Monthly Flow
              </span>
              <span className="font-serif text-4xl sm:text-5xl tabular-mono text-foreground">
                {reportData?.totals?.netSavingsFormatted || "₹0.00"}
              </span>
            </div>

            <div className="flex items-center gap-8">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Total Expenses
                </span>
                <span className="text-xl font-semibold tabular-mono text-status-overspend">
                  {reportData?.totals?.expenseFormatted || "₹0.00"}
                </span>
              </div>
              <div className="h-9 w-px bg-black/10 dark:bg-white/10" />
              <div>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Total Income
                </span>
                <span className="text-xl font-semibold tabular-mono text-status-safe">
                  {reportData?.totals?.incomeFormatted || "₹0.00"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Bar Graph + Pie Chart Row (lazy-loaded Recharts chunk) */}
        <ReportsCharts
          selectedMonth={selectedMonth}
          isLoading={isLoading}
          dailyBars={reportData?.dailyBars || []}
          pieData={pieData}
        />

        {/* Category Breakdown Table */}
        <Card className="p-6">
          <div className="pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <h2 className="font-serif text-2xl text-foreground">
              Category Distribution
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Share of outflow for <span className="tabular-mono">{selectedMonth}</span>
            </p>
          </div>

          {!reportData?.categories || reportData.categories.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No expenses recorded for{" "}
              <span className="tabular-mono">{selectedMonth}</span>.
            </div>
          ) : (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    <th className="py-3 px-2">Category</th>
                    <th className="py-3 px-2 text-right">Entries</th>
                    <th className="py-3 px-2 text-right">Share</th>
                    <th className="py-3 px-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {reportData.categories.map((cat: any) => (
                    <tr
                      key={cat.id}
                      className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
                    >
                      <td className="py-3.5 px-2">
                        <div className="flex items-center gap-2.5 font-medium text-foreground">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>{cat.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 text-right text-xs tabular-mono text-muted-foreground">
                        {cat.count}
                      </td>
                      <td className="py-3.5 px-2 text-right text-xs tabular-mono text-muted-foreground">
                        {cat.percentage}%
                      </td>
                      <td className="py-3.5 px-2 text-right font-semibold tabular-mono text-foreground">
                        {cat.amountFormatted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {quickAddOpen && (
        <QuickAddSheet
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          accounts={accounts}
          categories={categories}
          onTransactionCreated={() => loadReport()}
        />
      )}
    </AppNav>
  );
}
