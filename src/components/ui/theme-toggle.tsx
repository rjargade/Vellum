"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn(
          "w-[74px] h-9 rounded-full vellum-inset-track animate-pulse",
          className
        )}
      />
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light clay theme" : "Switch to dark glass theme"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "relative inline-flex items-center w-[74px] h-9 p-1 rounded-full vellum-inset-track transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <span className="sr-only">Toggle light or dark theme</span>
      <span className="flex items-center justify-between w-full px-1.5 text-muted-foreground">
        <Sun className={cn("w-3.5 h-3.5 transition-colors", !isDark && "text-transparent")} />
        <Moon className={cn("w-3.5 h-3.5 transition-colors", isDark && "text-transparent")} />
      </span>
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className={cn(
          "absolute top-1 w-7 h-7 rounded-full flex items-center justify-center vellum-cta",
          isDark ? "left-[42px]" : "left-1"
        )}
      >
        {isDark ? (
          <Moon className="w-3.5 h-3.5" />
        ) : (
          <Sun className="w-3.5 h-3.5" />
        )}
      </motion.span>
    </button>
  );
}
