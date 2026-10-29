"use client";

import * as React from "react";
import Link from "next/link";
import {
  Wallet,
  Building2,
  Smartphone,
  ArrowUpRight,
  ArrowDownLeft,
  HandCoins,
  Receipt,
  Plus,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Sparkles,
  PieChart as PieChartIcon,
  Calendar,
} from "lucide-react";
import { formatINR, type TransactionType } from "@/lib/finance";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartWrapper } from "@/components/ui/chart-wrapper";
import { AppNav } from "@/components/app-nav";
import { QuickAddSheet } from "@/components/quick-add-sheet";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const [isLoading, setIsLoading] = React.useState(true);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = React.useState<any[]>([]);
  const [ledgerData, setLedgerData] = React.useState<any>({
    ledger: [],
    summary: {},
  });
  const [reportData, setReportData] = React.useState<any>(null);

  const [quickAddOpen, setQuickAddOpen] = React.useState(false);
  const [quickAddPrefill, setQuickAddPrefill] = React.useState<any>(null);

  const handleSettlePerson = (item: any) => {
    const isTheyOwe = item.direction === "they_owe_me" || item.status === "you_are_owed";
    const numAmount = (item.formattedAmount || item.netBalanceFormatted || "")
      .replace(/[^0-9.]/g, "");

    setQuickAddPrefill({
      type: isTheyOwe ? "repayment_received" : "repayment_made",
      person: item.person,
      amount: numAmount || undefined,
      note: `Settlement with ${item.person}`,
    });
    setQuickAddOpen(true);
  };

  const loadDashboardData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const { localStore } = await import("@/lib/local-store");
      const { rupeesToPaise, formatINR } = await import("@/lib/finance");
      const currentMonth = new Date().toISOString().slice(0, 7);

      const rawAccounts = localStore.getAccounts();
      const rawCategories = localStore.getCategories();
      const allTxs = localStore.getTransactions();
      const monthly = localStore.getMonthlyReport(currentMonth);
      const peopleLedger = localStore.getPeopleLedger();

      // Calculate live balances per account
      const computedAccounts = rawAccounts.map((a) => {
        let balPaise = rupeesToPaise(a.initialBalance);
        for (const t of allTxs.filter((tx) => tx.accountId === a.id)) {
          const amt = rupeesToPaise(t.amount);
          if (t.type === "income" || t.type === "borrowed" || t.type === "repayment_received") {
            balPaise += amt;
          } else {
            balPaise -= amt;
          }
        }
        return {
          ...a,
          balancePaise: balPaise.toString(),
        };
      });

      setAccounts(computedAccounts);
      setCategories(rawCategories);
      setRecentTransactions(allTxs.slice(0, 8));

      setReportData({
        totals: {
          expenseFormatted: monthly.totalExpenseFormatted,
          incomeFormatted: monthly.totalIncomeFormatted,
          netSavingsFormatted: monthly.netSavingsFormatted,
          expenseChangePercentage: null,
        },
        categories: monthly.categoryBreakdown.map((c) => ({
          name: c.category,
          amountNumeric: c.amount,
          formattedAmount: c.formattedAmount,
          percentage: c.percentage,
          color: c.color,
        })),
        daily: monthly.dailySpend,
      });

      const totalLentPaise = peopleLedger.ledger.reduce((s, x) => s + x.totalLentPaise, 0);
      const totalBorrowedPaise = peopleLedger.ledger.reduce((s, x) => s + x.totalBorrowedPaise, 0);

      setLedgerData({
        ledger: peopleLedger.ledger.map((l) => ({
          person: l.person,
          netBalancePaise: l.netBalancePaise.toString(),
          netBalanceFormatted: l.formattedNetBalance,
          totalLentFormatted: formatINR(l.totalLentPaise),
          totalBorrowedFormatted: formatINR(l.totalBorrowedPaise),
          status: l.status,
          direction: l.direction,
          formattedAmount: l.formattedAmount || l.formattedNetBalance,
        })),
        summary: {
          net: peopleLedger.overallFormatted,
          netBalanceFormatted: peopleLedger.overallFormatted,
          totalLentFormatted: formatINR(totalLentPaise),
          totalBorrowedFormatted: formatINR(totalBorrowedPaise),
        },
      });
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Compute Total Net Balance across all accounts
  const totalBalancePaise = accounts.reduce(
    (acc, cur) => acc + BigInt(cur.balancePaise || "0"),
    0n
  );

  const getAccountIcon = (type: string) => {
    switch (type) {
      case "bank":
        return <Building2 className="w-4 h-4 text-primary" />;
      case "upi":
        return <Smartphone className="w-4 h-4 text-emerald-500" />;
      default:
        return <Wallet className="w-4 h-4 text-amber-500" />;
    }
  };

  const donutData =
    reportData?.categories?.map((cat: any) => ({
      name: cat.name,
      value: Number(cat.amountNumeric),
      color: cat.color,
    })) || [];

  return (
    <AppNav
      onOpenQuickAdd={() => {
        setQuickAddPrefill(null);
        setQuickAddOpen(true);
      }}
      onDataChanged={loadDashboardData}
    >
      <div className="container max-w-5xl py-6 sm:py-8 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Financial Overview
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Live balances, monthly budget performance, and people ledger.
            </p>
          </div>
          <Button
            onClick={() => {
              setQuickAddPrefill(null);
              setQuickAddOpen(true);
            }}
            size="default"
            className="rounded-2xl shadow-lg"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Quick Add
          </Button>
        </div>

        {/* Hero Balance Card */}
        {isLoading ? (
          <Skeleton className="h-44 w-full rounded-3xl" />
        ) : (
          <Card className="p-6 sm:p-8 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-muted-foreground">
                  Total Net Balance
                </span>
                <p className="text-3xl sm:text-5xl font-extrabold mt-1 text-foreground">
                  {formatINR(totalBalancePaise, true)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Sum of all cash, bank accounts, and UPI balances.
                </p>
              </div>

              {/* Per-Account Breakdown Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:max-w-md w-full">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-3 rounded-2xl bg-white/40 dark:bg-[#161824]/60 border border-border/50 flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {getAccountIcon(acc.type)}
                      <span className="truncate font-medium">{acc.name}</span>
                    </div>
                    <span className="text-sm font-bold mt-1 text-foreground">
                      {formatINR(acc.balancePaise || "0", true)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* This Month Performance Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5 border-l-4 border-l-semantic-expense">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Spent This Month
              </span>
              <div className="w-7 h-7 rounded-xl bg-semantic-expense/15 text-semantic-expense flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold mt-2 text-semantic-expense">
              {reportData?.totals?.expenseFormatted || "₹0.00"}
            </p>
            {reportData?.totals?.expenseChangePercentage !== null &&
              reportData?.totals?.expenseChangePercentage !== undefined && (
                <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground mt-1">
                  {reportData.totals.expenseChangePercentage > 0 ? (
                    <>
                      <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
                      <span className="text-rose-500">
                        +{reportData.totals.expenseChangePercentage}%
                      </span>
                    </>
                  ) : (
                    <>
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500">
                        {reportData.totals.expenseChangePercentage}%
                      </span>
                    </>
                  )}
                  <span>vs last month</span>
                </div>
              )}
          </Card>

          <Card className="p-5 border-l-4 border-l-semantic-income">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Income This Month
              </span>
              <div className="w-7 h-7 rounded-xl bg-semantic-income/15 text-semantic-income flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold mt-2 text-semantic-income">
              {reportData?.totals?.incomeFormatted || "₹0.00"}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Salary, refunds &amp; incoming deposits
            </p>
          </Card>

          <Card className="p-5 border-l-4 border-l-primary">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Net Monthly Savings
              </span>
              <div className="w-7 h-7 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold mt-2 text-foreground">
              {reportData?.totals?.netSavingsFormatted || "₹0.00"}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Income minus monthly spending
            </p>
          </Card>
        </div>

        {/* Charts Row: Category Donut & Daily Spending Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Donut Chart */}
          <Card className="p-6">
            <div className="flex items-center justify-between pb-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Spending by Category
                </h3>
                <p className="text-xs text-muted-foreground">
                  Current month distribution
                </p>
              </div>
              <Link
                href="/reports"
                className="text-xs font-semibold text-primary hover:underline flex items-center"
              >
                Full Report <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </Link>
            </div>

            {donutData.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center p-4">
                <PieChartIcon className="w-10 h-10 text-muted-foreground/40 mb-2" />
                <p className="text-xs text-muted-foreground">
                  No expense records found for this month yet.
                </p>
              </div>
            ) : (
              <ChartWrapper height={230}>
                {(colors) => (
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {donutData.map((entry: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color || colors.categories[index % colors.categories.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: colors.tooltipBg,
                        borderColor: colors.tooltipBorder,
                        borderRadius: "16px",
                        color: colors.isDark ? "#fff" : "#111",
                      }}
                      formatter={(val: number) => [`₹${val.toFixed(2)}`, "Spent"]}
                    />
                  </PieChart>
                )}
              </ChartWrapper>
            )}
          </Card>

          {/* Daily Spending Bar Chart */}
          <Card className="p-6">
            <div className="flex items-center justify-between pb-4">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Daily Spending Trend
                </h3>
                <p className="text-xs text-muted-foreground">
                  Day-by-day expense timeline
                </p>
              </div>
            </div>

            {reportData?.dailyBreakdown ? (
              <ChartWrapper height={230}>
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
              <div className="h-56 flex items-center justify-center">
                <Skeleton className="h-44 w-full" />
              </div>
            )}
          </Card>
        </div>

        {/* Who Owes Whom (People Ledger) Card */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold shrink-0">
                <HandCoins className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Who Owes Whom (People Ledger)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Track money lent, borrowed, and balances with friends
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant={
                  ledgerData?.ledger?.some(
                    (l: any) => l.direction === "they_owe_me" || l.status === "you_are_owed"
                  )
                    ? "income"
                    : "outline"
                }
                className="text-xs px-3 py-1 font-bold"
              >
                Net: {ledgerData?.summary?.net || ledgerData?.summary?.netBalanceFormatted || "₹0.00"}
              </Badge>
            </div>
          </div>

          {ledgerData.ledger.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground bg-black/5 dark:bg-card/40 rounded-2xl space-y-1.5">
              <p className="font-semibold text-foreground/80">No active debts or lent money logged.</p>
              <p className="text-[11px]">When you split expenses or lend money to friends, their balances will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {ledgerData.ledger.slice(0, 6).map((item: any) => {
                const isTheyOwe = item.direction === "they_owe_me" || item.status === "you_are_owed";
                const isIOwe = item.direction === "i_owe_them" || item.status === "you_owe";
                const isSettled = !isTheyOwe && !isIOwe;

                return (
                  <div
                    key={item.person}
                    className="p-4 rounded-2xl bg-white/60 dark:bg-[#161824]/70 border border-border/60 hover:border-border transition-all flex items-center justify-between group shadow-sm hover:shadow"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          "w-9 h-9 rounded-2xl flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm",
                          isTheyOwe
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : isIOwe
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {item.person[0]?.toUpperCase() || "P"}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate text-foreground">
                          {item.person}
                        </p>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mt-0.5",
                            isTheyOwe
                              ? "text-emerald-600 dark:text-emerald-400"
                              : isIOwe
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                          )}
                        >
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              isTheyOwe
                                ? "bg-emerald-500"
                                : isIOwe
                                ? "bg-rose-500"
                                : "bg-muted-foreground"
                            )}
                          />
                          {isTheyOwe ? "Owes You" : isIOwe ? "You Owe" : "Settled"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                      <p
                        className={cn(
                          "text-sm sm:text-base font-extrabold tracking-tight",
                          isTheyOwe
                            ? "text-emerald-600 dark:text-emerald-400"
                            : isIOwe
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-muted-foreground"
                        )}
                      >
                        {item.formattedAmount || item.netBalanceFormatted || "₹0.00"}
                      </p>

                      {!isSettled && (
                        <button
                          type="button"
                          onClick={() => handleSettlePerson(item)}
                          className="text-[10px] font-bold text-primary hover:underline transition-all opacity-85 group-hover:opacity-100"
                        >
                          {isTheyOwe ? "Record Repayment →" : "Record Payment →"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent Transactions List */}
        <Card className="p-6">
          <div className="flex items-center justify-between pb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Recent Transactions
              </h3>
              <p className="text-xs text-muted-foreground">
                Last recorded activity
              </p>
            </div>
            <Link
              href="/transactions"
              className="text-xs font-semibold text-primary hover:underline flex items-center"
            >
              View All <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-muted-foreground">
                No recent transactions recorded.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setQuickAddOpen(true)}
              >
                Log your first transaction
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3 rounded-2xl bg-white/40 dark:bg-[#161824]/50 border border-border/40 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-black/5 dark:bg-card border border-border/50 flex items-center justify-center shrink-0">
                      {tx.type === "income" || tx.type === "repayment_received" ? (
                        <ArrowUpRight className="w-3.5 h-3.5 text-semantic-income" />
                      ) : (
                        <ArrowDownLeft className="w-3.5 h-3.5 text-semantic-expense" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate text-foreground">
                        {tx.person
                          ? `${tx.person} (${tx.type})`
                          : tx.categoryName || "General"}
                      </p>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "text-xs font-extrabold",
                      ["income", "repayment_received"].includes(tx.type)
                        ? "text-semantic-income"
                        : "text-semantic-expense"
                    )}
                  >
                    {["income", "repayment_received"].includes(tx.type) ? "+" : "-"}
                    {formatINR(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <QuickAddSheet
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        prefill={quickAddPrefill}
        accounts={accounts}
        categories={categories}
        onTransactionCreated={() => loadDashboardData()}
      />
    </AppNav>
  );
}
