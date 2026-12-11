"use client";

import * as React from "react";
import { formatINR } from "@/lib/finance";
import { toSafeCsvCell } from "@/lib/sanitize";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartWrapper } from "@/components/ui/chart-wrapper";
import { AppNav } from "@/components/app-nav";
import { QuickAddSheet } from "@/components/quick-add-sheet";
import {
  Download,
  Printer,
  TrendingUp,
  TrendingDown,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  PieChart as PieChartIcon,
  Calendar,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { cn } from "@/lib/utils";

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
        amountFormatted: c.formattedAmount,
        percentage: c.percentage,
        changePercentage: null,
      }));

      setReportData({
        totals: {
          expenseFormatted: monthly.totalExpenseFormatted,
          incomeFormatted: monthly.totalIncomeFormatted,
          netSavingsFormatted: monthly.netSavingsFormatted,
          expenseChangePercentage: null,
        },
        categories: categoriesWithCount,
        topCategories: [...categoriesWithCount]
          .sort((a, b) => b.percentage - a.percentage)
          .slice(0, 3),
        dailyBreakdown: monthly.dailySpend,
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

  // Export to CSV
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

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e: string[]) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SpendWise_Report_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export / Print PDF
  const handlePrint = () => {
    window.print();
  };

  return (
    <AppNav onOpenQuickAdd={() => setQuickAddOpen(true)} onDataChanged={loadReport}>
      <div className="container max-w-4xl py-6 sm:py-8 space-y-8 print:p-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 print:hidden">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Monthly Spending Report
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Category breakdowns, MoM trends, and exportable statements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="h-10 text-xs w-36"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="h-10 rounded-2xl"
            >
              <Download className="w-4 h-4 mr-1.5" />
              CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="h-10 rounded-2xl"
            >
              <Printer className="w-4 h-4 mr-1.5" />
              PDF / Print
            </Button>
          </div>
        </div>

        {/* Printable Statement Header (visible on print) */}
        <div className="hidden print:block mb-6 border-b pb-4">
          <h1 className="text-2xl font-bold">SpendWise Financial Statement</h1>
          <p className="text-sm text-gray-500">
            Statement for Month: {selectedMonth} &bull; Generated on{" "}
            {new Date().toLocaleDateString("en-IN")}
          </p>
        </div>

        {/* Monthly Summary Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-5 border-l-4 border-l-semantic-expense">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Total Expenses
              </span>
              <p className="text-2xl font-extrabold mt-1 text-semantic-expense">
                {reportData?.totals?.expenseFormatted || "₹0.00"}
              </p>
              {reportData?.totals?.expenseChangePercentage !== null && (
                <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mt-1">
                  {reportData?.totals?.expenseChangePercentage > 0 ? (
                    <>
                      <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
                      <span className="text-rose-500">
                        +{reportData.totals.expenseChangePercentage}% vs last month
                      </span>
                    </>
                  ) : (
                    <>
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500">
                        {reportData?.totals?.expenseChangePercentage}% vs last month
                      </span>
                    </>
                  )}
                </div>
              )}
            </Card>

            <Card className="p-5 border-l-4 border-l-semantic-income">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Total Income
              </span>
              <p className="text-2xl font-extrabold mt-1 text-semantic-income">
                {reportData?.totals?.incomeFormatted || "₹0.00"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Recorded earnings &amp; deposits
              </p>
            </Card>

            <Card className="p-5 border-l-4 border-l-primary">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Net Savings
              </span>
              <p className="text-2xl font-extrabold mt-1 text-foreground">
                {reportData?.totals?.netSavingsFormatted || "₹0.00"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Income minus expenses
              </p>
            </Card>
          </div>
        )}

        {/* Top 3 Categories */}
        {reportData?.topCategories && reportData.topCategories.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
              Top Spending Categories
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {reportData.topCategories.map((cat: any, idx: number) => (
                <Card key={cat.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white shadow-sm"
                      style={{ backgroundColor: cat.color }}
                    >
                      #{idx + 1}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-foreground">
                        {cat.name}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {cat.percentage}% of spending
                      </span>
                    </div>
                  </div>
                  <span className="font-extrabold text-sm text-foreground">
                    {cat.amountFormatted}
                  </span>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Daily Spending Trend Chart */}
        <Card className="p-6 print:hidden">
          <h2 className="text-base font-bold text-foreground mb-1">
            Daily Spending Timeline ({selectedMonth})
          </h2>
          <p className="text-xs text-muted-foreground mb-4">
            Day-by-day expense tracking throughout the month
          </p>

          {reportData?.dailyBreakdown ? (
            <ChartWrapper height={240}>
              {(colors) => (
                <BarChart data={reportData.dailyBreakdown}>
                  <XAxis
                    dataKey="day"
                    stroke={colors.textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={colors.textColor}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: colors.tooltipBg,
                      borderColor: colors.tooltipBorder,
                      borderRadius: "16px",
                      color: colors.isDark ? "#fff" : "#111",
                    }}
                    formatter={(v: number) => [`₹${v.toFixed(2)}`, "Expense"]}
                  />
                  <Bar
                    dataKey="expense"
                    fill={colors.expense}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              )}
            </ChartWrapper>
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </Card>

        {/* Category Breakdown Table */}
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4 border-b border-border/40">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Category-Wise Spending Breakdown
              </h2>
              <p className="text-xs text-muted-foreground">
                Amounts, share of monthly total, and MoM changes
              </p>
            </div>
          </div>

          {!reportData?.categories || reportData.categories.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No expenses recorded for {selectedMonth}.
            </div>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border/40 text-[11px] font-bold text-muted-foreground uppercase">
                    <th className="py-3 px-2">Category</th>
                    <th className="py-3 px-2 text-right">Transactions</th>
                    <th className="py-3 px-2 text-right">Amount</th>
                    <th className="py-3 px-2 text-right">% of Total</th>
                    <th className="py-3 px-2 text-right">vs Last Month</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {reportData.categories.map((cat: any) => (
                    <tr key={cat.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                      <td className="py-3 px-2 flex items-center gap-2.5 font-semibold text-foreground">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.name}</span>
                      </td>
                      <td className="py-3 px-2 text-right text-xs text-muted-foreground">
                        {cat.count}
                      </td>
                      <td className="py-3 px-2 text-right font-bold text-foreground">
                        {cat.amountFormatted}
                      </td>
                      <td className="py-3 px-2 text-right text-xs font-semibold">
                        {cat.percentage}%
                      </td>
                      <td className="py-3 px-2 text-right text-xs font-semibold">
                        {cat.changePercentage === null ? (
                          <span className="text-muted-foreground">-</span>
                        ) : cat.changePercentage > 0 ? (
                          <span className="text-rose-500">
                            +{cat.changePercentage}%
                          </span>
                        ) : (
                          <span className="text-emerald-500">
                            {cat.changePercentage}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <QuickAddSheet
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        accounts={accounts}
        categories={categories}
        onTransactionCreated={() => loadReport()}
      />
    </AppNav>
  );
}
