import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "vellum-cta",
        secondary: "vellum-pill text-foreground",
        outline: "vellum-pill text-muted-foreground",
        expense:
          "bg-status-overspend/10 text-status-overspend border border-status-overspend/25",
        income:
          "bg-status-safe/10 text-status-safe border border-status-safe/25",
        lent:
          "bg-status-warning/10 text-status-warning border border-status-warning/25",
        borrowed:
          "bg-status-overspend/10 text-status-overspend border border-status-overspend/25",
        clay: "vellum-pill text-foreground",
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
