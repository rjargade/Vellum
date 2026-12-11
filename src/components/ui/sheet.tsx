"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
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
  position = "right",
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

  const panelVariants =
    position === "right"
      ? {
          initial: { x: "100%", opacity: 0.6 },
          animate: { x: 0, opacity: 1 },
          exit: { x: "100%", opacity: 0.6 },
        }
      : position === "bottom"
      ? {
          initial: { y: 40, opacity: 0 },
          animate: { y: 0, opacity: 1 },
          exit: { y: 40, opacity: 0 },
        }
      : {
          initial: { scale: 0.96, opacity: 0 },
          animate: { scale: 1, opacity: 1 },
          exit: { scale: 0.96, opacity: 0 },
        };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            "fixed inset-0 z-50 flex",
            position === "right"
              ? "justify-end"
              : position === "bottom"
              ? "items-end sm:items-center justify-center p-0 sm:p-4"
              : "items-center justify-center p-4"
          )}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />

          {/* Slide-Over Drawer / Modal Content */}
          <motion.div
            data-lenis-prevent
            initial={panelVariants.initial}
            animate={panelVariants.animate}
            exit={panelVariants.exit}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className={cn(
              "relative z-50 w-full overflow-y-auto vellum-surface p-6 sm:p-7",
              position === "right" &&
                "h-full max-w-md rounded-none sm:rounded-l-3xl",
              position === "bottom" &&
                "max-h-[92vh] rounded-t-3xl sm:rounded-3xl sm:max-w-lg",
              position === "center" && "max-h-[92vh] sm:max-w-lg rounded-3xl",
              className
            )}
          >
            <div className="flex items-start justify-between pb-4 border-b border-black/10 dark:border-white/10">
              <div>
                {title && (
                  <h2 className="font-serif text-2xl font-normal tracking-tight text-foreground">
                    {title}
                  </h2>
                )}
                {description && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {description}
                  </p>
                )}
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpenChange(false)}
                aria-label="Close dialog"
                className="rounded-xl p-2 vellum-pill text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="mt-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
