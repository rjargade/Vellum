"use client";

import * as React from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";
import { formatINR } from "@/lib/finance";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartWrapper } from "@/components/ui/chart-wrapper";

export interface DailyBarPoint {
  day: string;
  expense: number;
  income: number;
}

export interface CategoryPiePoint {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

interface ReportsChartsProps {
  selectedMonth: string;
  isLoading: boolean;
  dailyBars: DailyBarPoint[];
  pieData: CategoryPiePoint[];
}

export function ReportsCharts({
  selectedMonth,
  isLoading,
  dailyBars,
  pieData,
}: ReportsChartsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
      {/* Bar Graph */}
      <Card className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-foreground">
              Daily Cash Flow (Bar Graph)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Daily expenses vs income for{" "}
              <span className="tabular-mono">{selectedMonth}</span>
            </p>
          </div>
          <BarChart3 className="w-4 h-4 text-muted-foreground mt-1" />
        </div>

        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ChartWrapper height={260}>
            {(colors) => (
              <BarChart data={dailyBars}>
                <XAxis
                  dataKey="day"
                  stroke={colors.textColor}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={colors.textColor}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: colors.tooltipBg,
                    borderColor: colors.tooltipBorder,
                    borderRadius: "14px",
                    color: colors.isDark ? "#F4F4F5" : "#141413",
                    fontSize: "12px",
                    fontFamily: "var(--font-mono)",
                  }}
                  formatter={(val: number, name: string) => [
                    formatINR(val.toFixed(2)),
                    name === "income" ? "Income" : "Expense",
                  ]}
                />
                <Bar
                  dataKey="expense"
                  fill={colors.expense}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="income"
                  fill={colors.income}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            )}
          </ChartWrapper>
        )}
      </Card>

      {/* Pie Chart */}
      <Card className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-foreground">
              Category Share (Pie Chart)
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Proportion of spending across categories
            </p>
          </div>
          <PieChartIcon className="w-4 h-4 text-muted-foreground mt-1" />
        </div>

        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : pieData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-4">
            <PieChartIcon className="w-8 h-8 text-muted-foreground/40 mb-2" />
            <p className="text-xs text-muted-foreground">
              Log expenses in <span className="tabular-mono">{selectedMonth}</span>{" "}
              to view the pie chart breakdown.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] items-center gap-4">
            <ChartWrapper height={230}>
              {(colors) => (
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {pieData.map((entry, idx) => (
                      <Cell
                        key={`pie-cell-${entry.name}`}
                        fill={
                          entry.color ||
                          colors.categories[idx % colors.categories.length]
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: colors.tooltipBg,
                      borderColor: colors.tooltipBorder,
                      borderRadius: "14px",
                      color: colors.isDark ? "#F4F4F5" : "#141413",
                      fontSize: "12px",
                      fontFamily: "var(--font-mono)",
                    }}
                    formatter={(val: number) => [
                      formatINR(val.toFixed(2)),
                      "Spent",
                    ]}
                  />
                </PieChart>
              )}
            </ChartWrapper>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {pieData.map((entry) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="truncate text-foreground font-medium">
                      {entry.name}
                    </span>
                  </span>
                  <span className="tabular-mono text-muted-foreground shrink-0">
                    {entry.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
