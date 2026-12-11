"use client";

import * as React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "vellum-cta hover:opacity-95",
        secondary: "vellum-pill text-foreground hover:opacity-90",
        outline:
          "vellum-pill text-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.06]",
        ghost:
          "hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-foreground",
        destructive:
          "bg-status-overspend text-white shadow-sm hover:opacity-90",
        expense:
          "bg-status-overspend text-white shadow-sm hover:opacity-90",
        income:
          "bg-status-safe text-white shadow-sm hover:opacity-90",
        lent:
          "bg-status-warning text-white shadow-sm hover:opacity-90",
        borrowed:
          "bg-status-overspend text-white shadow-sm hover:opacity-90",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 rounded-xl px-3.5 text-xs",
        lg: "h-12 rounded-2xl px-7 text-sm font-semibold",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "ref">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, whileTap, transition, ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        whileTap={whileTap ?? { scale: 0.975 }}
        transition={
          transition ?? { type: "spring", stiffness: 380, damping: 32 }
        }
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
