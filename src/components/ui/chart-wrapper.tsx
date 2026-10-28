"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

interface ChartWrapperProps {
  height?: number | string;
  className?: string;
  children: (colors: ChartThemeColors) => React.ReactNode;
}

export interface ChartThemeColors {
  isDark: boolean;
  textColor: string;
  gridColor: string;
  tooltipBg: string;
  tooltipBorder: string;
  primary: string;
  expense: string;
  income: string;
  lent: string;
  borrowed: string;
  categories: string[];
}

export function ChartWrapper({
  height = 260,
  className,
  children,
}: ChartWrapperProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  const colors: ChartThemeColors = isDark
    ? {
        isDark: true,
        textColor: "#94A3B8", // slate-400
        gridColor: "rgba(255, 255, 255, 0.08)",
        tooltipBg: "#1C1F2E",
        tooltipBorder: "rgba(255, 255, 255, 0.12)",
        primary: "#B8B5FF", // pastel lavender
        expense: "#FF8E8E", // pastel coral
        income: "#7CE495", // pastel mint
        lent: "#FFB396", // pastel peach
        borrowed: "#8BD3DD", // pastel sky
        categories: [
          "#B8B5FF",
          "#7CE495",
          "#FFB396",
          "#8BD3DD",
          "#FF8E8E",
          "#FDE68A",
          "#C084FC",
        ],
      }
    : {
        isDark: false,
        textColor: "#475569", // slate-600
        gridColor: "rgba(0, 0, 0, 0.06)",
        tooltipBg: "rgba(255, 255, 255, 0.95)",
        tooltipBorder: "rgba(0, 0, 0, 0.1)",
        primary: "#4F46E5", // indigo-600
        expense: "#E11D48", // rose-600
        income: "#059669", // emerald-600
        lent: "#D97706", // amber-600
        borrowed: "#7C3AED", // violet-600
        categories: [
          "#4F46E5",
          "#0D9488",
          "#E11D48",
          "#D97706",
          "#7C3AED",
          "#0284C7",
          "#DB2777",
        ],
      };

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          {children(colors) as React.ReactElement}
        </ResponsiveContainer>
      ) : (
        <div className="w-full h-full flex items-center justify-center animate-pulse bg-muted/20 rounded-2xl" />
      )}
    </div>
  );
}
