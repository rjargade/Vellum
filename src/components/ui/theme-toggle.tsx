"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Laptop } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn(
          "w-28 h-9 rounded-full bg-muted/40 animate-pulse border border-border/50",
          className
        )}
      />
    );
  }

  const modes = [
    { key: "light", label: "Light", icon: Sun },
    { key: "dark", label: "Dark", icon: Moon },
    { key: "system", label: "System", icon: Laptop },
  ] as const;

  return (
    <div
      role="radiogroup"
      aria-label="Select color theme"
      className={cn(
        "inline-flex items-center p-1 rounded-full border border-border/60 transition-all",
        "bg-white/40 dark:bg-card/70 backdrop-blur-md shadow-sm dark:shadow-clay-card",
        className
      )}
    >
      {modes.map(({ key, label, icon: Icon }) => {
        const isActive = theme === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={`${label} theme`}
            onClick={() => setTheme(key)}
            className={cn(
              "relative flex items-center justify-center p-1.5 px-2.5 rounded-full text-xs font-medium transition-all duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm dark:shadow-clay-btn scale-[1.02]"
                : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
            )}
          >
            <Icon className="w-3.5 h-3.5 mr-1" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
