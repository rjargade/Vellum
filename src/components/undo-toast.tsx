"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, X } from "lucide-react";

interface UndoToastProps {
  visible: boolean;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({
  visible,
  message,
  onUndo,
  onDismiss,
}: UndoToastProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl vellum-surface shadow-2xl"
        >
          <span className="text-xs font-medium text-foreground">{message}</span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl vellum-cta text-xs font-semibold"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Undo</span>
          </motion.button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
