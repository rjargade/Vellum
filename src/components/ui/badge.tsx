import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm dark:shadow-clay-btn",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 dark:bg-card dark:shadow-clay-btn",
        outline:
          "text-foreground border border-border/80 bg-background/50 backdrop-blur-sm",
        expense:
          "bg-semantic-expense text-semantic-expense-fg shadow-sm dark:shadow-clay-btn",
        income:
          "bg-semantic-income text-semantic-income-fg shadow-sm dark:shadow-clay-btn",
        lent:
          "bg-semantic-lent text-semantic-lent-fg shadow-sm dark:shadow-clay-btn",
        borrowed:
          "bg-semantic-borrowed text-semantic-borrowed-fg shadow-sm dark:shadow-clay-btn",
        clay:
          "bg-[#24283A] text-foreground border border-white/[0.05] shadow-clay-btn",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
