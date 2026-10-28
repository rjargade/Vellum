"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  position?: "bottom" | "right" | "center";
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  position = "bottom",
}: SheetProps) {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-200"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Sheet Content */}
      <div
        className={cn(
          "relative z-50 w-full max-h-[92vh] overflow-y-auto transition-transform duration-300 ease-out",
          position === "bottom" &&
            "rounded-t-[32px] sm:rounded-[32px] sm:max-w-xl",
          position === "right" &&
            "h-full sm:h-auto sm:max-w-md ml-auto rounded-l-[32px] sm:rounded-[32px]",
          position === "center" && "sm:max-w-lg rounded-[32px]",
          // Light: Glassmorphic surface
          "bg-white/85 dark:bg-[#1C1F2E] backdrop-blur-2xl border border-white/60 dark:border-white/[0.06]",
          // Dark: Claymorphic surface
          "shadow-2xl dark:shadow-clay-card p-6",
          className
        )}
      >
        {/* Drag handle pill for mobile */}
        {position === "bottom" && (
          <div className="mx-auto -mt-2 mb-4 h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />
        )}

        <div className="flex items-center justify-between pb-4 border-b border-border/40">
          <div>
            {title && (
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close dialog"
            className="rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
