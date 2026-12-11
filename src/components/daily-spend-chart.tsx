"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatINR } from "@/lib/finance";
import { cn } from "@/lib/utils";

export interface DailySpendPoint {
  day: number;
  dateISO: string;
  label: string;
  amountRupees: number;
}

interface DailySpendChartProps {
  month: string; // YYYY-MM
  dailySpend: Array<{ date: string; day: string; amount: number }>;
}

export function DailySpendChart({ month, dailySpend }: DailySpendChartProps) {
  const [hoveredDay, setHoveredDay] = React.useState<DailySpendPoint | null>(null);

  const points: DailySpendPoint[] = React.useMemo(() => {
    const [yStr, mStr] = month.split("-");
    const year = parseInt(yStr, 10);
    const mon = parseInt(mStr, 10);
    if (isNaN(year) || isNaN(mon)) return [];

    const daysInMonth = new Date(year, mon, 0).getDate();
    const byDate = new Map<string, number>();
    for (const d of dailySpend) {
      byDate.set(d.date.slice(0, 10), d.amount);
    }

    const arr: DailySpendPoint[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateISO = `${year}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const label = new Date(year, mon - 1, day).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      arr.push({
        day,
        dateISO,
        label,
        amountRupees: byDate.get(dateISO) || 0,
      });
    }
    return arr;
  }, [month, dailySpend]);

  const maxAmount = React.useMemo(
    () => Math.max(...points.map((p) => p.amountRupees), 1),
    [points]
  );

  const totalSpent = React.useMemo(
    () => points.reduce((sum, p) => sum + p.amountRupees, 0),
    [points]
  );

  return (
    <div className="vellum-surface rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl text-foreground tracking-tight">
            Daily Spend Rhythm
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Hover any bar to inspect daily outflow
          </p>
        </div>

        <div className="text-right min-h-[34px] flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {hoveredDay ? (
              <motion.div
                key={hoveredDay.dateISO}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="flex items-center gap-2 px-3 py-1 rounded-xl vellum-pill"
              >
                <span className="text-[11px] text-muted-foreground tabular-mono">
                  {hoveredDay.label}
                </span>
                <span className="text-xs font-semibold tabular-mono text-foreground dark:text-primary">
                  {formatINR(hoveredDay.amountRupees.toFixed(2))}
                </span>
              </motion.div>
            ) : (
              <motion.span
                key="month-total"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs tabular-mono text-muted-foreground"
              >
                {totalSpent > 0
                  ? `Peak ${formatINR(maxAmount.toFixed(2))}`
                  : "No outflow recorded"}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Minimalist Bar Grid */}
      <div
        className="h-32 flex items-end gap-[3px] sm:gap-1 pt-4 px-1"
        onMouseLeave={() => setHoveredDay(null)}
      >
        {points.map((pt) => {
          const ratio = pt.amountRupees > 0 ? Math.max(pt.amountRupees / maxAmount, 0.08) : 0.03;
          const isHovered = hoveredDay?.day === pt.day;
          const hasSpend = pt.amountRupees > 0;

          return (
            <button
              key={pt.dateISO}
              type="button"
              onMouseEnter={() => setHoveredDay(pt)}
              onFocus={() => setHoveredDay(pt)}
              aria-label={`${pt.label}: ${formatINR(pt.amountRupees.toFixed(2))}`}
              className="group relative flex-1 h-full flex flex-col justify-end items-center focus-visible:outline-none"
            >
              <motion.div
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 30 }}
                style={{
                  height: `${Math.round(ratio * 100)}%`,
                  transformOrigin: "bottom",
                }}
                className={cn(
                  "w-full rounded-t-md transition-colors duration-150",
                  hasSpend
                    ? isHovered
                      ? "bg-[#1C1B19] dark:bg-[#F97316]"
                      : "bg-[#1C1B19]/70 dark:bg-[#F97316]/75 group-hover:bg-[#1C1B19] dark:group-hover:bg-[#F97316]"
                    : isHovered
                    ? "bg-black/20 dark:bg-white/25"
                    : "bg-black/[0.07] dark:bg-white/[0.08]"
                )}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] tabular-mono text-muted-foreground px-1">
        <span>01</span>
        <span>10</span>
        <span>20</span>
        <span>{String(points.length || 30).padStart(2, "0")}</span>
      </div>
    </div>
  );
}
