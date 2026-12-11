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
        textColor: "#9CA3AF",
        gridColor: "rgba(255, 255, 255, 0.08)",
        tooltipBg: "rgba(28, 28, 32, 0.92)",
        tooltipBorder: "rgba(255, 255, 255, 0.12)",
        primary: "#F97316",
        expense: "#F97316",
        income: "#22C55E",
        lent: "#FB923C",
        borrowed: "#EF4444",
        categories: [
          "#F97316",
          "#22C55E",
          "#FB923C",
          "#A1A1AA",
          "#EF4444",
          "#D97706",
          "#71717A",
        ],
      }
    : {
        isDark: false,
        textColor: "#6B6A64",
        gridColor: "rgba(20, 20, 19, 0.08)",
        tooltipBg: "#F9F7F3",
        tooltipBorder: "rgba(20, 20, 19, 0.12)",
        primary: "#1C1B19",
        expense: "#1C1B19",
        income: "#15803D",
        lent: "#C2410C",
        borrowed: "#DC2626",
        categories: [
          "#1C1B19",
          "#C2410C",
          "#15803D",
          "#6B6A64",
          "#DC2626",
          "#854D0E",
          "#44403C",
        ],
      };

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          {children(colors) as React.ReactElement}
        </ResponsiveContainer>
      ) : (
        <div className="w-full h-full flex items-center justify-center animate-pulse vellum-inset-track rounded-2xl" />
      )}
    </div>
  );
}
