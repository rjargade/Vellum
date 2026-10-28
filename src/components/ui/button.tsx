"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-md hover:opacity-95 dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 dark:bg-card dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        outline:
          "border border-border/80 bg-background/50 backdrop-blur-sm hover:bg-accent hover:text-accent-foreground dark:bg-card/60 dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        ghost:
          "hover:bg-accent/40 hover:text-accent-foreground active:scale-95",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        expense:
          "bg-semantic-expense text-semantic-expense-fg shadow-sm hover:opacity-90 dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        income:
          "bg-semantic-income text-semantic-income-fg shadow-sm hover:opacity-90 dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        lent:
          "bg-semantic-lent text-semantic-lent-fg shadow-sm hover:opacity-90 dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
        borrowed:
          "bg-semantic-borrowed text-semantic-borrowed-fg shadow-sm hover:opacity-90 dark:shadow-clay-btn dark:active:shadow-clay-btn-pressed",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 rounded-xl px-3.5 text-xs",
        lg: "h-13 rounded-3xl px-8 text-base",
        icon: "h-11 w-11 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
